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
import { getBundleSceneMoment } from '@/lib/bundles';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { ProductCard } from '@/components/products/ProductCard';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { Button } from '@/components/ui/button';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { getProductImage } from '@/lib/productImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';

const ROOM_ICONS: Record<RoomId, typeof Sofa> = {
  entrance: DoorClosed,
  'living-room': Sofa,
  bedroom: BedDouble,
  'kids-room': Baby,
  'kitchen-dining': Utensils,
  'villa-exterior': Trees,
};

function RoomArchitecturalScene({ roomId, accentFrom, accentTo }: { roomId: RoomId; accentFrom: string; accentTo: string }) {
  return (
    <svg
      viewBox="0 0 420 230"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id={`room-aura-${roomId}`} cx="50%" cy="28%" r="65%">
          <stop offset="0%" stopColor={accentFrom} stopOpacity="0.38" />
          <stop offset="58%" stopColor={accentTo} stopOpacity="0.12" />
          <stop offset="100%" stopColor="#070D16" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`floor-grad-${roomId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0D192B" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#060B14" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Ambient Room Aura + Perspective Walls & Floor */}
      <rect width="420" height="230" fill={`url(#room-aura-${roomId})`} />
      <polygon points="0,230 58,168 362,168 420,230" fill={`url(#floor-grad-${roomId})`} />
      <rect x="58" y="26" width="304" height="142" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1.2" />
      <line x1="0" y1="0" x2="58" y2="26" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
      <line x1="420" y1="0" x2="362" y2="26" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
      <line x1="0" y1="230" x2="58" y2="168" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
      <line x1="420" y1="230" x2="362" y2="168" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />

      {roomId === 'entrance' && (
        <g>
          {/* Armored Entry Door + Smart Lock Glow + Hallway Sconce */}
          <rect x="115" y="44" width="76" height="124" rx="4" fill="#0F1E33" stroke="rgba(45,212,191,0.45)" strokeWidth="1.4" />
          <rect x="125" y="54" width="56" height="104" rx="2" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
          <rect x="174" y="100" width="7" height="22" rx="3" fill="#2DD4BF" opacity="0.9" />
          <circle cx="210" cy="48" r="14" fill="#FBBF24" opacity="0.28" />
          <circle cx="210" cy="48" r="4" fill="#FDE68A" />
          <rect x="255" y="76" width="44" height="32" rx="5" fill="#0A1526" stroke="rgba(56,189,248,0.45)" strokeWidth="1.2" />
          <rect x="261" y="82" width="32" height="20" rx="2" fill="rgba(45,212,191,0.18)" />
        </g>
      )}

      {roomId === 'living-room' && (
        <g>
          {/* Balcony Curtains + Cinema Screen + Low Sofa */}
          <rect x="172" y="42" width="96" height="96" rx="5" fill="rgba(56,189,248,0.08)" stroke="rgba(148,163,184,0.28)" />
          <rect x="172" y="42" width="22" height="96" fill="rgba(15,23,42,0.85)" stroke="rgba(45,212,191,0.3)" />
          <rect x="246" y="42" width="22" height="96" fill="rgba(15,23,42,0.85)" stroke="rgba(45,212,191,0.3)" />
          <rect x="82" y="64" width="66" height="42" rx="4" fill="rgba(139,92,246,0.22)" stroke="rgba(167,139,250,0.55)" strokeWidth="1.3" />
          <rect x="140" y="142" width="150" height="26" rx="8" fill="#13233B" stroke="rgba(45,212,191,0.3)" />
          <rect x="292" y="48" width="52" height="16" rx="4" fill="#0F1F35" stroke="rgba(56,189,248,0.45)" />
        </g>
      )}

      {roomId === 'bedroom' && (
        <g>
          {/* Morning Sunlight Window + Bed Silhouette + Bedside Lamps */}
          <rect x="155" y="38" width="110" height="74" rx="6" fill="rgba(251,191,36,0.16)" stroke="rgba(251,191,36,0.45)" />
          <circle cx="210" cy="68" r="22" fill="rgba(251,191,36,0.28)" />
          <rect x="132" y="128" width="156" height="40" rx="8" fill="#122138" stroke="rgba(148,163,184,0.3)" />
          <rect x="146" y="116" width="54" height="16" rx="5" fill="#1E3354" />
          <rect x="220" y="116" width="54" height="16" rx="5" fill="#1E3354" />
          <circle cx="102" cy="122" r="10" fill="rgba(251,191,36,0.35)" />
          <rect x="304" y="88" width="28" height="24" rx="5" fill="#0D1A2D" stroke="rgba(56,189,248,0.45)" />
        </g>
      )}

      {roomId === 'kids-room' && (
        <g>
          {/* Starry Night Window + Cozy Bed + Soft Nightlight + Pan Camera */}
          <rect x="165" y="42" width="88" height="66" rx="6" fill="rgba(14,165,233,0.1)" stroke="rgba(56,189,248,0.35)" />
          <circle cx="192" cy="64" r="2" fill="#BAE6FD" />
          <circle cx="225" cy="58" r="2.5" fill="#FDE68A" />
          <circle cx="212" cy="80" r="1.8" fill="#BAE6FD" />
          <rect x="108" y="124" width="116" height="44" rx="8" fill="#13233A" stroke="rgba(45,212,191,0.32)" />
          <circle cx="126" cy="108" r="13" fill="rgba(251,191,36,0.3)" />
          <circle cx="294" cy="60" r="11" fill="#0F1F36" stroke="rgba(56,189,248,0.6)" strokeWidth="1.4" />
          <circle cx="294" cy="60" r="4" fill="#38BDF8" />
        </g>
      )}

      {roomId === 'kitchen-dining' && (
        <g>
          {/* Warm Dining Pendant Lamps + Island Counter + Cabinet Strip */}
          <line x1="175" y1="26" x2="175" y2="62" stroke="rgba(251,191,36,0.5)" strokeWidth="1.5" />
          <line x1="225" y1="26" x2="225" y2="62" stroke="rgba(251,191,36,0.5)" strokeWidth="1.5" />
          <circle cx="175" cy="66" r="12" fill="rgba(251,191,36,0.35)" />
          <circle cx="225" cy="66" r="12" fill="rgba(251,191,36,0.35)" />
          <rect x="108" y="122" width="204" height="46" rx="6" fill="#101F34" stroke="rgba(45,212,191,0.32)" />
          <line x1="114" y1="124" x2="306" y2="124" stroke="#FBBF24" strokeOpacity="0.55" strokeWidth="2" />
        </g>
      )}

      {roomId === 'villa-exterior' && (
        <g>
          {/* Modern Egyptian Villa Facade + Lit Garden Path Bollards + Gate */}
          <rect x="150" y="54" width="145" height="114" rx="4" fill="#0E1C30" stroke="rgba(148,163,184,0.3)" />
          <rect x="172" y="74" width="46" height="36" rx="3" fill="rgba(251,191,36,0.22)" stroke="rgba(251,191,36,0.45)" />
          <rect x="234" y="74" width="42" height="36" rx="3" fill="rgba(251,191,36,0.18)" stroke="rgba(251,191,36,0.4)" />
          <rect x="86" y="102" width="54" height="66" rx="3" fill="#091322" stroke="rgba(45,212,191,0.45)" />
          <circle cx="195" cy="186" r="11" fill="rgba(45,212,191,0.26)" />
          <circle cx="248" cy="194" r="11" fill="rgba(45,212,191,0.26)" />
          <rect x="193" y="178" width="4" height="14" rx="2" fill="#5EEAD4" />
          <rect x="246" y="186" width="4" height="14" rx="2" fill="#5EEAD4" />
        </g>
      )}
    </svg>
  );
}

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
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold uppercase tracking-[0.14em] text-primary mb-2">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isRTL ? 'جولة داخل بيتك المصري' : 'Walk Through the Home'}
            </span>
            <h2 id="room-explorer-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground leading-snug">
              {isRTL
                ? 'من قعدة الكنبة آخر الليل لحد شمس الصبح في أوضتك'
                : 'From midnight on the couch to first light in the bedroom'}
            </h2>
          </div>
          <Link
            to={room.shopHref}
            className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-primary hover:underline self-start sm:self-auto shrink-0"
          >
            <span>{isRTL ? `عرض أجهزة ${room.nameAr}` : `All ${room.nameEn} Devices`}</span>
            <ArrowRight className={cn('h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
          </Link>
        </div>

        {/* 6-Room Horizontal / Swipeable Selector Strip */}
        <div
          role="tablist"
          aria-label={isRTL ? 'اختر غرفة' : 'Select a room'}
          className="flex lg:flex-wrap items-center gap-2 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 lg:pb-0 mb-6 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            {/* Emotional Scene Headline + One Short Sentence + Active Hotspot Link Card */}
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
                        className="h-12 w-12 shrink-0 rounded-xl overflow-hidden"
                      >
                        <SmartProductImage
                          src={getProductImage(spotProduct)}
                          alt={spotProduct.name}
                          variant="thumb"
                          sizes="48px"
                          className="h-full w-full rounded-xl"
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

            {/* Interactive Room Architectural Scene Canvas with Tappable Hotspots */}
            <div className="relative h-[220px] sm:h-[260px] rounded-2xl border border-slate-700/75 bg-gradient-to-br from-[#0F1B2E] via-[#09111E] to-[#060B14] overflow-hidden shadow-inner">
              <RoomArchitecturalScene
                roomId={activeRoom}
                accentFrom={room.accentFrom}
                accentTo={room.accentTo}
              />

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

        {/* 3 Live Room Products + 1 Matched Room Bundle Card */}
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
            {roomProducts.map((product, idx) => (
              <ProductCard
                key={`${activeRoom}-${product.id}`}
                product={product}
                priority={idx < 2}
              />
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

                  <p className="text-xs sm:text-sm font-semibold text-primary leading-snug">
                    {getBundleSceneMoment(matchedBundle.id, isRTL)}
                  </p>

                  <h3 className="font-display text-base sm:text-lg font-bold text-foreground leading-snug">
                    {isRTL ? matchedBundle.nameAr : matchedBundle.nameEn}
                  </h3>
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
