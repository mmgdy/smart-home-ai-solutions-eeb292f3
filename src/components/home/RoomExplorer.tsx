import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sofa,
  BedDouble,
  Baby,
  DoorClosed,
  Utensils,
  Trees,
  ArrowRight,
  Package,
  Sparkles,
  Plus,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { SMART_ROOMS, getRoomConfig, pickRoomProducts, type RoomId } from '@/lib/rooms';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { getProductImage, productPlaceholder } from '@/lib/productImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';

const ROOM_ICONS: Record<RoomId, typeof Sofa> = {
  entrance: DoorClosed,
  'living-room': Sofa,
  bedroom: BedDouble,
  'kids-room': Baby,
  'kitchen-dining': Utensils,
  'villa-exterior': Trees,
};

export function RoomExplorer() {
  const { isRTL, formatPrice } = useLanguage();
  const { reducedMotion } = useMotionPreferences();
  const { products, isLoadingProducts, bundles, bundlesSettled } = useHomeCatalog();

  const [activeRoom, setActiveRoom] = useState<RoomId>('entrance');
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);

  const room = getRoomConfig(activeRoom);
  const roomProducts = useMemo(
    () => pickRoomProducts(products, activeRoom, 3),
    [products, activeRoom],
  );
  const matchedBundle = useMemo(
    () => bundles.find((b) => b.id === room.bundleId) ?? bundles[0],
    [bundles, room.bundleId],
  );

  const activeSpot = useMemo(
    () => room.hotspots.find((h) => h.id === selectedSpotId) ?? room.hotspots[0] ?? null,
    [room.hotspots, selectedSpotId],
  );

  const spotProduct = useMemo(() => {
    if (!activeSpot || products.length === 0) return null;
    const pool = products.filter((p) => (p.stock ?? 0) > 0);
    return (
      pool.find((p) => activeSpot.matchPattern.test(p.name)) ||
      roomProducts[0] ||
      pool[0] ||
      null
    );
  }, [activeSpot, products, roomProducts]);

  const handleSelectRoom = (nextRoom: RoomId) => {
    setActiveRoom(nextRoom);
    setSelectedSpotId(null);
  };

  return (
    <section
      data-testid="room-explorer"
      aria-labelledby="room-explorer-heading"
      className="py-14 sm:py-18 bg-background relative overflow-hidden"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold uppercase tracking-[0.14em] text-primary mb-2">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isRTL ? 'جولة داخل غرف المنزل' : 'Room-by-Room Journey'}
            </span>
            <h2 id="room-explorer-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              {isRTL ? 'تجوّل في كل غرفة واكتشف حلولها' : 'Walk Through Every Smart Room'}
            </h2>
          </div>
          <Link
            to={room.shopHref}
            className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-primary hover:underline self-start sm:self-auto"
          >
            <span>{isRTL ? `عرض أجهزة ${room.nameAr}` : `All ${room.nameEn} Devices`}</span>
            <ArrowRight className={cn('h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
          </Link>
        </div>

        {/* 6-Room Swipeable Selector Strip */}
        <div
          role="tablist"
          aria-label={isRTL ? 'اختر غرفة' : 'Select a room'}
          className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory pb-2 mb-6 -mx-1 px-1"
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
                onClick={() => handleSelectRoom(item.id)}
                className={cn(
                  'snap-start inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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

        {/* Visual Room Stage + Hotspots */}
        <div
          data-testid="room-visual-panel"
          data-active-room={activeRoom}
          className={cn(
            'relative overflow-hidden rounded-3xl border border-border/80 bg-[#0A1322] text-slate-100 p-5 sm:p-7 mb-6',
            !reducedMotion && 'transition-all duration-300',
          )}
          style={{
            backgroundImage: `radial-gradient(circle at ${isRTL ? '18%' : '82%'} 25%, ${room.glowRgba}, transparent 60%)`,
          }}
        >
          <div className="grid gap-6 lg:grid-cols-[1.05fr_1.25fr] items-center">
            {/* Emotional Headline + Short Note + Active Hotspot Link Card */}
            <div className="space-y-4 min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-semibold text-teal-300">
                <span className="h-2 w-2 rounded-full bg-teal-400" aria-hidden="true" />
                <span>{isRTL ? room.nameAr : room.nameEn}</span>
              </div>

              <h3
                data-testid="room-emotional-headline"
                className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-white leading-snug"
              >
                {isRTL ? room.headlineAr : room.headlineEn}
              </h3>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg">
                {isRTL ? room.shortNoteAr : room.shortNoteEn}
              </p>

              {activeSpot && (
                <div
                  data-testid="room-hotspot-card"
                  className="rounded-2xl border border-teal-400/35 bg-[#070D16]/85 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {spotProduct && (
                      <Link
                        to={`/products/${spotProduct.slug}`}
                        className="h-12 w-12 shrink-0 rounded-xl azka-studio-surface p-1 flex items-center justify-center"
                      >
                        <img
                          src={getProductImage(spotProduct)}
                          alt={spotProduct.name}
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = productPlaceholder;
                          }}
                          className="h-full w-full object-contain"
                        />
                      </Link>
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-teal-300">
                        {isRTL ? activeSpot.labelAr : activeSpot.labelEn} ·{' '}
                        {isRTL ? activeSpot.stateAr : activeSpot.stateEn}
                      </div>
                      {spotProduct ? (
                        <Link
                          to={`/products/${spotProduct.slug}`}
                          dir={getTextDirection(spotProduct.name)}
                          style={{ unicodeBidi: 'isolate' }}
                          className="block text-xs sm:text-sm font-semibold text-white hover:text-teal-300 truncate"
                        >
                          {isolateBidiUnits(spotProduct.name)}
                        </Link>
                      ) : (
                        <Link
                          to={activeSpot.fallbackHref}
                          className="block text-xs sm:text-sm font-semibold text-white hover:text-teal-300"
                        >
                          {isRTL ? activeSpot.labelAr : activeSpot.labelEn}
                        </Link>
                      )}
                      {spotProduct && (
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          style={{ unicodeBidi: 'isolate' }}
                          className="text-xs font-bold text-slate-200 tabular-nums"
                        >
                          {formatPrice(spotProduct.price)}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    to={spotProduct ? `/products/${spotProduct.slug}` : activeSpot.fallbackHref}
                    className="inline-flex items-center justify-center min-h-[44px] px-3.5 rounded-full bg-teal-400/15 border border-teal-400/45 text-xs font-semibold text-teal-300 hover:bg-teal-400 hover:text-[#070D16] shrink-0 transition-colors"
                  >
                    <span>{isRTL ? 'استكشف' : 'Open'}</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Interactive Room Diagram Canvas with Tappable Hotspots */}
            <div className="relative h-[210px] sm:h-[250px] rounded-2xl border border-slate-700/75 bg-gradient-to-br from-[#0F1B2E] via-[#09111E] to-[#060B14] overflow-hidden">
              {/* Architectural Room Perspective Lines */}
              <svg
                viewBox="0 0 400 220"
                aria-hidden="true"
                className="absolute inset-0 h-full w-full opacity-45"
                preserveAspectRatio="none"
              >
                <defs>
                  <radialGradient id={`glow-${activeRoom}`} cx="50%" cy="30%" r="60%">
                    <stop offset="0%" stopColor={room.accentFrom} stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#070D16" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="400" height="220" fill={`url(#glow-${activeRoom})`} />
                <path
                  d="M 55 32 L 345 32 L 345 162 L 55 162 Z"
                  fill="none"
                  stroke="rgba(148,163,184,0.28)"
                  strokeWidth="1.2"
                />
                <line x1="0" y1="0" x2="55" y2="32" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
                <line x1="400" y1="0" x2="345" y2="32" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
                <line x1="0" y1="220" x2="55" y2="162" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
                <line x1="400" y1="220" x2="345" y2="162" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
                <rect
                  x="130"
                  y="48"
                  width="140"
                  height="88"
                  rx="6"
                  fill="rgba(23,207,185,0.06)"
                  stroke="rgba(45,212,191,0.3)"
                  strokeWidth="1"
                />
              </svg>

              {/* Tappable Room Hotspots */}
              {room.hotspots.map((spot) => {
                const isSelected = activeSpot?.id === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    data-testid={`room-hotspot-${spot.id}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedSpotId(spot.id)}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%`, transform: 'translate(-50%, -50%)' }}
                    className={cn(
                      'absolute z-10 inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-full border text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400',
                      isSelected
                        ? 'bg-teal-400 text-[#070D16] border-white shadow-[0_0_20px_rgba(45,212,191,0.85)]'
                        : 'bg-[#070D16]/88 text-slate-100 border-teal-400/55 hover:border-teal-300',
                    )}
                  >
                    <Plus className={cn('h-3.5 w-3.5 shrink-0 transition-transform', isSelected && 'rotate-45')} aria-hidden="true" />
                    <span className="whitespace-nowrap">{isRTL ? spot.labelAr : spot.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3 Live Room Products + 1 Live Room Bundle Card */}
        {isLoadingProducts ? (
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
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 border border-primary/30 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      <Package className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {isRTL ? 'باقة الغرفة' : 'Room Package'}
                    </span>
                    {matchedBundle.freeInstallation && (
                      <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-semibold text-success">
                        {isRTL ? 'تركيب مجاني' : 'Free Install'}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-foreground leading-snug">
                    {isRTL ? matchedBundle.nameAr : matchedBundle.nameEn}
                  </h3>

                  <p className="text-xs text-muted-foreground">
                    {isRTL
                      ? `${matchedBundle.devicesAr.length} أجهزة متكاملة جاهزة للتركيب`
                      : `${matchedBundle.devicesEn.length} matched devices ready to install`}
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
                      <span>{isRTL ? 'عرض الباقة' : 'Explore Kit'}</span>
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
