import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X, CheckCircle2, Package, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { getProductImage } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import {
  resolveHotspotTarget,
  type SceneHotspotConfig,
} from '@/lib/sceneVisuals';
import type { Product } from '@/types/store';
import type { SyncedBundle } from '@/hooks/useHomeCatalog';

interface SceneImageProps {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Renders any supplied 16:9 scene photograph with reserved aspect ratio,
 * dark architectural skeleton shimmer (never a blank white box), and smooth decode-gated fade-in.
 */
export function ScenePhoto({
  src,
  alt,
  priority = false,
  sizes = '(max-width: 768px) 96vw, (max-width: 1280px) 85vw, 1024px',
  className,
  imgClassName,
}: SceneImageProps) {
  const { reducedMotion } = useMotionPreferences();
  const [decodedSrc, setDecodedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const isLoaded = decodedSrc === src;

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.getAttribute('src') === src) {
      setDecodedSrc(src);
    }
  }, [src]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (typeof img.decode === 'function') {
      img
        .decode()
        .catch(() => {})
        .finally(() => setDecodedSrc(src));
    } else {
      setDecodedSrc(src);
    }
  };

  return (
    <div
      data-testid="scene-photo-frame"
      data-loaded={isLoaded ? 'true' : 'false'}
      className={cn(
        'relative aspect-[16/9] w-full overflow-hidden bg-[#0B1424]',
        className,
      )}
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          data-testid="scene-photo-skeleton"
          className={cn(
            'pointer-events-none absolute inset-0 z-[1] bg-gradient-to-br from-slate-800/90 via-[#0E1A2E] to-slate-900/95',
            !reducedMotion && 'animate-pulse',
          )}
        />
      )}

      <img
        ref={imgRef}
        src={src}
        alt={alt}
        width={1024}
        height={576}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        sizes={sizes}
        onLoad={handleLoad}
        className={cn(
          'relative z-[2] h-full w-full object-cover select-none',
          !reducedMotion && 'transition-opacity duration-300 ease-out',
          isLoaded ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
    </div>
  );
}

interface InteractiveSceneStageProps {
  imageSrc: string;
  imageAlt: string;
  hotspots: SceneHotspotConfig[];
  products: Product[];
  bundles: SyncedBundle[];
  bundlesSettled: boolean;
  priority?: boolean;
  defaultOpenFirst?: boolean;
  stageTestId?: string;
  hotspotTestIdPrefix?: string;
  cardTestId?: string;
  className?: string;
}

/**
 * Exact 16:9 interactive room/hero photograph with pixel-accurate hotspot dots (`x%`, `y%` in LTR photo space)
 * and a compact discovery card that docks cleanly below the photo on mobile (never covering the scene)
 * and floats compactly in the corner on larger screens.
 */
export function InteractiveSceneStage({
  imageSrc,
  imageAlt,
  hotspots,
  products,
  bundles,
  bundlesSettled,
  priority = false,
  defaultOpenFirst = false,
  stageTestId = 'interactive-scene-stage',
  hotspotTestIdPrefix = 'scene-hotspot',
  cardTestId = 'scene-hotspot-card',
  className,
}: InteractiveSceneStageProps) {
  const { isRTL, formatPrice, t } = useLanguage();
  const { reducedMotion } = useMotionPreferences();
  const [activeSpotId, setActiveSpotId] = useState<string | null>(
    defaultOpenFirst ? (hotspots[0]?.id ?? null) : null,
  );

  // Reset or preserve active hotspot when switching scenes/rooms
  useEffect(() => {
    setActiveSpotId((prev) => {
      if (prev && hotspots.some((h) => h.id === prev)) return prev;
      return defaultOpenFirst ? (hotspots[0]?.id ?? null) : null;
    });
  }, [imageSrc, hotspots, defaultOpenFirst]);

  const activeSpot = hotspots.find((h) => h.id === activeSpotId) ?? null;
  const resolved = activeSpot
    ? resolveHotspotTarget(activeSpot, products, bundles, bundlesSettled, isRTL)
    : null;

  // On desktop, place the compact floating card on the opposite horizontal side of the tapped hotspot so it never covers the pin!
  const placeCardOnRight = activeSpot ? activeSpot.x < 50 : false;

  return (
    <div
      data-testid={stageTestId}
      className={cn(
        'relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-700/75 bg-[#091220] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]',
        className,
      )}
    >
      {/* 16:9 Photograph + Exact Coordinate Hotspot Layer (always dir="ltr" so x% matches unflipped photo pixels!) */}
      <div dir="ltr" className="relative aspect-[16/9] w-full overflow-hidden">
        <ScenePhoto
          src={imageSrc}
          alt={imageAlt}
          priority={priority}
          sizes="(max-width: 768px) 95vw, (max-width: 1280px) 84vw, 960px"
        />

        {/* Subtle bottom edge vignette only for hotspot contrast — zero text/logos baked on image */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-16 bg-gradient-to-t from-[#070D16]/55 to-transparent"
        />

        {/* Small, Elegant Pulsing Hotspot Pins sitting on exact device coordinates */}
        {hotspots.map((spot) => {
          const isSelected = activeSpot?.id === spot.id;
          const label = isRTL ? spot.pinLabelAr : spot.pinLabelEn;

          return (
            <button
              key={spot.id}
              type="button"
              data-testid={`${hotspotTestIdPrefix}-${spot.id}`}
              data-x={spot.x}
              data-y={spot.y}
              aria-expanded={isSelected}
              aria-label={label}
              title={label}
              onClick={() => setActiveSpotId(isSelected ? null : spot.id)}
              style={{
                left: `${spot.x}%`,
                top: `${spot.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={cn(
                'group/pin absolute z-20 flex items-center justify-center h-[22px] w-[22px] sm:h-7 sm:w-7 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300',
                isSelected ? 'scale-115 z-30' : 'hover:scale-110',
              )}
            >
              {/* Soft outer pulse */}
              {!reducedMotion && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-0 rounded-full',
                    isSelected
                      ? 'bg-teal-300/65 animate-ping'
                      : 'bg-teal-400/45 animate-rfid-ping',
                  )}
                />
              )}

              {/* Crisp circular ring + glowing center point */}
              <span
                aria-hidden="true"
                className={cn(
                  'relative flex h-full w-full items-center justify-center rounded-full border backdrop-blur-md shadow-[0_2px_12px_rgba(0,0,0,0.65)] transition-colors',
                  isSelected
                    ? 'bg-teal-400 border-white ring-2 ring-teal-300/60'
                    : 'bg-[#070D16]/78 border-teal-300/90 group-hover/pin:bg-teal-400/90 group-hover/pin:border-white',
                )}
              >
                <span
                  className={cn(
                    'h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full transition-colors',
                    isSelected
                      ? 'bg-[#070D16]'
                      : 'bg-teal-300 group-hover/pin:bg-[#070D16]',
                  )}
                />
              </span>
            </button>
          );
        })}

        {/* Subtle tap hint pill when no hotspot is selected */}
        {!activeSpot && (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="pointer-events-none absolute bottom-2.5 inset-x-3 z-10 flex justify-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#070D16]/82 border border-white/15 px-3 py-1 text-[11px] sm:text-xs font-medium text-slate-100 backdrop-blur-md shadow-sm">
              <span className="h-2 w-2 rounded-full bg-teal-400 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {isRTL
                  ? 'اضغط على النقاط المضيئة لاكتشاف الأجهزة والأسعار'
                  : 'Tap any glowing point on the scene to inspect the live device'}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Single Responsive Hotspot Discovery Card:
          - Mobile (< md): docked cleanly below the 16:9 image (covers 0% of the photo)
          - Desktop (>= md): floats compactly in the opposite bottom corner */}
      {activeSpot && resolved && (
        <div
          data-testid={cardTestId}
          dir={isRTL ? 'rtl' : 'ltr'}
          className={cn(
            'border-t border-teal-400/35 bg-[#091322]/96 px-3.5 py-3 flex items-center justify-between gap-2.5',
            'md:absolute md:bottom-3 md:z-30 md:w-[395px] md:max-w-[calc(100%-1.5rem)] md:rounded-2xl md:border md:border-teal-400/45 md:p-3 md:backdrop-blur-xl md:shadow-[0_18px_45px_rgba(0,0,0,0.75)]',
            placeCardOnRight ? 'md:right-3' : 'md:left-3',
          )}
        >
          <HotspotCardInner
            spot={activeSpot}
            resolved={resolved}
            isRTL={isRTL}
            formatPrice={formatPrice}
            inStockLabel={t('inStock')}
            onClose={() => setActiveSpotId(null)}
          />
        </div>
      )}
    </div>
  );
}

function HotspotCardInner({
  spot,
  resolved,
  isRTL,
  formatPrice,
  inStockLabel,
  onClose,
}: {
  spot: SceneHotspotConfig;
  resolved: ReturnType<typeof resolveHotspotTarget>;
  isRTL: boolean;
  formatPrice: (price: number) => string;
  inStockLabel: string;
  onClose: () => void;
}) {
  const titleDir = getTextDirection(resolved.title);

  return (
    <>
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {resolved.previewProduct ? (
          <Link
            to={resolved.href}
            className="h-13 w-13 sm:h-14 sm:w-14 shrink-0 rounded-xl overflow-hidden"
          >
            <SmartProductImage
              src={getProductImage(resolved.previewProduct)}
              alt={resolved.title}
              priority
              variant="thumb"
              sizes="56px"
              className="h-full w-full rounded-xl"
            />
          </Link>
        ) : (
          <Link
            to={resolved.href}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-400/15 border border-teal-400/35 text-teal-300"
          >
            {resolved.kind === 'bundle' ? (
              <Package className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            )}
          </Link>
        )}

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-semibold text-teal-300">
            <span>{isRTL ? spot.pinLabelAr : spot.pinLabelEn}</span>
            {resolved.isProduct && resolved.inStock && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 px-1.5 py-0 text-[10px] font-semibold text-emerald-300">
                <CheckCircle2 className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                <span>{inStockLabel}</span>
              </span>
            )}
          </div>

          <Link
            to={resolved.href}
            dir={titleDir}
            style={{ unicodeBidi: 'isolate' }}
            className={cn(
              'block text-xs sm:text-sm font-bold text-white hover:text-teal-300 truncate',
              isRTL && titleDir === 'ltr' ? 'text-right' : 'text-start',
            )}
          >
            {isolateBidiUnits(resolved.title)}
          </Link>

          <p className="text-[11px] text-slate-300 line-clamp-1 leading-snug">
            {resolved.benefit}
          </p>

          {resolved.priceEgp !== null && (
            <div
              dir={isRTL ? 'rtl' : 'ltr'}
              style={{ unicodeBidi: 'isolate' }}
              className="text-xs font-bold text-teal-300 tabular-nums"
            >
              {formatPrice(resolved.priceEgp)}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Link
          to={resolved.href}
          data-testid="hotspot-card-cta"
          className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-full bg-teal-400 text-[#070D16] text-xs font-bold hover:bg-teal-300 transition-colors whitespace-nowrap"
        >
          <span>{resolved.ctaLabel}</span>
          <ArrowRight className={cn('h-3.5 w-3.5 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={onClose}
          aria-label={isRTL ? 'إغلاق البطاقة' : 'Close card'}
          className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-full text-slate-300 hover:text-white hover:bg-slate-800/80"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </>
  );
}
