import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { Product } from '@/types/store';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/useCart';
import { useToast } from '@/hooks/use-toast';
import { isSaved } from '@/lib/savedRetail';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { getProductImage } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import { getProductSceneMoment, getShortProductBenefit } from '@/lib/productSummary';

interface ProductCardProps {
  product: Product;
  /** Eager-load above-the-fold / first-row product images */
  priority?: boolean;
  className?: string;
}

export function ProductCard({ product, priority = false, className }: ProductCardProps) {
  const addItem = useCart((state) => state.addItem);
  const { toast } = useToast();
  const { t, formatPrice, isRTL } = useLanguage();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
    toast({
      title: t('addedToCart'),
      description: `${product.name} ${t('hasBeenAdded')}`,
    });
  };

  const saved = isSaved(product);
  const isOutOfStock = !saved && (product.stock ?? 0) <= 0;
  const hasDiscount = Boolean(product.original_price && product.original_price > product.price);
  const discount = hasDiscount
    ? Math.round(((product.original_price! - product.price) / product.original_price!) * 100)
    : 0;

  const titleDir = getTextDirection(product.name);
  const momentText = getProductSceneMoment(product, isRTL);
  const momentDir = getTextDirection(momentText);
  const benefitText = getShortProductBenefit(product, isRTL);
  const benefitDir = getTextDirection(benefitText);

  return (
    <Link to={`/products/${product.slug}`} className="block h-full">
      <article
        data-testid="product-card"
        className={cn(
          'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/85 backdrop-blur-md transition-all duration-200 hover:border-primary/60 hover:shadow-[0_14px_34px_-16px_rgba(45,212,191,0.35)]',
          className,
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/45 to-transparent opacity-60 group-hover:opacity-100 transition-opacity"
        />

        {/* Normalized Studio Image Surface — never blank white, never crops tall locks, keeps white hardware visible */}
        <div className="relative m-2.5 mb-0 aspect-square overflow-hidden rounded-xl">
          <SmartProductImage
            src={getProductImage(product)}
            alt={product.name}
            priority={priority}
            variant="card"
            sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 270px"
            hoverZoom
            dimmed={isOutOfStock}
            className="h-full w-full rounded-xl"
          />

          {/* Compact Status Badges */}
          <div
            className={cn(
              'pointer-events-none absolute top-2 z-10 flex flex-col gap-1',
              isRTL ? 'right-2 items-end' : 'left-2 items-start',
            )}
          >
            {isOutOfStock && (
              <span className="rounded-full bg-destructive px-2.5 py-0.5 text-[11px] font-semibold text-destructive-foreground shadow-sm">
                {t('outOfStock')}
              </span>
            )}
            {discount > 0 && (
              <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold text-destructive-foreground shadow-sm tabular-nums">
                -{discount}%
              </span>
            )}
            {product.featured && !isOutOfStock && (
              <span className="rounded-full bg-[#070D16]/90 border border-teal-400/50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300 shadow-sm">
                {t('featured')}
              </span>
            )}
          </div>
        </div>

        {/* Light Card Content: 1. Scene Moment -> 2. One Short Benefit & Product Name -> Price & Stock -> Full-width Add to Cart */}
        <div className="flex flex-1 flex-col p-3 sm:p-3.5">
          {/* First line: The picturable moment */}
          <p
            data-testid="product-card-moment"
            dir={momentDir}
            style={{ unicodeBidi: 'isolate' }}
            className={cn(
              'mb-1 text-xs font-semibold text-primary line-clamp-2 leading-snug',
              isRTL && momentDir === 'ltr' ? 'text-right' : 'text-start',
            )}
          >
            {isolateBidiUnits(momentText)}
          </p>

          {/* Second line: One short benefit */}
          <p
            data-testid="product-card-benefit"
            dir={benefitDir}
            style={{ unicodeBidi: 'isolate' }}
            className={cn(
              'mb-2 text-[11px] sm:text-xs text-muted-foreground line-clamp-1 leading-snug',
              isRTL && benefitDir === 'ltr' ? 'text-right' : 'text-start',
            )}
          >
            {isolateBidiUnits(benefitText)}
          </p>

          {/* Product Name (Bidi isolated so Latin model names read cleanly in Arabic RTL) */}
          <h3
            dir={titleDir}
            style={{ unicodeBidi: 'isolate' }}
            className={cn(
              'mb-3 flex-1 font-display text-xs sm:text-sm font-semibold text-foreground/95 line-clamp-2 group-hover:text-primary transition-colors leading-snug',
              isRTL && titleDir === 'ltr' ? 'text-right' : 'text-start',
            )}
          >
            {isolateBidiUnits(product.name)}
          </h3>

          {/* Price & Live Stock */}
          <div className="flex items-end justify-between gap-2 pt-2 border-t border-border/55">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span
                  dir={isRTL ? 'rtl' : 'ltr'}
                  style={{ unicodeBidi: 'isolate' }}
                  className="font-display text-sm sm:text-base font-bold text-foreground tabular-nums"
                >
                  {formatPrice(product.price)}
                </span>
                {discount > 0 && product.original_price && (
                  <span
                    dir={isRTL ? 'rtl' : 'ltr'}
                    style={{ unicodeBidi: 'isolate' }}
                    className="text-[11px] font-medium azka-old-price"
                  >
                    {formatPrice(product.original_price)}
                  </span>
                )}
              </div>
              <span className={cn('block text-[11px] font-semibold leading-tight mt-0.5', saved ? 'text-muted-foreground' : isOutOfStock ? 'text-destructive' : 'text-success')}>
                {saved ? (product.recoveryGroupImage ? (isRTL?'صورة المجموعة':'Group photo') : (isRTL?'تأكيد التوافر':'Check availability')) : isOutOfStock ? t('outOfStock') : t('inStock')}
              </span>
            </div>
          </div>

          {/* Full-width Add to Cart CTA (never truncated) */}
          <div className="mt-2.5">
            <Button
              size="sm"
              data-testid="product-card-add-btn"
              className="w-full min-h-[44px] lg:h-10 gap-1.5 rounded-full px-3 text-xs sm:text-sm font-semibold whitespace-nowrap bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 border-0 shadow-sm"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span>{t('addToCart')}</span>
            </Button>
          </div>
        </div>
      </article>
    </Link>
  );
}
