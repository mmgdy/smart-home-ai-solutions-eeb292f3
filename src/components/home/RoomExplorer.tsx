import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Sofa,
  BedDouble,
  Baby,
  DoorClosed,
  Trees,
  Lightbulb,
  Blinds,
  Thermometer,
  ShieldCheck,
  ArrowRight,
  Package,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Product } from '@/types/store';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { fetchHiddenProductIds, filterPublicProducts } from '@/lib/productVisibility';
import { SMART_ROOMS, getRoomConfig, pickRoomProducts, type RoomId } from '@/lib/rooms';
import { defaultBundles, getBundleProductRefs, normalizeBundles, syncBundlesWithCatalog } from '@/lib/bundles';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

const ROOM_ICONS: Record<RoomId, typeof Sofa> = {
  'living-room': Sofa,
  bedroom: BedDouble,
  'kids-room': Baby,
  entrance: DoorClosed,
  'villa-exterior': Trees,
};

export function RoomExplorer() {
  const { isRTL, formatPrice } = useLanguage();
  const { reducedMotion } = useMotionPreferences();
  const [activeRoom, setActiveRoom] = useState<RoomId>('living-room');
  const [toggledControls, setToggledControls] = useState<Record<string, boolean>>({
    lights: true,
    curtains: true,
    climate: true,
    security: true,
  });
  const [syncedBundles, setSyncedBundles] = useState(() => normalizeBundles(defaultBundles));
  const [bundlesSettled, setBundlesSettled] = useState(false);

  const { data: hiddenIds } = useQuery({
    queryKey: ['hidden-product-ids'],
    queryFn: fetchHiddenProductIds,
    staleTime: 60 * 1000,
  });

  const { data: rawProducts, isLoading } = useQuery({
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

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [{ data: bundleRow }, hiddenSetIds] = await Promise.all([
          supabase.from('site_info').select('value').eq('section', 'bundles').eq('key', 'list').maybeSingle(),
          fetchHiddenProductIds(),
        ]);

        let baseBundles = normalizeBundles(defaultBundles);
        if (bundleRow?.value) {
          try {
            const parsed = JSON.parse(bundleRow.value);
            if (Array.isArray(parsed) && parsed.length) baseBundles = normalizeBundles(parsed);
          } catch {
            // Keep built-in fallback.
          }
        }

        const refs = getBundleProductRefs(baseBundles);
        const cols = 'id, name, slug, price, original_price, image_url, brand, stock, featured, description, protocol, is_published';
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
          setSyncedBundles(syncBundlesWithCatalog(baseBundles, Array.from(byId.values()), hiddenSetIds));
        }
      } finally {
        if (active) setBundlesSettled(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const products = useMemo<Product[]>(() => {
    if (!rawProducts || hiddenIds === undefined) return [];
    return filterPublicProducts(rawProducts as any[], hiddenIds).map((p) => ({
      ...p,
      category: p.categories || p.category,
      images: Array.isArray(p.images) && p.images.length > 0 ? p.images : p.image_url ? [p.image_url] : [],
    })) as Product[];
  }, [rawProducts, hiddenIds]);

  const room = getRoomConfig(activeRoom);
  const roomProducts = useMemo(() => pickRoomProducts(products, activeRoom, 3), [products, activeRoom]);
  const matchedBundle = useMemo(
    () => syncedBundles.find((b) => b.id === room.bundleId) ?? syncedBundles[0],
    [syncedBundles, room.bundleId],
  );

  const toggleTile = (key: string) => {
    setToggledControls((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const controlTiles = [
    {
      key: 'lights',
      icon: Lightbulb,
      title: isRTL ? 'الإضاءة' : 'Lights',
      onLabel: isRTL ? room.sceneStatus.lightsAr : room.sceneStatus.lightsEn,
      offLabel: isRTL ? 'مطفأة' : 'Off',
    },
    {
      key: 'curtains',
      icon: Blinds,
      title: isRTL ? 'الستائر' : 'Curtains',
      onLabel: isRTL ? room.sceneStatus.curtainsAr : room.sceneStatus.curtainsEn,
      offLabel: isRTL ? 'يدوي' : 'Paused',
    },
    {
      key: 'climate',
      icon: Thermometer,
      title: isRTL ? 'التكييف' : 'Climate',
      onLabel: isRTL ? room.sceneStatus.climateAr : room.sceneStatus.climateEn,
      offLabel: isRTL ? 'توفير' : 'Standby',
    },
    {
      key: 'security',
      icon: ShieldCheck,
      title: isRTL ? 'الأمان' : 'Security',
      onLabel: isRTL ? room.sceneStatus.securityAr : room.sceneStatus.securityEn,
      offLabel: isRTL ? 'مراقبة' : 'Standby',
    },
  ];

  return (
    <section
      data-testid="room-explorer"
      aria-labelledby="room-explorer-heading"
      className="py-14 sm:py-16 bg-background relative overflow-hidden"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold uppercase tracking-[0.14em] text-primary mb-2">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isRTL ? 'تحكم حسب الغرفة' : 'Explore by Room'}
            </span>
            <h2 id="room-explorer-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              {isRTL ? 'بيت متكامل يتفاعل معك' : 'One Home, Every Room Alive'}
            </h2>
          </div>
          <Link
            to={room.shopHref}
            className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-primary hover:underline self-start sm:self-auto"
          >
            <span>{isRTL ? `تسوق أجهزة ${room.nameAr}` : `Shop ${room.nameEn}`}</span>
            <ArrowRight className={cn('h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
          </Link>
        </div>

        {/* 5 Interactive Room Tabs */}
        <div
          role="tablist"
          aria-label={isRTL ? 'اختر الغرفة' : 'Select a room'}
          className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 -mx-1 px-1"
        >
          {SMART_ROOMS.map((item) => {
            const Icon = ROOM_ICONS[item.id];
            const isSelected = item.id === activeRoom;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`room-tab-${item.id}`}
                onClick={() => setActiveRoom(item.id)}
                className={cn(
                  'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isSelected
                    ? 'bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] border-transparent shadow-[0_6px_22px_-8px_rgba(23,207,185,0.75)]'
                    : 'bg-card/80 text-foreground/85 border-border/80 hover:border-primary/50 hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isRTL ? item.nameAr : item.nameEn}</span>
              </button>
            );
          })}
        </div>

        {/* Visual Room State Panel */}
        <div
          data-testid="room-visual-panel"
          data-active-room={activeRoom}
          className={cn(
            'relative overflow-hidden rounded-2xl border border-border/80 bg-[#0D1521] text-slate-100 p-5 sm:p-6 mb-6',
            !reducedMotion && 'transition-all duration-300',
          )}
          style={{
            backgroundImage: `radial-gradient(circle at ${isRTL ? '15%' : '85%'} 20%, ${room.glowRgba}, transparent 58%)`,
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
                <span className="h-2 w-2 rounded-full bg-teal-400" aria-hidden="true" />
                <span>{isRTL ? room.nameAr : room.nameEn}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                {isRTL ? room.nameAr : room.nameEn}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                {isRTL ? room.shortNoteAr : room.shortNoteEn}
              </p>
            </div>

            {/* Interactive Room Device State Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 lg:min-w-[500px]">
              {controlTiles.map((tile) => {
                const Icon = tile.icon;
                const isOn = toggledControls[tile.key] !== false;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => toggleTile(tile.key)}
                    className={cn(
                      'flex flex-col items-start justify-between min-h-[64px] p-3 rounded-xl border text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400',
                      isOn
                        ? 'bg-teal-400/12 border-teal-400/45 text-white'
                        : 'bg-slate-900/70 border-slate-700/70 text-slate-300',
                    )}
                  >
                    <div className="flex items-center justify-between w-full gap-1.5">
                      <Icon className={cn('h-4 w-4 shrink-0', isOn ? 'text-teal-300' : 'text-slate-400')} aria-hidden="true" />
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          isOn ? 'bg-emerald-400' : 'bg-slate-500',
                        )}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-2 min-w-0 w-full">
                      <div className="text-[11px] text-slate-300 truncate">{tile.title}</div>
                      <div className="text-xs font-semibold text-white truncate">
                        {isOn ? tile.onLabel : tile.offLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3 Live Room Products + 1 Recommended Bundle Card */}
        {isLoading ? (
          <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-3 sm:p-4 space-y-3 animate-pulse">
                <div className="aspect-square rounded-xl bg-muted" />
                <div className="h-4 w-3/4 rounded bg-muted" />
                <div className="h-5 w-1/2 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : (
          <div data-testid="room-cards-grid" className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
            {roomProducts.map((product) => (
              <ProductCard key={`${activeRoom}-${product.id}`} product={product} />
            ))}

            {matchedBundle && (
              <article className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-card via-card to-primary/10 p-4 sm:p-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 border border-primary/30 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      <Package className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {isRTL ? 'باقة مقترحة' : 'Room Bundle'}
                    </span>
                    <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-semibold text-success">
                      {isRTL ? 'تركيب مجاني' : 'Free Install'}
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-foreground leading-snug">
                    {isRTL ? matchedBundle.nameAr : matchedBundle.nameEn}
                  </h3>

                  <p className="text-xs text-muted-foreground">
                    {isRTL
                      ? `${matchedBundle.devicesAr.length} مكونات ذكية جاهزة للتركيب`
                      : `${matchedBundle.devicesEn.length} smart devices ready to install`}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border/60 space-y-3">
                  <div>
                    {bundlesSettled ? (
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          style={{ unicodeBidi: 'isolate' }}
                          className="font-display text-lg sm:text-xl font-bold text-foreground tabular-nums"
                        >
                          {formatPrice(matchedBundle.priceEgp)}
                        </span>
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          style={{ unicodeBidi: 'isolate' }}
                          className="text-xs azka-old-price"
                        >
                          {formatPrice(matchedBundle.originalPrice)}
                        </span>
                      </div>
                    ) : (
                      <div className="h-6 w-28 rounded bg-muted animate-pulse" />
                    )}
                  </div>

                  <Link to={`/bundles#${matchedBundle.id}`} className="block">
                    <Button
                      size="sm"
                      className="w-full min-h-[44px] rounded-full font-semibold bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 border-0"
                    >
                      <span>{isRTL ? 'تخصيص الباقة' : 'Customize'}</span>
                      <ArrowRight className={cn('ms-1.5 h-3.5 w-3.5', isRTL && 'rotate-180')} aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </article>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
