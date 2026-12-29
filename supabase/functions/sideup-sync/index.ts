import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { corsHeadersFor } from "../_shared/cors.ts";
import { checkRate, getIp } from "../_shared/rate-limit.ts";
import { DEFAULT_SIDEUP_EG_BASE_URL, readSideUpRuntimeEnv, syncOrderToSideUp } from "../_shared/sideup.ts";
import { timingSafeEqual } from "node:crypto";

async function verifyAdminToken(supabase: any, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split("_");
  if (parts.length < 3) return false;
  const adminId = parts[0];
  const { data } = await supabase
    .from("admin_settings")
    .select("value")
    .eq("key", `admin_token_${adminId}`)
    .maybeSingle();
  return Boolean(data && data.value === token);
}

Deno.serve(async (req: Request) => {
  const corsHeaders = corsHeadersFor(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ success: false, error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const ip = getIp(req);
  const rate = checkRate(ip, { windowMs: 60_000, maxRequests: 60 });
  if (!rate.ok) {
    return new Response(JSON.stringify({ success: false, error: "Rate limit exceeded" }), {
      status: 429,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)),
      },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let body: Record<string, any> = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const authHeader = req.headers.get("Authorization") || "";
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    const bodyToken = typeof body.token === "string" ? body.token.trim() : "";

    const isServiceRole = Boolean(bearer && supabaseServiceKey && bearer === supabaseServiceKey);
    const expected = Deno.env.get("SIDEUP_SYNC_SECRET")?.trim() ?? "";
    const supplied = req.headers.get("X-SideUp-Sync") ?? "";
    const utf8 = new TextEncoder();
    const internal = body.trigger === "auto_confirmed" && /^[a-f0-9]{64}$/.test(expected) &&
      /^[a-f0-9]{64}$/.test(supplied) && timingSafeEqual(utf8.encode(expected), utf8.encode(supplied));
    const isAdmin = internal || isServiceRole || await verifyAdminToken(supabase, bodyToken || bearer);

    if (!isAdmin) {
      return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
    if (!orderId) {
      return new Response(JSON.stringify({ success: false, error: "orderId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const trigger =
      body.trigger === "retry" || body.trigger === "admin_manual" || body.trigger === "auto_confirmed"
        ? body.trigger
        : "admin_manual";

    if (body.betaOnly === true && readSideUpRuntimeEnv().baseUrl !== DEFAULT_SIDEUP_EG_BASE_URL) {
      return Response.json({ success: false, code: "beta_required" }, { status: 409, headers: corsHeaders });
    }
    const result = await syncOrderToSideUp(supabase, orderId, {
      trigger, ...(body.betaOnly === true ? { maxAttempts: 1 } : {}),
    });

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("sideup-sync error:", err?.message || "Unexpected error");
    return new Response(
      JSON.stringify({ success: false, error: err?.message || "SideUp sync error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
