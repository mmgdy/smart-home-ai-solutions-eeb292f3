// Site assistant — bilingual AI search & smart-home shopping consultant for AzkaSmart.
// 100% live Supabase catalog & bundles grounded, zero hard-coded prices.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { corsHeadersFor } from "../_shared/cors.ts";
import { checkRate, getIp } from "../_shared/rate-limit.ts";
import { cleanString } from "../_shared/validate.ts";
import { chatComplete, type ChatMessage } from "../_shared/ai.ts";
import {
  ADVISOR_MODEL_TAG,
  loadGroundedStoreData,
  searchAndGroupCatalog,
  matchLiveBundles,
  buildConsultantSystemPrompt,
  buildSmartGroundedResponse,
  validateAndRepairAIOutput,
  sanitizeUserInput,
} from "../_shared/catalog-grounding.ts";

function streamText(text: string, encoder: TextEncoder): ReadableStream {
  return new ReadableStream({
    start(controller) {
      const chunkSize = 48;
      let i = 0;
      const id = crypto.randomUUID();
      const send = () => {
        if (i >= text.length) {
          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
          return;
        }
        const chunk = text.slice(i, i + chunkSize);
        i += chunkSize;
        const payload = JSON.stringify({ choices: [{ delta: { content: chunk } }] });
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        setTimeout(send, 6);
      };
      controller.enqueue(
        encoder.encode(
          `data: {"id":"${id}","object":"chat.completion.chunk","created":${Math.floor(Date.now() / 1000)},"model":"${ADVISOR_MODEL_TAG}","choices":[{"index":0,"delta":{"role":"assistant"},"finish_reason":null}]}\n\n`,
        ),
      );
      setTimeout(send, 8);
    },
  });
}

Deno.serve(async (req) => {
  const corsHeaders = {
    ...corsHeadersFor(req),
    "X-Advisor-Version": "2",
  };
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const ip = getIp(req);
  const rate = checkRate(ip, { windowMs: 60_000, maxRequests: 25 });
  if (!rate.ok) {
    return new Response(JSON.stringify({ error: "Too many requests" }), {
      status: 429,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)),
      },
    });
  }

  try {
    const { query, language = "en", history = [] } = await req.json();
    const cleanQueryRaw = cleanString(query, 1000);
    if (!cleanQueryRaw) {
      return new Response(JSON.stringify({ error: "query is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cleanQuery = sanitizeUserInput(cleanQueryRaw);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY")!,
    );

    const store = await loadGroundedStoreData(supabase);

    const hasArabic = /[\u0600-\u06FF]/.test(cleanQuery);
    const hasLatin = /[a-zA-Z]{3,}/.test(cleanQuery);
    const isArabicQuery = hasArabic ? true : hasLatin ? false : language === "ar";

    const searchResult = searchAndGroupCatalog(cleanQuery, store.catalog);
    const matchedBundles = matchLiveBundles(cleanQuery, store.bundles);

    const systemPrompt = buildConsultantSystemPrompt({
      isArabic: isArabicQuery,
      store,
      searchResult,
      matchedBundles,
      rawQuery: cleanQuery,
    });

    const msgs: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...(Array.isArray(history) ? history.slice(-4) : []).map((m: any) => ({
        role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
        content:
          m.role === "assistant"
            ? cleanString(String(m.content ?? ""), 4000)
            : sanitizeUserInput(cleanString(String(m.content ?? ""), 1000)),
      })),
      { role: "user", content: cleanQuery },
    ];

    let fullText: string;
    try {
      fullText = await chatComplete(msgs, {
        maxTokens: 2200,
        temperature: 0.2,
        task: "fast_chat",
        timeoutMs: 11000,
      });
    } catch (aiErr) {
      console.warn("site-assistant AI provider unavailable, using live grounded consultant:", aiErr);
      fullText = buildSmartGroundedResponse(cleanQuery, store, isArabicQuery ? "ar" : "en", searchResult);
    }

    const { validText } = validateAndRepairAIOutput(fullText, store, {
      rawQuery: cleanQuery,
      searchResult,
      matchedBundles,
      isArabic: isArabicQuery,
    });

    const encoder = new TextEncoder();
    return new Response(streamText(validText, encoder), {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (e) {
    console.error("site-assistant error:", e);
    return new Response(
      JSON.stringify({ error: "Service temporarily unavailable. Try again later." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
