import { scrubSupplierNames } from "../../supabase/functions/_shared/catalog-grounding";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/integrations/supabase/config";
import {
  ADVISOR_MODEL_TAG,
  SITE_BASE_URL,
  enforceNoBrokenProductLinks,
  executeLiveConsultantTurn,
  formatConsultantMarkdown,
  type AdvisorChatMessage,
} from "@/lib/advisorGrounding";

export { ADVISOR_MODEL_TAG, SITE_BASE_URL };

/** Detect if an edge function returned a stale v1 or legacy fallback response */
export function isLegacyFallbackResponse(text: string): boolean {
  const t = text.trim();
  return (
    t.includes("here are our top matching products in Egypt:") ||
    t.includes("here are our top verified smart home devices available in Egypt") ||
    t.includes("إليك أفضل الأجهزة المتوافقة والمتاحة لدينا في مصر بضمان رسمي:") ||
    t.includes("إليك أفضل المنتجات المتوفرة لطلبك") ||
    t.includes("63,062") ||
    t.includes("63062") ||
    t.includes("مش متاح لديّ سعر أو رابط مستقل")
  );
}

/**
 * Ensures product links always keep the canonical full https://www.azkasmart.com/products/<slug> URL,
 * strips any broken "/products" or "/products/" slugless links, and enforces blank lines before headings.
 */
export function normalizeAssistantLinks(text: string): string {
  if (!text) return "";
  const upgraded = text
    .replace(/https?:\/\/azkasmart\.com(\/[^\s)\]]*)/gi, `${SITE_BASE_URL}$1`)
    .replace(/\]\(\/products\/([^)?#\s]+)\)/gi, `](${SITE_BASE_URL}/products/$1)`);
  return formatConsultantMarkdown(enforceNoBrokenProductLinks(scrubSupplierNames(upgraded)));
}

/** Extract unique /products/<slug> values from assistant markdown (full URLs or markdown links) */
export function extractProductSlugsFromMarkdown(content: string): string[] {
  if (!content) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  const regex = /(?:https?:\/\/(?:www\.)?azkasmart\.com)?\/products\/([a-z0-9\u0600-\u06FF_-]+)/gi;

  for (const match of content.matchAll(regex)) {
    const slug = match[1]?.trim().replace(/[.,;]+$/, "");
    if (slug && !seen.has(slug.toLowerCase())) {
      seen.add(slug.toLowerCase());
      out.push(slug);
    }
  }
  return out;
}

/**
 * Queries live Supabase products, categories, and bundles directly (zero hard-coded prices)
 * to produce a verified AzkaSmart consultant reply.
 */
export async function generateSmartClientAdvice(
  query: string,
  isRTL: boolean,
  messages?: AdvisorChatMessage[],
): Promise<string> {
  const res = await executeLiveConsultantTurn({
    supabaseUrl: SUPABASE_URL,
    supabaseKey: SUPABASE_PUBLISHABLE_KEY,
    message: query,
    messages,
    langHint: isRTL ? "ar" : "en",
  });
  return normalizeAssistantLinks(res.response);
}
