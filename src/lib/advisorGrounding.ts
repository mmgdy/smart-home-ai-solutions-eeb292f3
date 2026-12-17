import { createClient } from "@supabase/supabase-js";
import {
  ADVISOR_MODEL_TAG,
  SITE_BASE_URL,
  loadGroundedStoreData,
  searchAndGroupCatalog,
  isShowAllModelsRequest,
  detectCategoryIntents,
  matchLiveBundles,
  detectPolicyTopic,
  buildConsultantSystemPrompt,
  buildSmartGroundedResponse,
  validateAndRepairAIOutput,
  enforceNoBrokenProductLinks,
  formatConsultantMarkdown,
  detectVagueIntent,
  sanitizeUserInput,
  type GroundedStoreData,
} from "../../supabase/functions/_shared/catalog-grounding";

export {
  ADVISOR_MODEL_TAG,
  SITE_BASE_URL,
  loadGroundedStoreData,
  searchAndGroupCatalog,
  isShowAllModelsRequest,
  detectCategoryIntents,
  matchLiveBundles,
  detectPolicyTopic,
  buildConsultantSystemPrompt,
  buildSmartGroundedResponse,
  validateAndRepairAIOutput,
  enforceNoBrokenProductLinks,
  formatConsultantMarkdown,
  detectVagueIntent,
  sanitizeUserInput,
  type GroundedStoreData,
};

export interface AdvisorChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AdvisorTurnOptions {
  supabaseUrl: string;
  supabaseKey: string;
  messages?: AdvisorChatMessage[];
  message?: string;
  langHint?: "ar" | "en";
  env?: Record<string, string | undefined>;
  enableExternalLLM?: boolean;
}

export interface AdvisorTurnResult {
  response: string;
  provider: string;
  version: 2;
}

// Short 25-second in-memory cache so rapid multi-turn chats remain snappy while always reflecting live DB state
let storeCache: { key: string; data: GroundedStoreData; expiresAt: number } | null = null;

async function getLiveStoreData(supabaseUrl: string, supabaseKey: string): Promise<GroundedStoreData> {
  const cacheKey = `${supabaseUrl}`;
  if (storeCache && storeCache.key === cacheKey && storeCache.expiresAt > Date.now() && storeCache.data.catalog.length > 0) {
    return storeCache.data;
  }
  const client = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const data = await loadGroundedStoreData(client);
  storeCache = { key: cacheKey, data, expiresAt: Date.now() + 25_000 };
  return data;
}

interface ProviderKeys {
  omnirouteBaseUrl: string;
  omnirouteApiKey: string;
  omnirouteModel: string;
  groqApiKey: string;
  groqModel: string;
  geminiApiKey: string;
  geminiModel: string;
  openrouterApiKey: string;
  openrouterModel: string;
}

async function loadProviderKeys(
  supabaseUrl: string,
  supabaseKey: string,
  env: Record<string, string | undefined> = {},
): Promise<ProviderKeys> {
  const dbMap: Record<string, string> = {};
  try {
    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await client.from("site_info").select("key, value").eq("section", "ai");
    if (Array.isArray(data)) {
      for (const row of data) {
        if (row?.key && typeof row.value === "string") {
          dbMap[row.key] = row.value.trim();
        }
      }
    }
  } catch {
    // Ignore if anon RLS blocks section='ai'
  }

  return {
    omnirouteBaseUrl: (env.OMNIROUTE_BASE_URL || dbMap.omniroute_base_url || "").trim(),
    omnirouteApiKey: (env.OMNIROUTE_API_KEY || dbMap.omniroute_api_key || "").trim(),
    omnirouteModel: (env.OMNIROUTE_MODEL || dbMap.omniroute_model || "auto/best-free").trim(),
    groqApiKey: (env.GROQ_API_KEY || dbMap.groq_api_key || "").trim(),
    groqModel: (dbMap.groq_model || "llama-3.3-70b-versatile").trim(),
    geminiApiKey: (env.GEMINI_API_KEY || dbMap.gemini_api_key || "").trim(),
    geminiModel: (dbMap.gemini_model || "gemini-2.0-flash").trim(),
    openrouterApiKey: (env.OPENROUTER_API_KEY || dbMap.openrouter_api_key || "").trim(),
    openrouterModel: (dbMap.openrouter_model || "google/gemini-2.0-flash-exp:free").trim(),
  };
}

async function postChatCompletion(
  url: string,
  body: Record<string, unknown>,
  headers: Record<string, string>,
  timeoutMs: number,
): Promise<string | null> {
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) return null;
    const json: any = await resp.json();
    const content = json?.choices?.[0]?.message?.content ?? json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof content !== "string" || !content.trim()) return null;
    const trimmed = content.trim();
    const lower = trimmed.toLowerCase();
    if (
      lower.includes("doesn't have enough credits") ||
      lower.includes("top up") ||
      lower.includes("complete a quest") ||
      lower.includes("pollinations.ai") ||
      lower.includes("insufficient balance") ||
      lower.includes("rate limit exceeded")
    ) {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

async function callConfiguredLLM(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  keys: ProviderKeys,
): Promise<{ text: string; provider: string } | null> {
  if (keys.omnirouteBaseUrl) {
    const base = keys.omnirouteBaseUrl.replace(/\/+$/, "");
    const endpoint = base.endsWith("/chat/completions")
      ? base
      : base.endsWith("/v1")
      ? `${base}/chat/completions`
      : `${base}/v1/chat/completions`;
    const headers: Record<string, string> = {};
    if (keys.omnirouteApiKey) headers.Authorization = `Bearer ${keys.omnirouteApiKey}`;
    const out = await postChatCompletion(
      endpoint,
      { model: keys.omnirouteModel, messages, max_tokens: 2400, temperature: 0.2, stream: false },
      headers,
      8000,
    );
    if (out) return { text: out, provider: "omniroute" };
  }

  if (keys.groqApiKey) {
    const out = await postChatCompletion(
      "https://api.groq.com/openai/v1/chat/completions",
      { model: keys.groqModel, messages, max_tokens: 2400, temperature: 0.2, stream: false },
      { Authorization: `Bearer ${keys.groqApiKey}` },
      8000,
    );
    if (out) return { text: out, provider: `groq:${keys.groqModel}` };
  }

  if (keys.geminiApiKey) {
    const out = await postChatCompletion(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      { model: keys.geminiModel, messages, max_tokens: 2400, temperature: 0.2, stream: false },
      { Authorization: `Bearer ${keys.geminiApiKey}` },
      9000,
    );
    if (out) return { text: out, provider: `gemini:${keys.geminiModel}` };
  }

  if (keys.openrouterApiKey) {
    const out = await postChatCompletion(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: keys.openrouterModel,
        messages,
        max_tokens: 2400,
        temperature: 0.2,
        stream: false,
      },
      {
        Authorization: `Bearer ${keys.openrouterApiKey}`,
        "HTTP-Referer": SITE_BASE_URL,
        "X-Title": "AzkaSmart",
      },
      9000,
    );
    if (out) return { text: out, provider: `openrouter:${keys.openrouterModel}` };
  }

  return null;
}

/**
 * Executes a complete 100% live-Supabase-grounded consultant turn.
 * Works identically in Node/Vercel Serverless, Vite Dev Server, and Browser fallback.
 */
export async function executeLiveConsultantTurn(opts: AdvisorTurnOptions): Promise<AdvisorTurnResult> {
  let chatHistory: AdvisorChatMessage[] = [];
  let userQuery = "";

  if (Array.isArray(opts.messages) && opts.messages.length > 0) {
    chatHistory = opts.messages
      .map((m) => ({
        role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: String(m.content ?? "").trim(),
      }))
      .filter((m) => m.content.length > 0);
    const lastUser = [...chatHistory].reverse().find((m) => m.role === "user");
    userQuery = lastUser?.content ?? "";
  }
  if (!userQuery && typeof opts.message === "string" && opts.message.trim()) {
    userQuery = opts.message.trim();
    chatHistory = [{ role: "user", content: userQuery }];
  }

  const cleaned = sanitizeUserInput(userQuery.slice(0, 2000));
  if (!cleaned) {
    return { response: "", provider: "live-catalog-consultant", version: 2 };
  }

  const vagueGreeting = detectVagueIntent(cleaned);
  if (vagueGreeting && chatHistory.length <= 1) {
    return { response: vagueGreeting, provider: "live-catalog-consultant", version: 2 };
  }

  const store = await getLiveStoreData(opts.supabaseUrl, opts.supabaseKey);

  const hasArabic = /[\u0600-\u06FF]/.test(cleaned);
  const hasLatin = /[a-zA-Z]{3,}/.test(cleaned);
  const isArabic = hasArabic ? true : hasLatin ? false : opts.langHint === "ar";

  const policyTopic = detectPolicyTopic(cleaned);
  const showAllRequested = isShowAllModelsRequest(cleaned);
  let effectiveSearchQuery = cleaned;
  let searchResult = searchAndGroupCatalog(cleaned, store.catalog, { showAll: showAllRequested });
  let matchedBundles = matchLiveBundles(cleaned, store.bundles);

  // Multi-turn context inheritance when follow-up doesn't repeat the category keyword (e.g. "عايز كل الموديلات")
  if (
    !policyTopic &&
    searchResult.intents.length === 0 &&
    matchedBundles.length === 0 &&
    chatHistory.length > 1
  ) {
    const priorUsers = chatHistory
      .slice(0, -1)
      .filter((m) => m.role === "user")
      .map((m) => sanitizeUserInput(m.content.slice(0, 1000)))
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

  let rawText = "";
  let provider = "live-catalog-consultant";

  if (opts.enableExternalLLM !== false) {
    const keys = await loadProviderKeys(opts.supabaseUrl, opts.supabaseKey, opts.env);
    const hasConfiguredProvider = Boolean(
      keys.omnirouteBaseUrl || keys.groqApiKey || keys.geminiApiKey || keys.openrouterApiKey,
    );

    if (hasConfiguredProvider) {
      const systemPrompt = buildConsultantSystemPrompt({
        isArabic,
        store,
        searchResult,
        matchedBundles,
        rawQuery: cleaned,
      });

      const llmMessages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
        { role: "system", content: systemPrompt },
        ...chatHistory.slice(-6).map((m) => ({
          role: m.role,
          content: m.role === "user" ? sanitizeUserInput(m.content.slice(0, 2000)) : m.content.slice(0, 4000),
        })),
      ];

      const llmRes = await callConfiguredLLM(llmMessages, keys);
      if (llmRes) {
        rawText = llmRes.text;
        provider = llmRes.provider;
      }
    }
  }

  if (!rawText) {
    rawText = buildSmartGroundedResponse(effectiveSearchQuery, store, isArabic ? "ar" : "en", searchResult);
  }

  const { validText } = validateAndRepairAIOutput(rawText, store, {
    rawQuery: effectiveSearchQuery,
    searchResult,
    matchedBundles,
    isArabic,
  });

  return {
    response: validText,
    provider,
    version: 2,
  };
}
