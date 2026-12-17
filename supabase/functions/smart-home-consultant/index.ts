// Smart Home Sales Consultant ("مستشار المنزل الذكي") — AzkaSmart.
// 100% live Supabase catalog & bundles grounded, zero hard-coded prices, consultant-grade answers.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { corsHeadersFor } from "../_shared/cors.ts";
import { checkRate, getIp } from "../_shared/rate-limit.ts";
import { cleanString } from "../_shared/validate.ts";
import { chatComplete, getLastSuccessfulProvider } from "../_shared/ai.ts";
import {
  ADVISOR_MODEL_TAG,
  loadGroundedStoreData,
  searchAndGroupCatalog,
  isShowAllModelsRequest,
  detectCategoryIntents,
  matchLiveBundles,
  detectPolicyTopic,
  buildConsultantSystemPrompt,
  buildSmartGroundedResponse,
  validateAndRepairAIOutput,
  detectVagueIntent,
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

serve(async (req) => {
  const corsHeaders = {
    ...corsHeadersFor(req),
    "X-Advisor-Version": "2",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const ip = getIp(req);
  const rate = checkRate(ip, { windowMs: 60_000, maxRequests: 25 });
  if (!rate.ok) {
    return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again later." }), {
      status: 429,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)),
      },
    });
  }

  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const stream = body.stream !== false;

    let userQuery = "";
    let chatHistory: Array<{ role: "user" | "assistant"; content: string }> = [];

    if (Array.isArray(body.messages) && body.messages.length > 0) {
      chatHistory = body.messages
        .map((m: any) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: String(m.content ?? "").trim(),
        }))
        .filter((m: any) => m.content.length > 0);
      const lastUser = [...chatHistory].reverse().find((m) => m.role === "user");
      userQuery = lastUser?.content ?? "";
    }
    if (!userQuery && typeof body.message === "string" && body.message.trim()) {
      userQuery = body.message.trim();
      chatHistory = [{ role: "user", content: userQuery }];
    }

    const cleanedRaw = cleanString(userQuery, 2000);
    if (!cleanedRaw) {
      return new Response(JSON.stringify({ error: "message required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cleaned = sanitizeUserInput(cleanedRaw);

    // 1. Pure greeting check (never blocks product/category queries)
    const vagueGreeting = detectVagueIntent(cleaned);
    if (vagueGreeting && chatHistory.length <= 1) {
      if (!stream) {
        return new Response(JSON.stringify({ response: vagueGreeting, version: 2 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const encoder = new TextEncoder();
      return new Response(streamText(vagueGreeting, encoder), {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // 2. Query live Supabase products, categories, bundles & contact settings
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY")!,
    );

    const store = await loadGroundedStoreData(supabase);

    const hasArabic = /[\u0600-\u06FF]/.test(cleaned);
    const hasLatin = /[a-zA-Z]{3,}/.test(cleaned);
    const isArabic = hasArabic ? true : hasLatin ? false : true;

    const policyTopic = detectPolicyTopic(cleaned);
    const showAllRequested = isShowAllModelsRequest(cleaned);
    let effectiveSearchQuery = cleaned;
    let searchResult = searchAndGroupCatalog(cleaned, store.catalog, { showAll: showAllRequested });
    let matchedBundles = matchLiveBundles(cleaned, store.bundles);

    // Multi-turn context inheritance (e.g. follow-up "عايز كل الموديلات" or "طيب إيه اللي من غير هاب؟")
    if (
      !policyTopic &&
      searchResult.intents.length === 0 &&
      matchedBundles.length === 0 &&
      chatHistory.length > 1
    ) {
      const priorUsers = chatHistory
        .slice(0, -1)
        .filter((m) => m.role === "user")
        .map((m) => sanitizeUserInput(cleanString(m.content, 1000)))
        .reverse();

      const lastIntentMsg =
        priorUsers.find((u) => detectCategoryIntents(u).length > 0 || matchLiveBundles(u, store.bundles).length > 0) ||
        priorUsers[0];

      if (lastIntentMsg) {
        effectiveSearchQuery = `${lastIntentMsg} ${cleaned}`;
        searchResult = searchAndGroupCatalog(effectiveSearchQuery, store.catalog, {
          showAll: showAllRequested,
        });
        matchedBundles = matchLiveBundles(effectiveSearchQuery, store.bundles);
      }
    }

    // 3. Build strict live-grounded consultant system prompt
    const systemPrompt = buildConsultantSystemPrompt({
      isArabic,
      store,
      searchResult,
      matchedBundles,
      rawQuery: cleaned,
    });

    const sanitizedHistory = (chatHistory.length > 0
      ? chatHistory.slice(-6)
      : [{ role: "user" as const, content: cleaned }]
    ).map((m) => {
      const role: "user" | "assistant" = m.role === "assistant" ? "assistant" : "user";
      return {
        role,
        content:
          role === "user"
            ? sanitizeUserInput(cleanString(m.content, 2000))
            : cleanString(m.content, 4000),
      };
    });

    const lastUserIdx = sanitizedHistory.map((m) => m.role).lastIndexOf("user");
    if (lastUserIdx !== -1) {
      sanitizedHistory[lastUserIdx].content = cleaned;
    }

    const aiMessages = [
      { role: "system" as const, content: systemPrompt },
      ...sanitizedHistory,
    ];

    let aiRawText = "";
    let providerUsed = "live-catalog-consultant";
    try {
      aiRawText = await chatComplete(aiMessages, {
        maxTokens: 2400,
        temperature: 0.2,
        task: "fast_chat",
        timeoutMs: 11000,
      });
      providerUsed = getLastSuccessfulProvider();
    } catch (aiErr) {
      console.warn("smart-home-consultant: AI provider unavailable, using live grounded consultant:", aiErr);
      aiRawText = buildSmartGroundedResponse(effectiveSearchQuery, store, isArabic ? "ar" : "en", searchResult);
    }

    // 4. Post-Generation Live Verification & Repair Gate
    const { validText } = validateAndRepairAIOutput(aiRawText, store, {
      rawQuery: effectiveSearchQuery,
      searchResult,
      matchedBundles,
      isArabic,
    });

    if (!stream) {
      return new Response(
        JSON.stringify({ response: validText, provider: providerUsed, version: 2 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const encoder = new TextEncoder();
    return new Response(streamText(validText, encoder), {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("Consultant error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Consultation failed. Try again later." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
