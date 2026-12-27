import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { checkRate, getIp } from "../_shared/rate-limit.ts";
import { processSideUpWebhookRequest } from "../_shared/sideup.ts";

Deno.serve(async (req: Request) => {
  const ip = getIp(req);
  const rate = checkRate(ip, { windowMs: 60_000, maxRequests: 180 });
  if (!rate.ok) {
    return new Response(JSON.stringify({ error: "Too many requests" }), {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)),
      },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    return await processSideUpWebhookRequest(req, supabase);
  } catch (err: any) {
    console.error("sideup-webhook error:", err?.message || "Unexpected error");
    return new Response(JSON.stringify({ error: "Webhook processing error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
