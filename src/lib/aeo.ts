import type { Product } from '@/types/store';

export const SITE_URL = 'https://www.azkasmart.com';

export const AZKA_ENTITY = {
  name: 'AzkaSmart',
  nameAr: 'أزكاسمارت',
  taglineEn: 'Egypt Smart Home Store & Certified Installation',
  taglineAr: 'متجر المنزل الذكي وخدمة التركيب المعتمدة في مصر',
  descriptionEn:
    'AzkaSmart is an Egyptian smart-home store and certified installation service based in New Cairo, offering smart switches, smart locks, security cameras, sensors, climate controls, and ready-made bundles in EGP with online card payment (XPay) and InstaPay.',
  descriptionAr:
    'أزكاسمارت هو متجر وخدمة تركيب أنظمة المنزل الذكي المعتمدة في مصر ومقره القاهرة الجديدة، يقدّم مفاتيح الإضاءة الذكية، الأقفال الذكية، كاميرات المراقبة، الحساسات، أنظمة التحكم بالتكييف، والباقات الجاهزة بالجنيه المصري مع الدفع بالبطاقة (XPay) وإنستاباي.',
  email: 'info@azkasmart.com',
  phoneLocal: '01501896456',
  phoneE164: '+201501896456',
  whatsappDigits: '201501896456',
  addressEn: 'New Cairo, Cairo, Egypt',
  addressAr: 'القاهرة الجديدة، القاهرة، مصر',
  sameAs: [
    'https://www.facebook.com/azkasmartcom',
    'https://www.instagram.com/azkasmart',
    'https://www.tiktok.com/@azkasmart.eg',
    'https://www.youtube.com/@azkasmart_eg',
  ],
} as const;

export interface AeoFaqItem {
  question: string;
  answer: string;
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

/**
 * Strip `undefined` keys recursively so serialized JSON-LD stays valid and concise.
 */
export function cleanSchema<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => cleanSchema(v)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = cleanSchema(v);
      }
    }
    return out as T;
  }
  return value;
}

export function buildOrganizationGraph(opts?: {
  address?: string;
  email?: string;
  telephone?: string;
  description?: string;
  sameAs?: string[];
}) {
  const email = opts?.email?.trim() || AZKA_ENTITY.email;
  const telephone = opts?.telephone?.trim() || AZKA_ENTITY.phoneE164;
  const streetAddress = opts?.address?.trim() || AZKA_ENTITY.addressEn;
  const description = opts?.description?.trim() || AZKA_ENTITY.descriptionEn;
  const sameAs = opts?.sameAs?.length ? opts.sameAs : [...AZKA_ENTITY.sameAs];

  return cleanSchema({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: AZKA_ENTITY.name,
        url: SITE_URL,
        logo: `${SITE_URL}/logo.png`,
        description,
        email,
        telephone,
        sameAs,
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'sales and customer service',
            email,
            telephone,
            areaServed: 'EG',
            availableLanguage: ['English', 'Arabic'],
          },
        ],
      },
      {
        '@type': 'Store',
        '@id': `${SITE_URL}/#localbusiness`,
        name: AZKA_ENTITY.name,
        url: SITE_URL,
        image: `${SITE_URL}/og-image.png`,
        logo: `${SITE_URL}/logo.png`,
        description,
        email,
        telephone,
        priceRange: 'EGP',
        currenciesAccepted: 'EGP',
        paymentAccepted: 'Card Payment (XPay), InstaPay',
        areaServed: [
          { '@type': 'Country', name: 'Egypt' },
          { '@type': 'City', name: 'Cairo' },
          { '@type': 'City', name: 'New Cairo' },
        ],
        address: {
          '@type': 'PostalAddress',
          streetAddress,
          addressLocality: 'New Cairo',
          addressRegion: 'Cairo',
          addressCountry: 'EG',
        },
        parentOrganization: { '@id': `${SITE_URL}/#organization` },
        sameAs,
      },
    ],
  });
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return cleanSchema({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${SITE_URL}${item.url.startsWith('/') ? '' : '/'}${item.url}`,
    })),
  });
}

export function buildFaqSchema(items: AeoFaqItem[]) {
  if (!items.length) return null;
  return cleanSchema({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  });
}

export interface ProductSchemaParams {
  product: Product;
  canonicalUrl: string;
  description?: string;
  image?: string;
  brand?: string | null;
  protocolNames: string[];
  formattedSpecs: Array<[string, string]>;
}

/**
 * Build valid Product JSON-LD strictly from live product data and verified visible specs.
 * Never invents GTIN, MPN, AggregateRating, Review, or falls back to internal UUID as SKU.
 */
export function buildProductSchema({
  product,
  canonicalUrl,
  description,
  image,
  brand,
  protocolNames,
  formattedSpecs,
}: ProductSchemaParams) {
  const rawSku = (product as { sku?: unknown }).sku;
  const realSku = typeof rawSku === 'string' && rawSku.trim().length > 0 ? rawSku.trim() : undefined;

  const modelSpec = formattedSpecs.find(([k]) => k.toLowerCase() === 'model')?.[1];

  const additionalProperty: Array<{ '@type': 'PropertyValue'; name: string; value: string }> = [];
  if (protocolNames.length > 0) {
    additionalProperty.push({
      '@type': 'PropertyValue',
      name: 'Protocol',
      value: protocolNames.join(', '),
    });
  }

  for (const [specKey, specVal] of formattedSpecs) {
    if (!specKey || !specVal) continue;
    // Avoid duplicating top-level protocol if already emitted above
    if (specKey.toLowerCase() === 'protocol' && protocolNames.length > 0) continue;
    additionalProperty.push({
      '@type': 'PropertyValue',
      name: specKey,
      value: specVal,
    });
  }

  return cleanSchema({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url: canonicalUrl,
    description: description?.trim() || undefined,
    image: image || undefined,
    brand: brand ? { '@type': 'Brand', name: brand } : undefined,
    sku: realSku,
    model: modelSpec || undefined,
    category: product.category?.name || undefined,
    additionalProperty: additionalProperty.length > 0 ? additionalProperty : undefined,
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'EGP',
      price: Number(product.price),
      itemCondition: 'https://schema.org/NewCondition',
      availability:
        Number(product.stock) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: AZKA_ENTITY.name,
        url: SITE_URL,
      },
    },
  });
}

function detectEcosystemsFromText(text: string): string[] {
  const found: string[] = [];
  if (/\bmatter\b/i.test(text)) found.push('Matter');
  if (/\bapple home\b|\bhomekit\b/i.test(text)) found.push('Apple Home');
  if (/\bgoogle home\b|\bgoogle assistant\b/i.test(text)) found.push('Google Home');
  if (/\balexa\b|\bamazon\b/i.test(text)) found.push('Alexa');
  if (/\bsmartthings\b/i.test(text)) found.push('SmartThings');
  if (/\bhome assistant\b/i.test(text)) found.push('Home Assistant');
  if (/\bewelink\b/i.test(text)) found.push('eWeLink');
  if (/\btuya\b|\bsmart life\b/i.test(text)) found.push('Tuya / Smart Life');
  return found;
}

export interface ProductCompatibilityInfo {
  ecosystems: string[];
  hubStatus: 'required' | 'no-hub' | 'unknown';
  hubProtocol: string | null;
  neutralStatus: 'required' | 'no-neutral' | 'check-box' | 'not-applicable';
  neutralDetail: string | null;
}

export function getProductCompatibilityInfo(params: {
  product: Product;
  protocolNames: string[];
  formattedSpecs: Array<[string, string]>;
  plainDescription: string;
  isRTL: boolean;
}): ProductCompatibilityInfo {
  const { product, protocolNames, formattedSpecs, plainDescription, isRTL } = params;
  const combinedText = `${product.name} ${plainDescription} ${protocolNames.join(' ')} ${formattedSpecs.map(([k, v]) => `${k} ${v}`).join(' ')}`;

  const ecosystemSet = new Set<string>();
  for (const proto of protocolNames) {
    ecosystemSet.add(proto);
  }
  for (const eco of detectEcosystemsFromText(combinedText)) {
    ecosystemSet.add(eco);
  }
  const ecosystems = Array.from(ecosystemSet).slice(0, 6);

  const isHubDevice = /\b(bridge|hub|gateway|coordinator|host)\b/i.test(product.name);
  const hubProto = protocolNames.find((p) => /zigbee|z-wave|rf 433|thread/i.test(p)) || null;
  const hasDirectProto = protocolNames.some((p) => /wi-fi|wifi|bluetooth|ethernet|matter/i.test(p));

  let hubStatus: ProductCompatibilityInfo['hubStatus'] = 'unknown';
  if (!isHubDevice && hubProto && !/wi-fi|wifi/i.test(protocolNames.join(' '))) {
    hubStatus = 'required';
  } else if (hasDirectProto || isHubDevice) {
    hubStatus = 'no-hub';
  }

  const isSwitch = /switch|relay|dimmer|breaker/i.test(`${product.name} ${product.category?.slug || ''}`);
  const neutralSpec = formattedSpecs.find(([k]) => /neutral/i.test(k));
  const neutralText = `${neutralSpec?.[1] || ''} ${plainDescription}`.toLowerCase();

  let neutralStatus: ProductCompatibilityInfo['neutralStatus'] = 'not-applicable';
  let neutralDetail: string | null = null;
  if (isSwitch) {
    if (
      /no[\s-]?neutral|without\s+neutral|بدون\s+نيوترال|لا\s+يتطلب\s+سلك\s+محايد/i.test(neutralText) ||
      (neutralSpec && /^no$/i.test(neutralSpec[1].trim()))
    ) {
      neutralStatus = 'no-neutral';
      neutralDetail = neutralSpec?.[1] || (isRTL ? 'يعمل بدون سلك محايد (نيوترال)' : 'Supports no-neutral wiring');
    } else if (
      /neutral\s+required|requires?\s+(a\s+)?neutral|يتطلب\s+سلك\s+محايد|يحتاج\s+نيوترال/i.test(neutralText) ||
      (neutralSpec && /^yes$/i.test(neutralSpec[1].trim()))
    ) {
      neutralStatus = 'required';
      neutralDetail = neutralSpec?.[1] || (isRTL ? 'يتطلب سلك محايد (نيوترال) في العلبة' : 'Requires neutral wire in wall box');
    } else {
      neutralStatus = 'check-box';
      neutralDetail = isRTL
        ? 'راجع جدول المواصفات أو أرسل صورة العلبة على واتساب 01501896456'
        : 'Check specs or message switch-box photo to 01501896456';
    }
  }

  return {
    ecosystems,
    hubStatus,
    hubProtocol: hubProto,
    neutralStatus,
    neutralDetail,
  };
}

export function buildProductAnswerSummary(params: {
  product: Product;
  displayBrand: string | null;
  protocolNames: string[];
  formattedSpecs: Array<[string, string]>;
  isRTL: boolean;
}): { heading: string; summary: string; egyptNote: string } {
  const { product, displayBrand, protocolNames, formattedSpecs, isRTL } = params;
  const protoText = protocolNames.length > 0 ? protocolNames.join(' / ') : '';
  const catName = product.category?.name && product.category.slug !== 'uncategorized' ? product.category.name : '';
  const neutralSpec = formattedSpecs.find(([k]) => /neutral/i.test(k));

  if (isRTL) {
    const brandPart = displayBrand ? ` من ${displayBrand}` : '';
    const protoPart = protoText ? ` (${protoText})` : '';
    const neutralPart = neutralSpec ? ` · ${neutralSpec[1]}` : '';
    const stockPart = Number(product.stock) > 0 ? 'متوفر في مصر' : 'غير متوفر حالياً';

    return {
      heading: product.name,
      summary: `${product.name}${brandPart}${catName ? ` ضمن ${catName}` : ''}${protoPart}${neutralPart}. ${stockPart} مع دفع إلكتروني عبر XPay وإنستاباي وتركيب اختياري في القاهرة ومصر.`,
      egyptNote: '',
    };
  }

  const brandPart = displayBrand ? ` by ${displayBrand}` : '';
  const protoPart = protoText ? ` (${protoText})` : '';
  const neutralPart = neutralSpec ? ` · ${neutralSpec[1]}` : '';
  const stockPart = Number(product.stock) > 0 ? 'In stock in Egypt' : 'Currently out of stock';

  return {
    heading: product.name,
    summary: `${product.name}${brandPart}${catName ? ` in ${catName}` : ''}${protoPart}${neutralPart}. ${stockPart} in EGP with XPay & InstaPay checkout and optional Cairo installation.`,
    egyptNote: '',
  };
}

/**
 * Generate up to 3 factual, buying-relevant FAQs per product from live attributes.
 */
export function buildProductFaqs(params: {
  product: Product;
  displayBrand: string | null;
  protocolNames: string[];
  formattedSpecs: Array<[string, string]>;
  plainDescription: string;
  isRTL: boolean;
}): AeoFaqItem[] {
  const { product, protocolNames, formattedSpecs, plainDescription, isRTL } = params;
  const combinedText = `${product.name} ${plainDescription} ${protocolNames.join(' ')} ${formattedSpecs.map(([k, v]) => `${k} ${v}`).join(' ')}`;
  const ecosystems = detectEcosystemsFromText(combinedText);
  const protoText = protocolNames.join(', ');
  const isSwitch = /switch|relay|dimmer|breaker/i.test(`${product.name} ${product.category?.slug || ''}`);
  const isLock = /lock|قفل/i.test(`${product.name} ${product.category?.slug || ''}`);
  const needsHub = protocolNames.some((p) => /zigbee|z-wave|rf 433/i.test(p)) && !/bridge|hub|gateway|coordinator|host/i.test(product.name);
  const neutralSpec = formattedSpecs.find(([k]) => /neutral/i.test(k));
  const doorSpec = formattedSpecs.find(([k]) => /door|thickness|lock type/i.test(k));
  const explicitWarranty = formattedSpecs.find(([k]) => /warranty/i.test(k));

  const faqs: AeoFaqItem[] = [];

  if (isRTL) {
    faqs.push({
      question: `ما الأنظمة والتطبيقات المتوافقة مع ${product.name}؟`,
      answer: `${protoText ? `يعمل هذا الجهاز عبر بروتوكول ${protoText}.` : 'راجع قسم المواصفات لتأكيد بروتوكول الاتصال.'}${ecosystems.length > 0 ? ` يذكر دعم: ${ecosystems.join('، ')}.` : ''}${needsHub ? ' يحتاج إلى هاب (Bridge/Hub) متوافق للعمل على الشبكة.' : ' للتأكد من التوافق قبل الطلب تواصل معنا على واتساب 01501896456.'}`,
    });

    if (isSwitch) {
      faqs.push({
        question: `هل يحتاج ${product.name} إلى سلك محايد (نيوترال)؟`,
        answer: neutralSpec
          ? `تشير المواصفات إلى: ${neutralSpec[1]}. تأكد من علبة الكهرباء أو أرسل صورة لفني أزكاسمارت قبل الطلب.`
          : 'متطلب النيوترال غير محدد في المواصفات الحالية؛ يُنصح بمراجعة الوصف أو إرسال صورة العلبة على 01501896456 قبل الشراء.',
      });
    } else if (isLock) {
      faqs.push({
        question: `هل يناسب ${product.name} الأبواب المصفحة في مصر؟`,
        answer: doorSpec
          ? `بيانات القفل المذكورة: ${doorSpec[0]}: ${doorSpec[1]}. أرسل صورة الباب ومقاس الكالون لأزكاسمارت على 01501896456 لتأكيد التوافق.`
          : 'تختلف سماكة الأبواب المصفحة ومقاس الكالون في مصر؛ أرسل صورة للباب على واتساب 01501896456 قبل الطلب لتأكيد التركيب.',
      });
    } else if (needsHub) {
      faqs.push({
        question: `هل يعمل ${product.name} بدون هاب؟`,
        answer: `يعتمد الجهاز على ${protoText} ويتطلب هاب (Bridge / Hub) متوافق للربط بالتطبيق والأتمتة. راجع المواصفات أو اسأل أزكاسمارت لاختيار الهاب المناسب.`,
      });
    } else {
      faqs.push({
        question: `ما استخدام ${product.name} ولمن يناسب؟`,
        answer: `${product.name} مصمم لتطوير التحكم الذكي والأتمتة في الشقق والفلل بمصر.${protoText ? ` يعمل عبر ${protoText}.` : ' راجع تبويب المواصفات للتفاصيل الكاملة.'}`,
      });
    }

    faqs.push({
      question: `كيف يعمل التركيب والشحن والضمان لهذا المنتج؟`,
      answer: `${explicitWarranty ? `الضمان الموضح: ${explicitWarranty[1]}. ` : 'راجع سياسة الضمان والاسترجاع قبل الطلب. '}تتوفر خدمة التركيب في القاهرة والقاهرة الجديدة ومصر وتُحسب تكلفة الشحن عند الدفع عبر XPay أو إنستاباي.`,
    });

    return faqs.slice(0, 3);
  }

  faqs.push({
    question: `Which ecosystems and hubs work with ${product.name}?`,
    answer: `${protoText ? `This device uses ${protoText}.` : 'Check the Specs tab for connectivity details.'}${ecosystems.length > 0 ? ` Listed ecosystems include ${ecosystems.join(', ')}.` : ''}${needsHub ? ' A compatible Zigbee/Z-Wave/RF bridge is required.' : ' Ask AzkaSmart on 01501896456 to verify compatibility before ordering.'}`,
  });

  if (isSwitch) {
    faqs.push({
      question: `Do I need a neutral wire for ${product.name}?`,
      answer: neutralSpec
        ? `Listed wiring details state: ${neutralSpec[1]}. Verify your wall-box wiring before installation.`
        : 'Neutral-wire requirement is not explicitly listed in specs. Check the Details tab or send a switch-box photo to 01501896456 before ordering.',
    });
  } else if (isLock) {
    faqs.push({
      question: `Will ${product.name} fit an armored door in Egypt?`,
      answer: doorSpec
        ? `Listed lock details state ${doorSpec[0]}: ${doorSpec[1]}. Send door-edge photos to AzkaSmart on 01501896456 to confirm mortise fit.`
        : 'Armored-door fitment depends on door thickness and mortise size. Send a door photo to AzkaSmart on 01501896456 before ordering.',
    });
  } else if (needsHub) {
    faqs.push({
      question: `Does ${product.name} require a smart hub?`,
      answer: `Yes—this device uses ${protoText} and needs a compatible gateway/bridge to connect to your app and scenes. Check Specs or ask AzkaSmart for compatible hubs.`,
    });
  } else {
    faqs.push({
      question: `What is ${product.name} used for?`,
      answer: `${product.name} is built for smart monitoring and daily home automation in Egyptian apartments and villas.${protoText ? ` It connects via ${protoText}.` : ' Review the Details and Specs tabs for full specs.'}`,
    });
  }

  faqs.push({
    question: `How do installation, shipping, and warranty work?`,
    answer: `${explicitWarranty ? `Stated warranty: ${explicitWarranty[1]}. ` : 'See our Warranty & Returns pages for policy terms. '}Certified installation is available in Cairo and New Cairo, and shipping is calculated at checkout for XPay card or InstaPay payment.`,
  });

  return faqs.slice(0, 3);
}
