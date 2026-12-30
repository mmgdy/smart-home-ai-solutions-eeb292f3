// Dependency-free bilingual search index shared by the hero, shop and advisor.
export interface SearchableProduct {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  brand?: string | null;
  protocol?: string | null;
  description?: string | null;
  description_ar?: string | null;
  category_id?: string | null;
  category?: { id?: string; name?: string | null; slug?: string | null } | null;
  price: number;
  stock: number;
}

export interface CatalogFilters {
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
}

export function normalizeSearchText(value: string | null | undefined): string {
  return String(value ?? '')
    .normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0))
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

// Canonical terms, not fabricated products. Transliteration and Egyptian Arabic included.
const ALIASES: Record<string, string[]> = {
  sonoff: ['سونوف', 'سون اوف', 'سون اوفف', 'son off'],
  minir4m: ['ميني ار 4 ام', 'ميني ار فور ام', 'ميني ار 4 م', 'mini r 4 m'],
  minir4: ['ميني ار 4', 'ميني ار فور', 'mini r 4'],
  zbminil2: ['زي بي ميني ال 2', 'زد بي ميني ال 2', 'zb mini l 2'],
  dualr3: ['ديول ار 3', 'دوال ار 3', 'ديول ار ثري', 'dual r 3'],
  nspanel: ['ان اس بانل', 'ان اس بانيل', 'ns panel'],
  ihost: ['اي هوست', 'اى هوست', 'i host'],
  t5: ['تي 5', 'تي فايف'],
  r5: ['ار 5', 'ار فايف'],
  aqara: ['اكارا', 'اقارا', 'عقارا', 'اكاره'],
  ezviz: ['ايزفيز', 'ايزفز', 'ايز فيز', 'ez viz'],
  hikvision: ['هيكفيجن', 'هيك فيجن', 'هيكفيزيون', 'hik vision'],
  tuya: ['تويا'],
  ewelink: ['اي ويلينك', 'ايويلينك', 'ewe link'],
  matter: ['ماتر', 'ماتير'],
  zigbee: ['زيجبي', 'زيج بي', 'زجبي', 'zig bee'],
  wifi: ['واي فاي', 'واى فاى', 'wi fi'],
  camera: ['كاميرا', 'كاميرات', 'كامره', 'مراقبه', 'cameras', 'cctv', 'surveillance'],
  lock: ['قفل', 'اقفال', 'كالون', 'كوالين', 'كيلون', 'locks', 'deadbolt'],
  fingerprint: ['بصمه', 'بصمات', 'finger print', 'biometric'],
  switch: ['مفتاح', 'مفاتيح', 'سويتش', 'سويتشات', 'switches'],
  relay: ['ريلاي', 'relays'],
  dimmer: ['ديمر', 'dimmers', 'dimming'],
  plug: ['فيشه', 'فيش', 'بريزه', 'برايز', 'plugs', 'socket', 'sockets'],
  curtain: ['ستاره', 'ستائر', 'ستاير', 'ستاره ذكيه', 'curtains', 'drapes'],
  shutter: ['شيش', 'شتر', 'شاتر', 'shutters', 'blind', 'blinds'],
  sensor: ['حساس', 'حساسات', 'سينسور', 'مستشعر', 'مستشعرات', 'sensors'],
  motion: ['حركه', 'movement'],
  presence: ['وجود', 'اشغال', 'occupancy'],
  door: ['باب', 'ابواب', 'doors'],
  window: ['شباك', 'شبابيك', 'نافذه', 'نوافذ', 'windows'],
  leak: ['تسريب', 'leakage'],
  smoke: ['دخان'],
  temperature: ['حراره', 'درجه حراره', 'temp'],
  humidity: ['رطوبه'],
  hub: ['هاب', 'هبات', 'بريدج', 'جيتواي', 'بوابه', 'hubs', 'bridge', 'gateway'],
  bulb: ['لمبه', 'لمبات', 'bulbs'],
  light: ['نور', 'اضاءه', 'اناره', 'lights', 'lighting'],
  intercom: ['انتركم', 'انتركوم', 'انتر كوم'],
  doorbell: ['جرس باب', 'جرس', 'door bell', 'doorbells'],
  thermostat: ['ثرموستات', 'ثيرموستات', 'thermostats'],
  ac: ['تكييف', 'مكيف', 'air conditioner', 'air conditioning'],
  remote: ['ريموت', 'remote control', 'ريموت كنترول'],
  meter: ['عداد', 'meters'],
  power: ['طاقه', 'كهرباء', 'energy'],
  speaker: ['سماعه', 'سماعات', 'speakers'],
  router: ['راوتر', 'routers'],
  panel: ['بانل', 'شاشه تحكم', 'control panel', 'panels'],
  outdoor: ['خارجي', 'خارجيه', 'خارجيه'],
  indoor: ['داخلي', 'داخليه'],
  'no-neutral': ['بدون نيوترال', 'بدون محايد', 'no neutral', 'without neutral', 'without a neutral'],
  gang: ['خط', 'خطوط', 'جانج', 'gangs'],
  neutral: ['نيوترال', 'محايد'],
  valve: ['محبس', 'محابس', 'صمام', 'صمامات', 'valves'],
  smart: ['ذكي', 'ذكيه', 'سمارت'],
};

const aliasPairs = Object.entries(ALIASES)
  .flatMap(([canonical, aliases]) => aliases.map(alias => [normalizeSearchText(alias), canonical] as const))
  .sort((a, b) => b[0].length - a[0].length);

function canonicalWords(value: string | null | undefined): string[] {
  let normalized = normalizeSearchText(value);
  // Strip the Arabic definite article only where there is a known synonym.
  normalized = normalized.split(' ').map(word => {
    if (/^(?:ال|وال|بال|لل)/.test(word)) {
      const stripped = word.replace(/^(?:وال|بال|لل|ال)/, '');
      if (aliasPairs.some(([alias]) => alias === stripped)) return stripped;
    }
    return word;
  }).join(' ');
  let padded = ' ' + normalized + ' ';
  for (const [alias, canonical] of aliasPairs) {
    const needle = ' ' + alias + ' ';
    if (padded.includes(needle)) padded = padded.split(needle).join(' ' + canonical + ' ');
  }
  return padded.trim().split(/\s+/).filter(Boolean);
}

const PRIMARY_ONLY = new Set(['sonoff','aqara','ezviz','hikvision','tuya','ewelink','matter','zigbee','wifi','camera','lock','switch','relay','dimmer','plug','curtain','shutter','sensor','hub','bulb','light','intercom','doorbell','thermostat','speaker','router','panel','valve']);

const IGNORE = new Set(['smart', 'home', 'and', 'for', 'the', 'with', 'of', 'a', 'an', 'in', 'to', 'و', 'في', 'من', 'مع', 'عن', 'للبيت', 'البيت', 'المنزل']);
export function catalogQueryTerms(value: string): string[] {
  const words = canonicalWords(value).filter(w => !IGNORE.has(w));
  const result: string[] = [];
  // Model separators often vary: MINI R4M, MINI-R4-M and MINIR4M.
  for (let i = 0; i < words.length; i++) {
    const w = words[i], next = words[i + 1];
    if (next && /^[a-z]{1,8}$/.test(w) && /^[a-z]*\d[a-z0-9]*$/.test(next)
      && /^(mini|zbmini|snzb|cam|dual|pow|thr|zb|tx|ds|ns|t|s|tapo|shelly)$/.test(w)) {
      const suffix = words[i + 2];
      const appendSuffix = /^[a-z]+\d+$/.test(next) && /^[a-z]$/.test(suffix ?? '');
      result.push(w + next + (appendSuffix ? suffix : ''));
      i += appendSuffix ? 2 : 1;
    } else if (next && /^[a-z]+\d+$/.test(w) && /^[a-z]$/.test(next)) {
      result.push(w + next);
      i++;
    } else if (w.length > 1 || /^\d$/.test(w)) {
      result.push(w);
    }
  }
  return [...new Set(result.length ? result : canonicalWords(value).filter(w => w.length > 1))];
}

function isModel(word: string): boolean {
  return /[a-z]/i.test(word) && /\d/.test(word);
}

function modelWords(words: readonly string[]): string[] {
  const result = new Set(words);
  for (let i = 0; i < words.length; i++) {
    for (let count = 2; count <= 3 && i + count <= words.length; count++) {
      const part = words.slice(i, i + count);
      if (part.every(w => /^[a-z0-9]+$/.test(w)) && part.some(isModel)) {
        const compact = part.join('');
        if (compact.length <= 20) result.add(compact);
      }
    }
  }
  return [...result];
}

// Bounded Damerau-Levenshtein (adjacent transposition plus insertion/deletion/substitution).
function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prevPrev: number[] = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], prevPrev[j - 2] + 1);
      }
    }
    if (Math.min(...row) > limit) return limit + 1;
    prevPrev = prev;
    prev = row;
  }
  return prev[b.length];
}

export interface CatalogIndexRow<T extends SearchableProduct> {
  product: T;
  title: string;
  titleWords: Set<string>;
  primaryWords: Set<string>;
  descriptionWords: Set<string>;
}

export function buildCatalogIndex<T extends SearchableProduct>(products: readonly T[]): CatalogIndexRow<T>[] {
  return products.map(product => {
    const title = canonicalWords(product.name).join(' ');
    const titleWords = new Set(modelWords(canonicalWords(`${product.name} ${product.slug.replace(/-\d{3,}$/, '')} ${product.sku ?? ''}`)));
    const primaryWords = new Set([...titleWords, ...canonicalWords(`${product.brand ?? ''} ${product.protocol ?? ''} ${product.category?.name ?? ''} ${product.category?.slug ?? ''}`)]);
    const descriptionWords = new Set(canonicalWords(
      `${product.description ?? ''} ${product.description_ar ?? ''}`.replace(/<[^>]*>/g, ' ').slice(0, 8000)
    ));
    return { product, title, titleWords, primaryWords, descriptionWords };
  });
}

export interface CatalogMatch<T extends SearchableProduct> { product: T; score: number; exact: boolean; }
export interface CatalogSearchResult<T extends SearchableProduct> {
  matches: CatalogMatch<T>[];
  closest: CatalogMatch<T>[];
}

export function matchCatalog<T extends SearchableProduct>(
  index: readonly CatalogIndexRow<T>[],
  query: string,
  filters: CatalogFilters = {},
): CatalogSearchResult<T> {
  const terms = catalogQueryTerms(query.slice(0, 200)).slice(0, 12);
  const matches: CatalogMatch<T>[] = [];
  const closest: CatalogMatch<T>[] = [];
  for (const entry of index) {
    const { product, title, titleWords, primaryWords, descriptionWords } = entry;
    if (filters.category && product.category_id !== filters.category && product.category?.slug !== filters.category) continue;
    if (filters.brand && normalizeSearchText(product.brand) !== normalizeSearchText(filters.brand)) continue;
    if (filters.minPrice !== undefined && product.price < filters.minPrice) continue;
    if (filters.maxPrice !== undefined && product.price > filters.maxPrice) continue;
    let score = 0, matched = 0, strong = 0, exact = true;
    for (const term of terms) {
      if (titleWords.has(term)) { matched++; strong++; score += isModel(term) ? 35 : 16; continue; }
      if (primaryWords.has(term)) { matched++; strong++; score += 11; continue; }
      // Description-only model matches are unsafe (other models may be mentioned as compatible).
      if (!isModel(term) && !PRIMARY_ONLY.has(term) && descriptionWords.has(term)) { matched++; score += 3; continue; }
      // Prefix autocomplete and typo tolerance only on meaningful words, not short model numbers.
      let best = 0;
      for (const word of primaryWords) {
        if (term.length >= 3 && word.startsWith(term) && !isModel(term)) best = Math.max(best, 7);
        if (term.length >= 4 && word.length >= 4) {
          const limit = term.length >= 7 && !isModel(term) ? 2 : 1;
          // Never substitute one numbered model for another as an exact match.
          if (isModel(term) !== isModel(word)) continue;
          if (editDistance(term, word, limit) <= limit) best = Math.max(best, 4);
        }
      }
      if (best) { matched++; strong++; score += best; exact = false; }
    }
    if (!terms.length) {
      matches.push({ product, score: product.stock > 0 ? 1 : 0, exact: true });
      continue;
    }
    if (!strong) continue; // avoid unrelated products mentioned only in a description
    const full = terms.join(' ');
    if (title === full) score += 45;
    else if (title.includes(full)) score += 14;
    if (product.stock > 0) score += 1;
    const hit = { product, score, exact };
    if (matched === terms.length) matches.push(hit);
    else if (matched / terms.length >= 0.5) closest.push({ ...hit, score: score - 12 * (terms.length - matched), exact: false });
  }
  const byScore = (a: CatalogMatch<T>, b: CatalogMatch<T>) => b.score - a.score || a.product.name.localeCompare(b.product.name);
  matches.sort(byScore); closest.sort(byScore);
  return { matches, closest };
}

/** URL parameters shared by hero and shop. Blank/invalid prices are not zero. */
export function readCatalogFilters(params: URLSearchParams): CatalogFilters {
  const price = (key: string) => {
    const raw = params.get(key);
    if (raw == null || !raw.trim()) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const minPrice = price('minPrice'), maxPrice = price('maxPrice');
  return {
    category: params.get('category') || undefined,
    brand: params.get('brand') || undefined,
    minPrice,
    maxPrice: minPrice !== undefined && maxPrice !== undefined && maxPrice < minPrice ? minPrice : maxPrice,
  };
}

export function catalogResultsUrl(query: string, filters: CatalogFilters = {}): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (filters.category) params.set('category', filters.category);
  if (filters.brand) params.set('brand', filters.brand);
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
  return '/products' + (params.size ? '?' + params.toString() : '');
}
