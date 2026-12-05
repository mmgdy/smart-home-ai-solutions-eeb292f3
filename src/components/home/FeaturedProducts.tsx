import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/store';
import { ProductCard } from '@/components/products/ProductCard';
import { StateCard } from '@/components/ui/state-card';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { useLanguage } from '@/lib/i18n';
import { fetchHiddenProductIds, filterPublicProducts } from '@/lib/productVisibility';
import { matchesProductRoom, type RoomId } from '@/lib/rooms';
import { cn } from '@/lib/utils';
import { AnimatedButton } from '@/components/vengeance/AnimatedButton';

type CategoryChipId = 'all' | 'switches' | 'locks' | 'cameras' | 'curtains' | 'climate';
type ProtocolChipId = 'all' | 'matter' | 'zigbee' | 'wifi';

const CATEGORY_CHIPS: Array<{ id: CategoryChipId; en: string; ar: string }> = [
  { id: 'all', en: 'All', ar: 'الكل' },
  { id: 'switches', en: 'Switches', ar: 'مفاتيح' },
  { id: 'locks', en: 'Locks', ar: 'أقفال' },
  { id: 'cameras', en: 'Cameras', ar: 'كاميرات' },
  { id: 'curtains', en: 'Curtains', ar: 'ستائر' },
  { id: 'climate', en: 'Climate', ar: 'تكييف' },
];

const PROTOCOL_CHIPS: Array<{ id: ProtocolChipId; en: string; ar: string }> = [
  { id: 'matter', en: 'Matter', ar: 'Matter' },
  { id: 'zigbee', en: 'Zigbee', ar: 'Zigbee' },
  { id: 'wifi', en: 'Wi-Fi', ar: 'Wi-Fi' },
];

const ROOM_CHIPS: Array<{ id: RoomId; en: string; ar: string }> = [
  { id: 'living-room', en: 'Living Room', ar: 'المعيشة' },
  { id: 'bedroom', en: 'Bedroom', ar: 'النوم' },
  { id: 'entrance', en: 'Entrance', ar: 'المدخل' },
  { id: 'villa-exterior', en: 'Villa Exterior', ar: 'خارج الفيلا' },
];

function matchesCategoryChip(p: Product, cat: CategoryChipId): boolean {
  if (cat === 'all') return true;
  const slug = (p.category?.slug || '').toLowerCase();
  const name = (p.name || '').toLowerCase();
  switch (cat) {
    case 'switches':
      return slug === 'smart-switches' || slug === 'lighting' || /\b(switch|relay|dimmer)\b/i.test(name);
    case 'locks':
      return slug === 'smart-locks' || /\b(lock|mortise)\b/i.test(name);
    case 'cameras':
      return slug === 'cameras' || /\b(camera|cam-)\b/i.test(name);
    case 'curtains':
      return slug === 'curtains-blinds' || /\b(curtain|blind|shutter)\b/i.test(name);
    case 'climate':
      return slug === 'climate-energy' || /\b(thermostat|ir remote|ac |temperature)\b/i.test(name);
    default:
      return true;
  }
}

function matchesProtocolChip(p: Product, proto: ProtocolChipId): boolean {
  if (proto === 'all') return true;
  const text = `${p.protocol || ''} ${p.name || ''}`.toLowerCase();
  if (proto === 'matter') return /matter/.test(text);
  if (proto === 'zigbee') return /zigbee/.test(text);
  if (proto === 'wifi') return /wi-fi|wifi/.test(text);
  return true;
}

export function FeaturedProducts() {
  const { t, isRTL } = useLanguage();
  const { iconRef: viewAllRef, triggerProps: viewAllTrigger } = useAnimatedIconTrigger();

  const [categoryChip, setCategoryChip] = useState<CategoryChipId>('all');
  const [protocolChip, setProtocolChip] = useState<ProtocolChipId>('all');
  const [roomChip, setRoomChip] = useState<RoomId | null>(null);

  const { data: hiddenIds, isLoading: hiddenLoading } = useQuery({
    queryKey: ['hidden-product-ids'],
    queryFn: fetchHiddenProductIds,
    staleTime: 60 * 1000,
  });

  const { data: rawProducts, isLoading: productsLoading, isError, refetch } = useQuery({
    queryKey: ['homepage-live-products'],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, slug, brand, price, original_price, stock, featured, protocol, image_url, images, category_id, description, description_ar, is_published, categories(id, name, slug)')
        .is('parent_id', null)
        .neq('is_published', false)
        .order('featured', { ascending: false })
        .limit(300);
      if (error) throw error;
      return data ?? [];
    },
  });

  const isLoading = productsLoading || hiddenLoading;

  const allProducts = useMemo(() => {
    if (!rawProducts || hiddenIds === undefined) return [];
    return filterPublicProducts(rawProducts as any[], hiddenIds).map((p) => ({
      ...p,
      category: p.categories || p.category,
      images: Array.isArray(p.images) && p.images.length > 0 ? p.images : p.image_url ? [p.image_url] : [],
    })) as Product[];
  }, [rawProducts, hiddenIds]);

  const products = useMemo(() => {
    return allProducts
      .filter((p) => matchesCategoryChip(p, categoryChip))
      .filter((p) => matchesProtocolChip(p, protocolChip))
      .filter((p) => (roomChip ? matchesProductRoom(p, roomChip) : true))
      .slice(0, 8);
  }, [allProducts, categoryChip, protocolChip, roomChip]);

  const hasActiveFilter = categoryChip !== 'all' || protocolChip !== 'all' || roomChip !== null;

  const resetFilters = () => {
    setCategoryChip('all');
    setProtocolChip('all');
    setRoomChip(null);
  };

  return (
    <section
      data-testid="homepage-shop-preview"
      className="py-16 sm:py-20 bg-background relative overflow-hidden"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs tracking-[0.14em] uppercase text-primary font-semibold mb-2">
              {isRTL ? 'تسوق حسب النوع أو البروتوكول' : 'Quick Shop Preview'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              {isRTL ? 'الأجهزة الذكية الأكثر طلباً' : 'Popular Smart Devices'}
            </h2>
          </div>

          <Link to="/products" className="inline-flex items-center self-start md:self-auto" {...viewAllTrigger}>
            <AnimatedButton azkaVariant="glass" className="min-h-[44px] h-11 px-6 text-sm">
              <span>{t('viewAll')}</span>
              <ArrowNarrowRightIcon
                ref={viewAllRef}
                size={16}
                strokeWidth={2}
                className={cn(isRTL && 'rotate-180')}
              />
            </AnimatedButton>
          </Link>
        </div>

        {/* Tactile Filter Chips: Category + Protocol + Room */}
        <div className="mb-7 space-y-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {CATEGORY_CHIPS.map((chip) => {
              const active = categoryChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryChip(chip.id)}
                  className={cn(
                    'inline-flex items-center min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card/80 text-foreground/85 border-border/80 hover:border-primary/50',
                  )}
                >
                  {isRTL ? chip.ar : chip.en}
                </button>
              );
            })}

            <span className="h-5 w-px bg-border/80 shrink-0 mx-1" aria-hidden="true" />

            {PROTOCOL_CHIPS.map((chip) => {
              const active = protocolChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setProtocolChip(active ? 'all' : chip.id)}
                  dir="ltr"
                  className={cn(
                    'inline-flex items-center min-h-[44px] px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-sky-500/20 text-sky-300 border-sky-400/60'
                      : 'bg-card/70 text-muted-foreground border-border/75 hover:border-primary/50 hover:text-foreground',
                  )}
                >
                  {chip.en}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {ROOM_CHIPS.map((chip) => {
              const active = roomChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRoomChip(active ? null : chip.id)}
                  className={cn(
                    'inline-flex items-center min-h-[44px] px-3.5 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-teal-400/15 text-primary border-primary/50'
                      : 'bg-card/60 text-muted-foreground border-border/70 hover:border-primary/40 hover:text-foreground',
                  )}
                >
                  {isRTL ? chip.ar : chip.en}
                </button>
              );
            })}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full border border-destructive/40 bg-destructive/10 text-xs font-semibold text-destructive whitespace-nowrap shrink-0 hover:bg-destructive/20 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isRTL ? 'إعادة ضبط' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-border bg-card overflow-hidden p-3 sm:p-4 space-y-3 animate-pulse"
              >
                <div className="aspect-square rounded-xl bg-muted" />
                <div className="h-3 w-1/3 rounded bg-muted" />
                <div className="h-4 w-4/5 rounded bg-muted" />
                <div className="h-5 w-1/2 rounded bg-muted" />
                <div className="h-10 w-full rounded-full bg-muted" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <StateCard
            variant="error"
            title={isRTL ? 'تعذر تحميل المنتجات' : 'Could not load featured products'}
            description={isRTL ? 'تحقق من اتصالك وأعد المحاولة أو تصفح المتجر.' : 'Please retry or browse the full product catalog.'}
            onRetry={() => refetch()}
          />
        ) : products.length > 0 ? (
          <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <StateCard
            variant="no-results"
            title={isRTL ? 'لا توجد أجهزة مطابقة لهذا الفلتر' : 'No matching devices for this filter'}
            description={isRTL ? 'جرّب مسح الفلاتر لعرض جميع الأجهزة المتاحة.' : 'Reset filters to view all available smart devices.'}
            onClearFilters={resetFilters}
            browseTo="/products"
            browseLabel={isRTL ? 'تصفح المتجر الكامل' : 'Browse Full Store'}
          />
        )}
      </div>
    </section>
  );
}
