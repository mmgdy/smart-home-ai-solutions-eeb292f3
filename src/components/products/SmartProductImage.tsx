import { responsiveMedia } from '@/lib/responsiveMedia';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { normalizeProductImageUrl, productPlaceholder } from '@/lib/productImage';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

export interface SmartProductImageProps {
  src: string | null | undefined;
  alt: string;
  /** Eager-load & high fetchPriority for above-the-fold / first-row images */
  priority?: boolean;
  /** Responsive sizes hint for browser resource selection */
  sizes?: string;
  /** Visual density preset: card (default), hero/flagship, thumb, gallery */
  variant?: 'card' | 'feature' | 'thumb' | 'gallery';
  /** Dim/desaturate when product is out of stock */
  dimmed?: boolean;
  /** Hover zoom effect inside cards */
  hoverZoom?: boolean;
  className?: string;
  imgClassName?: string;
  onImageError?: () => void;
  onClick?: () => void;
}

type AspectBucket = 'tall' | 'wide' | 'balanced';

/**
 * Normalized, zero-blank-box product image surface:
 * - Always renders a neutral pearl-slate studio backdrop with subtle border & skeleton shimmer while loading
 * - Waits for image decode before fading in (never flashes empty white boxes or half-decoded frames)
 * - Inspects natural aspect ratio so tall/portrait locks & curtains are never cropped and scale consistently alongside square switches
 * - Adds subtle studio drop-shadow & contrast surface so white/pale devices remain clearly visible
 */
export function SmartProductImage({
  src,
  alt,
  priority = false,
  sizes = '(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 260px',
  variant = 'card',
  dimmed = false,
  hoverZoom = false,
  className,
  imgClassName,
  onImageError,
  onClick,
}: SmartProductImageProps) {
  const { reducedMotion } = useMotionPreferences();
  const resolvedInitial = normalizeProductImageUrl(src) || productPlaceholder;
  const [currentSrc, setCurrentSrc] = useState<string>(resolvedInitial);
  const [isDecoded, setIsDecoded] = useState<boolean>(false);
  const [aspectBucket, setAspectBucket] = useState<AspectBucket>('balanced');
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const next = normalizeProductImageUrl(src) || productPlaceholder;
    setCurrentSrc(next);

    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.currentSrc) {
      classifyAspect(el.naturalWidth, el.naturalHeight);
      setIsDecoded(true);
    } else {
      setIsDecoded(false);
    }
  }, [src]);

  const classifyAspect = (w: number, h: number) => {
    if (!w || !h) {
      setAspectBucket('balanced');
      return;
    }
    const ratio = h / w;
    if (ratio > 1.32) {
      setAspectBucket('tall');
    } else if (ratio < 0.74) {
      setAspectBucket('wide');
    } else {
      setAspectBucket('balanced');
    }
  };

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    classifyAspect(img.naturalWidth, img.naturalHeight);

    if (typeof img.decode === 'function') {
      img
        .decode()
        .catch(() => {})
        .finally(() => {
          setIsDecoded(true);
        });
    } else {
      setIsDecoded(true);
    }
  };

  const [failedSource,setFailedSource]=useState('');
  const media=failedSource===currentSrc ? undefined : responsiveMedia(currentSrc);
  const handleError = () => {
    if(media){setFailedSource(currentSrc);return;}
    onImageError?.();
    if (currentSrc !== productPlaceholder) {
      setCurrentSrc(productPlaceholder);
    } else {
      setIsDecoded(true);
    }
  };

  // Aspect-normalized inner padding so tall products use vertical room without cropping,
  // wide products use horizontal room, and square full-bleed photos don't overpower neighbors.
  const paddingClass =
    variant === 'thumb'
      ? aspectBucket === 'tall'
        ? 'p-1'
        : 'p-1.5'
      : variant === 'gallery'
        ? aspectBucket === 'tall'
          ? 'py-2.5 px-4 sm:py-3 sm:px-6'
          : aspectBucket === 'wide'
            ? 'px-2.5 py-4 sm:px-4 sm:py-6'
            : 'p-4 sm:p-6'
        : variant === 'feature'
          ? aspectBucket === 'tall'
            ? 'py-2 px-4'
            : aspectBucket === 'wide'
              ? 'px-2.5 py-4'
              : 'p-3.5 sm:p-4'
          : aspectBucket === 'tall'
            ? 'py-2 px-3.5'
            : aspectBucket === 'wide'
              ? 'px-2.5 py-3.5'
              : 'p-3.5 sm:p-4';

  return (
    <div
      data-testid="smart-product-image-frame"
      data-loaded={isDecoded ? 'true' : 'false'}
      data-aspect={aspectBucket}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden flex items-center justify-center select-none azka-product-stage',
        paddingClass,
        className,
      )}
    >
      {/* Subtle radial studio spotlight so white/pale switches & sensors always contrast cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.72),rgba(218,227,238,0.58)_74%,rgba(203,213,225,0.65)_100%)]"
      />

      {/* Neutral skeleton shimmer while loading/decoding — never a blank white box */}
      {!isDecoded && (
        <div
          aria-hidden="true"
          data-testid="product-image-skeleton"
          className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center bg-slate-200/85"
        >
          <div
            className={cn(
              'h-[62%] w-[62%] rounded-2xl bg-slate-300/70 border border-slate-400/25 shadow-inner',
              !reducedMotion && 'animate-pulse',
            )}
          />
        </div>
      )}

      <img
        ref={imgRef}
        src={media ? (variant==='gallery'?media.large:media.small) : currentSrc}
        srcSet={media ? media.small+' 400w, '+media.large+' 800w' : undefined}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        sizes={sizes}
        onLoad={handleLoad}
        onError={handleError}
        className={cn(
          'relative z-[2] max-h-full max-w-full h-full w-full object-contain mix-blend-multiply',
          'drop-shadow-[0_6px_14px_rgba(15,23,42,0.14)]',
          !reducedMotion && 'transition-all duration-300 ease-out',
          isDecoded ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.98]',
          hoverZoom && isDecoded && 'group-hover:scale-[1.05]',
          dimmed && 'opacity-65 grayscale-[25%]',
          imgClassName,
        )}
      />
    </div>
  );
}
