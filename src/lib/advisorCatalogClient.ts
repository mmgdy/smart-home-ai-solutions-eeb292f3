import type { QueryClient } from '@tanstack/react-query';
import { publicCatalogQueryOptions } from '@/lib/catalogProducts';
import { advisorLookupMessage, isCatalogueFollowUp, parseAdvisorLookup, rankAdvisorLookup } from '@/lib/advisorCatalogLookup';

export interface AdvisorCatalogueReply {
  content: string;
  productSlugs: string[];
}

/** If the request is a product lookup, always finish with a grounded catalogue result,
 * including an explicit network error (not an invented "no matches" or generic sales pitch). */
export async function answerCatalogueQuestion(
  queryClient: QueryClient,
  text: string,
  isRTL: boolean,
  previousUserQuery?: string,
): Promise<AdvisorCatalogueReply | null> {
  const request = parseAdvisorLookup(text)
    ?? (previousUserQuery && isCatalogueFollowUp(text) ? parseAdvisorLookup(previousUserQuery) : null);
  if (!request) return null;
  try {
    const products = await queryClient.fetchQuery({ ...publicCatalogQueryOptions, staleTime: 25_000 });
    const result = rankAdvisorLookup(products, request);
    return {
      content: advisorLookupMessage(result.kind, isRTL),
      productSlugs: result.products.map(p => p.slug),
    };
  } catch {
    return {
      content: isRTL
        ? 'تعذر الاتصال بكتالوج المنتجات حالياً. حاول مرة أخرى للتحقق من السعر والتوفر.'
        : 'I couldn’t connect to the live product catalogue. Please try again to verify prices and availability.',
      productSlugs: [],
    };
  }
}
