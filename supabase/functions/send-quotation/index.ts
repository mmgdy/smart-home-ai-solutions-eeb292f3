import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeadersFor } from "../_shared/cors.ts";
import { checkRate, getIp } from "../_shared/rate-limit.ts";

Deno.serve(async (req) => {
  const cors = corsHeadersFor(req);
  const respond = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return respond({error:"Method not allowed"}, 405);
  try {
    if (!checkRate("quote-ip:"+getIp(req), {windowMs:60_000,maxRequests:10}).ok) return respond({error:"Rate limit"}, 429);
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return respond({error:"Sign in required"}, 401);
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user?.email || !user.email_confirmed_at) return respond({error:"Verified sign-in required"}, 401);
    if (!checkRate("quote-user:"+user.id, {windowMs:3600_000,maxRequests:5}).ok) return respond({error:"Rate limit"}, 429);
    const raw = await req.text();
    if (raw.length > 64_000) return respond({error:"Request too large"}, 413);
    const { quoteNumber, language, devices } = JSON.parse(raw);
    if (typeof quoteNumber !== "string" || !/^AZK-QT-\d{4}-\d{5}$/.test(quoteNumber) || !Array.isArray(devices) || devices.length < 1 || devices.length > 150)
      return respond({error:"Invalid quotation"}, 400);
    const quantities = new Map<string, number>();
    for (const row of devices) {
      if (typeof row?.productId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.productId) || !Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > 200)
        return respond({error:"Invalid device"}, 400);
      const qty = (quantities.get(row.productId) ?? 0) + row.quantity;
      if (qty > 200) return respond({error:"Invalid quantity"}, 400);
      quantities.set(row.productId, qty);
    }
    const [{data: products, error: productsError}, {data: hiddenRow, error: hiddenError}] = await Promise.all([
      supabase.from("products").select("id,name,price,stock,is_published").in("id", [...quantities.keys()]).neq("is_published", false),
      supabase.from("site_info").select("value").eq("section","products").eq("key","hidden_ids").maybeSingle(),
    ]);
    if (productsError || hiddenError) return respond({error:"Catalogue unavailable"}, 503);
    const hidden = new Set<string>(hiddenRow?.value ? JSON.parse(hiddenRow.value) : []);
    const byId = new Map((products ?? []).map((p: { id:string; name:string; price:number; stock:number; is_published:boolean }) => [p.id,p]));
    for (const [id, qty] of quantities) {
      const p = byId.get(id);
      if (!p || hidden.has(id) || p.is_published === false || p.stock < qty || !(Number(p.price) > 0)) return respond({error:"One or more items are unavailable"}, 409);
    }
    const ar = language === "ar";
    const amount = (v:number) => v.toLocaleString(ar ? "ar-EG" : "en-GB")+" EGP";
    let subtotal = 0;
    const lines = devices.map((row: {productId:string;quantity:number;room?:string}) => {
      const p = byId.get(row.productId)!;
      const lineTotal = Number(p.price)*row.quantity;
      subtotal += lineTotal;
      const room = typeof row.room === "string" ? row.room.slice(0,120).replace(/[\r\n]/g," ") : "";
      return [room, p.name, row.quantity+" × "+amount(Number(p.price)), amount(lineTotal)].filter(Boolean).join(" | ");
    });
    const installation = Math.max(1500, Math.round(subtotal*0.20));
    const subject = ar ? "عرض سعر أزكاسمارت — "+quoteNumber : "Your AzkaSmart quotation — "+quoteNumber;
    const body = [subject, "", ...lines, "", (ar?"إجمالي الأجهزة: ":"Hardware subtotal: ")+amount(subtotal),
      (ar?"التركيب (٢٠٪، حد أدنى ١٥٠٠ ج.م): ":"Installation (20%, minimum EGP 1,500): ")+amount(installation),
      (ar?"الإجمالي: ":"Total: ")+amount(subtotal+installation), "",
      ar?"هذا عرض مبدئي وفق الأسعار والتوفر الحاليين؛ الشحن يحسب عند الدفع. الباقات الرسمية تشمل التركيب المجاني في القاهرة فقط — تطبق الشروط والأحكام.":"Estimate based on current catalogue prices and availability; shipping is calculated at checkout. Official bundles include free installation in Cairo only — terms and conditions apply.",
      "https://azkasmart.com/calculator"].join("\n");
    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return respond({error:"Email service unavailable"}, 503);
    const result = await new Resend(key).emails.send({from:"AzkaSmart <info@azkasmart.com>", to:[user.email], subject, text:body});
    if (result.error || !result.data?.id) return respond({error:"Email delivery request failed"}, 502);
    return respond({success:true});
  } catch {
    return respond({error:"Quotation could not be sent"}, 500);
  }
});
