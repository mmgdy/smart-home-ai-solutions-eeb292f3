import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { pollSideUp } from "../_shared/sideup-operations.ts";

Deno.serve(async (request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!key || request.headers.get("Authorization") !== `Bearer ${key}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await pollSideUp(createClient(Deno.env.get("SUPABASE_URL")!, key));
    return Response.json(result, { status: result.error ? 502 : 200 });
  } catch {
    return Response.json({ error: "SideUp poll failed" }, { status: 500 });
  }
});
