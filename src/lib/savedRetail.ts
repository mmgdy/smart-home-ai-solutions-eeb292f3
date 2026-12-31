import { recoveryRows } from '@/lib/recoverySource';
import { useQuery } from '@tanstack/react-query';
import { buildCatalogIndex } from '@/lib/catalogSearch';
import type { Product } from '@/types/store';

export const isSaved = (p: Product) => p.id.startsWith('saved:');
export const catSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export async function retailIndex() {
  const [rows, {default: media}] = await Promise.all([
    recoveryRows(), import('@/data/retail-media.json')
  ]);
  const metadata: Record<string, (string | number)[]> = media;
  const products: Product[] = rows.map(([slug, name, category, price]) => {
    const [brand, protocol, photo, group] = metadata[slug];
    const key = catSlug(category);
    const image = String(photo) || null;
    // Inventory is unknown. This record can only be used in a draft cart.
    return { id: 'saved:'+slug, name, slug, price: Number(price), category_id: key,
      category: { id: key, slug: key, name: category, description: null, image_url: null, created_at: '' },
      brand: String(brand) || null, protocol: String(protocol) || null,
      description: null, original_price: null, image_url: image, images: image ? [image] : [],
      stock: 0, featured: false, specifications: {}, recoveryGroupImage: Boolean(group),
      created_at: '', updated_at: '' };
  });
  return { products, index: buildCatalogIndex(products) };
}
export function useSavedRetail(enabled = true) {
  return useQuery({ queryKey: ['published-retail','2026-12-30-v2'], queryFn: retailIndex, staleTime: Infinity, enabled });
}

export function useSavedDetail(slug: string | undefined, enabled: boolean) {
  const backup = useSavedRetail(enabled);
  const entry = enabled ? backup.data?.products.find(p => p.slug === slug) : undefined;
  const copy = useQuery({
    queryKey:['retail-description-v2',entry?.slug],enabled:!!entry,staleTime:Infinity,retry:1,
    queryFn: async () => {
      const result = await fetch('/catalog-descriptions/'+encodeURIComponent(entry!.slug)+'.json');
      if (!result.ok) throw new Error('Description unavailable');
      const value = await result.json();
      if (!Array.isArray(value) || typeof value[0]!=='string') throw new Error('Invalid description');
      return value as string[];
    }
  });
  return {
    product: entry && { ...entry, description: copy.data?.[0] || null, description_ar: copy.data?.[1] || null },
    loading: enabled && (backup.isLoading || (!!entry && copy.isLoading))
  };
}
