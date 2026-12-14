import { ADVISOR_MODEL_TAG, executeLiveConsultantTurn } from "../src/lib/advisorGrounding";

const DEFAULT_SUPABASE_URL = "https://djsibxhkfvwtjzvnjmhp.supabase.co";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_tfQAgq9bXUVRQnvZ1WjgWg_e7dF_T6W";

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey");
  res.setHeader("X-Advisor-Version", "2");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  try {
    let body: any = req.body;
    if (!body || typeof body === "string") {
      try {
        body = typeof body === "string" ? JSON.parse(body) : {};
      } catch {
        body = {};
      }
    }

    const stream = body.stream !== false;
    const env = (typeof process !== "undefined" && process.env ? process.env : {}) as Record<
      string,
      string | undefined
    >;

    const supabaseUrl =
      env.SUPABASE_URL || env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseKey =
      env.SUPABASE_SERVICE_ROLE_KEY ||
      env.SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      DEFAULT_SUPABASE_PUBLISHABLE_KEY;

    const result = await executeLiveConsultantTurn({
      supabaseUrl,
      supabaseKey,
      message: typeof body.message === "string" ? body.message : typeof body.query === "string" ? body.query : undefined,
      messages: Array.isArray(body.messages) ? body.messages : Array.isArray(body.history) ? body.history : undefined,
      langHint: body.language === "ar" ? "ar" : body.language === "en" ? "en" : undefined,
      env,
    });

    if (!result.response) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "message required" }));
      return;
    }

    if (!stream) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(result));
      return;
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");

    const id = `azka-${Date.now()}`;
    res.write(
      `data: ${JSON.stringify({
        id,
        object: "chat.completion.chunk",
        created: Math.floor(Date.now() / 1000),
        model: ADVISOR_MODEL_TAG,
        choices: [{ index: 0, delta: { role: "assistant" }, finish_reason: null }],
      })}\n\n`,
    );

    const text = result.response;
    const chunkSize = 64;
    for (let i = 0; i < text.length; i += chunkSize) {
      const chunk = text.slice(i, i + chunkSize);
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`);
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err: any) {
    console.error("api/smart-home-consultant error:", err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: err?.message || "Consultation failed" }));
  }
}
