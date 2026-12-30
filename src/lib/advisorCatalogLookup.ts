// Product questions must be answered directly using the catalogue, not improvised by an LLM.
import { buildCatalogIndex, catalogQueryTerms, matchCatalog, normalizeSearchText, type SearchableProduct, type CatalogFilters } from './catalogSearch.ts';
import { detectCategoryIntents, detectPolicyTopic, extractPriceFilter, detectVagueIntent, normalizeArabicText } from '../../supabase/functions/_shared/catalog-grounding.ts';

const PRODUCT_TERMS = new Set([
  'sonoff','aqara','ezviz','hikvision','tuya','matter','zigbee','wifi','camera','lock','switch','relay',
  'dimmer','plug','curtain','shutter','sensor','hub','bulb','intercom','doorbell','thermostat','ac',
  'remote','meter','panel','speaker','router','fingerprint','nspanel','alexa','echo','homepod','rfid',
  'dongle','breaker','monitor','adapter','module','light','accessories','valve','ihost','nspanel',
]);
const QUESTION_WORDS = new Set([
  'i','me','my','we','you','your','do','does','did','have','has','is','are','can','could','would','please',
  'want','need','looking','look','find','search','show','list','recommend','recommendation','suggest','suggestions',
  'buy','purchase','get','sell','selling','any','some','good','best','cheapest','cheap','available','availability',
  'stock','price','prices','cost','much','how','what','whats','s','which','where','product','products','device','devices',
  'model','models','option','options','system','systems','egp','le','egypt','egyptian','pounds','in','for','the','a','an','of','to',
  'هل','عندكم','عندكو','عندك','فيه','في','موجود','موجوده','متوفر','متوفره','متاح','متاحه','عايز','عاوز','اريد','محتاج','محتاجه',
  'ممكن','لو','سمحت','وريني','اعرض','هات','ابحث','عن','دور','رشحلي','رشح','انسب','افضل','احسن','ارخص',
  'سعر','اسعار','السعر','بكام','كام','بكم','وبكام','بسعر','سعره','سعرها','تكلفه','ثمن','ايه','اي','ما','كم','منتج','المنتج','منتجات',
  'كل','جميع','الانواع','الجديد','يا','جهاز','اجهزه','موديل','موديلات','انواع','نوع','شراء','اشتري','ابيع','بتبيعوا','جنيه','مصري','مصر','للمنزل','للبيت','البيت',
]);

export interface AdvisorLookupRequest { query: string; filters: CatalogFilters; }
export interface AdvisorLookupResult<T extends SearchableProduct> {
  kind: 'exact' | 'closest' | 'budget' | 'none';
  products: T[];
}

/** Keep policy, installation/compatibility education and whole-home design on the existing advisor path. */
export function parseAdvisorLookup(raw: string): AdvisorLookupRequest | null {
  if (!raw.trim() || detectVagueIntent(raw) || detectPolicyTopic(raw)) return null;
  const normalized = normalizeArabicText(raw.toLowerCase()).replace(/[,٬](?=\d)/g, '');
  if (/\b(?:bundle|bundles|package|packages|bedroom|bedrooms|entire home|whole home|floor plan)\b|باقه|باقات|شقه.*غرف|غرف.*شقه|فيلا كامله/.test(normalized)) return null;

  const buying = /\b(?:price|prices|available|availability|stock|buy|purchase|sell|show|list|recommend|find|looking for|under|below|budget|how much|do you have|where can i)\b|سعر|اسعار|بكام|بكم|عندكم|متوفر|متاح|موجود|وريني|اعرض|رشح|اشتري|اقل من|تحت|ميزانيه/.test(normalized);
  if (!buying && /\b(?:how (?:do|can|to)|what is|why|difference|compatible|compatibility|work with|install|setup|configure|connect|wire)\b|ازاي|كيف|ما الفرق|الفرق بين|يعني ايه|توصيل|تشغيل|متوافق|تركيب/.test(normalized)) return null;

  const filters: CatalogFilters = { ...extractPriceFilter(raw) };
  const amount = (digits: string, scale?: string) => Number(digits) * (scale ? 1000 : 1);
  const numericRange = normalized.match(/(?:between|from|من)\s*(\d+(?:\.\d+)?)\s*(k|الاف|الف)?\s*(?:and|to|ل|الي|-)\s*(\d+(?:\.\d+)?)\s*(k|الاف|الف)?/i);
  const upper = normalized.match(/(?:under|below|less\s+than|max(?:imum)?|up\s+to|within|budget(?:\s+of)?|around|اقل\s+من|تحت|بحد\s+اقصي|لا\s+يتعدي|في\s+حدود|بميزانيه|ميزانيه|حوالي)\s*(?:egp\s*)?(\d+(?:\.\d+)?)\s*(k|الاف|الف)?/i);
  const lower = normalized.match(/(?:over|above|more\s+than|at\s+least|اكثر\s+من|اكتر\s+من|فوق|اعلي\s+من)\s*(?:egp\s*)?(\d+(?:\.\d+)?)\s*(k|الاف|الف)?/i);
  if (numericRange) {
    filters.minPrice = amount(numericRange[1], numericRange[2]);
    filters.maxPrice = amount(numericRange[3], numericRange[4]);
  } else {
    if (upper) filters.maxPrice = amount(upper[1], upper[2]);
    if (lower) filters.minPrice = amount(lower[1], lower[2]);
  }
  // Remove price expressions before model matching; the numeric bounds are applied separately.
  let withoutPrice = normalized;
  for (const expression of [numericRange, upper, lower]) {
    if (expression) withoutPrice = withoutPrice.replace(expression[0], ' ');
  }
  withoutPrice = withoutPrice.replace(/\d+\s*(?:egp|le|جنيه|ج\.م)\s*(?:or less|او اقل|max|maximum)?/gi, ' ');
  const words = normalizeSearchText(withoutPrice).split(' ').filter(w => w && !QUESTION_WORDS.has(w));
  const query = words.join(' ');
  if (!query) return null;

  const terms = catalogQueryTerms(query);
  const hasModel = terms.some(term => /[a-z]/.test(term) && /\d/.test(term));
  const hasCategory = terms.some(term => PRODUCT_TERMS.has(term)) || detectCategoryIntents(raw).length > 0;
  // Direct model/category names and explicit shopping intent, including unknown models.
  if (!buying && !hasModel && !hasCategory && !(terms.length <= 2 && normalized.trim().split(/\s+/).length <= 2)) return null;
  // Open-ended automation goals should still use the consultant.
  if (!buying && !hasModel && /\b(?:make|automate|control|save|design|secure|plan)\b|اعمل|اتحكم|اوفر|صمم|احمي/.test(normalized)) return null;
  return { query, filters };
}

export function isCatalogueFollowUp(text: string): boolean {
  return /^(?:and\s+)?(?:how\s+much|price|prices|stock|available|availability|in\s+stock|how\s+much\s+is\s+it|what(?:'s| is)\s+the\s+price|بكام|وبكام|كام|سعره|سعرها|السعر|متاح|متوفر|موجود|فيه\s+مخزون)(?:[؟?!.,\s]*)$/i.test(normalizeArabicText(text.trim()));
}

export function rankAdvisorLookup<T extends SearchableProduct>(
  products: readonly T[], request: AdvisorLookupRequest,
): AdvisorLookupResult<T> {
  const index = buildCatalogIndex(products);
  const filtered = matchCatalog(index, request.query, request.filters);
  const exact = filtered.matches.filter(hit => hit.exact);
  if (exact.length) return { kind: 'exact', products: exact.slice(0, 5).map(hit => hit.product) };

  const budgeted = request.filters.minPrice !== undefined || request.filters.maxPrice !== undefined;
  if (budgeted) {
    const all = matchCatalog(index, request.query);
    const outside = all.matches.filter(hit => hit.exact);
    if (outside.length) {
      const gap = (p: T) => Math.max(0, (request.filters.minPrice ?? 0) - p.price, p.price - (request.filters.maxPrice ?? Infinity));
      return { kind: 'budget', products: outside.sort((a,b) => gap(a.product) - gap(b.product) || b.score - a.score).slice(0, 5).map(hit => hit.product) };
    }
  }

  const alternatives = [...filtered.matches, ...filtered.closest];
  return alternatives.length
    ? { kind: 'closest', products: alternatives.slice(0, 5).map(hit => hit.product) }
    : { kind: 'none', products: [] };
}

export function advisorLookupMessage(kind: AdvisorLookupResult<SearchableProduct>['kind'], isRTL: boolean): string {
  switch (kind) {
    case 'exact': return isRTL
      ? 'دي المنتجات المطابقة من كتالوج أزكا سمارت. الأسعار والتوفر في البطاقات أدناه.'
      : 'Here are matching products from the AzkaSmart catalogue, with current prices and availability in the cards below.';
    case 'closest': return isRTL
      ? 'ملقتش تطابق دقيق لطلبك. دي أقرب المنتجات المتاحة في الكتالوج؛ راجع الموديل والمواصفات قبل الاختيار.'
      : 'I couldn’t find an exact match. These are the closest catalogue products; please check the model and specifications before choosing.';
    case 'budget': return isRTL
      ? 'ملقتش منتجات مطابقة في نطاق السعر المحدد. دي أقرب الاختيارات خارج الميزانية.'
      : 'No matching products are within your price range. These are the closest options outside your budget.';
    case 'none': return isRTL
      ? 'ملقتش منتج مطابق أو بديل قريب في كتالوج أزكا سمارت. جرّب اسم الماركة أو رقم الموديل أو نوع المنتج.'
      : 'I couldn’t find a matching product or a relevant alternative in the AzkaSmart catalogue. Try a brand, model number or product type.';
  }
}
