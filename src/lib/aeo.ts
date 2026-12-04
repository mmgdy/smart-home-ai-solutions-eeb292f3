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

export function buildProductAnswerSummary(params: {
  product: Product;
  displayBrand: string | null;
  protocolNames: string[];
  formattedSpecs: Array<[string, string]>;
  isRTL: boolean;
}): { heading: string; summary: string; egyptNote: string } {
  const { product, displayBrand, protocolNames, formattedSpecs, isRTL } = params;
  const protoText = protocolNames.length > 0 ? protocolNames.join(' / ') : '';
  const catName = product.category?.name || '';
  const neutralSpec = formattedSpecs.find(([k]) => /neutral/i.test(k));

  if (isRTL) {
    const brandPart = displayBrand ? ` من ${displayBrand}` : '';
    const protoPart = protoText ? ` ويعمل ببروتوكول ${protoText}` : '';
    const neutralPart = neutralSpec ? ` (${neutralSpec[0]}: ${neutralSpec[1]})` : '';
    const stockPart = Number(product.stock) > 0 ? 'متوفر حالياً للشراء داخل مصر' : 'غير متوفر حالياً في المخزون';

    return {
      heading: `ملخص سريع: ${product.name}`,
      summary: `${product.name}${brandPart} هو جهاز منزل ذكي${catName ? ` ضمن فئة ${catName}` : ''}${protoPart}${neutralPart}. يناسب المنازل والشقق المصرية للتحكم الذكي والأتمتة اليومية.`,
      egyptNote: `${stockPart} بسعر معروض بالجنيه المصري مع خيار الدفع بالبطاقة (XPay) أو إنستاباي وإمكانية طلب التركيب المعتمد في القاهرة والقاهرة الجديدة ومصر.`,
    };
  }

  const brandPart = displayBrand ? ` by ${displayBrand}` : '';
  const protoPart = protoText ? ` using ${protoText} connectivity` : '';
  const neutralPart = neutralSpec ? ` (${neutralSpec[0]}: ${neutralSpec[1]})` : '';
  const stockPart = Number(product.stock) > 0 ? 'Currently in stock in Egypt' : 'Currently out of stock';

  return {
    heading: `Quick Answer: ${product.name}`,
    summary: `${product.name}${brandPart} is a smart-home device${catName ? ` in ${catName}` : ''}${protoPart}${neutralPart}. It is designed for apartments, villas, and automated spaces looking for reliable app and scene control.`,
    egyptNote: `${stockPart} in EGP with online card payment (XPay) or InstaPay, plus optional certified installation in Cairo, New Cairo, and across Egypt.`,
  };
}

/**
 * Generate factual, product-specific FAQs (2–4 sentences each) derived strictly
 * from live catalog attributes. Never guesses missing specs or warranty terms.
 */
export function buildProductFaqs(params: {
  product: Product;
  displayBrand: string | null;
  protocolNames: string[];
  formattedSpecs: Array<[string, string]>;
  plainDescription: string;
  isRTL: boolean;
}): AeoFaqItem[] {
  const { product, displayBrand, protocolNames, formattedSpecs, plainDescription, isRTL } = params;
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
      question: `ما هو استخدام ${product.name} ولمن يناسب؟`,
      answer: `${product.name}${displayBrand ? ` من علامة ${displayBrand}` : ''} مخصص لتطوير التحكم الذكي والأتمتة في الشقق والفلل بمصر.${protoText ? ` يعتمد على اتصال ${protoText} لدمجه ضمن منظومة المنزل الذكي.` : ' يمكنك مراجعة جدول المواصفات بالصفحة أو استشارة فريق أزكاسمارت لتأكيد ملاءمته لغرفتك.'}`,
    });

    faqs.push({
      question: `ما الأنظمة والتطبيقات المتوافقة مع ${product.name}؟`,
      answer: `${protoText ? `يعمل هذا الجهاز عبر بروتوكول ${protoText}.` : 'يرجى مراجعة قسم المواصفات للتأكد من بروتوكول الاتصال المطلوب.'}${ecosystems.length > 0 ? ` يذكر المنتج أو وصفه دعم: ${ecosystems.join('، ')}.` : ''}${needsHub ? ' الأجهزة التي تعتمد على Zigbee أو Z-Wave تحتاج إلى هاب (Bridge/Hub) متوافق لتعمل مع الشبكة المنزلية.' : ' إذا لم يكن نظامك مذكوراً في المواصفات، تواصل مع أزكاسمارت على واتساب 01501896456 قبل الطلب لتأكيد التوافق.'}`,
    });

    if (isSwitch) {
      faqs.push({
        question: `هل يحتاج ${product.name} إلى سلك محايد (نيوترال) عند التركيب؟`,
        answer: neutralSpec
          ? `تشير مواصفات هذا المنتج إلى: ${neutralSpec[1]}. تأكد من فحص علبة الكهرباء أو إرسال صورة التوصيل لفني أزكاسمارت قبل الشراء لضمان ملاءمة التأسيس في منزلك.`
          : 'متطلب السلك المحايد (النيوترال) لم يُذكر صراحة في بيانات هذا المفتاح الحالية. يُنصح بفحص جدول المواصفات أو استشارة فريق أزكاسمارت على 01501896456 قبل الطلب للتأكد مما إذا كان يدعم التوصيل بدون نيوترال أم يتطلبه.',
      });
    } else if (isLock) {
      faqs.push({
        question: `هل يناسب ${product.name} الأبواب المصفحة في مصر؟`,
        answer: doorSpec
          ? `تشير بيانات المنتج إلى: ${doorSpec[0]}: ${doorSpec[1]}. تختلف سماكة الأبواب المصفحة والكالون في مصر، لذا أرسل صورة من الباب والجانب لمقاس الكالون لفريق أزكاسمارت قبل الطلب.`
          : 'يعتمد تركيب أي قفل ذكي على الأبواب المصفحة على سماكة ضلفة الباب ومقاس الكالون الداخلي. إذا لم تكن المقاسات محددة في المواصفات، أرسل صورة الباب لفريق أزكاسمارت عبر واتساب 01501896456 قبل الطلب للتأكد من التوافق.',
      });
    } else if (needsHub) {
      faqs.push({
        question: `هل يعمل ${product.name} مباشرة بدون هاب؟`,
        answer: `يعتمد هذا المنتج على بروتوكول ${protoText}، لذا يتطلب وجود بوابة أو هاب (Bridge / Hub) متوافق للربط بالإنترنت وإنشاء الأتمتة. راجع جدول المواصفات أو تواصل مع أزكاسمارت لاختيار الهاب المناسب إذا لم يكن لديك واحد بالفعل.`,
      });
    }

    faqs.push({
      question: `هل يتوفر تركيب احترافي لهذا المنتج في القاهرة والقاهرة الجديدة؟`,
      answer: `نعم، تقدم أزكاسمارت خدمة تركيب وبرمجة احترافية للأجهزة الذكية داخل مصر مع تغطية القاهرة والقاهرة الجديدة. تظهر رسوم التركيب الاختيارية بوضوح عند إتمام الطلب (أو تُحسب مجاناً عند طلب الباقات الجاهزة المؤهلة).`,
    });

    faqs.push({
      question: `ما خيارات الشحن والضمان لهذا المنتج؟`,
      answer: `${explicitWarranty ? `الضمان الموضح ببيانات المنتج: ${explicitWarranty[1]}. ` : 'يمكنك مراجعة صفحة سياسة الضمان والاسترجاع قبل إتمام الطلب، أو سؤال أزكاسمارت عن تفاصيل الضمان لهذا الموديل تحديداً. '}تُحسب تكلفة الشحن النهائية وتُعرض بوضوح في صفحة الدفع قبل تأكيد السداد بالبطاقة (XPay) أو إنستاباي.`,
    });

    return faqs;
  }

  // English FAQs
  faqs.push({
    question: `What is ${product.name} used for and who is it for?`,
    answer: `${product.name}${displayBrand ? ` by ${displayBrand}` : ''} is a smart-home product designed for apartments, villas, and automated spaces in Egypt.${protoText ? ` It uses ${protoText} so you can monitor, schedule, or automate daily routines.` : ' Review the technical specifications on this page or message AzkaSmart to confirm it matches your setup.'}`,
  });

  faqs.push({
    question: `Which ecosystems and hubs work with ${product.name}?`,
    answer: `${protoText ? `This device uses ${protoText}.` : 'Check the product specifications section for supported connectivity.'}${ecosystems.length > 0 ? ` Supported or referenced ecosystems include ${ecosystems.join(', ')}.` : ''}${needsHub ? ' Because it uses a hub-based protocol, a compatible Zigbee/Z-Wave/RF bridge is required.' : ' Always verify ecosystem compatibility in the specifications or ask AzkaSmart on WhatsApp (01501896456) before ordering.'}`,
  });

  if (isSwitch) {
    faqs.push({
      question: `Do I need a neutral wire for ${product.name}?`,
      answer: neutralSpec
        ? `Listed wiring details for this product state: ${neutralSpec[1]}. Have your electrician or an AzkaSmart technician verify your wall box wiring before installation.`
        : 'A neutral-wire requirement is not explicitly specified in this product’s structured specs. Please check the product specifications and description or message AzkaSmart on WhatsApp (01501896456) with a photo of your switch box before ordering.',
    });
  } else if (isLock) {
    faqs.push({
      question: `Will ${product.name} fit an armored door in Egypt?`,
      answer: doorSpec
        ? `Listed lock details state ${doorSpec[0]}: ${doorSpec[1]}. Door thickness, mortise size, and frame clearance vary across Egyptian armored doors, so confirm measurements with AzkaSmart before installation.`
        : 'Smart lock fitment on Egyptian armored or steel doors depends on door thickness, mortise dimensions, and handle direction. Because door-specific measurements vary, check the product specifications or send door photos to AzkaSmart on 01501896456 before ordering.',
    });
  } else if (needsHub) {
    faqs.push({
      question: `Does ${product.name} require a smart hub?`,
      answer: `Yes—this device relies on ${protoText} connectivity and needs a compatible gateway/bridge to connect to your app and automations. Check the product specifications or ask AzkaSmart for compatible hub options in our catalog.`,
    });
  }

  faqs.push({
    question: `Does AzkaSmart install ${product.name} in Cairo and New Cairo?`,
    answer: 'Yes. AzkaSmart provides optional certified installation and scene configuration in Cairo, New Cairo, and across Egypt. You can toggle professional installation directly during checkout or contact our team on 01501896456.',
  });

  faqs.push({
    question: `How do shipping and warranty work when ordering ${product.name}?`,
    answer: `${explicitWarranty ? `Stated warranty information: ${explicitWarranty[1]}. ` : 'Review AzkaSmart’s Warranty and Returns policies or contact us before ordering if a model-specific warranty period is not listed in the specs. '}Shipping cost is calculated at checkout and displayed clearly before you pay in EGP via card (XPay) or InstaPay (azkasmart@instapay).`,
  });

  return faqs;
}
