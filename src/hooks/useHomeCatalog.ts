import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Product } from '@/types/store';
import { normalizeBrand } from '@/lib/brands';
import { fetchHiddenProductIds, filterPublicProducts } from '@/lib/productVisibility';
import {
  defaultBundles,
  getBundleProductRefs,
  normalizeBundles,
  syncBundlesWithCatalog,
} from '@/lib/bundles';

export type SyncedBundle = ReturnType<typeof normalizeBundles>[number];

export function useHomeCatalog() {
  const { data: hiddenIds, isLoading: hiddenLoading } = useQuery({
    queryKey: ['hidden-product-ids'],
    queryFn: fetchHiddenProductIds,
    staleTime: 60 * 1000,
  });

  const {
    data: rawProducts,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ['homepage-live-products'],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select(
          'id, name, slug, brand, price, original_price, stock, featured, protocol, image_url, images, category_id, description, description_ar, is_published, categories(id, name, slug)',
        )
        .is('parent_id', null)
        .neq('is_published', false)
        .order('featured', { ascending: false })
        .range(0, 999);
      if (error) throw error;
      return data ?? [];
    },
  });

  const products = useMemo<Product[]>(() => {
    if (!rawProducts || hiddenIds === undefined) return [];
    return filterPublicProducts(rawProducts as any[], hiddenIds).map((p) => ({
      ...p,
      brand: normalizeBrand(p.brand),
      category: p.categories || p.category,
      images:
        Array.isArray(p.images) && p.images.length > 0
          ? p.images
          : p.image_url
            ? [p.image_url]
            : [],
    })) as Product[];
  }, [rawProducts, hiddenIds]);

  const [bundles, setBundles] = useState<SyncedBundle[]>(() =>
    normalizeBundles(defaultBundles),
  );
  const [bundlesSettled, setBundlesSettled] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [{ data: bundleRow }, { data: hiddenRow }] = await Promise.all([
          supabase
            .from('site_info')
            .select('value')
            .eq('section', 'bundles')
            .eq('key', 'list')
            .maybeSingle(),
          supabase
            .from('site_info')
            .select('value')
            .eq('section', 'products')
            .eq('key', 'hidden_ids')
            .maybeSingle(),
        ]);

        let baseBundles = normalizeBundles(defaultBundles);
        if (bundleRow?.value) {
          try {
            const parsed = JSON.parse(bundleRow.value);
            if (Array.isArray(parsed) && parsed.length) {
              baseBundles = normalizeBundles(parsed);
            }
          } catch {
            // Keep default bundles fallback
          }
        }

        let hiddenSet = new Set<string>();
        if (hiddenRow?.value) {
          try {
            const parsedHidden = JSON.parse(hiddenRow.value);
            if (Array.isArray(parsedHidden)) {
              hiddenSet = new Set(parsedHidden.map((id) => String(id)));
            }
          } catch {
            // Ignore malformed value
          }
        }

        const refs = getBundleProductRefs(baseBundles);
        const cols =
          'id, name, slug, price, original_price, image_url, brand, stock, featured, description, protocol, is_published';
        const [{ data: byIdData }, { data: bySlugData }] = await Promise.all([
          refs.ids.length
            ? supabase.from('products').select(cols).in('id', refs.ids)
            : Promise.resolve({ data: [] as any[] }),
          refs.slugs.length
            ? supabase.from('products').select(cols).in('slug', refs.slugs)
            : Promise.resolve({ data: [] as any[] }),
        ]);

        const byId = new Map<string, Product>();
        [...(byIdData ?? []), ...(bySlugData ?? [])].forEach((p: any) => {
          if (p?.id && !byId.has(p.id)) byId.set(p.id, p as Product);
        });

        if (active) {
          setBundles(
            syncBundlesWithCatalog(baseBundles, Array.from(byId.values()), hiddenSet),
          );
        }
      } finally {
        if (active) setBundlesSettled(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return {
    products,
    isLoadingProducts: productsLoading || hiddenLoading,
    productsError,
    refetchProducts,
    bundles,
    bundlesSettled,
  };
}
