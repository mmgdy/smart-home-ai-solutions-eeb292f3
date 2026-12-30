import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/lib/i18n';
import { cleanCatalogName, fetchCatalogHiddenIds } from '@/lib/catalogProducts';
import { filterPublicProducts } from '@/lib/productVisibility';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { isolateBidiUnits } from '@/lib/bidi';
import { cn } from '@/lib/utils';

interface CardProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  image_url: string | null;
  is_published: boolean;
}

/** One batched, live lookup validates slugs from either deterministic results or advisor markdown.
 * Existing customer-selected child variants may still be individually linked. */
export function AdvisorProductCards({ slugs, onNavigate }: { slugs: string[]; onNavigate?: () => void }) {
  const { isRTL, formatPrice, t } = useLanguage();
  const requested = [...new Set(slugs)].slice(0, 5);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['ai-product-card', 'batch', ...requested],
    enabled: requested.length > 0,
    staleTime: 25_000,
    queryFn: async () => {
      const [response, hiddenIds] = await Promise.all([
        supabase.from('products').select('id, name, slug, price, stock, image_url, is_published')
          .eq('is_published', true).in('slug', requested),
        fetchCatalogHiddenIds(),
      ]);
      if (response.error) throw response.error;
      const visible = filterPublicProducts((response.data ?? []) as unknown as CardProduct[], hiddenIds);
      const bySlug = new Map(visible.map(p => [p.slug, p]));
      return requested.map(slug => bySlug.get(slug)).filter((p): p is CardProduct => Boolean(p))
        .map(p => ({ ...p, name: cleanCatalogName(p.name) })).filter(p => p.name);
    },
  });

  if (!requested.length) return null;
  if (isLoading) return <p role="status" className="mt-3 flex items-center gap-2 text-xs"><Loader2 className="h-4 w-4 animate-spin" />{isRTL ? 'جاري التحقق من المنتجات…' : 'Checking live products…'}</p>;
  if (isError) return <p role="status" className="mt-3 text-xs">{isRTL ? 'تعذر تحميل بطاقات المنتجات.' : 'Could not load the product cards.'} <button className="underline" onClick={() => void refetch()}>{isRTL ? 'حاول تاني' : 'Retry'}</button></p>;
  if (!data?.length) return <p className="mt-3 text-xs text-muted-foreground" role="status">{isRTL ? 'المنتجات دي لم تعد ظاهرة في الكتالوج.' : 'These products are no longer listed in the catalogue.'}</p>;
  return (
    <div data-testid="advisor-product-cards" className="mt-3 grid grid-cols-1 gap-2 min-w-0">
      {data.map(product => (
        <Link key={product.id} to={`/products/${encodeURIComponent(product.slug)}`} onClick={onNavigate}
          data-testid="advisor-product-card" className="flex items-center gap-2.5 p-2 rounded-xl border border-border bg-background hover:border-primary/50 min-w-0 transition-colors">
          <SmartProductImage src={product.image_url} alt="" variant="thumb" sizes="56px" className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-lg" />
          <div className="flex-1 min-w-0">
            <p dir="auto" className="text-xs font-semibold line-clamp-2 [overflow-wrap:anywhere]">{isolateBidiUnits(product.name)}</p>
            <p className="text-sm font-bold text-primary tabular-nums">{formatPrice(product.price)}</p>
            <p className={cn('text-[11px] font-semibold', product.stock > 0 ? 'text-success' : 'text-destructive')}>{product.stock > 0 ? t('inStock') : t('outOfStock')}</p>
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
      ))}
    </div>
  );
}
