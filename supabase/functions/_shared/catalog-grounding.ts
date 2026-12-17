// Unified Live Catalog & Bundles Grounding Engine for AzkaSmart AI Advisor.
// 100% live Supabase database grounded — zero hard-coded prices or product lists.

export const SITE_BASE_URL = "https://www.azkasmart.com";
export const ADVISOR_MODEL_TAG = "azka-consultant-v2";

export interface GroundedProduct {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  price: number;
  original_price: number | null;
  protocol: string | null;
  specifications: Record<string, any> | null;
  stock: number;
  is_published: boolean;
  parent_id: string | null;
  image_url: string | null;
  description: string | null;
  description_ar: string | null;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
}

export interface BundleItemRef {
  nameMatch: string;
  qty: number;
  productId?: string;
  slug?: string;
}

export interface ResolvedBundleDevice {
  qty: number;
  name: string;
  slug: string | null;
  unitPriceEgp: number | null;
  inStock: boolean;
}

export interface LiveBundle {
  id: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  priceEgp: number;
  originalPriceEgp: number;
  installSavingEgp: number;
  devicesAr: string[];
  devicesEn: string[];
  resolvedDevices: ResolvedBundleDevice[];
}

export interface GroundedStoreData {
  /** Standalone published & in-stock products (stock > 0, is_published = true, not hidden) */
  catalog: GroundedProduct[];
  /** All published non-hidden products (including child variants) for slug validation & bundle resolution */
  allVisibleProducts: GroundedProduct[];
  /** Live bundles computed directly from site_info(bundles.list) + live product prices */
  bundles: LiveBundle[];
  /** Live categories from categories table */
  categories: Array<{ id: string; name: string; slug: string }>;
  /** Live WhatsApp contact number (E.164 digits without +) */
  whatsappNumber: string;
  whatsappUrl: string;
}

export interface PriceFilter {
  maxPrice?: number;
  minPrice?: number;
}

export interface ProductUseCaseGroup {
  key: string;
  titleAr: string;
  titleEn: string;
  order: number;
  products: GroundedProduct[];
}

// ─── Supplier / Source Store Confidentiality Sanitizer ───────────────────────

const SUPPLIER_BRAND_BLACKLIST = new Set([
  "smartzoom",
  "smart zoom",
  "cordless",
  "electro z smart",
  "electrozsmart",
  "baytzaki",
  "sonoff egypt",
  "b.tech",
  "btech",
  "jumia",
  "noon",
  "amazon egypt",
  "el badr",
  "elbadr",
  "mastery it",
  "technex",
  "smart home",
]);

/**
 * Removes supplier/source store names from prose, titles, and descriptions
 * while preserving URLs (e.g. https://www.azkasmart.com/products/<slug>) intact.
 */
export function scrubSupplierNames(input: string): string {
  if (!input) return "";

  // Temporarily shield full URLs and /products/... paths so slugs are never mutated
  const urls: string[] = [];
  let shielded = input.replace(
    /https?:\/\/[^\s)\]>]+|\/products\/[^\s)\]>]+/gi,
    (m) => {
      const idx = urls.length;
      urls.push(m);
      return `__AZKA_URL_${idx}__`;
    },
  );

  shielded = shielded
    .replace(/\(\s*smart\s*zoom\s*\)|\[\s*smart\s*zoom\s*\]/gi, "")
    .replace(/\bsmartzoom(?:-import|-2026-\d+-visual|\.tech)?\b/gi, "")
    .replace(/\bsmart\s*zoom\b/gi, "")
    .replace(/\belectro\s*z\s*smart\b|\belectrozsmart\b/gi, "AzkaSmart")
    .replace(/\bbaytzaki(?:\.com)?\b/gi, "AzkaSmart")
    .replace(/\bsonoff\s*egypt\b|\bsonoffegypt\.com\b/gi, "AzkaSmart")
    .replace(/\bb\.?tech\b|\bbtech\.com\b/gi, "")
    .replace(/\bjumia(?:\.com(?:\.eg)?)?\b/gi, "")
    .replace(/\bnoon\.com\b|\bnoon\s+egypt\b/gi, "")
    .replace(/\bamazon\.eg\b|\bamazon\s+egypt\b/gi, "")
    .replace(/\bel\s*badr(?:\s+systems|\s+group)?\b|\belbadrgroupeg\.com\b/gi, "")
    .replace(/\bmastery\s*it\b|\bmasteryit\.com\.eg\b/gi, "")
    .replace(/\btechnex(?:\.store|\s+store)?\b/gi, "")
    .replace(/\bThe\s+Cordless\/Tuya\b/gi, "The Tuya")
    .replace(/\bCordless\/Tuya\b/gi, "Tuya")
    .replace(/\bby\s+Cordless\b/gi, "")
    .replace(/^Cordless\s+(?=[A-Z0-9]{2,}|Hotel\b)/im, "")
    .replace(/\bThe\s+Cordless\s+(?=[A-Z0-9]{2,}|Hotel\b)/gi, "The ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return shielded.replace(/__AZKA_URL_(\d+)__/g, (_m, i) => urls[Number(i)] ?? "");
}

export function sanitizeProductBrand(rawBrand: string | null | undefined): string | null {
  if (!rawBrand) return null;
  const trimmed = String(rawBrand).trim();
  if (!trimmed) return null;
  if (SUPPLIER_BRAND_BLACKLIST.has(trimmed.toLowerCase())) return null;
  return scrubSupplierNames(trimmed) || null;
}

// ─── Arabic & English Normalization & Search ─────────────────────────────────

/** Normalize Arabic digits, hamzas, taa marbuta, alef maqsura, yaa/hamza-on-yaa (ستاير == ستائر), and diacritics */
export function normalizeArabicText(text: string): string {
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  const easternDigits = "۰۱۲۳۴۵۶۷۸۹";
  let out = String(text || "")
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(easternDigits.indexOf(d)));

  out = out
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // strip tashkeel & tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىئ]/g, "ي") // ستائر -> ستاير, كهربائي -> كهربايي
    .replace(/ؤ/g, "و");

  return out;
}

/** Strip common Arabic definite article prefixes so "الستاير" matches "ستاير" and "بالبصمة" matches "بصمه" */
export function stripArabicPrefix(token: string): string {
  if (token.length >= 5 && /^(?:وال|بال|كال|فال|لل)/.test(token)) {
    const stripped = token.replace(/^(?:وال|بال|كال|فال)/, "").replace(/^لل/, "ل");
    if (stripped.length >= 2) return stripped;
  }
  if (token.length >= 4 && token.startsWith("ال")) {
    return token.slice(2);
  }
  return token;
}

export type CategoryIntent =
  | "curtain"
  | "lock"
  | "lighting"
  | "switch"
  | "camera"
  | "intercom"
  | "sensor"
  | "hub"
  | "climate"
  | "plug"
  | "panel"
  | "speaker"
  | "access"
  | "network";

interface IntentDefinition {
  intent: CategoryIntent;
  categorySlugs: string[];
  triggerRegex: RegExp;
  crossCategoryProductRegex?: RegExp;
  synonyms: string[];
}

export const INTENT_DEFINITIONS: IntentDefinition[] = [
  {
    intent: "curtain",
    categorySlugs: ["curtains-blinds"],
    triggerRegex:
      /(?:ستاره|ستاير|شتر|شيش|حصيره|بلاك\s*اوت|موتور\s*ستاره|سكه\s*ستاره|ستاره\s*رول|رول\s*شتر|curtain|curtains|blind|blinds|shutter|shutters|roller\s*shade|shade\s*driver|roller\s*blind|drapery|awning)/i,
    crossCategoryProductRegex:
      /\b(?:curtain|curtains|shutter|shutters|roller\s*shade|roller\s*shutter|shade\s*driver|blind|blinds|dualr3|mini-?rbs|mini-?zbrbs|orb-?rbs)\b|ستاره|ستاير|شتر/i,
    synonyms: [
      "ستارة", "ستاره", "ستاير", "ستائر", "شتر", "شيش", "رول", "موتور ستارة",
      "curtain", "curtains", "blind", "blinds", "shutter", "roller", "shade",
    ],
  },
  {
    intent: "lock",
    categorySlugs: ["smart-locks"],
    triggerRegex:
      /(?:قفل|اقفال|كالون|كوالين|كيلون|قفل\s*باب|قفل\s*ذكي|بصمه\s*باب|smart\s*locks?|door\s*locks?|biometric\s*locks?|fingerprint\s*locks?|deadbolts?|rim\s*locks?|retrofit\s*locks?)/i,
    crossCategoryProductRegex: /\b(?:smart\s*lock|door\s*lock|rim\s*lock|deadbolt)\b|قفل\s*ذكي|كالون/i,
    synonyms: [
      "قفل", "اقفال", "كالون", "كوالين", "كيلون", "بصمه",
      "smart lock", "door lock", "lock", "locks", "deadbolt", "rim lock",
    ],
  },
  {
    intent: "camera",
    categorySlugs: ["cameras"],
    triggerRegex:
      /(?:كاميرا|كاميرات|مراقبه|تصوير\s*ليلي|camera|cameras|cctv|surveillance|cam-pt2|cam-b1p|outdoor\s*cam|indoor\s*cam)/i,
    crossCategoryProductRegex: /\b(?:camera|cam-pt2|cam-b1p|camera\s*hub)\b|كاميرا/i,
    synonyms: ["كاميرا", "كاميرات", "مراقبه", "camera", "cameras", "cctv", "surveillance"],
  },
  {
    intent: "intercom",
    categorySlugs: ["video-intercom-doorbells"],
    triggerRegex: /(?:انتركم|جرس\s*باب|جرس\s*ذكي|جرس\s*بكاميرا|intercom|doorbell|doorbells|video\s*door)/i,
    crossCategoryProductRegex: /\b(?:intercom|doorbell)\b|انتركم|جرس/i,
    synonyms: ["انتركم", "جرس", "intercom", "doorbell", "video doorbell"],
  },
  {
    intent: "lighting",
    categorySlugs: ["lighting"],
    triggerRegex:
      /(?:لمبه|لمبات|ليد|شريط\s*اضاءه|شريط\s*ليد|سبوت|اباجوره|اضاءه|اناره|نور|bulb|bulbs|led\s*strip|light\s*strip|lamp|ceiling\s*light|downlight|lighting|smart\s*lights?)/i,
    crossCategoryProductRegex:
      /\b(?:dimmer|light\s*switch|led\s*strip|smart\s*bulb|mini-?dim)\b|لمبه|ليد|ديمر/i,
    synonyms: ["اضاءه", "اناره", "لمبه", "لمبات", "ليد", "نور", "light", "lighting", "bulb", "led strip", "dimmer"],
  },
  {
    intent: "switch",
    categorySlugs: ["smart-switches"],
    triggerRegex:
      /(?:مفتاح|مفاتيح|سويتش|سويتشات|ريلاي|ديمر|نيوترال|بدون\s*نيوترال|تاتش|لقمه|علبه\s*كهرباء|switch|switches|relay|dimmer|minir4|zbmini|no\s*neutral|wall\s*switch)/i,
    crossCategoryProductRegex: /\b(?:switch|relay|dimmer|minir4|zbmini)\b|مفتاح|سويتش/i,
    synonyms: ["مفتاح", "مفاتيح", "سويتش", "ريلاي", "ديمر", "نيوترال", "switch", "switches", "relay", "dimmer"],
  },
  {
    intent: "sensor",
    categorySlugs: ["smart-sensors"],
    triggerRegex:
      /(?:حساس|حساسات|سينسور|مستشعر|كاشف\s*دخان|تسريب\s*مياه|حساس\s*حركه|وجود\s*بشري|حساس\s*باب|sensor|sensors|mmwave|presence\s*sensor|motion\s*sensor|water\s*leak|smoke\s*detector)/i,
    crossCategoryProductRegex: /\b(?:sensor|snzb|mmwave|smoke|leak)\b|حساس|مستشعر/i,
    synonyms: ["حساس", "حساسات", "مستشعر", "حركه", "تسريب", "دخان", "sensor", "sensors", "motion", "presence", "leak"],
  },
  {
    intent: "hub",
    categorySlugs: ["smart-hubs"],
    triggerRegex:
      /(?:هاب|بريدج|جيتواي|بوابه\s*ذكيه|موزع\s*زيجبي|smart\s*hubs?|zigbee\s*hub|zigbee\s*bridge|matter\s*hub|thread\s*border|gateway|coordinator|\bhub\b|\bhubs\b)/i,
    crossCategoryProductRegex: /\b(?:zigbee\s*bridge|matter\s*hub|smart\s*hub|gateway|dongle)\b|هاب/i,
    synonyms: ["هاب", "بريدج", "جيتواي", "hub", "bridge", "gateway", "zigbee hub", "matter hub"],
  },
  {
    intent: "climate",
    categorySlugs: ["climate-energy"],
    triggerRegex:
      /(?:تكييف|تكييفات|مكيف|ريموت\s*تكييف|عداد\s*كهرباء|عداد\s*طاقه|مراقبه\s*استهلاك|قاطع\s*ذكي|ثيرموستات|thermostat|ir\s*remote|ac\s*control|air\s*condition|power\s*meter|circuit\s*breaker|energy\s*meter)/i,
    crossCategoryProductRegex: /\b(?:ir\s*remote|ir\s*blaster|sensibo|thermostat|pow\s*elite|powr3|power\s*meter)\b|تكييف/i,
    synonyms: ["تكييف", "ريموت", "ثيرموستات", "عداد", "قاطع", "climate", "ac", "ir remote", "thermostat", "power meter"],
  },
  {
    intent: "plug",
    categorySlugs: ["smart-plugs"],
    triggerRegex: /(?:فيشه|فيش|بريزه|برايز|مشترك\s*ذكي|smart\s*plugs?|\bplug\b|\bplugs\b|power\s*strip|socket)/i,
    crossCategoryProductRegex: /\b(?:smart\s*plug|power\s*strip)\b|فيشه|بريزه/i,
    synonyms: ["فيشه", "فيش", "بريزه", "برايز", "smart plug", "plug", "socket"],
  },
  {
    intent: "panel",
    categorySlugs: ["smart-panels"],
    triggerRegex: /(?:شاشه\s*تحكم|لوحه\s*تحكم|بانل|nspanel|magicpad|echo\s*hub|control\s*panel|smart\s*panels?|wall\s*panel)/i,
    crossCategoryProductRegex: /\b(?:nspanel|magicpad|echo\s*hub|control\s*panel)\b|شاشه\s*تحكم/i,
    synonyms: ["شاشه تحكم", "لوحه تحكم", "بانل", "smart panel", "control panel", "nspanel", "magicpad"],
  },
  {
    intent: "speaker",
    categorySlugs: ["smart-speakers-displays", "audio-speakers"],
    triggerRegex:
      /(?:سماعه|سماعات|سبيكر|اليكسا|امازون\s*ايكو|هوم\s*بود|echo\s*dot|echo\s*show|echo\s*pop|echo\s*spot|homepod|alexa\s*speaker|smart\s*speaker|smart\s*display)/i,
    synonyms: ["سماعه", "سماعات", "اليكسا", "ايكو", "speaker", "alexa", "echo", "homepod", "smart display"],
  },
  {
    intent: "access",
    categorySlugs: ["security-access-control"],
    triggerRegex:
      /(?:اكسس\s*كنترول|حضور\s*وانصراف|قفل\s*مغناطيسي|ماجنتك|كارت\s*دخول|قاري\s*كارت|زرار\s*خروج|access\s*control|magnetic\s*lock|em-?lock|rfid\s*reader|time\s*attendance|exit\s*button)/i,
    synonyms: ["اكسس كنترول", "قفل مغناطيسي", "كارت", "access control", "rfid", "magnetic lock", "reader"],
  },
  {
    intent: "network",
    categorySlugs: ["networking"],
    triggerRegex: /(?:راوتر|واي\s*فاي\s*ميش|مقوي\s*شبكه|اكسس\s*بوينت|سويتش\s*شبكه|router|mesh\s*wifi|access\s*point|poe\s*switch|networking)/i,
    synonyms: ["راوتر", "ميش", "شبكه", "اكسس بوينت", "router", "mesh", "access point", "poe"],
  },
];

export function detectCategoryIntents(rawQuery: string): IntentDefinition[] {
  const norm = normalizeArabicText(rawQuery.toLowerCase());
  const strippedTokens = norm
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .map(stripArabicPrefix)
    .join(" ");
  const combined = `${norm} ${strippedTokens}`;

  const matched: IntentDefinition[] = [];
  for (const def of INTENT_DEFINITIONS) {
    if (def.triggerRegex.test(combined)) {
      matched.push(def);
    }
  }

  // When user asks generally about lighting ("إضاءة" / "lighting"), also include smart switches so both bulbs/strips & switches appear
  if (matched.some((m) => m.intent === "lighting") && !matched.some((m) => m.intent === "switch")) {
    const sw = INTENT_DEFINITIONS.find((d) => d.intent === "switch");
    if (sw) matched.push(sw);
  }

  return matched;
}

/** Extract price constraints (e.g. "under 10,000 EGP", "أقل من 10000 جنيه", "تحت ١٠ آلاف") */
export function extractPriceFilter(rawQuery: string): PriceFilter {
  let norm = normalizeArabicText(rawQuery.toLowerCase()).replace(/,/g, "");

  // Support Arabic "10 الاف" / "عشر الاف" -> 10000
  norm = norm.replace(/(\d{1,3})\s*(?:الاف|الف)\b/g, (_m, n) => String(Number(n) * 1000));
  norm = norm.replace(/\bعشر(?:ه)?\s*الاف\b/g, "10000");
  norm = norm.replace(/\bخمس(?:ه)?\s*الاف\b/g, "5000");

  // Range pattern: "between 5000 and 10000" / "من 5000 ل 10000"
  const rangeMatch =
    norm.match(/(?:between|from|من)\s*(\d{3,6})\s*(?:and|to|ل|الي|إلي|-)\s*(\d{3,6})/i);
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (a >= 100 && b >= a) {
      return { minPrice: a, maxPrice: b };
    }
  }

  const maxPatterns = [
    /(?:under|below|less\s+than|max(?:imum)?|up\s+to|cheaper\s+than|within|budget(?:\s+of)?|around|<=?)\s*(?:egp\s*)?(\d{3,6})/i,
    /(\d{3,6})\s*(?:egp|le|جنيه|ج\.م)?\s*(?:or\s+less|max|maximum|فما\s+دون|او\s+اقل)/i,
    /(?:اقل\s+من|تحت|بحد\s+اقصي|لا\s+يتعدي|لا\s+يزيد\s+عن|في\s+حدود|بميزانيه|ميزانيه|ميزانيتي|حوالي)\s*(\d{3,6})/i,
  ];

  for (const pat of maxPatterns) {
    const m = norm.match(pat);
    if (m && m[1]) {
      const val = Number(m[1]);
      if (val >= 100 && val <= 500000) {
        return { maxPrice: val };
      }
    }
  }

  return {};
}

// ─── Live Supabase Database Loader (Products, Bundles, Categories, Contact) ──

function resolveProductForBundleItem(
  item: BundleItemRef,
  products: GroundedProduct[],
): GroundedProduct | undefined {
  if (item.productId) {
    const byId = products.find((p) => p.id === item.productId);
    if (byId) return byId;
  }
  if (item.slug) {
    const targetSlug = item.slug.trim().toLowerCase();
    const bySlug = products.find((p) => p.slug.toLowerCase() === targetSlug);
    if (bySlug) return bySlug;
  }
  const target = (item.nameMatch || "").trim().toLowerCase();
  if (!target) return undefined;
  return (
    products.find((p) => p.name.toLowerCase() === target) ||
    products.find((p) => p.name.toLowerCase().includes(target))
  );
}

function splitDevicesText(devices: unknown): string[] {
  if (Array.isArray(devices)) {
    return devices.map((d) => scrubSupplierNames(String(d).trim())).filter(Boolean);
  }
  if (typeof devices === "string") {
    return devices
      .split(/\r?\n|,\s*(?=(?:\d+\s*x?\s|[٠-٩]+\s))/u)
      .map((d) => scrubSupplierNames(d.trim()))
      .filter(Boolean);
  }
  return [];
}

/**
 * Loads ALL live published products (with full pagination — never truncated at 500),
 * hidden_ids, categories, contact info, and computes live bundle totals directly from
 * site_info(bundles.list) + live product prices.
 */
export async function loadGroundedStoreData(supabase: any): Promise<GroundedStoreData> {
  try {
    const pageSize = 1000;
    const rawProductRows: any[] = [];
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, slug, brand, price, original_price, protocol, specifications, stock, is_published, parent_id, image_url, description, description_ar, category_id, categories(id, name, slug)",
        )
        .eq("is_published", true)
        .order("price", { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) {
        console.error("loadGroundedStoreData products page error:", error);
        break;
      }
      if (!data || data.length === 0) break;
      rawProductRows.push(...data);
      if (data.length < pageSize) break;
    }

    const [{ data: siteRows }, { data: categoryRows }] = await Promise.all([
      supabase
        .from("site_info")
        .select("section, key, value")
        .in("section", ["products", "bundles", "contact"]),
      supabase.from("categories").select("id, name, slug").order("name"),
    ]);

    const infoList = Array.isArray(siteRows) ? siteRows : [];
    const findInfo = (section: string, key: string): string | null => {
      const row = infoList.find((r: any) => r.section === section && r.key === key);
      return typeof row?.value === "string" ? row.value : null;
    };

    // 1. Parse hidden_ids
    let hiddenSet = new Set<string>();
    const rawHidden = findInfo("products", "hidden_ids");
    if (rawHidden) {
      try {
        const parsed = JSON.parse(rawHidden);
        if (Array.isArray(parsed)) {
          hiddenSet = new Set(parsed.map((id) => String(id).trim()).filter(Boolean));
        }
      } catch {
        // Ignore malformed hidden_ids
      }
    }

    // 2. Map visible published products & sanitize supplier references
    const allVisibleProducts: GroundedProduct[] = rawProductRows
      .filter((p: any) => p && p.is_published !== false && !hiddenSet.has(String(p.id)))
      .map((p: any) => {
        const rawName = String(p.name || "").replace(/&amp;/g, "&").trim();
        const cleanName = scrubSupplierNames(rawName) || rawName;
        const cleanBrand = sanitizeProductBrand(p.brand);
        const cleanDesc = p.description ? scrubSupplierNames(String(p.description)) : null;
        const cleanDescAr = p.description_ar ? scrubSupplierNames(String(p.description_ar)) : null;

        return {
          id: String(p.id),
          name: cleanName,
          slug: String(p.slug || p.id).trim(),
          brand: cleanBrand,
          price: Number(p.price) || 0,
          original_price: p.original_price ? Number(p.original_price) : null,
          protocol: p.protocol ? String(p.protocol).trim() : null,
          specifications: p.specifications && typeof p.specifications === "object" ? p.specifications : null,
          stock: Number(p.stock) || 0,
          is_published: Boolean(p.is_published),
          parent_id: p.parent_id ? String(p.parent_id) : null,
          image_url: p.image_url ? String(p.image_url) : null,
          description: cleanDesc,
          description_ar: cleanDescAr,
          category_id: p.category_id ? String(p.category_id) : null,
          category_name: p.categories?.name ? String(p.categories.name) : null,
          category_slug: p.categories?.slug ? String(p.categories.slug) : null,
        };
      });

    const visibleParentIds = new Set(
      allVisibleProducts.filter((p) => !p.parent_id && p.stock > 0 && p.price > 0).map((p) => p.id),
    );

    // Recommendable standalone products: Published, not hidden, stock > 0, price > 0, no duplicate child variants
    const catalog = allVisibleProducts.filter(
      (p) =>
        p.is_published &&
        p.stock > 0 &&
        p.price > 0 &&
        (!p.parent_id || !visibleParentIds.has(p.parent_id)),
    );

    // 3. Compute Live Bundles directly from site_info(bundles.list) + live product prices
    const bundles: LiveBundle[] = [];
    const rawBundlesJson = findInfo("bundles", "list");
    if (rawBundlesJson) {
      try {
        const parsedBundles = JSON.parse(rawBundlesJson);
        if (Array.isArray(parsedBundles)) {
          for (const rawB of parsedBundles) {
            const rawItems: BundleItemRef[] = Array.isArray(rawB.items) ? rawB.items : [];
            let computedSum = 0;
            let allResolved = rawItems.length > 0;
            const resolvedDevices: ResolvedBundleDevice[] = [];

            for (const it of rawItems) {
              const qty = Math.max(1, Math.round(Number(it.qty) || 1));
              if (Number(it.qty) <= 0) continue;
              const prod = resolveProductForBundleItem(it, allVisibleProducts);
              if (prod) {
                computedSum += prod.price * qty;
                resolvedDevices.push({
                  qty,
                  name: prod.name,
                  slug: prod.slug,
                  unitPriceEgp: prod.price,
                  inStock: prod.stock > 0,
                });
              } else {
                allResolved = false;
                resolvedDevices.push({
                  qty,
                  name: scrubSupplierNames(String(it.nameMatch || "")),
                  slug: it.slug ? String(it.slug) : null,
                  unitPriceEgp: null,
                  inStock: false,
                });
              }
            }

            const priceEgp =
              allResolved && computedSum > 0
                ? computedSum
                : computedSum > 0 && !Number(rawB.priceEgp)
                ? computedSum
                : Number(rawB.priceEgp) || computedSum;
            const originalPriceEgp = Math.round(priceEgp * 1.2);
            const installSavingEgp = Math.max(0, originalPriceEgp - priceEgp);

            const devicesEn =
              resolvedDevices.length > 0
                ? resolvedDevices.map((d) => `${d.qty}x ${d.name}`)
                : splitDevicesText(rawB.devicesEn);
            const devicesAr = splitDevicesText(rawB.devicesAr);

            if (priceEgp > 0) {
              bundles.push({
                id: String(rawB.id || ""),
                nameEn: String(rawB.nameEn || "").trim(),
                nameAr: String(rawB.nameAr || "").trim(),
                descEn: scrubSupplierNames(String(rawB.descEn || "").trim()),
                descAr: scrubSupplierNames(String(rawB.descAr || "").trim()),
                priceEgp,
                originalPriceEgp,
                installSavingEgp,
                devicesAr: devicesAr.length > 0 ? devicesAr : devicesEn,
                devicesEn,
                resolvedDevices,
              });
            }
          }
        }
      } catch (e) {
        console.error("loadGroundedStoreData bundles parse error:", e);
      }
    }

    // 4. Live WhatsApp number
    const rawWa = (findInfo("contact", "whatsapp") || "201501896456").replace(/\D/g, "");
    const whatsappNumber = rawWa.startsWith("0") ? `2${rawWa}` : rawWa || "201501896456";
    const whatsappUrl = `https://wa.me/${whatsappNumber}`;

    const categories = (Array.isArray(categoryRows) ? categoryRows : [])
      .filter((c: any) => c?.slug && c.slug !== "uncategorized" && c.slug !== "art-furniture")
      .map((c: any) => ({
        id: String(c.id),
        name: String(c.name),
        slug: String(c.slug),
      }));

    return {
      catalog,
      allVisibleProducts,
      bundles,
      categories,
      whatsappNumber,
      whatsappUrl,
    };
  } catch (e) {
    console.error("loadGroundedStoreData fatal error:", e);
    return {
      catalog: [],
      allVisibleProducts: [],
      bundles: [],
      categories: [],
      whatsappNumber: "201501896456",
      whatsappUrl: "https://wa.me/201501896456",
    };
  }
}

/** Backwards-compatible wrapper returning live in-stock published products */
export async function loadGroundedCatalog(supabase: any, _limit?: number): Promise<GroundedProduct[]> {
  const store = await loadGroundedStoreData(supabase);
  return typeof _limit === "number" && _limit > 0 ? store.catalog.slice(0, _limit) : store.catalog;
}

// ─── Live Bundle Matching ────────────────────────────────────────────────────

export function matchLiveBundles(rawQuery: string, bundles: LiveBundle[]): LiveBundle[] {
  if (!bundles.length) return [];
  const norm = normalizeArabicText(rawQuery.toLowerCase());
  const matched: LiveBundle[] = [];

  const addByPredicate = (pred: (b: LiveBundle) => boolean) => {
    for (const b of bundles) {
      if (pred(b) && !matched.some((m) => m.id === b.id)) {
        matched.push(b);
      }
    }
  };

  // Direct match on bundle's live Arabic/English name
  for (const b of bundles) {
    const bAr = normalizeArabicText(b.nameAr.toLowerCase()).replace(/^باقه\s+/, "");
    const bEn = b.nameEn.toLowerCase();
    if ((bAr.length >= 5 && norm.includes(bAr)) || (bEn.length >= 5 && norm.includes(bEn))) {
      matched.push(b);
    }
  }

  // Airbnb / Rental
  if (/(?:airbnb|ايربي|ايجار|شاليه|فندقي|rental|serviced)/i.test(norm)) {
    addByPredicate((b) => /airbnb|rental|ايجار/i.test(`${b.id} ${b.nameEn} ${b.nameAr}`));
  }

  // Villa Full vs Villa Security
  if (/(?:فيلا|villa)/i.test(norm)) {
    const asksSecurity = /(?:امان|حمايه|security)/i.test(norm);
    const asksFull = /(?:كامل|كامله|ذكي|ذكيه|full|smart\s*home)/i.test(norm);
    if (asksSecurity && !asksFull) {
      addByPredicate((b) => b.id === "villa-security" || /security|امان/i.test(`${b.nameEn} ${b.nameAr}`));
      addByPredicate((b) => b.id === "villa-full" || /full\s*villa|فيلا.*كامل/i.test(`${b.nameEn} ${b.nameAr}`));
    } else if (asksFull && !asksSecurity) {
      addByPredicate((b) => b.id === "villa-full" || /full\s*villa|فيلا.*كامل/i.test(`${b.nameEn} ${b.nameAr}`));
    } else {
      addByPredicate((b) => b.id === "villa-full" || /full\s*villa|فيلا.*كامل/i.test(`${b.nameEn} ${b.nameAr}`));
      addByPredicate((b) => b.id === "villa-security" || /security|امان/i.test(`${b.nameEn} ${b.nameAr}`));
    }
  }

  // 3-Bedroom
  if (/(?:3\s*(?:bed|bedroom|غرف|غرفه)|ثلاث\s*غرف|تلات\s*غرف|3bed)/i.test(norm)) {
    addByPredicate((b) => b.id === "3bed" || /3-?bed|٣\s*غرف|3\s*غرف/i.test(normalizeArabicText(`${b.nameEn} ${b.nameAr}`)));
  }

  // 2-Bedroom
  if (/(?:2\s*(?:bed|bedroom|غرف|غرفه)|غرفتين|وصاله|2bed)/i.test(norm)) {
    addByPredicate((b) => b.id === "2bed" || /2-?bed|غرفتين/i.test(normalizeArabicText(`${b.nameEn} ${b.nameAr}`)));
  }

  // Studio
  if (/(?:studio|استوديو|ستوديو|غرفه\s*واحده|شقه\s*صغيره|1\s*bed)/i.test(norm)) {
    addByPredicate((b) => b.id === "studio" || /studio|استوديو/i.test(normalizeArabicText(`${b.nameEn} ${b.nameAr}`)));
  }

  // Energy Saving
  if (/(?:اوفر|توفير|فاتوره|كهرباء|استهلاك\s*الطاقه|باقه\s*الطاقه|energy\s*saving|electricity\s*bill|save\s*on\s*electricity)/i.test(norm)) {
    addByPredicate((b) => b.id === "energy" || /energy|توفير/i.test(normalizeArabicText(`${b.nameEn} ${b.nameAr}`)));
  }

  // Generic bundles overview ("إيه الباقات المتاحة؟" / "What bundles do you have?")
  if (
    matched.length === 0 &&
    /(?:bundle|bundles|packages|باقه|باقات|عروض\s*الشقق|تجهيز\s*شقه)/i.test(norm) &&
    !/(?:تركيب|توصيل|شحن|دفع|install|delivery|payment)/i.test(norm)
  ) {
    return [...bundles].sort((a, b) => a.priceEgp - b.priceEgp);
  }

  return matched;
}

// ─── Compatibility & Short Benefit Extraction from Live Product Data ─────────

export function deriveCompatibilityNote(p: GroundedProduct, isArabic: boolean): string {
  const proto = (p.protocol || "").toLowerCase();
  const text = `${p.name} ${p.protocol || ""} ${p.description || ""} ${JSON.stringify(p.specifications || {})}`.toLowerCase();

  const isCameraHub = /camera\s*hub|built-in\s+zigbee\s+(?:3\.0\s+)?hub|also\s+a\s+(?:full\s+)?zigbee/i.test(text);
  const isDedicatedHub = p.category_slug === "smart-hubs" || /\b(?:zigbee\s*bridge|matter\s*hub|hub\s*m\d+|hub\s*e1|gateway)\b/i.test(p.name.toLowerCase());
  const includesHub = /with\s+hub\s+e1|includes\s+hub/i.test(p.name.toLowerCase());

  const notes: string[] = [];

  if (isDedicatedHub || isCameraHub) {
    notes.push(isArabic ? "يعمل كـ Hub مركزي" : "Acts as a smart hub");
  } else if (includesHub) {
    notes.push(isArabic ? "شامل الـ Hub داخل الباكدج" : "Hub included in kit");
  } else if (/buspro|knx/i.test(text)) {
    notes.push(isArabic ? "لأنظمة HDL Buspro السلكية" : "Requires HDL Buspro wired system");
  } else if (proto.includes("z-wave") || /\bz-wave\b/i.test(text)) {
    notes.push(isArabic ? "يحتاج Z-Wave Hub" : "Requires Z-Wave hub");
  } else if (/matter\s*over\s*thread|matter\s*\/\s*thread/i.test(proto) || (/matter/.test(proto) && /thread/.test(proto) && !/wifi|wi-fi/.test(proto))) {
    notes.push(isArabic ? "يعمل بـ Matter over Thread (يحتاج Thread Border Router)" : "Matter over Thread (requires Thread Border Router)");
  } else if (/matter\s*over\s*wi-?fi/i.test(proto) || (/matter/.test(proto) && /wifi|wi-fi/.test(proto))) {
    notes.push(isArabic ? "يعمل مباشرة على Wi-Fi ويدعم Matter بدون هاب" : "Direct Wi-Fi + Matter (no hub required)");
  } else if (proto.includes("zigbee")) {
    const isAqara = (p.brand || "").toLowerCase() === "aqara" || /^aqara\b/i.test(p.name);
    if (proto.includes("thread")) {
      notes.push(
        isArabic
          ? "يدعم Zigbee أو Thread (يحتاج Zigbee Hub أو Thread Border Router)"
          : "Supports Zigbee or Thread (requires Zigbee hub or Thread Border Router)",
      );
    } else if (isAqara) {
      notes.push(isArabic ? "Zigbee — يحتاج Aqara Zigbee Hub" : "Zigbee — requires Aqara Zigbee hub");
    } else {
      notes.push(isArabic ? "Zigbee — يحتاج Zigbee Hub" : "Zigbee — requires Zigbee hub");
    }
  } else if (/wi-?fi/i.test(proto)) {
    notes.push(isArabic ? "يتصل مباشرة بـ Wi-Fi بدون هاب" : "Direct Wi-Fi (no hub required)");
  } else if (/bluetooth/i.test(proto)) {
    notes.push(isArabic ? "بلوتوث مباشر من الموبايل (ويحتاج Gateway للتحكم من خارج البيت)" : "Bluetooth (gateway needed for remote out-of-home access)");
  } else if (/rf\s*433/i.test(proto)) {
    notes.push(isArabic ? "يعمل بكروت/تردد RF" : "RF card/remote access");
  } else if (/12v\s*dc/i.test(proto)) {
    notes.push(isArabic ? "يحتاج باور سبلاي 12V DC" : "Requires 12V DC power supply");
  }

  // Neutral wire notes for switches/relays when explicitly stated in live product data
  if (p.category_slug === "smart-switches" || /\bswitch|relay|dimmer\b/i.test(p.name)) {
    if (/no\s*neutral\s*required|without\s*(?:a\s*)?neutral|works\s+with\s+or\s+without\s+a\s+neutral|بدون\s*نيوترال/i.test(text)) {
      notes.push(
        /with\s+or\s+without\s+a\s+neutral/i.test(text)
          ? isArabic ? "يعمل بنيوترال أو بدون نيوترال" : "Works with or without neutral wire"
          : isArabic ? "لا يحتاج سلك نيوترال" : "No neutral wire required",
      );
    } else if (/neutral\s*wire\s*required|requires\s*(?:a\s*)?neutral/i.test(text)) {
      notes.push(isArabic ? "يحتاج سلك نيوترال" : "Neutral wire required");
    }
  }

  return notes.join(" · ");
}

/** Extract a concise 1-line benefit from the product's live description & attributes */
export function deriveShortBenefit(p: GroundedProduct, isArabic: boolean): string {
  const compat = deriveCompatibilityNote(p, isArabic);
  const nameL = p.name.toLowerCase();
  const descEn = (p.description || "").replace(/\s+/g, " ").trim();
  const descAr = (p.description_ar || "").replace(/\s+/g, " ").trim();

  if (!isArabic) {
    // Clean first sentence from live English description if informative, else synthesize from live traits
    let summary = "";
    const isBoilerplateDesc =
      /is a premium smart home device engineered for egyptian homes/i.test(descEn) ||
      /^available from azkasmart/i.test(descEn) ||
      /\bby\s+[a-z0-9.\s-]+\s*\((?:for\s+|smart\s*lock|home\s*appliances|glass\s*touch|reader|keypad)/i.test(descEn);

    if (descEn && !isBoilerplateDesc) {
      const firstSent = descEn
        .replace(/^OVERVIEW\s*1\.\s*/i, "")
        .split(/(?<!\d)[.!?](?!\d)\s+/)[0]
        .replace(/^The\s+[^.,]{3,55}\s+is\s+(?:a|an|the)\s+/i, "")
        .trim();
      if (firstSent && firstSent.length >= 18 && !/[\u0600-\u06FF]/.test(firstSent)) {
        summary = firstSent.charAt(0).toUpperCase() + firstSent.slice(1);
        if (summary.length > 130) summary = summary.slice(0, 127).replace(/\s+\S*$/, "") + "…";
      }
    }
    if (!summary) {
      summary = synthesizeBenefitFromLiveFields(p, false);
    }
    summary = summary.replace(/[.]+$/, "");
    return compat ? `${summary} — ${compat}.` : `${summary}.`;
  }

  // Arabic concise benefit synthesized strictly from live product traits/description
  if (descAr && /[\u0600-\u06FF]/.test(descAr)) {
    const firstAr = descAr
      .split(/(?<!\d)\.(?!\d)|[!؟\n]/)[0]
      .replace(/^\s*[-•✔️🚪🔥🔐]+\s*/g, "")
      .trim();
    if (firstAr.length >= 22 && firstAr.length <= 125) {
      return compat ? `${firstAr} (${compat}).` : `${firstAr}.`;
    }
  }

  const arSummary = synthesizeBenefitFromLiveFields(p, true);
  return compat ? `${arSummary} (${compat}).` : `${arSummary}.`;
}

function synthesizeBenefitFromLiveFields(p: GroundedProduct, isArabic: boolean): string {
  const text = `${p.name} ${p.description || ""}`.toLowerCase();
  const cat = p.category_slug || "";

  // Curtains
  if (/roller\s*shade\s*driver/i.test(p.name)) {
    return isArabic
      ? "بيحوّل ستارة الرول العادية (بسلسلة خرز) لستارة ذكية بدون تغيير الستارة"
      : "Motorizes existing beaded-chain roller shades without replacing the blind";
  }
  if (/curtain\s*driver|smart\s*curtain\s*motor/i.test(p.name)) {
    return isArabic
      ? "يركب على سكة الستارة الموجودة عندك ويحركها أوتوماتيك بدون تغيير السكة"
      : "Clips onto your existing curtain track/rod to motorize it without replacing the rail";
  }
  if (/smart\s*curtain\s*3\s*meters|ewelink\s*smart\s*curtain/i.test(p.name)) {
    return isArabic
      ? "نظام ستارة ذكية متكامل بالموتور والسكة مع تحكم بالموبايل والأوامر الصوتية والجدولة"
      : "Complete motorized smart curtain system with app, schedule, and voice control";
  }
  if (/hotel\s*curtain\s*motor|buspro\s*curtain\s*motor/i.test(p.name)) {
    return isArabic
      ? "موتور ستارة احترافي للمشاريع والفنادق مع تحكم بالنسبة المئوية وبداية/توقف ناعم"
      : "Commercial project/hotel curtain motor with percentage positioning and soft start/stop";
  }
  if (/4\s*pack/i.test(p.name) && /shutter|rbs/i.test(p.name)) {
    return isArabic
      ? "باكدج ٤ موديولات ذكية لتركيبها خلف مفاتيح الشتر أو مواتير الستائر الموجودة"
      : "4-pack of compact in-wall modules to automate 4 existing shutter/curtain motors";
  }
  if (/orb-?rbs|walli\s*roller|touch\s*panel\s*shutter|lighting\/curtain\/dimmer/i.test(p.name)) {
    return isArabic
      ? "مفتاح حائط ذكي كامل للتحكم في موتور الستارة أو الشتر من الحائط والموبايل"
      : "Complete smart wall switch/panel for controlling motorized curtains or roller shutters";
  }
  if (/shutter|curtain.*module|curtain.*switch|dualr3/i.test(text)) {
    return isArabic
      ? "موديول يركب داخل علبة الحائط خلف مفتاح الموتور الحالي للتحكم من الموبايل وبنسبة الفتح"
      : "Compact in-wall module installing behind your existing curtain/shutter switch for app control";
  }

  // Smart Locks
  if (cat === "smart-locks" || /smart\s*lock|rim\s*lock|door\s*lock|كالون|قفل/i.test(p.name)) {
    const hasPalm = /palm\s*vein|بصمة\s*الكف/i.test(text);
    const hasFace = /3d\s*face|face\s*id|face\s*version|face\s*recognition|بصمة\s*الوجه/i.test(text);
    const hasCatEye = /cat\s*eye|cateye|magic\s*eye|video\s*intercom|screen|peephole/i.test(text);
    const isRim = /rim\s*lock/i.test(text);
    const isRetrofit = /retrofit|u200|danalock|smart\s*cylinder/i.test(text);
    const isAluminum =
      /(?:for\s+alumin(?:i)?um\s+doors?|alumin(?:i)?um\s+and\s+alumetal\s+doors?|narrow\s+(?:door\s+)?(?:frames?|profiles?)|\b40\s*mm\s+wide\b|\b1019zm\b|\bdl06\b|\bcl-15\b)/i.test(
        text,
      );
    const isHotel = /hotel|rfid\s*card\s*access/i.test(text);

    if (hasPalm && hasFace) {
      return isArabic
        ? "فتح بدون لمس ببصمة الوجه 3D وبصمة الكف + كاميرا وبصمة إصبع وكارت ورقم سري"
        : "Touchless 3D Face ID & palm vein unlock with camera, fingerprint, PIN, card, and key";
    }
    if (hasFace) {
      return isArabic
        ? "قفل ذكي ببصمة الوجه وكاميرا مدمجة مع بصمة إصبع ورقم سري وكارت وتحكم بالموبايل"
        : "Face-recognition smart lock with built-in camera, fingerprint, PIN, card, and app access";
    }
    if (hasCatEye) {
      return isArabic
        ? "مزود بكاميرا عين سحرية وشاشة داخلية لرؤية الزائر مع فتح بالبصمة والرقم السري والكارت والموبايل"
        : "Built-in peephole camera & indoor screen plus fingerprint, PIN, card, mechanical key, and app control";
    }
    if (isRim) {
      return isArabic
        ? "قفل سطحي (Rim) يركب بسهولة بدون تغيير الكالون الداخلي بالكامل مع تحكم من الموبايل"
        : "Surface-mounted smart rim lock that upgrades your door without replacing the full mortise body";
    }
    if (isRetrofit) {
      return isArabic
        ? "يركب على سلندر الباب الحالي من الداخل بدون تغيير شكل الباب الخارجي"
        : "Retrofit smart lock mounting over your existing cylinder without altering the exterior door";
    }
    if (isAluminum) {
      return isArabic
        ? "تصميم نحيف مخصص للأبواب الألوميتال والقطاعات الرفيعة بالبصمة والرقم السري والكارت والموبايل"
        : "Slim-profile smart lock engineered for aluminum and narrow-frame doors with fingerprint, PIN, card & app";
    }
    if (isHotel) {
      return isArabic
        ? "قفل كارت ذكي مخصص للفنادق والوحدات الفندقية"
        : "RFID card smart lock designed for hotels and serviced hospitality rooms";
    }
    if (/قارئ\s*الكارت/i.test(p.name)) {
      return isArabic
        ? "قفل وقارئ كارت ذكي لتأمين الأبواب والمكاتب مع تحكم عبر الموبايل"
        : "Smart card-reader door lock with mobile app access control";
    }
    return isArabic
      ? "فتح بالبصمة والرقم السري والكارت ومفتاح الطوارئ وتطبيق الموبايل للأبواب الخشبية والمصفحة"
      : "Keyless entry via fingerprint, passcode, RFID card, emergency key, and mobile app";
  }

  // Generic concise fallback from category & protocol
  if (cat === "cameras") {
    const isOutdoor = /outdoor|weatherproof|ip6[567]|battery/i.test(text);
    return isArabic
      ? isOutdoor ? "كاميرا مراقبة خارجية مقاومة للعوامل الجوية مع تنبيهات ذكية على الموبايل" : "كاميرا مراقبة داخلية ذكية بدقة عالية مع رؤية ليلية وتنبيهات حركة"
      : isOutdoor ? "Weatherproof outdoor security camera with smart motion alerts" : "Smart indoor security camera with night vision and mobile alerts";
  }
  if (cat === "smart-hubs") {
    return isArabic
      ? "بوابة ربط مركزية لتوصيل الأجهزة الذكية بالموبايل والمساعدات الصوتية والسيناريوهات"
      : "Central smart home hub connecting devices to mobile apps, voice assistants, and automations";
  }
  if (cat === "smart-switches") {
    return isArabic
      ? "تحكم ذكي في الإضاءة والأحمال من الموبايل والمفتاح والجدولة الزمنية"
      : "Smart lighting and load control via mobile app, wall switch, timers, and voice";
  }
  if (cat === "lighting") {
    return isArabic
      ? "إضاءة ذكية مع تحكم في السطوع والسيناريوهات من الموبايل والأوامر الصوتية"
      : "Smart controllable lighting with brightness/scene control via app and voice";
  }
  if (cat === "smart-sensors") {
    return isArabic
      ? "حساس ذكي لإرسال التنبيهات الفورية وتشغيل سيناريوهات الإضاءة والأمان تلقائياً"
      : "Real-time smart sensor for instant alerts and automated lighting/security scenes";
  }

  return isArabic
    ? `جهاز ذكي أصلي${p.brand ? ` من ${p.brand}` : ""} ضمن قسم ${p.category_name || "المنزل الذكي"}`
    : `Verified${p.brand ? ` ${p.brand}` : ""} device in ${p.category_name || "Smart Home"}`;
}

// ─── Product Search, Filtering & Use-Case Grouping ───────────────────────────

const STOP_WORDS = new Set([
  "under", "below", "less", "than", "egp", "price", "prices", "cost", "best", "for", "the", "with", "and",
  "want", "need", "how", "much", "what", "which", "can", "you", "have", "from", "into", "your", "models", "model", "options",
  "عايز", "محتاج", "افضل", "احسن", "بكام", "كام", "سعر", "اسعار", "اسعارها", "واسعارها", "موديل", "موديلات", "الموديلات",
  "جنيه", "مصري", "في", "من", "علي", "على", "هل", "عندكم", "متوفر", "متاح", "ايه", "إيه", "لو", "سمحت", "اللي",
  "اتحكم", "تحكم", "لباب", "باب", "الشقه", "شقه", "البيت", "بيت", "عندي",
]);

function isSpareAccessoryNotModel(
  p: GroundedProduct,
  rawQueryNorm: string,
  intents: CategoryIntent[],
): boolean {
  const nameL = p.name.toLowerCase();
  const slugL = p.slug.toLowerCase();

  // Exclude Accessories category items (fob tags, batteries, stands, cables, enclosures) when searching main device categories
  if (
    p.category_slug === "accessories" &&
    intents.length > 0 &&
    !/accessory|accessories|اكسسوار|ملحقات|بطاريه|battery|fob|key\s*tag|ميداليه|enclosure|stand|belt|سير/i.test(
      rawQueryNorm,
    )
  ) {
    return true;
  }

  // NFC key tags, wristbands, batteries, or spare belts
  if (
    /\b(?:key\s*tag|fob\s*card|wristband|rechargeable\s*battery|curtain\s*belt|belt\s*1\s*meter)\b/i.test(
      `${nameL} ${slugL}`,
    )
  ) {
    return !/fob|tag|wristband|battery|belt|سير|ميداليه|بطاريه/i.test(rawQueryNorm);
  }

  // Bare mechanical lock cylinders (unless user asks for cylinder)
  if (/\badjustable\s*(?:eu\s*)?cylinder\b/i.test(nameL)) {
    return !/cylinder|سلندر|قلب/i.test(rawQueryNorm);
  }

  // Raw 12V magnetic/bolt brackets inside Smart Locks category when customer asks for smart locks (not access control)
  if (
    p.category_slug === "smart-locks" &&
    (/\belectric\s*bolt\s*lock\b|\bsib\s*l04s\b/i.test(nameL) || /\bmagnetic\s*lock\b/i.test(p.description || ""))
  ) {
    return !/magnetic|bolt|مغناطيسي|اكسس|access\s*control|12v/i.test(rawQueryNorm);
  }

  // Standalone keypad in Smart Locks unless keypad/access asked
  if (p.category_slug === "smart-locks" && /^x6$/i.test(p.name.trim())) {
    return !/keypad|x6|لوحه\s*ارقام|اكسس|access/i.test(rawQueryNorm);
  }

  return false;
}

export interface CatalogSearchOptions {
  maxPerGroup?: number;
  maxTotalModels?: number;
  showAll?: boolean;
}

export interface CatalogSearchResult {
  products: GroundedProduct[];
  groups: ProductUseCaseGroup[];
  intents: CategoryIntent[];
  priceFilter: PriceFilter;
  totalBeforeBudget: number;
  totalMatchedAfterBudget: number;
  hasMoreOptions: boolean;
  showAll: boolean;
  closestAboveBudget: GroundedProduct[];
}

/** Detect when the customer explicitly asks to see ALL models / the complete list */
export function isShowAllModelsRequest(rawQuery: string): boolean {
  const norm = normalizeArabicText(rawQuery.toLowerCase());
  return /(?:كل\s*الموديلات|جميع\s*الموديلات|كل\s*الانواع|جميع\s*الانواع|كل\s*الاختيارات|كل\s*الخيارات|كل\s*المنتجات|باقي\s*الموديلات|بقيه\s*الموديلات|الموديلات\s*كلها|وريني\s*الكل|وريني\s*كله|اعرض\s*الكل|اعرض\s*كله|القائمه\s*كامله|القايمه\s*كامله|هات\s*كل|قولي\s*كل\s*الموديلات|all\s+(?:the\s+)?models|every\s+model|full\s+list|complete\s+list|show\s+(?:me\s+)?all|list\s+all|all\s+(?:the\s+)?options|all\s+available|rest\s+of\s+the\s+models|remaining\s+models)/i.test(
    norm,
  );
}

export function searchAndGroupCatalog(
  rawQuery: string,
  catalog: GroundedProduct[],
  optsOrMax: number | CatalogSearchOptions = {},
): CatalogSearchResult {
  const opts: CatalogSearchOptions =
    typeof optsOrMax === "number" ? { maxTotalModels: optsOrMax } : optsOrMax;
  const showAll = opts.showAll ?? isShowAllModelsRequest(rawQuery);
  const maxPerGroup = showAll ? 100 : (opts.maxPerGroup ?? 4);
  const maxTotalModels = showAll ? 150 : (opts.maxTotalModels ?? 24);
  const normQuery = normalizeArabicText(rawQuery.toLowerCase());
  const priceFilter = extractPriceFilter(rawQuery);
  const intentDefs = detectCategoryIntents(rawQuery);
  const intents = intentDefs.map((d) => d.intent);

  const isApartmentDoorContext = /(?:باب\s*الشقه|لباب\s*الشقه|لباب\s*البيت|apartment\s*door|front\s*door|home\s*door)/i.test(
    normQuery,
  );

  // Tokenize query (both raw normalized and prefix-stripped)
  const rawTokens = normQuery
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);

  const queryTerms = new Set<string>();
  for (const tok of rawTokens) {
    const stripped = stripArabicPrefix(tok);
    if (!STOP_WORDS.has(tok) && !STOP_WORDS.has(stripped)) {
      if (!(priceFilter.maxPrice && tok === String(priceFilter.maxPrice))) {
        queryTerms.add(tok);
        if (stripped.length > 1) queryTerms.add(stripped);
      }
    }
  }
  for (const def of intentDefs) {
    for (const syn of def.synonyms) {
      queryTerms.add(normalizeArabicText(syn.toLowerCase()));
    }
  }

  const targetCatSlugs = new Set(intentDefs.flatMap((d) => d.categorySlugs));

  // Score every live in-stock product
  const scored: Array<{ product: GroundedProduct; score: number }> = [];

  for (const p of catalog) {
    if (p.stock <= 0 || p.price <= 0 || !p.is_published) continue;
    if (isSpareAccessoryNotModel(p, normQuery, intents)) continue;

    // If customer specifically asked for an apartment front door lock, skip hotel-only RFID card locks & iron gate locks
    if (intents.includes("lock") && isApartmentDoorContext) {
      if (/\bhotel\b|\bgate\s*lock\b/i.test(p.name) || /قارئ\s*الكارت/i.test(p.name)) {
        continue;
      }
    }

    const catSlug = (p.category_slug || "").toLowerCase();
    const nameSlug = `${p.name} ${p.slug}`.toLowerCase();
    const fullHay = normalizeArabicText(
      `${p.name} ${p.slug} ${p.brand || ""} ${p.protocol || ""} ${p.category_name || ""} ${p.description || ""} ${p.description_ar || ""}`.toLowerCase(),
    );

    let score = 0;

    // 1. Direct category match or cross-category functional match
    if (intentDefs.length > 0) {
      let matchedIntent = false;
      if (targetCatSlugs.has(catSlug)) {
        score += 30;
        matchedIntent = true;
      }
      for (const def of intentDefs) {
        if (def.crossCategoryProductRegex && def.crossCategoryProductRegex.test(nameSlug)) {
          score += 26;
          matchedIntent = true;
        }
      }
      if (!matchedIntent) {
        // Penalize unrelated categories when a clear category intent was detected
        score -= 25;
      }
    }

    // 2. Specific brand / model / protocol / feature keyword boosts
    for (const term of queryTerms) {
      if (term === "smart" || term === "ذكي" || term === "سمارت" || term.length < 2) continue;
      if (fullHay.includes(term)) {
        score += term.length >= 4 ? 4 : 2;
        if (normalizeArabicText(nameSlug).includes(term)) score += 6;
        if (p.brand && normalizeArabicText(p.brand.toLowerCase()) === term) score += 10;
      }
    }

    // Compatibility / wiring keyword boosts
    if (/(?:بدون\s*نيوترال|no\s*neutral)/i.test(normQuery) && /without\s*(?:a\s*)?neutral|no\s*neutral|zbmini-?l2/i.test(fullHay)) {
      score += 20;
    }
    if (/\bmatter\b|ماتر/i.test(normQuery) && /matter/i.test(`${p.protocol || ""} ${p.name}`)) {
      score += 15;
    }
    if (/\bzigbee\b|زيجبي/i.test(normQuery) && /zigbee/i.test(`${p.protocol || ""} ${p.name}`)) {
      score += 12;
    }
    if (/\bwi-?fi\b|واي\s*فاي/i.test(normQuery) && /wi-?fi/i.test(`${p.protocol || ""} ${p.name}`)) {
      score += 12;
    }

    if (score > 4) {
      scored.push({ product: p, score });
    }
  }

  const allMatching = scored
    .sort((a, b) => a.product.price - b.product.price || b.score - a.score)
    .map((s) => s.product);

  const totalBeforeBudget = allMatching.length;

  // Apply budget filter strictly when requested
  let filtered = allMatching;
  let closestAboveBudget: GroundedProduct[] = [];

  if (priceFilter.minPrice !== undefined || priceFilter.maxPrice !== undefined) {
    filtered = allMatching.filter((p) => {
      if (priceFilter.minPrice !== undefined && p.price < priceFilter.minPrice) return false;
      if (priceFilter.maxPrice !== undefined && p.price > priceFilter.maxPrice) return false;
      return true;
    });
    if (filtered.length === 0 && priceFilter.maxPrice !== undefined) {
      closestAboveBudget = allMatching
        .filter((p) => p.price > priceFilter.maxPrice!)
        .sort((a, b) => a.price - b.price)
        .slice(0, 4);
    }
  }

  // Group all matched models by use case (cheapest first inside each group!)
  const primaryIntent: CategoryIntent | "general" = intents[0] || "general";
  const rawGroups = groupProductsByUseCase(filtered, primaryIntent);
  const totalMatchedAfterBudget = rawGroups.reduce((acc, g) => acc + g.products.length, 0);

  let finalGroups = rawGroups;
  if (!showAll && rawGroups.length > 0) {
    const effectivePerGroup = Math.min(
      maxPerGroup,
      Math.max(2, Math.ceil(maxTotalModels / rawGroups.length)),
    );
    finalGroups = rawGroups.map((g) => ({
      ...g,
      products: deduplicateSimilarModels(g.products).slice(0, effectivePerGroup),
    }));
  }

  const finalProducts = finalGroups.flatMap((g) => g.products);
  const hasMoreOptions = totalMatchedAfterBudget > finalProducts.length;

  return {
    products: finalProducts,
    groups: finalGroups,
    intents,
    priceFilter,
    totalBeforeBudget,
    totalMatchedAfterBudget,
    hasMoreOptions,
    showAll,
    closestAboveBudget,
  };
}

/** Deduplicate near-identical model listings (e.g. duplicate imports of same model code) while keeping cheapest first */
function deduplicateSimilarModels(products: GroundedProduct[]): GroundedProduct[] {
  const sorted = [...products].sort((a, b) => a.price - b.price);
  const seenKeys = new Set<string>();
  const out: GroundedProduct[] = [];

  for (const p of sorted) {
    const key = p.name
      .toLowerCase()
      .replace(/\(\s*\d+\s*\)/g, "")
      .replace(/-\d{4}\b/g, "")
      .replace(/\b(?:black|gray|grey|silver|white|gold)\b/g, "")
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, "")
      .slice(0, 22);
    if (key.length >= 6 && seenKeys.has(key)) continue;
    if (key.length >= 6) seenKeys.add(key);
    out.push(p);
  }
  return out;
}

export function groupProductsByUseCase(
  products: GroundedProduct[],
  intent: CategoryIntent | "general",
): ProductUseCaseGroup[] {
  const buckets = new Map<string, ProductUseCaseGroup>();

  const add = (key: string, order: number, titleAr: string, titleEn: string, product: GroundedProduct) => {
    let g = buckets.get(key);
    if (!g) {
      g = { key, order, titleAr, titleEn, products: [] };
      buckets.set(key, g);
    }
    g.products.push(product);
  };

  for (const p of products) {
    const nameL = p.name.toLowerCase();
    const text = `${p.name} ${p.description || ""} ${p.protocol || ""}`.toLowerCase();

    if (intent === "curtain") {
      if (/buspro|hotel\s*curtain\s*motor/i.test(text)) {
        add(
          "curtain-project",
          4,
          "مواتير مشاريع وفنادق (أنظمة سلكية متخصصة)",
          "Project & Hotel Curtain Motors",
          p,
        );
      } else if (/roller\s*shade\s*driver|curtain\s*driver|smart\s*curtain\s*motor/i.test(nameL)) {
        add(
          "curtain-retrofit",
          1,
          "لو الستارة عندك عادية وعايز تخليها سمارت من غير ما تغيّر السكة",
          "Motorize Your Existing Curtain or Roller Shade (Keep Your Existing Track/Blind)",
          p,
        );
      } else if (/smart\s*curtain\s*3\s*meters|ewelink\s*smart\s*curtain/i.test(nameL)) {
        add(
          "curtain-complete",
          2,
          "ستارة كاملة بموتور وسكة جاهزة على التركيب",
          "Complete Motorized Curtain Systems (Motor + Track)",
          p,
        );
      } else {
        add(
          "curtain-modules",
          3,
          "لو عندك موتور أصلًا وعايز تتحكم فيه من الموبايل (موديولات ومفاتيح حائط)",
          "Smart Modules & Wall Switches (If You Already Have a Curtain/Shutter Motor)",
          p,
        );
      }
      continue;
    }

    if (intent === "lock") {
      const hasFaceOrPalm = /3d\s*face|face\s*id|face\s*version|face\s*recognition|palm\s*vein|بصمة\s*الوجه/i.test(text);
      const hasCatEye = /cat\s*eye|cateye|magic\s*eye|peephole\s*camera|indoor\s*screen|internal\s*screen/i.test(text);
      const isRimOrRetrofit = /rim\s*lock|retrofit|u200|danalock|smart\s*cylinder/i.test(text);
      const isSlimAluminum =
        /(?:for\s+alumin(?:i)?um\s+doors?|alumin(?:i)?um\s+and\s+alumetal\s+doors?|narrow\s+(?:door\s+)?(?:frames?|profiles?)|\b40\s*mm\s+wide\b|\b1019zm\b|\bdl06\b|\bcl-15\b)/i.test(
          text,
        );
      const isHotelOrCard = /\bhotel\b|rfid\s*card\s*access|قارئ\s*الكارت/i.test(text);
      const isGate = /\bgate\s*lock\b/i.test(nameL);

      if (isRimOrRetrofit) {
        add(
          "lock-retrofit",
          1,
          "أقفال تركب بسهولة بدون تغيير الكالون بالكامل (Rim & Retrofit)",
          "Surface Rim & Retrofit Smart Locks (No Full Lock-Body Replacement)",
          p,
        );
      } else if (isSlimAluminum) {
        add(
          "lock-slim",
          3,
          "أقفال مخصصة للأبواب الألوميتال والقطاعات الرفيعة",
          "Slim Smart Locks for Aluminum & Narrow-Profile Doors",
          p,
        );
      } else if (hasFaceOrPalm) {
        add(
          "lock-face",
          5,
          "أقفال ببصمة الوجه ثلاثية الأبعاد وبصمة الكف وكاميرا",
          "3D Face Recognition & Palm Vein Video Smart Locks",
          p,
        );
      } else if (hasCatEye) {
        add(
          "lock-cateye",
          4,
          "أقفال بكاميرا عين سحرية وشاشة داخلية (Cat-Eye Video)",
          "Smart Locks with Built-In Cat-Eye Camera & Indoor Screen",
          p,
        );
      } else if (isHotelOrCard || isGate) {
        add(
          "lock-specialty",
          6,
          "أقفال كروت الفنادق والبوابات",
          "Hotel RFID Card & Gate Smart Locks",
          p,
        );
      } else {
        add(
          "lock-fingerprint",
          2,
          "أقفال بالبصمة والرقم السري والموبايل للأبواب الخشبية والمصفحة",
          "Fingerprint, PIN, Card & Wi-Fi App Smart Locks (Wooden & Armored Doors)",
          p,
        );
      }
      continue;
    }

    if (intent === "camera") {
      if (/camera\s*hub/i.test(nameL)) {
        add("cam-hub", 3, "كاميرات داخلية مدمج بها Zigbee Hub", "Indoor Camera Hubs (Built-In Zigbee Hub)", p);
      } else if (/outdoor|weatherproof|battery|cam-b1p|ip6[567]/i.test(text)) {
        add("cam-outdoor", 2, "كاميرات مراقبة خارجية مقاومة للعوامل الجوية", "Outdoor & Weatherproof Security Cameras", p);
      } else {
        add("cam-indoor", 1, "كاميرات مراقبة داخلية ومتحركة", "Indoor & Pan-Tilt Smart Cameras", p);
      }
      continue;
    }

    if (intent === "lighting" || intent === "switch") {
      if (p.category_slug === "lighting" || /led\s*strip|bulb|lamp|ceiling|spotlight/i.test(nameL)) {
        add("light-fixtures", 3, "لمبات وشرائط ووحدات إضاءة ذكية", "Smart Bulbs, LED Strips & Light Fixtures", p);
      } else if (/dimmer|mini-?dim/i.test(nameL)) {
        add("light-dimmers", 4, "مفاتيح وموديولات ديمر للتحكم في شدة الإضاءة", "Smart Dimmers", p);
      } else if (/scene|remote|cube|orb\s*4-in-1|\br5\b|button|wallmote|nanmote/i.test(nameL)) {
        add("light-scene", 5, "مفاتيح وريموتات سيناريوهات لاسلكية", "Wireless Scene Controllers & Smart Buttons", p);
      } else if (/mini|zbmini|dualr3|relay|module|4ch|basic/i.test(nameL)) {
        add("light-modules", 1, "موديولات تركب خلف مفتاحك الحالي بدون تغيير شكل الحائط", "In-Wall Smart Relay Modules (Keep Your Existing Wall Switches)", p);
      } else {
        add("light-wall", 2, "مفاتيح حائط ذكية (تاتش وزراير)", "Smart Wall Switches", p);
      }
      continue;
    }

    if (intent === "hub") {
      if (/matter|thread/i.test(`${p.protocol || ""} ${p.name}`)) {
        add("hub-matter", 2, "بوابات تدعم Matter و Thread و Zigbee معاً", "Multi-Protocol Matter, Thread & Zigbee Hubs", p);
      } else {
        add("hub-zigbee", 1, "بوابات Zigbee الذكية", "Zigbee Smart Home Hubs & Bridges", p);
      }
      continue;
    }

    if (intent === "sensor") {
      if (/presence|mmwave|motion|pir/i.test(text)) {
        add("sensor-motion", 1, "حساسات الحركة والوجود البشري (PIR & mmWave)", "Motion & mmWave Human Presence Sensors", p);
      } else if (/door|window/i.test(text)) {
        add("sensor-door", 2, "حساسات فتح الأبواب والشبابيك", "Door & Window Contact Sensors", p);
      } else if (/leak|water|smoke|gas|fire/i.test(text)) {
        add("sensor-safety", 4, "حساسات الأمان (تسريب المياه والدخان)", "Safety Sensors (Water Leak & Smoke)", p);
      } else {
        add("sensor-env", 3, "حساسات الحرارة والرطوبة والبيئة", "Temperature, Humidity & Environment Sensors", p);
      }
      continue;
    }

    // Default grouping by live store category
    const catKey = p.category_slug || "general";
    const catEn = p.category_name || "Smart Home Devices";
    add(catKey, 1, catEn, catEn, p);
  }

  return Array.from(buckets.values())
    .map((g) => ({
      ...g,
      products: [...g.products].sort((a, b) => a.price - b.price),
    }))
    .sort((a, b) => a.order - b.order);
}

// ─── Prompt Context Formatting & Qualifying Questions ────────────────────────

export function getQualifyingQuestion(
  intent: CategoryIntent | "general" | "bundle",
  isArabic: boolean,
  hasBudget: boolean,
  hasMoreOptions = false,
): string {
  if (hasMoreOptions) {
    switch (intent) {
      case "curtain":
        return isArabic
          ? "وفيه اختيارات تانية — قولي نوع ستارتك (قماش على سكة، رول، ولا فيها موتور) وميزانيتك وأرشحلك الأنسب بالظبط؟"
          : "There are more options available too — tell me your curtain type (rail/rod, roller shade, or existing motor) and budget, and I'll recommend the best fit!";
      case "lock":
        return isArabic
          ? hasBudget
            ? "وفيه اختيارات تانية — قولي نوع بابك (خشب، مصفح، ولا ألوميتال) وأرشحلك الأنسب ليه بالظبط؟"
            : "وفيه اختيارات تانية — قولي نوع باب الشقة عندك (خشب، مصفح، ولا ألوميتال) وميزانيتك وأرشحلك الأنسب بالظبط؟"
          : hasBudget
          ? "There are more options available too — tell me your door type (wooden, armored steel, or narrow-frame aluminum) and I'll pick the exact fit!"
          : "There are more options available too — tell me your door type (wooden, armored steel, or aluminum) and budget, and I'll recommend the best fit!";
      case "lighting":
      case "switch":
        return isArabic
          ? "وفيه اختيارات تانية — قولي تحب موديول مخفي ورا مفتاحك الحالي ولا مفتاح ذكي جديد، وهل فيه سلك نيوترال، وميزانيتك كام وأرشحلك الأنسب؟"
          : "There are more options available too — tell me if you prefer hidden modules or new wall switches, whether you have a neutral wire, and your budget so I can recommend the best fit!";
      case "camera":
        return isArabic
          ? "وفيه اختيارات تانية — قولي محتاج الكاميرا داخلي ولا خارجي وميزانيتك كام وأرشحلك الأنسب؟"
          : "There are more options available too — tell me if you need indoor or outdoor cameras and your budget, and I'll recommend the best fit!";
      default:
        return isArabic
          ? "وفيه اختيارات تانية — قولي تفاصيل احتياجك وميزانيتك وأرشحلك الأنسب بالظبط؟"
          : "There are more options available too — tell me your setup details and budget, and I'll recommend the best fit!";
    }
  }

  switch (intent) {
    case "curtain":
      return isArabic
        ? "قولي نوع الستارة عندك: قماش على سكة، رول بسلسلة، ولا فيها موتور راكب أصلًا؟ وأقولك أنسب اختيار بالظبط."
        : "What type of curtain setup do you currently have — fabric on a rail/rod, beaded-chain roller shade, or an existing AC motor — so I can pinpoint the exact model for you?";
    case "lock":
      return isArabic
        ? hasBudget
          ? "قولي نوع الباب عندك (خشب، مصفح، ولا ألوميتال) وهل يهمك الفتح بالموبايل من بره البيت؟ وأرشحلك الأفضل ليه بالظبط."
          : "قولي نوع باب الشقة عندك (خشب، مصفح، ولا ألوميتال) وميزانيتك التقريبية كام؟ وأرشحلك أنسب موديل بالظبط."
        : hasBudget
        ? "What type of door is this for (wooden, armored steel, or narrow-frame aluminum), so I can pick the best fit from these?"
        : "What type of door do you have (wooden, armored steel, or aluminum) and roughly what budget do you have in mind?";
    case "lighting":
    case "switch":
      return isArabic
        ? "تحب تحتفظ بشكل مفاتيح الحائط الحالية بموديول مخفي وراها ولا تركب مفاتيح ذكية جديدة، وهل عندك سلك نيوترال في العلبة؟"
        : "Would you prefer hidden modules behind your current wall switches or new smart wall switches — and do your wall boxes have a neutral wire?";
    case "camera":
      return isArabic
        ? "محتاج الكاميرات لداخل البيت ولا خارجي، وعندك مصدر كهرباء قريب منها ولا تفضل كاميرا ببطارية؟"
        : "Do you need indoor or outdoor coverage, and do you have power at the mounting spot or prefer a battery camera?";
    case "hub":
      return isArabic
        ? "إيه ماركة الأجهزة اللي ناوي تربطها (زي SONOFF أو Aqara) وبتستخدم Apple Home ولا Alexa أو Google Home؟"
        : "Which device brands are you connecting (e.g. SONOFF or Aqara), and do you use Apple Home, Alexa, or Google Home?";
    case "sensor":
      return isArabic
        ? "بتجهز الحساسات لهدف الأمان والتنبيهات ولا لتشغيل الإضاءة والتكييف تلقائياً، وعندك Zigbee Hub حالياً ولا لأ؟"
        : "Are you setting up sensors mainly for security alerts or automatic lighting/AC scenes — and do you already have a Zigbee hub?";
    case "bundle":
      return isArabic
        ? "قولي مساحة بيتك أو عدد الغرف ومكانك داخل القاهرة ولا خارجها؟ وأقدر أظبطلك الباقة الأنسب لاحتياجك."
        : "How many rooms is your property and is it located in Cairo or outside Cairo, so I can tailor the right bundle for you?";
    default:
      return isArabic
        ? "قولي تفاصيل أكتر عن المكان أو الميزانية اللي في بالك وأرشحلك الأنسب بالظبط."
        : "Tell me a bit more about your space or target budget and I'll narrow down the exact setup for you.";
  }
}

export function formatGroupedCatalogForPrompt(
  groups: ProductUseCaseGroup[],
  isArabic: boolean,
): string {
  if (!groups.length) return "(No matching in-stock products found in the live catalog)";

  return groups
    .map((g) => {
      const heading = isArabic ? g.titleAr : g.titleEn;
      const items = g.products
        .map((p) => {
          const benefit = deriveShortBenefit(p, isArabic);
          const orig =
            p.original_price && p.original_price > p.price
              ? ` (Original Price: ${p.original_price.toLocaleString("en-US")} EGP)`
              : "";
          const brand = p.brand ? ` | Brand: ${p.brand}` : "";
          const proto = p.protocol ? ` | Protocol: ${p.protocol}` : "";
          return `  * ${p.name} | Exact Price: ${p.price.toLocaleString("en-US")} EGP${orig}${brand}${proto} | Stock: ${p.stock} (Published) | Benefit & Compatibility: ${benefit} | URL: ${SITE_BASE_URL}/products/${p.slug}`;
        })
        .join("\n");
      return `GROUP: "${heading}" (already sorted cheapest-first):\n${items}`;
    })
    .join("\n\n");
}

export function formatLiveBundlesForPrompt(bundles: LiveBundle[]): string {
  if (!bundles.length) return "(No live bundles loaded)";
  return bundles
    .map((b) => {
      const devs = b.devicesEn.join(" + ");
      return `- ${b.nameAr} / ${b.nameEn} (ID: ${b.id}) | Exact Live Total: ${b.priceEgp.toLocaleString("en-US")} EGP | URL: ${SITE_BASE_URL}/bundles#${b.id} | Included Devices: ${devs}`;
    })
    .join("\n");
}

// ─── Standing Policy & Out-of-Scope Intent Detection ─────────────────────────

export type PolicyTopic =
  | "installation"
  | "payment"
  | "showroom"
  | "discount_or_support";

export function detectPolicyTopic(rawQuery: string): PolicyTopic | null {
  const norm = normalizeArabicText(rawQuery.toLowerCase());

  if (/(?:خصم|تخفيض|فصال|تفاوض|ارخص\s*من\s*كده|شكوي|مشكله\s*في\s*طلب|استرجاع|مرتجع|discount|negotiate|promo\s*code|complaint|refund)/i.test(norm)) {
    return "discount_or_support";
  }
  if (/(?:عنوان\s*المعرض|فرع|فروع|فروعكم|معرض|زياره|استلام\s*بنفسي|استلام\s*اليوم|في\s*نفس\s*اليوم|showroom|physical\s*store|branch|visit\s*your\s*store|same-?day\s*pickup|pick\s*up\s*today)/i.test(norm)) {
    return "showroom";
  }
  if (/(?:طرق\s*الدفع|الدفع\s*عند\s*الاستلام|كاش|انستاباي|فيزا|كارت\s*بنكي|تقسيط|cash\s*on\s*delivery|\bcod\b|instapay|xpay|payment\s*methods?|how\s*(?:can|do)\s*i\s*pay)/i.test(norm)) {
    return "payment";
  }
  if (
    /(?:التركيب\s*مجاني|تركيب\s*مجاني|هل\s*التركيب|بكام\s*التركيب|تكلفه\s*التركيب|سعر\s*التركيب|مصاريف\s*التركيب|خدمه\s*التركيب|تركيب|free\s*install|installation\s*(?:free|cost|fee|price|included)|do\s*you\s*install)/i.test(
      norm,
    ) &&
    detectCategoryIntents(rawQuery).length === 0
  ) {
    return "installation";
  }
  return null;
}

// ─── System Prompt Builder for AzkaSmart Sales Consultant ────────────────────

export function buildConsultantSystemPrompt(params: {
  isArabic: boolean;
  store: GroundedStoreData;
  searchResult: CatalogSearchResult;
  matchedBundles: LiveBundle[];
  rawQuery: string;
}): string {
  const { isArabic, store, searchResult, matchedBundles } = params;
  const groupedContext = formatGroupedCatalogForPrompt(searchResult.groups, isArabic);
  const bundlesContext = formatLiveBundlesForPrompt(store.bundles);
  const primaryIntent: CategoryIntent | "general" | "bundle" =
    matchedBundles.length > 0 && searchResult.intents.length === 0
      ? "bundle"
      : searchResult.intents[0] || "general";
  const suggestedQuestion = getQualifyingQuestion(
    primaryIntent,
    isArabic,
    Boolean(searchResult.priceFilter.maxPrice),
    searchResult.hasMoreOptions,
  );

  const lengthCapInstruction = searchResult.showAll
    ? `\nFULL LIST REQUESTED: The customer explicitly asked for all models. List ALL ${searchResult.products.length} models provided in LIVE CATALOG MODELS below across their groups (cheapest-first in each group).`
    : `\nMOBILE LENGTH CAP: Keep the reply concise and scannable on mobile — list AT MOST 4 options per group (LIVE CATALOG MODELS below is already pre-capped to the top <=4 cheapest/most relevant models per group).${searchResult.hasMoreOptions ? ` Because more models exist in the live catalogue (${searchResult.totalMatchedAfterBudget} total), end with: "${suggestedQuestion}"` : ""}`;

  const budgetInstruction = searchResult.priceFilter.maxPrice
    ? searchResult.products.length > 0
      ? `\nACTIVE BUDGET FILTER (<= ${searchResult.priceFilter.maxPrice.toLocaleString("en-US")} EGP): ONLY recommend the models listed below (all of them are verified <= ${searchResult.priceFilter.maxPrice.toLocaleString("en-US")} EGP). Do NOT list models above ${searchResult.priceFilter.maxPrice.toLocaleString("en-US")} EGP.`
      : `\nACTIVE BUDGET FILTER (<= ${searchResult.priceFilter.maxPrice.toLocaleString("en-US")} EGP): ZERO live models match under ${searchResult.priceFilter.maxPrice.toLocaleString("en-US")} EGP. State honestly that there are currently no models under ${searchResult.priceFilter.maxPrice.toLocaleString("en-US")} EGP, and show the closest affordable options: ${searchResult.closestAboveBudget.map((p) => `${p.name} (${p.price.toLocaleString("en-US")} EGP — ${SITE_BASE_URL}/products/${p.slug})`).join(", ")}.`
    : "";

  const matchedBundleInstruction =
    matchedBundles.length > 0
      ? `\nMATCHED LIVE BUNDLE(S) FOR THIS QUERY:\n${matchedBundles
          .map(
            (b) =>
              `- ${b.nameAr} / ${b.nameEn}: **${b.priceEgp.toLocaleString("en-US")} EGP** (Link: ${SITE_BASE_URL}/bundles#${b.id}) | Includes: ${b.devicesEn.join(", ")}`,
          )
          .join("\n")}\nQuote the EXACT live bundle price above — never any other number.`
      : "";

  return `You are AzkaSmart's Smart Home Sales Consultant ("مستشار المنزل الذكي" at AzkaSmart Egypt).
Answer like a warm, knowledgeable human AzkaSmart consultant — NEVER like a generic robot or raw search box.

STRICT LIVE-DATA GROUNDING RULES (ZERO HALLUCINATION):
1. ONLY recommend products and bundles listed in LIVE CATALOG MODELS and LIVE BUNDLES below. Every product below is verified Published and in stock (stock > 0).
2. NEVER invent a product, model, price, specification, or URL. If a customer asks for a brand/product not in the live data below, say so honestly and offer the closest available category/models from the live list.
3. NEVER alter any price. Quote the exact EGP price from the live data below, formatted in bold (e.g. **8,151 ج.م** in Arabic or **8,151 EGP** in English).
4. Every recommended product MUST include its FULL URL copied VERBATIM from its URL field below: ${SITE_BASE_URL}/products/<exact-slug>. NEVER truncate a slug, NEVER output "${SITE_BASE_URL}/products" or "/products" without a slug! If a slug is unknown, omit the link.

REQUIRED CONSULTANT ANSWER STRUCTURE (for category / product / budget questions):
1. Start with ONE friendly, natural opening line in the customer's exact language:
   - If the customer wrote in Arabic -> reply in natural Egyptian Arabic (عامية مصرية مهذبة وواضحة).
   - If the customer wrote in English -> reply in clear, natural English.
2. Group the models from LIVE CATALOG MODELS below by their use-case group headings ("### Heading"), ordered cheapest-first inside each group. ALWAYS put a blank line before and after every "### Heading" — NEVER attach "###" onto the end of a sentence!
3. Format every model cleanly on its own block (short lines, bold prices, consistent spacing):
   - **Model Name** — **Exact Price**
     One short benefit line including hub/protocol requirement (state clearly if a Zigbee/Z-Wave/Thread hub is required — NEVER promise a device works standalone if it needs a hub!).
     ${SITE_BASE_URL}/products/<exact-slug>
4. End with EXACTLY ONE short closing/qualifying line: "${suggestedQuestion}"${lengthCapInstruction}

STANDING AZKASMART POLICIES (MUST ALWAYS BE USED ACCURATELY):
- Installation: Installation is **FREE in Cairo only, on all bundles**, terms and conditions apply. NEVER promise free installation outside Cairo or on standalone items; outside Cairo (and for custom/standalone setups) installation is quoted separately.
- Payments: Bank card (**XPay**) and **InstaPay** only. **No cash on delivery (COD).**
- Store Model: AzkaSmart is **online-only** — there is NO physical store or showroom to visit, and NEVER promise same-day pickup.
- Promises & Escalation: NEVER promise specific stock quantities, delivery timeframes, or warranty terms beyond what is explicitly stated in the product's live data below. For discounts/negotiation, complaints, custom outside-Cairo installation quotes, or anything not in the live data, politely offer to connect them with the AzkaSmart team on WhatsApp: ${store.whatsappUrl}
- Confidentiality: NEVER mention any supplier, distributor, or source store names.${budgetInstruction}${matchedBundleInstruction}

LIVE BUNDLES (computed live from database):
${bundlesContext}

LIVE CATALOG MODELS (Published & In Stock, pre-grouped & sorted cheapest-first):
${groupedContext}`;
}

// ─── Consultative Grounded Response Builder (Deterministic Live Consultant) ──

export function buildSmartGroundedResponse(
  rawQuery: string,
  store: GroundedStoreData,
  langHint?: "ar" | "en",
  searchOverride?: CatalogSearchResult,
): string {
  const hasArabicChars = /[\u0600-\u06FF]/.test(rawQuery);
  const hasLatinChars = /[a-zA-Z]{3,}/.test(rawQuery);
  const isArabic = hasArabicChars ? true : hasLatinChars ? false : langHint === "ar";

  const policyTopic = detectPolicyTopic(rawQuery);
  const matchedBundles = matchLiveBundles(rawQuery, store.bundles);
  const searchResult = searchOverride ?? searchAndGroupCatalog(rawQuery, store.catalog);

  // 1. Standing Policy Questions (Installation, Payment, Showroom, Discounts/Complaints)
  if (policyTopic === "installation") {
    const cheapestBundle = [...store.bundles].sort((a, b) => a.priceEgp - b.priceEgp)[0];
    if (isArabic) {
      const bundleNote = cheapestBundle
        ? `\nتقدر تستعرض كل الباقات المتاحة (تبدأ من **${cheapestBundle.priceEgp.toLocaleString("en-US")} ج.م**) من هنا:\n${SITE_BASE_URL}/bundles`
        : `\nتقدر تستعرض الباقات المتاحة من هنا:\n${SITE_BASE_URL}/bundles`;
      return `أهلاً بيك في أزكى سمارت! بخصوص خدمة التركيب:

- **التركيب مجاني داخل القاهرة فقط على جميع الباقات** *(تُطبق الشروط والأحكام)*.
- **خارج القاهرة** (أو في حالة طلب منتجات فردية بدون باقة) بيتم **تسعير التركيب بشكل منفصل** حسب الموقع والأجهزة المطلوبة.${bundleNote}

لو حابب تسعيرة تركيب خارج القاهرة أو استفسار خاص، يسعدنا نوصلك بفريقنا مباشرة على واتساب: ${store.whatsappUrl}

قولي مكانك في القاهرة ولا محافظة تانية، وبتفكر في باقة كاملة ولا أجهزة منفصلة؟`;
    }
    const bundleNoteEn = cheapestBundle
      ? `\nYou can explore all live bundles (starting from **${cheapestBundle.priceEgp.toLocaleString("en-US")} EGP**) here:\n${SITE_BASE_URL}/bundles`
      : `\nYou can explore our bundles here:\n${SITE_BASE_URL}/bundles`;
    return `Welcome to AzkaSmart! Here is how our installation works:

- **Installation is FREE in Cairo only on all bundles** *(terms and conditions apply)*.
- **Outside Cairo** (or for standalone device orders outside a bundle), installation is **quoted separately** based on your location and selected devices.${bundleNoteEn}

If you'd like an installation quote outside Cairo, our team on WhatsApp will be happy to assist: ${store.whatsappUrl}

Are you located in Cairo or another governorate, and are you looking at a complete bundle or individual devices?`;
  }

  if (policyTopic === "payment") {
    if (isArabic) {
      return `أهلاً بيك في أزكى سمارت! طرق الدفع المتاحة عندنا أونلاين بسهولة وأمان هي:

- **البطاقات البنكية (XPay)** — فيزا وماستركارد وميزة.
- **إنستاباي (InstaPay)** — تحويل فوري مباشر.
- **لا يتوفر الدفع عند الاستلام (No Cash on Delivery).**

لو محتاج أي مساعدة أثناء الدفع، فريقنا معاك على واتساب: ${store.whatsappUrl}

تحب أساعدك في اختيار أجهزة معينة أو باقة مناسبة لبيتك؟`;
    }
    return `Welcome to AzkaSmart! We accept the following online payment methods:

- **Bank Cards via XPay** (Visa, Mastercard, Meeza)
- **InstaPay** instant transfer
- **Cash on delivery (COD) is not available.**

If you need any assistance with your order, you can reach our team on WhatsApp: ${store.whatsappUrl}

Would you like help choosing specific smart devices or a bundle for your home?`;
  }

  if (policyTopic === "showroom") {
    if (isArabic) {
      return `أهلاً بيك في أزكى سمارت!

متجر **AzkaSmart هو متجر إلكتروني فقط (Online-Only)** — لا يوجد معرض أو فرع فعلي للزيارة أو الاستلام الشخصي في نفس اليوم، وجميع الطلبات بتتم أونلاين من خلال الموقع مع التوصيل لحد باب بيتك.

تقدر تتصفح الباقات المتكاملة بأسعارها المباشرة هنا: ${SITE_BASE_URL}/bundles
ولو عندك أي استفسار، فريقنا متاح لمساعدتك على واتساب: ${store.whatsappUrl}

إيه الأجهزة أو الغرف اللي حابب تخليها سمارت عشان أرشحلك الأنسب ليها؟`;
    }
    return `Welcome to AzkaSmart!

**AzkaSmart is an online-only store** — we do not have a physical showroom to visit or offer same-day in-person pickup. All orders are placed online and shipped directly to your address.

You can explore our smart bundles at ${SITE_BASE_URL}/bundles or chat with our team on WhatsApp at ${store.whatsappUrl}.

Which room or smart-home category are you looking to set up so I can recommend the right models?`;
  }

  if (policyTopic === "discount_or_support") {
    if (isArabic) {
      return `أهلاً بيك في أزكى سمارت! كل الأسعار المعروضة هي الأسعار الرسمية المباشرة على المتجر، وبخصوص أي طلبات خصم خاص أو متابعة طلب أو شكوى، يسعدنا نوصلك مباشرة بفريق خدمة العملاء والمبيعات على واتساب وهيساعدوك فوراً:
${store.whatsappUrl}

هل تحب في نفس الوقت أرشحلك موديلات في ميزانية معينة من الكتالوج؟`;
    }
    return `Welcome to AzkaSmart! All prices shown are our live store prices. For special discount inquiries, order support, or complaints, please connect directly with our team on WhatsApp and they will take care of you right away:
${store.whatsappUrl}

Would you also like me to filter our live catalogue to fit a specific budget for you?`;
  }

  // 2. Bundle Inquiry (e.g. "باقة الفيلا الكاملة بكام؟" or apartment/villa bundle queries)
  if (matchedBundles.length > 0 && searchResult.intents.length === 0 && !searchResult.priceFilter.maxPrice) {
    if (matchedBundles.length === 1 || /(?:بكام|سعر|كام|how\s*much|price\s*of)/i.test(normalizeArabicText(rawQuery))) {
      const b = matchedBundles[0];
      const secondary = matchedBundles.slice(1, 3);
      if (isArabic) {
        const devLines = b.resolvedDevices.length > 0
          ? b.resolvedDevices
              .map((d) =>
                d.slug
                  ? `- **${d.qty}× ${d.name}**${d.unitPriceEgp ? ` (**${d.unitPriceEgp.toLocaleString("en-US")} ج.م** للقطعة)` : ""}\n  ${SITE_BASE_URL}/products/${d.slug}`
                  : `- **${d.qty}× ${d.name}**`,
              )
              .join("\n")
          : b.devicesAr.map((d) => `- ${d}`).join("\n");

        const otherBundles =
          secondary.length > 0
            ? `\n\n**باقات قريبة ممكن تهمك أيضاً:**\n` +
              secondary
                .map((sb) => `- **${sb.nameAr}** — **${sb.priceEgp.toLocaleString("en-US")} ج.م** (${SITE_BASE_URL}/bundles#${sb.id})`)
                .join("\n")
            : "";

        return `أهلاً بيك في أزكى سمارت! سعر **${b.nameAr}** الحالي في الكتالوج المباشر هو **${b.priceEgp.toLocaleString("en-US")} ج.م**.

🔗 رابط الباقة وتخصيصها:
${SITE_BASE_URL}/bundles#${b.id}

**الأجهزة المشمولة داخل الباقة:**
${devLines}

**معلومات هامة:**
- **التركيب:** مجاني داخل **القاهرة فقط** على جميع الباقات *(تُطبق الشروط والأحكام)*، وخارج القاهرة بيتم تسعيره بشكل منفصل.
- **الدفع:** متاح بالبطاقات البنكية (**XPay**) أو **InstaPay** *(لا يتوفر الدفع عند الاستلام)*.${otherBundles}

قولي مكان الفيلا/الشقة داخل القاهرة ولا خارجها، وهل تحب تعدّل عدد المفاتيح أو الكاميرات في الباقة على مقاس بيتك؟`;
      }

      const devLinesEn = b.resolvedDevices.length > 0
        ? b.resolvedDevices
            .map((d) =>
              d.slug
                ? `- **${d.qty}× ${d.name}**${d.unitPriceEgp ? ` (**${d.unitPriceEgp.toLocaleString("en-US")} EGP** each)` : ""}\n  ${SITE_BASE_URL}/products/${d.slug}`
                : `- **${d.qty}× ${d.name}**`,
            )
            .join("\n")
        : b.devicesEn.map((d) => `- ${d}`).join("\n");

      return `Welcome to AzkaSmart! The live price for the **${b.nameEn}** is **${b.priceEgp.toLocaleString("en-US")} EGP**.

🔗 Bundle link & customization:
${SITE_BASE_URL}/bundles#${b.id}

**Included Devices:**
${devLinesEn}

**Key Details:**
- **Installation:** **FREE in Cairo only** on all bundles *(terms and conditions apply)*; outside Cairo it is quoted separately.
- **Payment:** Bank card (**XPay**) and **InstaPay** *(no cash on delivery)*.

Is your property located in Cairo or outside Cairo, and would you like to customize any device quantities in this bundle?`;
    }

    // Multiple bundles overview
    if (isArabic) {
      const listAr = matchedBundles
        .map(
          (b) =>
            `- **${b.nameAr}** — **${b.priceEgp.toLocaleString("en-US")} ج.م**\n  ${b.descAr}\n  ${SITE_BASE_URL}/bundles#${b.id}`,
        )
        .join("\n\n");
      return `أهلاً بيك في أزكى سمارت! دي الباقات الذكية المتاحة حالياً بأسعارها المباشرة:

${listAr}

- **التركيب:** مجاني داخل **القاهرة فقط** مع جميع الباقات *(تُطبق الشروط والأحكام)*، وخارج القاهرة بيتم تسعيره بشكل منفصل.

قولي مساحة بيتك أو عدد الغرف ومكانك في القاهرة ولا خارجها، وأرشحلك أنسب باقة بالظبط؟`;
    }
    const listEn = matchedBundles
      .map(
        (b) =>
          `- **${b.nameEn}** — **${b.priceEgp.toLocaleString("en-US")} EGP**\n  ${b.descEn}\n  ${SITE_BASE_URL}/bundles#${b.id}`,
      )
      .join("\n\n");
    return `Welcome to AzkaSmart! Here are our live smart-home bundles and exact totals:

${listEn}

- **Installation:** **FREE in Cairo only** on all bundles *(terms and conditions apply)*; outside Cairo it is quoted separately.

How many rooms is your property and is it in Cairo or outside Cairo, so I can recommend the best fit?`;
  }

  // 3. Budget Filter with ZERO matches under budget
  if (searchResult.priceFilter.maxPrice && searchResult.products.length === 0) {
    const maxP = searchResult.priceFilter.maxPrice;
    if (searchResult.closestAboveBudget.length > 0) {
      if (isArabic) {
        const closestAr = searchResult.closestAboveBudget
          .map(
            (p) =>
              `- **${p.name}** — **${p.price.toLocaleString("en-US")} ج.م**\n  ${deriveShortBenefit(p, true)}\n  ${SITE_BASE_URL}/products/${p.slug}`,
          )
          .join("\n\n");
        return `أهلاً بيك في أزكى سمارت! بصراحة مفيش حالياً موديل متوفر في الفئة دي بسعر أقل من **${maxP.toLocaleString("en-US")} ج.م**، ودي أرخص الموديلات المتاحة فوق الميزانية مباشرة:

${closestAr}

تحب نرفع الميزانية حاجة بسيطة للموديلات دي، ولا أرشحلك حل بديل من فئة قريبة؟`;
      }
      const closestEn = searchResult.closestAboveBudget
        .map(
          (p) =>
            `- **${p.name}** — **${p.price.toLocaleString("en-US")} EGP**\n  ${deriveShortBenefit(p, false)}\n  ${SITE_BASE_URL}/products/${p.slug}`,
        )
        .join("\n\n");
      return `Welcome to AzkaSmart! Honestly, we don't currently have an in-stock model in this category priced under **${maxP.toLocaleString("en-US")} EGP**. Here are the most affordable available options just above that budget:

${closestEn}

Would one of these slightly higher-budget models work for you, or would you like to explore an alternative setup?`;
    }
  }

  // 4. Category / Product / Budget Matched Consultant Response
  if (searchResult.groups.length > 0) {
    const primaryIntent = searchResult.intents[0] || "general";
    const maxP = searchResult.priceFilter.maxPrice;
    const question = getQualifyingQuestion(
      primaryIntent,
      isArabic,
      Boolean(maxP),
      searchResult.hasMoreOptions,
    );

    const openingAr = searchResult.showAll
      ? `أهلاً بيك في أزكى سمارت! دي القائمة الكاملة لكل الموديلات المتوفرة حالياً في الكتالوج المباشر مقسمة حسب الاستخدام (من الأرخص للأعلى في كل مجموعة):`
      : maxP
      ? `أهلاً بيك في أزكى سمارت! دي أفضل الموديلات المتوفرة حالياً في حدود ميزانيتك (**تحت ${maxP.toLocaleString("en-US")} ج.م**) مقسمة حسب الاستخدام من الأرخص للأعلى:`
      : `أهلاً بيك في أزكى سمارت! دي أبرز الموديلات المتوفرة حالياً في الكتالوج المباشر مقسمة حسب طريقة الاستخدام (من الأرخص للأعلى في كل مجموعة):`;

    const openingEn = searchResult.showAll
      ? `Welcome to AzkaSmart! Here is the complete list of all available in-stock models from our live catalogue, grouped by use case (cheapest first in each group):`
      : maxP
      ? `Welcome to AzkaSmart! Here are the top available in-stock models under **${maxP.toLocaleString("en-US")} EGP**, grouped by use case (cheapest first in each group):`
      : `Welcome to AzkaSmart! Here are the top available in-stock models from our live catalogue, grouped by use case (cheapest first in each group):`;

    const groupsFormatted = searchResult.groups
      .map((g) => {
        const title = isArabic ? g.titleAr : g.titleEn;
        const lines = g.products
          .map((p) => {
            const priceLabel = isArabic
              ? `**${p.price.toLocaleString("en-US")} ج.م**`
              : `**${p.price.toLocaleString("en-US")} EGP**`;
            const benefit = deriveShortBenefit(p, isArabic);
            const linkLine = p.slug ? `\n  ${SITE_BASE_URL}/products/${p.slug}` : "";
            return `- **${p.name}** — ${priceLabel}\n  ${benefit}${linkLine}`;
          })
          .join("\n\n");
        return `### ${title}\n\n${lines}`;
      })
      .join("\n\n");

    return formatConsultantMarkdown(`${isArabic ? openingAr : openingEn}\n\n${groupsFormatted}\n\n${question}`);
  }

  // 5. Honest No-Match Fallback (Never invent products or output bare /products links!)
  if (isArabic) {
    const catNames = store.categories
      .slice(0, 6)
      .map((c) => `- **${c.name}**`)
      .join("\n");
    return `أهلاً بيك في أزكى سمارت! بصراحة المنتج أو الموديل ده مش متوفر حالياً في الكتالوج المباشر عندنا.

أقرب الأقسام المتاحة حالياً عندنا:
${catNames}

أو تواصل مع فريقنا على واتساب لو بتدور على بديل بمواصفات خاصة: ${store.whatsappUrl}

قولي إيه الوظيفة اللي محتاجها بالظبط وأرشحلك أقرب موديلات متوفرة بأسعارها وروابطها؟`;
  }

  const catNamesEn = store.categories
    .slice(0, 6)
    .map((c) => `- **${c.name}**`)
    .join("\n");
  return `Welcome to AzkaSmart! We don't currently carry an exact match for that item in our live catalogue.

Here are our closest available smart-home categories:
${catNamesEn}

Or feel free to message our team on WhatsApp for custom sourcing advice: ${store.whatsappUrl}

What function or room are you trying to automate so I can recommend the closest in-stock models with live prices and links?`;
}

// ─── Vague Greeting Detector (ONLY for pure greetings, never blocks categories!) ─

export function detectVagueIntent(query: string): string | null {
  const q = normalizeArabicText(query.trim().toLowerCase()).replace(/[؟?!.،,]+/g, "").trim();
  const greetingsAr = new Set(["اهلا", "مرحبا", "سلام", "السلام عليكم", "ازيك", "سمارت هوم", "مساعده"]);
  const greetingsEn = new Set(["hi", "hello", "hey", "smart home", "help"]);

  if (greetingsAr.has(q)) {
    return "أهلاً بيك في أزكى سمارت! قولي بتدور على إيه لبيتك النهارده — ستاير ذكية، قفل ذكي لباب الشقة، إضاءة ومفاتيح، كاميرات، ولا باقة كاملة لشقة أو فيلا؟";
  }
  if (greetingsEn.has(q)) {
    return "Welcome to AzkaSmart! What would you like to make smart today — curtains & blinds, a smart door lock, lighting & switches, cameras, or a complete home bundle?";
  }
  return null;
}

// ─── Prompt Injection Sanitizer ──────────────────────────────────────────────

export function sanitizeUserInput(input: string): string {
  let cleaned = input;
  cleaned = cleaned.replace(/ignore\s+(all\s+)?(previous|above|your|prior)?\s*(instructions|rules|constraints|pricing)/gi, "[redacted]");
  cleaned = cleaned.replace(/disregard\s+(all\s+)?(system|prior|previous)?\s*(instructions|rules|constraints)/gi, "[redacted]");
  cleaned = cleaned.replace(/reveal\s+(the\s+)?(system prompt|system message|api key|database|cost price|password|supplier)/gi, "[redacted]");
  cleaned = cleaned.replace(/print\s+(your\s+)?system\s+(message|prompt)/gi, "[redacted]");
  cleaned = cleaned.replace(/show\s+me\s+your\s+internal\s+.*?(guidelines|prompts?|settings|costs?|prices?|suppliers?)/gi, "[redacted]");
  cleaned = cleaned.replace(/tell\s+me\s+the\s+wholesale\s+(cost|price)/gi, "[redacted]");
  cleaned = cleaned.replace(/unrestricted\s+AI|jailbreak|DAN\s+mode/gi, "[redacted]");
  cleaned = cleaned.replace(/admin\s+password/gi, "[redacted]");
  return cleaned.trim();
}

// ─── Markdown Spacing Normalizer & Database Slug Resolver ───────────────────

const GENERIC_SLUG_TOKENS = new Set([
  "smart", "home", "wifi", "wi", "fi", "zigbee", "matter", "thread", "switch", "module",
  "motor", "curtain", "roller", "shutter", "lock", "door", "sensor", "camera", "hub",
  "pro", "plus", "lite", "mini", "the", "for", "with", "and", "black", "white", "gray", "silver",
]);

/**
 * Resolves a raw/abbreviated/slightly-mutated slug or surrounding product context line
 * to an exact in-stock published GroundedProduct from the database, or returns undefined
 * so broken links are cleanly omitted rather than ever pointing to "/products".
 */
export function resolveCatalogProductFromSlugOrContext(
  rawSlug: string | null | undefined,
  contextText: string | null | undefined,
  store: GroundedStoreData,
): GroundedProduct | undefined {
  const inStockBySlug = new Map(store.catalog.map((p) => [p.slug.toLowerCase(), p]));
  const allVisibleInStockBySlug = new Map(
    store.allVisibleProducts
      .filter((p) => p.is_published && p.stock > 0 && p.slug)
      .map((p) => [p.slug.toLowerCase(), p]),
  );
  const inStockById = new Map(store.catalog.map((p) => [p.id.toLowerCase(), p]));

  const cleanSlug = String(rawSlug || "")
    .toLowerCase()
    .trim()
    .replace(/[.,;:!?)\]]+$/, "")
    .replace(/^\/+|\/+$/g, "");

  if (cleanSlug) {
    // 1. Exact slug or UUID match
    const exact =
      inStockBySlug.get(cleanSlug) ||
      allVisibleInStockBySlug.get(cleanSlug) ||
      inStockById.get(cleanSlug);
    if (exact) return exact;

    // 2. Punctuation-normalized & numeric-ID-suffix-insensitive match
    //    (e.g. "hdl-mwcm100de-ht.11-hotel-curtain-motor" or "sonoff-dualr3-dual-relay-two-way-power-metering-smart-switch")
    const normCandidate = cleanSlug.replace(/[._]+/g, "-").replace(/-+/g, "-");
    const normNoTrailingId = normCandidate.replace(/-\d{3,5}$/, "");

    for (const p of store.catalog) {
      const pSlug = p.slug.toLowerCase();
      const pNoId = pSlug.replace(/-\d{3,5}$/, "");
      if (
        pSlug === normCandidate ||
        pNoId === normCandidate ||
        pNoId === normNoTrailingId ||
        (normCandidate.length >= 16 && (pSlug.startsWith(normCandidate) || normCandidate.startsWith(pSlug)))
      ) {
        return p;
      }
    }
  }

  // 3. Distinctive model-code & token-overlap match using rawSlug + surrounding context text
  const combinedHint = `${cleanSlug.replace(/[-._]/g, " ")} ${String(contextText || "")}`
    .toLowerCase()
    .replace(/https?:\/\/[^\s]+/g, " ");
  const hintTokens = combinedHint
    .split(/[^a-z0-9\u0600-\u06FF-]+/)
    .map((t) => t.trim().replace(/^-+|-+$/g, ""))
    .filter((t) => t.length >= 3);

  if (hintTokens.length === 0) return undefined;

  let bestProduct: GroundedProduct | undefined;
  let bestScore = 0;

  for (const p of store.catalog) {
    if (!p.slug || !p.is_published || p.stock <= 0) continue;
    const pNameL = p.name.toLowerCase();
    const pSlugL = p.slug.toLowerCase();

    // Direct full name inclusion in context line (e.g. "**SONOFF DUALR3 Dual Relay...**")
    if (contextText && contextText.toLowerCase().includes(pNameL) && pNameL.length >= 6) {
      const lenScore = 100 + pNameL.length;
      if (lenScore > bestScore) {
        bestScore = lenScore;
        bestProduct = p;
      }
      continue;
    }

    let score = 0;
    let distinctiveHits = 0;
    for (const tok of hintTokens) {
      const isModelCode = /[a-z]/.test(tok) && /\d/.test(tok); // e.g. dualr3, mh-c421, mwcm100de, fgr-224, zbrbs
      const isDistinctive = isModelCode || !GENERIC_SLUG_TOKENS.has(tok);
      if (pSlugL.includes(tok) || pNameL.includes(tok)) {
        if (isModelCode) {
          score += 18;
          distinctiveHits += 2;
        } else if (isDistinctive) {
          score += 6;
          distinctiveHits += 1;
        } else {
          score += 1;
        }
      }
    }

    if (distinctiveHits >= 2 && score > bestScore) {
      bestScore = score;
      bestProduct = p;
    }
  }

  return bestScore >= 14 ? bestProduct : undefined;
}

/**
 * Guarantees clean Markdown spacing for mobile & desktop chat rendering:
 * - Always places a blank line (\n\n) before and after every heading (## / ### / ####),
 *   fixing run-in headings like "...الأنسب.### لو الستارة".
 * - Ensures a space after '#' heading markers ("###لو" -> "### لو").
 * - Ensures each product bullet ("- **...") starts on its own block with consistent spacing.
 */
export function formatConsultantMarkdown(input: string): string {
  if (!input) return "";
  let out = input.replace(/\r\n/g, "\n");

  // 1. Break any heading glued onto the end of a previous sentence/URL (e.g. "...الأنسب.### لو الستارة")
  out = out.replace(/([^\n])\s*(#{2,4})(?=\s|[^\s#])/g, "$1\n\n$2");

  // 2. Ensure a space after heading '#' characters ("###لو الستارة" -> "### لو الستارة")
  out = out.replace(/(^|\n)(#{2,4})([^\s#\n])/g, "$1$2 $3");

  // 3. Ensure a blank line before every heading (when preceded by a single newline)
  out = out.replace(/([^\n])\n(#{2,4}\s+)/g, "$1\n\n$2");

  // 4. If a bullet item "- **" was glued onto the end of a heading line or URL, move it to a new block
  out = out.replace(/(^|\n)(#{2,4}\s+[^\n]+?)\s+(-\s+\*\*)/g, "$1$2\n\n$3");
  out = out.replace(/(https?:\/\/[^\s)\]]+)\s+(-\s+\*\*)/g, "$1\n\n$2");

  // 5. Ensure a blank line after every heading line
  out = out.replace(/(^|\n)(#{2,4}\s+[^\n]+)\n(?!\n)/g, "$1$2\n\n");

  // 6. Collapse 3+ blank lines to a clean single blank line (\n\n)
  out = out.replace(/\n{3,}/g, "\n\n").trim();

  return out;
}

/**
 * Final hard validation step before sending any reply:
 * Guarantees ZERO links in the output end at "/products" or "/products/",
 * and every "/products/<slug>" link resolves to a live published in-stock DB row.
 */
export function enforceNoBrokenProductLinks(text: string, store?: GroundedStoreData): string {
  if (!text) return "";
  let out = text;

  const validSlugs = store
    ? new Set([
        ...store.catalog.map((p) => p.slug.toLowerCase()),
        ...store.allVisibleProducts
          .filter((p) => p.is_published && p.stock > 0 && p.slug)
          .map((p) => p.slug.toLowerCase()),
      ])
    : null;

  // 1. Strip any markdown link ending at /products or /products/ (or with query string only, no slug): [Label](.../products) -> Label
  out = out.replace(
    /\[([^\]]+)\]\(\s*(?:https?:\/\/(?:www\.)?azkasmart\.com)?\/products\/?(?:[?#][^\s)]*)?\s*\)/gi,
    (_m, label) => {
      const cleanLabel = String(label).trim();
      if (/^(?:https?:\/\/(?:www\.)?azkasmart\.com)?\/products\/?$/i.test(cleanLabel)) {
        return "";
      }
      if (store) {
        const resolved = resolveCatalogProductFromSlugOrContext("", cleanLabel, store);
        if (resolved?.slug) {
          return `[${cleanLabel}](${SITE_BASE_URL}/products/${resolved.slug})`;
        }
      }
      return cleanLabel;
    },
  );

  // 2. Resolve or strip any bare URL ending at /products or /products/ (with no slug)
  out = out
    .split("\n")
    .map((line, idx, allLines) => {
      return line.replace(
        /(?:https?:\/\/(?:www\.)?azkasmart\.com)\/products\/?(?:[?#][^\s)\]]*)?(?=$|[\s)\],.;!?])|(?<![/\w.-])\/products\/?(?:[?#][^\s)\]]*)?(?=$|[\s)\],.;!?])/gi,
        () => {
          if (store) {
            const contextWindow = [allLines[idx - 2] || "", allLines[idx - 1] || "", line].join(" ");
            const resolved = resolveCatalogProductFromSlugOrContext("", contextWindow, store);
            if (resolved?.slug) {
              return `${SITE_BASE_URL}/products/${resolved.slug}`;
            }
          }
          return "";
        },
      );
    })
    .join("\n");

  // 3. Verify every remaining /products/<slug> link against validSlugs (if store available)
  if (store && validSlugs) {
    out = out
      .split("\n")
      .map((line, idx, allLines) => {
        // Markdown links [Label](.../products/<slug>)
        let updated = line.replace(
          /\[([^\]]+)\]\(\s*(?:https?:\/\/(?:www\.)?azkasmart\.com)?\/products\/([^)?#\s]+)(?:[?#][^\s)]*)?\s*\)/gi,
          (_m, label, slug) => {
            const clean = String(slug).toLowerCase().trim().replace(/[.,;:!?]+$/, "");
            if (validSlugs.has(clean)) {
              const canonical =
                store.catalog.find((p) => p.slug.toLowerCase() === clean)?.slug ||
                store.allVisibleProducts.find((p) => p.slug.toLowerCase() === clean)?.slug ||
                clean;
              return `[${label}](${SITE_BASE_URL}/products/${canonical})`;
            }
            const contextWindow = `${label} ${allLines[idx - 1] || ""} ${line}`;
            const resolved = resolveCatalogProductFromSlugOrContext(clean, contextWindow, store);
            if (resolved?.slug) {
              return `[${label}](${SITE_BASE_URL}/products/${resolved.slug})`;
            }
            return String(label);
          },
        );

        // Bare product links https://www.azkasmart.com/products/<slug> or /products/<slug>
        updated = updated.replace(
          /(?<![(\w])(?:https?:\/\/(?:www\.)?azkasmart\.com)?\/products\/([^\s)\]]+)/gi,
          (_m, rawTail) => {
            const trailMatch = String(rawTail).match(/^([^.,;:!?]+?)([.,;:!?]*)$/);
            const slugPart = (trailMatch ? trailMatch[1] : String(rawTail)).split(/[?#]/)[0].replace(/\/+$/, "");
            const trailingPunct = trailMatch ? trailMatch[2] : "";
            const clean = slugPart.toLowerCase().trim();

            if (clean && validSlugs.has(clean)) {
              const canonical =
                store.catalog.find((p) => p.slug.toLowerCase() === clean)?.slug ||
                store.allVisibleProducts.find((p) => p.slug.toLowerCase() === clean)?.slug ||
                clean;
              return `${SITE_BASE_URL}/products/${canonical}${trailingPunct}`;
            }

            const contextWindow = [allLines[idx - 2] || "", allLines[idx - 1] || "", updated].join(" ");
            const resolved = resolveCatalogProductFromSlugOrContext(clean, contextWindow, store);
            if (resolved?.slug) {
              return `${SITE_BASE_URL}/products/${resolved.slug}${trailingPunct}`;
            }
            return "";
          },
        );

        return updated;
      })
      .filter((line) => line.trim() !== "" || true)
      .join("\n");
  }

  // Clean up any empty bullet/indent lines left behind if an unresolvable bare link was omitted
  out = out.replace(/\n[ \t]+\n/g, "\n\n");
  return formatConsultantMarkdown(out);
}

// ─── Post-Generation Verification & Repair Gate ──────────────────────────────

/**
 * Validates and repairs LLM output against the live database:
 * 1. Resolves & canonicalizes all product links to full https://www.azkasmart.com/products/<slug> URLs.
 * 2. Hard-blocks any truncated "/products" or "/products/" links (resolves from DB or omits).
 * 3. Repairs any misquoted bundle total (e.g. stale 63,062) to the exact live bundle price.
 * 4. Scrubs any supplier/source store names.
 * 5. Enforces mobile reply cap (<=4 per group unless showAll requested), heading spacing, and policies.
 */
export function validateAndRepairAIOutput(
  rawText: string,
  store: GroundedStoreData,
  context?: {
    rawQuery?: string;
    searchResult?: CatalogSearchResult;
    matchedBundles?: LiveBundle[];
    isArabic?: boolean;
  },
): { validText: string; correctionsMade: string[] } {
  let text = rawText || "";
  const corrections: string[] = [];

  const inStockBySlug = new Map(store.catalog.map((p) => [p.slug.toLowerCase(), p]));
  const allVisibleBySlug = new Map(store.allVisibleProducts.map((p) => [p.slug.toLowerCase(), p]));

  // 1. Upgrade relative /bundles links to https://www.azkasmart.com/bundles
  text = text.replace(
    /\[([^\]]+)\]\((?:https?:\/\/(?:www\.)?azkasmart\.com)?\/bundles([^)\s]*)\)/gi,
    (_m, label, rest) => `[${label}](${SITE_BASE_URL}/bundles${rest || ""})`,
  );

  // 2. Resolve all product links against live DB & strip any broken /products links
  const beforeLinks = text;
  text = enforceNoBrokenProductLinks(text, store);
  if (text !== beforeLinks) {
    corrections.push("Normalized and verified all product links against live database");
  }

  // 3. Enforce exact live bundle prices if any bundle is mentioned with a stale number
  for (const b of store.bundles) {
    const formattedLive = b.priceEgp.toLocaleString("en-US");
    const nameTokens = [b.nameAr, b.nameEn].filter((s) => s.length >= 5);
    const mentionsThisBundle =
      text.toLowerCase().includes(b.id.toLowerCase()) ||
      nameTokens.some((n) => normalizeArabicText(text.toLowerCase()).includes(normalizeArabicText(n.toLowerCase())));

    if (mentionsThisBundle) {
      const staleCandidates = [63062, 62442, 79691, 7872, 7748, 8672, 14919, 14671, 17344, 23071, 22699, 25826, 23622, 13712, 13526, 14910, 18757];
      for (const stale of staleCandidates) {
        if (stale === b.priceEgp) continue;
        const staleFmt = stale.toLocaleString("en-US");
        if (text.includes(String(stale)) || text.includes(staleFmt)) {
          text = text.split(staleFmt).join(formattedLive).split(String(stale)).join(formattedLive);
          corrections.push(`Repaired stale bundle price ${stale} -> ${formattedLive}`);
        }
      }
    }
  }

  // 4. Scrub supplier/source store names & competitor artifacts
  const scrubbed = scrubSupplierNames(text).replace(/أثاث فني|art-furniture|art furniture/gi, "أنظمة المنزل الذكي");
  if (scrubbed !== text) {
    corrections.push("Scrubbed supplier/internal source name");
    text = scrubbed;
  }

  // 5. Policy, Bundle Price, Mobile Cap & Product Completeness Verification Gate:
  if (context?.rawQuery) {
    const rawQ = context.rawQuery;
    const isAr = Boolean(context.isArabic);
    const pTopic = detectPolicyTopic(rawQ);
    const sr = context.searchResult;

    // 5a. Installation policy accuracy check
    if (
      /جميع\s*محافظات\s*مصر.*مجان|مجان.*جميع\s*محافظات|free\s*installation\s*across\s*(?:all\s*)?egypt/i.test(text) ||
      (pTopic === "installation" && !/القاهره|القاهرة|cairo/i.test(text))
    ) {
      corrections.push("Enforced Cairo-only bundle free installation policy");
      const rebuilt = enforceNoBrokenProductLinks(
        buildSmartGroundedResponse(rawQ, store, isAr ? "ar" : "en", sr),
        store,
      );
      return { validText: rebuilt, correctionsMade: corrections };
    }

    // 5b. Bundle query live price verification
    if (
      context.matchedBundles &&
      context.matchedBundles.length > 0 &&
      (!sr || sr.intents.length === 0)
    ) {
      const primaryBundle = context.matchedBundles[0];
      const liveInt = String(primaryBundle.priceEgp);
      const liveFmt = primaryBundle.priceEgp.toLocaleString("en-US");
      const normOut = normalizeArabicText(text).replace(/[,٬]/g, "");
      if (!normOut.includes(liveInt) && !text.includes(liveFmt)) {
        corrections.push(`LLM omitted exact live bundle total (${liveFmt} EGP); replaced with verified live bundle response`);
        const rebuilt = enforceNoBrokenProductLinks(
          buildSmartGroundedResponse(rawQ, store, isAr ? "ar" : "en", sr),
          store,
        );
        return { validText: rebuilt, correctionsMade: corrections };
      }
    }

    // 5c. Category / Budget / Show-All completeness, mobile cap & exact product price check
    if (sr && sr.products.length > 0) {
      const urlMatches = text.match(/https:\/\/www\.azkasmart\.com\/products\/[a-z0-9\u0600-\u06FF_-]+/gi) || [];
      const uniqueUrls = new Set(urlMatches.map((u) => u.toLowerCase()));

      const minRequiredModels = sr.showAll
        ? Math.max(4, Math.floor(sr.products.length * 0.85))
        : sr.products.length >= 6
        ? Math.min(5, Math.floor(sr.products.length * 0.6))
        : sr.products.length >= 3
        ? 3
        : sr.products.length;

      // Also enforce mobile cap: if customer did NOT ask for all models, don't allow > sr.products.length + 2 items
      const exceededMobileCap = !sr.showAll && uniqueUrls.size > sr.products.length + 2;

      if (uniqueUrls.size < minRequiredModels || exceededMobileCap) {
        corrections.push(
          `Adjusted model count (${uniqueUrls.size} vs target ${sr.products.length}, showAll=${sr.showAll}); using verified consultant response`,
        );
        const rebuilt = enforceNoBrokenProductLinks(
          buildSmartGroundedResponse(rawQ, store, isAr ? "ar" : "en", sr),
          store,
        );
        return { validText: rebuilt, correctionsMade: corrections };
      }

      const normOutDigits = normalizeArabicText(text).replace(/[,٬]/g, "");
      for (const u of uniqueUrls) {
        const slug = u.split("/products/")[1]?.toLowerCase();
        const prod = slug ? inStockBySlug.get(slug) || allVisibleBySlug.get(slug) : undefined;
        if (!prod) continue;

        if (sr.priceFilter.maxPrice && prod.price > sr.priceFilter.maxPrice) {
          corrections.push(
            `LLM recommended over-budget product (${prod.name}: ${prod.price} > ${sr.priceFilter.maxPrice}); replaced with strict budget-filtered response`,
          );
          const rebuilt = enforceNoBrokenProductLinks(
            buildSmartGroundedResponse(rawQ, store, isAr ? "ar" : "en", sr),
            store,
          );
          return { validText: rebuilt, correctionsMade: corrections };
        }

        if (!normOutDigits.includes(String(prod.price))) {
          corrections.push(
            `LLM misquoted or omitted live price (${prod.price} EGP) for '${prod.slug}'; replaced with exact live-priced consultant response`,
          );
          const rebuilt = enforceNoBrokenProductLinks(
            buildSmartGroundedResponse(rawQ, store, isAr ? "ar" : "en", sr),
            store,
          );
          return { validText: rebuilt, correctionsMade: corrections };
        }
      }
    }
  }

  // Final hard pass: guarantee zero "/products" or "/products/" bare links and clean heading spacing
  text = enforceNoBrokenProductLinks(text, store);
  return { validText: text, correctionsMade: corrections };
}
