import type { Product } from '@/types/store';
import { stripDescriptionHtml } from '@/lib/sanitizeDescription';

const SPEC_DUMP_PATTERN =
  /\b(specifications|features\s*:|model\s*:|voltage|dimensions|frequency|sku\s*:|rated\s+load|power\s+supply|working\s+temp|operating\s+temp)\b|\||•|▪|■|►/i;

function trimToMaxChars(text: string, max = 90): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const clipped = lastSpace > 24 ? slice.slice(0, lastSpace) : slice;
  return `${clipped.replace(/[,:;.\-–—\s]+$/, '')}…`;
}

function looksLikeSpecDump(text: string): boolean {
  if (!text) return true;
  if (SPEC_DUMP_PATTERN.test(text)) return true;
  const colonCount = (text.match(/:/g) || []).length;
  if (colonCount >= 2) return true;
  if (/^\s*[-*\d.]+\s/.test(text)) return true;
  return false;
}

function buildFactualFallbackBenefit(product: Product, isRTL: boolean): string {
  const catSlug = (product.category?.slug || '').toLowerCase();
  const text = `${product.name} ${catSlug}`.toLowerCase();
  const proto = product.protocol?.trim();
  const protoSuffixEn = proto ? ` via ${proto}` : '';
  const protoSuffixAr = proto ? ` عبر ${proto}` : '';

  if (/switch|relay|dimmer|breaker/.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `تحكم ذكي في الإضاءة والجدولة${protoSuffixAr}`
        : `App & voice lighting control with schedules${protoSuffixEn}`,
    );
  }
  if (/lock|mortise|fingerprint/.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `دخول ذكي بدون مفتاح بالبصمة والتطبيق${protoSuffixAr}`
        : `Keyless smart door access & mobile alerts${protoSuffixEn}`,
    );
  }
  if (/camera|cam-|ezviz|tapo/.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `مراقبة حية وتنبيهات حركة فورية${protoSuffixAr}`
        : `Live HD monitoring & instant motion alerts${protoSuffixEn}`,
    );
  }
  if (/curtain|blind|shutter|motor/.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `فتح وغلق الستائر تلقائياً بجدولة ذكية${protoSuffixAr}`
        : `Automated curtain schedules & scene control${protoSuffixEn}`,
    );
  }
  if (/sensor|motion|smoke|leak|door|presence/.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `تنبيهات فورية وأتمتة مشاهد المنزل الذكي${protoSuffixAr}`
        : `Instant smart alerts & scene automation${protoSuffixEn}`,
    );
  }
  if (/plug|meter|pow/.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `تشغيل مجدول ومراقبة ذكية للطاقة${protoSuffixAr}`
        : `Scheduled smart power & energy control${protoSuffixEn}`,
    );
  }
  if (/hub|bridge|gateway|coordinator/.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `ربط مركزي مستقر لأجهزة المنزل الذكي${protoSuffixAr}`
        : `Central smart hub connecting home devices${protoSuffixEn}`,
    );
  }
  if (/thermostat|ir remote|climate|ac /.test(text)) {
    return trimToMaxChars(
      isRTL
        ? `تحكم ذكي في التكييف وتوفير الطاقة${protoSuffixAr}`
        : `Smart AC & climate scheduling${protoSuffixEn}`,
    );
  }

  return trimToMaxChars(
    isRTL
      ? `تحكم ذكي بالتطبيق والأتمتة اليومية${protoSuffixAr}`
      : `Smart app & scene automation control${protoSuffixEn}`,
  );
}

/**
 * Guarantee a clean, scannable 1-line benefit (strictly <= 90 chars) for product cards.
 * In Arabic mode (isRTL), uses Arabic description if present; otherwise generates natural Arabic benefit copy.
 */
export function getShortProductBenefit(product: Product, isRTL: boolean): string {
  const raw = isRTL ? product.description_ar : product.description;
  const plain = stripDescriptionHtml(raw);
  const hasArabicChars = /[\u0600-\u06FF]/.test(plain);

  if (plain && (!isRTL || hasArabicChars) && !looksLikeSpecDump(plain)) {
    const firstSentence = plain.split(/[.!؟\n]/)[0]?.trim() || '';
    if (firstSentence.length >= 18 && !looksLikeSpecDump(firstSentence)) {
      return trimToMaxChars(firstSentence, 90);
    }
  }

  return buildFactualFallbackBenefit(product, isRTL);
}

export function extractProductHighlights(
  product: Product,
  displayBrand: string | null,
  protocolNames: string[],
  isRTL: boolean,
): string[] {
  const protoText = protocolNames.join(' · ');
  const categoryName = product.category?.name && product.category.slug !== 'uncategorized'
    ? product.category.name
    : null;
  const inStock = Number(product.stock) > 0;

  if (isRTL) {
    return [
      protoText
        ? `الاتصال المدعوم: ${protoText}`
        : 'تحكم ذكي عبر التطبيق والجدولة',
      categoryName
        ? `${categoryName}${displayBrand ? ` من ${displayBrand}` : ''}`
        : displayBrand
          ? `منتج أصلي من ${displayBrand}`
          : 'مناسب للشقق والفلل في مصر',
      inStock
        ? 'متوفر الآن في مصر مع خيار التركيب المعتمد'
        : 'غير متوفر مؤقتاً — اسأل عن موعد التوفر عبر واتساب',
    ];
  }

  return [
    protoText
      ? `Connectivity: ${protoText}`
      : 'Smart app & automated scene control',
    categoryName
      ? `${categoryName}${displayBrand ? ` by ${displayBrand}` : ''}`
      : displayBrand
        ? `Genuine hardware by ${displayBrand}`
        : 'Built for Egyptian apartments & villas',
    inStock
      ? 'In stock in Egypt with optional certified installation'
      : 'Currently out of stock — check restock via WhatsApp',
  ];
}
