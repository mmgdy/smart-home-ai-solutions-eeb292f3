import { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { SMART_ROOMS, getRoomConfig, pickRoomProducts, type RoomId } from '@/lib/rooms';
import { getBundleSceneMoment, offlineBundleLabel } from '@/lib/bundles';
import { getSceneImageMeta } from '@/lib/sceneVisuals';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { ProductCard } from '@/components/products/ProductCard';
import { InteractiveSceneStage } from '@/components/home/InteractiveSceneStage';
import { Button } from '@/components/ui/button';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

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

  const [activeRoom, setActiveRoom] = useState<RoomId>('bedroom');
  const [useAlternateScene, setUseAlternateScene] = useState(false);

  useEffect(() => {
    setUseAlternateScene(false);
  }, [activeRoom]);

  const room = getRoomConfig(activeRoom);
  const alt = useAlternateScene && room.alternateScene ? room.alternateScene : null;

  const activeImageSrc = alt ? alt.imageSrc : room.imageSrc;
  const activeImageAlt = alt
    ? isRTL
      ? alt.imageAltAr
      : alt.imageAltEn
    : isRTL
      ? room.imageAltAr
      : room.imageAltEn;
  const activeHeadline = alt
    ? isRTL
      ? alt.headlineAr
      : alt.headlineEn
    : isRTL
      ? room.headlineAr
      : room.headlineEn;
  const activeShortNote = alt
    ? isRTL
      ? alt.shortNoteAr
      : alt.shortNoteEn
    : isRTL
      ? room.shortNoteAr
      : room.shortNoteEn;
  const activeHotspots = alt ? alt.hotspots : room.hotspots;
  const sceneMeta = getSceneImageMeta(activeImageSrc);

  const roomProducts = useMemo(
    () => pickRoomProducts(products, activeRoom, 3),
    [products, activeRoom],
  );
  const matchedBundle = useMemo(
    () => bundles.find((b) => b.id === room.bundleId) ?? bundles[0],
    [bundles, room.bundleId],
  );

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
                onClick={() => setActiveRoom(item.id)}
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

        {/* Visual Room Stage with Real Supplied Scene Photograph + Exact Device Hotspots */}
        <div
          data-testid="room-visual-panel"
          data-active-room={activeRoom}
          className={cn(
            'relative overflow-hidden rounded-3xl border border-border/80 bg-[#0A1322] text-slate-100 p-4 sm:p-6 md:p-7 mb-6',
            !reducedMotion && 'transition-all duration-300',
          )}
          style={{
            backgroundImage: `radial-gradient(circle at ${isRTL ? '18%' : '82%'} 25%, ${room.glowRgba}, transparent 60%)`,
          }}
        >
          <div
            className={cn(
              'grid gap-5 items-center',
              sceneMeta.isPortrait
                ? 'lg:grid-cols-[1.05fr_440px]'
                : 'lg:grid-cols-[0.88fr_1.35fr]',
            )}
          >
            {/* Emotional Scene Headline + One Short Sentence + Quick Room Links */}
            <div className="space-y-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-semibold text-teal-300">
                  <span className="h-2 w-2 rounded-full bg-teal-400" aria-hidden="true" />
                  <span>{isRTL ? room.nameAr : room.nameEn}</span>
                </div>

                {/* Optional sub-scene switcher (e.g., Kitchen Cooking & Sink 11-kitchen.jpg <-> Kitchen AC & Energy 09-kitchen-energy.jpg) */}
                {room.alternateScene && (
                  <div className="inline-flex items-center gap-1 rounded-full bg-slate-900/90 border border-slate-700 p-0.5">
                    <button
                      type="button"
                      data-testid="room-subscene-primary"
                      aria-pressed={!useAlternateScene}
                      onClick={() => setUseAlternateScene(false)}
                      className={cn(
                        'min-h-[32px] px-3 rounded-full text-[11px] font-semibold transition-colors',
                        !useAlternateScene
                          ? 'bg-teal-400 text-[#070D16]'
                          : 'text-slate-300 hover:text-white',
                      )}
                    >
                      {isRTL ? 'الطبخ والحوض' : 'Cooking & Sink'}
                    </button>
                    <button
                      type="button"
                      data-testid="room-subscene-alternate"
                      aria-pressed={useAlternateScene}
                      onClick={() => setUseAlternateScene(true)}
                      className={cn(
                        'min-h-[32px] px-3 rounded-full text-[11px] font-semibold transition-colors',
                        useAlternateScene
                          ? 'bg-teal-400 text-[#070D16]'
                          : 'text-slate-300 hover:text-white',
                      )}
                    >
                      {isRTL ? room.alternateScene.labelAr : room.alternateScene.labelEn}
                    </button>
                  </div>
                )}
              </div>

              <h3
                data-testid="room-emotional-headline"
                className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-white leading-snug"
              >
                {activeHeadline}
              </h3>

              <p
                data-testid="room-short-note"
                className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg"
              >
                {activeShortNote}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  to={room.shopHref}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full bg-teal-400 text-[#070D16] text-xs font-bold hover:bg-teal-300 transition-colors"
                >
                  <span>{isRTL ? `أجهزة ${room.nameAr}` : `Shop ${room.nameEn}`}</span>
                  <ArrowRight className={cn('h-3.5 w-3.5 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
                </Link>
                {matchedBundle && (
                  <Link
                    to={`/bundles#${matchedBundle.id}`}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full border border-slate-600 bg-slate-900/80 text-slate-100 text-xs font-semibold hover:border-teal-400/60 transition-colors"
                  >
                    <Package className="h-3.5 w-3.5 text-teal-400 shrink-0" aria-hidden="true" />
                    <span>
                      {isRTL ? matchedBundle.nameAr : matchedBundle.nameEn}
                      {bundlesSettled && matchedBundle.liveTotalVerified ? ` · ${formatPrice(matchedBundle.priceEgp)}` : ''}
                    </span>
                  </Link>
                )}
              </div>
            </div>

            {/* Supplied Room Photograph (exact 4:5 or 16:9 ratio) + Tappable Device Hotspots */}
            <InteractiveSceneStage
              imageSrc={activeImageSrc}
              imageAlt={activeImageAlt}
              hotspots={activeHotspots}
              products={products}
              bundles={bundles}
              bundlesSettled={bundlesSettled}
              stageTestId="room-scene-stage"
              hotspotTestIdPrefix="room-hotspot"
              cardTestId="room-hotspot-card"
              className={cn(sceneMeta.isPortrait && 'max-w-[440px] mx-auto w-full')}
            />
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
                        {isRTL ? 'تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام' : 'Free installation in Cairo only — terms and conditions apply'}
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
                    {bundlesSettled && !matchedBundle.liveTotalVerified ? (
                      <p className="text-sm text-muted-foreground">{offlineBundleLabel(matchedBundle.id, isRTL, formatPrice)}</p>
                    ) : bundlesSettled ? (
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
