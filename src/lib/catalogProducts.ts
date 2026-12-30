import { supabase } from '@/integrations/supabase/client';
import type { Product } from '@/types/store';
import { normalizeBrand } from '@/lib/brands';
import { filterPublicProducts, parseHiddenIds } from '@/lib/productVisibility';
import { sanitizeProductBrand, scrubSupplierNames } from '../../supabase/functions/_shared/catalog-grounding';

/** Display-safe catalogue strings; canonical IDs and slugs are never rewritten. */
export function cleanCatalogName(name: string): string {
  return scrubSupplierNames(name)
    .replace(/https?:\/\/[^\s)]+/gi, '')
    .replace(/\b(?:cordless|noon|elbadr|sonoffegypt|masteryit|electrozsmart)\b/gi, '')
    .replace(/\s{2,}/g, ' ').trim();
}

export const publicCatalogQueryKey = ['products'] as const;
export const publicCatalogStaleTime = 60_000;

/** Published parent products only. Stable, complete pagination; never silently
 * return partial pages or show hidden products when the visibility lookup fails. */
export async function fetchCatalogHiddenIds(): Promise<string[]> {
  const { data: hidden, error: visibilityError } = await supabase
    .from('site_info')
    .select('value')
    .eq('section', 'products')
    .eq('key', 'hidden_ids')
    .maybeSingle();
  if (visibilityError) throw visibilityError;
  return parseHiddenIds(hidden?.value);
}

export async function fetchPublicCatalog(): Promise<Product[]> {
  const hiddenIds = await fetchCatalogHiddenIds();
  const rows: Product[] = [];
  const pageSize = 500;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('products')
      .select('id, name, slug, sku, brand, price, original_price, stock, featured, protocol, image_url, images, category_id, created_at, is_published, description, description_ar, categories(id, name, slug)')
      .is('parent_id', null)
      .eq('is_published', true)
      .order('featured', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    const page = (data ?? []) as unknown as Array<Product & { categories: Product['category'] }>;
    for (const row of filterPublicProducts(page, hiddenIds)) {
      const name = cleanCatalogName(row.name);
      if (!name || !row.slug) continue;
      const brand = normalizeBrand(sanitizeProductBrand(row.brand));
      rows.push({
        ...row,
        name,
        brand: brand ? cleanCatalogName(brand) || null : null,
        description: row.description ? scrubSupplierNames(row.description) : null,
        description_ar: row.description_ar ? scrubSupplierNames(row.description_ar) : null,
        category: row.categories,
        images: Array.isArray(row.images) && row.images.length ? row.images : row.image_url ? [row.image_url] : [],
      } as unknown as Product);
    }
    if (page.length < pageSize) break;
  }
  return rows;
}

export const publicCatalogQueryOptions = {
  queryKey: publicCatalogQueryKey,
  queryFn: fetchPublicCatalog,
  staleTime: publicCatalogStaleTime,
};
