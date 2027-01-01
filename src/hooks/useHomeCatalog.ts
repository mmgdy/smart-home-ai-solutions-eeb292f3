import { commerceBundles } from '@/lib/commerceBundles';
import { useEffect, useState } from 'react';
import { usePublicCatalog } from '@/hooks/usePublicCatalog';
import { supabase } from '@/integrations/supabase/client';
import type { Product } from '@/types/store';
import {
  defaultBundles,
  getBundleProductRefs,
  normalizeBundles,
  syncBundlesWithCatalog,
} from '@/lib/bundles';

export type SyncedBundle = ReturnType<typeof normalizeBundles>[number];

export function useHomeCatalog() {
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = usePublicCatalog();

  const [bundles, setBundles] = useState<SyncedBundle[]>(() =>
    normalizeBundles(defaultBundles),
  );
  const [bundleProducts,setBundleProducts] = useState<Product[]>([]);
  const [bundlesSettled, setBundlesSettled] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const commerce=await commerceBundles().catch(()=>null);
        if(commerce){
          if(active){setBundleProducts(commerce.products);setBundles(commerce.bundles);}
          return;
        }
        const [{ data: bundleRow, error: bundleError }, { data: hiddenRow, error: visibilityError }] = await Promise.all([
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

        if (bundleError || visibilityError) return;
        let baseBundles = normalizeBundles(defaultBundles);
        if (bundleRow?.value) {
          try {
            const parsed = JSON.parse(bundleRow.value);
            if (Array.isArray(parsed) && parsed.length) {
              baseBundles = normalizeBundles(parsed);
            }
          } catch {
            return;
          }
        }

        let hiddenSet = new Set<string>();
        if (hiddenRow?.value) {
          try {
            const parsedHidden = JSON.parse(hiddenRow.value);
            if (Array.isArray(parsedHidden)) {
              hiddenSet = new Set(parsedHidden.map((id) => String(id)));
            } else return;
          } catch {
            return;
          }
        }

        const refs = getBundleProductRefs(baseBundles);
        const cols =
          'id, name, slug, price, original_price, image_url, brand, stock, featured, description, protocol, is_published';
        const results = await Promise.all([
          refs.ids.length
            ? supabase.from('products').select(cols).in('id', refs.ids)
            : Promise.resolve({ data: [] as any[] }),
          refs.slugs.length
            ? supabase.from('products').select(cols).in('slug', refs.slugs)
            : Promise.resolve({ data: [] as any[] }),
        ]);

        if (results.some(result => 'error' in result && result.error)) return;
        const [{ data: byIdData }, { data: bySlugData }] = results;
        const byId = new Map<string, Product>();
        [...(byIdData ?? []), ...(bySlugData ?? [])].forEach((p: any) => {
          if (p?.id && !byId.has(p.id)) byId.set(p.id, p as Product);
        });

        if (active) {
          setBundles(
            syncBundlesWithCatalog(baseBundles, Array.from(byId.values()), hiddenSet),
          );
        }
      } catch {
        // Keep historical labels until all required reads succeed.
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
    bundleProducts,
    isLoadingProducts: productsLoading,
    productsError,
    refetchProducts,
    bundles,
    bundlesSettled,
  };
}
