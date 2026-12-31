import type { Product } from '@/types/store';
import type { SyncedBundle } from '@/hooks/useHomeCatalog';

/**
 * Canonical paths to the 12 supplied Egyptian smart-home scene images:
 * - 01..06: 1024x576 (16:9 landscape)
 * - 07..12: 819x1024 (4:5 portrait)
 * Used verbatim without cropping, watermarks, or stock replacements.
 */
export const MINI_DIM_SLUG = 'sonoff-mini-extreme-matter-over-wifi-dimmer-switch-mini-dim';
export const MINIR4M_SLUG = 'sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m';

export const SCENE_IMAGES = {
  heroMorning: '/scenes/01-hero-morning.jpg',
  heroMovieNight: '/scenes/02-hero-movie-night.jpg',
  heroAway: '/scenes/03-hero-away.jpg',
  heroSleep: '/scenes/04-hero-sleep.jpg',
  villaExterior: '/scenes/05-villa-exterior.jpg',
  livingRoom: '/scenes/06-living-room.jpg',
  kidsRoom: '/scenes/07-kids-room.jpg',
  kidsCheck: '/scenes/08-kids-check.jpg',
  kitchenEnergy: '/scenes/09-kitchen-energy.jpg',
  bedroom: '/scenes/10-bedroom.jpg',
  kitchen: '/scenes/11-kitchen.jpg',
  acLeft: '/scenes/12-ac-left.jpg',
} as const;

export function getSceneImageMeta(src: string): {
  width: number;
  height: number;
  aspectClass: string;
  isPortrait: boolean;
} {
  if (/\/(07|08|09|10|11|12)-/.test(src)) {
    return {
      width: 819,
      height: 1024,
      aspectClass: 'aspect-[4/5]',
      isPortrait: true,
    };
  }
  return {
    width: 1024,
    height: 576,
    aspectClass: 'aspect-[16/9]',
    isPortrait: false,
  };
}

export type HotspotTargetKind = 'product' | 'category' | 'bundle' | 'advisor';

export interface SceneHotspotConfig {
  id: string;
  /** Exact horizontal percentage from left edge of the 16:9 image (0-100) */
  x: number;
  /** Exact vertical percentage from top edge of the 16:9 image (0-100) */
  y: number;
  pinLabelEn: string;
  pinLabelAr: string;
  targetKind: HotspotTargetKind;
  /** Preferred product slugs when targetKind === 'product' (or preview image source for category/bundle/advisor) */
  preferredSlugs?: string[];
  /** Regex fallback for matching an in-stock product if slug changes */
  productMatch?: RegExp;
  /** Category slug for category links or product-OOS fallback */
  categorySlug?: string;
  /** Bundle id when targetKind === 'bundle' or fallback is a bundle */
  bundleId?: string;
  /** Explicit fallback / primary route when not linking to a specific product */
  fallbackHref: string;
  fallbackTitleEn: string;
  fallbackTitleAr: string;
  benefitEn: string;
  benefitAr: string;
  ctaLabelEn: string;
  ctaLabelAr: string;
}

export interface ResolvedHotspotTarget {
  kind: 'product' | 'category' | 'bundle' | 'advisor';
  href: string;
  title: string;
  isProduct: boolean;
  product: Product | null;
  previewProduct: Product | null;
  priceEgp: number | null;
  inStock: boolean;
  benefit: string;
  ctaLabel: string;
}

const ACCESSORY_EXCLUDE = /\b(belt|bracket|cable|adapter|gigabit|unmanaged)\b/i;

/**
 * Finds a live, published, non-hidden, IN-STOCK product from the catalog.
 * Never returns an out-of-stock or hidden product.
 */
export function findInStockCatalogProduct(
  products: Product[],
  options: {
    preferredSlugs?: string[];
    productMatch?: RegExp;
    categorySlug?: string;
  },
): Product | null {
  if (!products.length) return null;
  const inStock = products.filter(
    (p) => p.is_published !== false && (p.stock ?? 0) > 0 && !ACCESSORY_EXCLUDE.test(`${p.name} ${p.slug}`),
  );
  if (!inStock.length) return null;

  if (options.preferredSlugs?.length) {
    for (const slug of options.preferredSlugs) {
      const exact = inStock.find((p) => p.slug === slug);
      if (exact) return exact;
    }
  }

  if (options.productMatch) {
    const matched = inStock.find((p) => options.productMatch!.test(`${p.name} ${p.slug}`));
    if (matched) return matched;
  }

  if (options.categorySlug) {
    const byCat = inStock.find((p) => p.category?.slug === options.categorySlug);
    if (byCat) return byCat;
  }

  return null;
}

/**
 * Resolves a hotspot against live catalog products and bundles:
 * - If `targetKind === 'product'`, links to `/products/<slug>` ONLY if the product is live and in stock (`stock > 0`).
 *   Otherwise automatically falls back to `fallbackHref` (live category or bundle) so no hotspot ever links to an OOS/hidden item!
 * - For `'category'`, `'bundle'`, and `'advisor'`, uses a live in-stock representative product thumbnail while linking to the target category/bundle/advisor URL.
 */
export function resolveHotspotTarget(
  spot: SceneHotspotConfig,
  products: Product[],
  bundles: SyncedBundle[],
  bundlesSettled: boolean,
  isRTL: boolean,
): ResolvedHotspotTarget {
  const candidateProduct = findInStockCatalogProduct(products, {
    preferredSlugs: spot.preferredSlugs,
    productMatch: spot.productMatch,
    categorySlug: spot.categorySlug,
  });

  if (spot.targetKind === 'product' && candidateProduct) {
    return {
      kind: 'product',
      href: `/products/${candidateProduct.slug}`,
      title: candidateProduct.name,
      isProduct: true,
      product: candidateProduct,
      previewProduct: candidateProduct,
      priceEgp: candidateProduct.price,
      inStock: true,
      benefit: isRTL ? spot.benefitAr : spot.benefitEn,
      ctaLabel: isRTL ? spot.ctaLabelAr : spot.ctaLabelEn,
    };
  }

  if (spot.targetKind === 'bundle' && spot.bundleId) {
    const matchedBundle = bundles.find((b) => b.id === spot.bundleId) ?? null;
    const bundlePreview =
      candidateProduct ||
      (matchedBundle?.items ?? [])
        .map((it) =>
          products.find(
            (p) =>
              (p.stock ?? 0) > 0 &&
              ((it.productId && p.id === it.productId) || (it.slug && p.slug === it.slug)),
          ),
        )
        .find(Boolean) ||
      null;

    return {
      kind: 'bundle',
      href: spot.fallbackHref,
      title: matchedBundle
        ? isRTL
          ? matchedBundle.nameAr
          : matchedBundle.nameEn
        : isRTL
          ? spot.fallbackTitleAr
          : spot.fallbackTitleEn,
      isProduct: false,
      product: null,
      previewProduct: bundlePreview ?? null,
      priceEgp: bundlesSettled && matchedBundle?.liveTotalVerified ? matchedBundle.priceEgp : null,
      inStock: true,
      benefit: isRTL ? spot.benefitAr : spot.benefitEn,
      ctaLabel: isRTL ? spot.ctaLabelAr : spot.ctaLabelEn,
    };
  }

  const fallbackKind = spot.targetKind === 'product' ? 'category' : spot.targetKind;
  const fallbackPreview =
    candidateProduct ||
    findInStockCatalogProduct(products, { categorySlug: spot.categorySlug }) ||
    products.find((p) => (p.stock ?? 0) > 0) ||
    null;

  return {
    kind: fallbackKind,
    href: spot.fallbackHref,
    title: isRTL ? spot.fallbackTitleAr : spot.fallbackTitleEn,
    isProduct: false,
    product: null,
    previewProduct: fallbackPreview,
    priceEgp: null,
    inStock: true,
    benefit: isRTL ? spot.benefitAr : spot.benefitEn,
    ctaLabel: isRTL ? spot.ctaLabelAr : spot.ctaLabelEn,
  };
}
