import { Link } from 'react-router-dom';
import { AlertCircle, PackageX, RefreshCw, SearchX, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import WhatsappIcon from '@/components/icons/whatsapp-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { useLanguage } from '@/lib/i18n';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { cn } from '@/lib/utils';

export type StateVariant = 'error' | 'empty' | 'no-results' | 'out-of-stock';

export interface StateCardProps {
  variant: StateVariant;
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  onClearFilters?: () => void;
  clearLabel?: string;
  browseTo?: string;
  browseLabel?: string;
  showWhatsApp?: boolean;
  whatsAppMessage?: string;
  className?: string;
}

/**
 * Unified design-system state card for loading-error, empty, no-results, and out-of-stock states.
 * Always offers concrete next actions (retry, clear filters, browse categories/products, WhatsApp).
 */
export function StateCard({
  variant,
  title,
  description,
  onRetry,
  retryLabel,
  onClearFilters,
  clearLabel,
  browseTo = '/products',
  browseLabel,
  showWhatsApp = true,
  whatsAppMessage,
  className,
}: StateCardProps) {
  const { isRTL } = useLanguage();
  const { get } = useSiteInfo();
  const { iconRef: waRef, triggerProps: waTrigger } = useAnimatedIconTrigger();

  const rawWa = (get('contact', 'whatsapp', '201501896456') || '201501896456').replace(/\D/g, '');
  const whatsapp = rawWa.startsWith('0') ? '2' + rawWa : (rawWa || '201501896456');
  const waHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    whatsAppMessage ||
      (isRTL
        ? 'مرحباً أزكاسمارت! أحتاج مساعدة في العثور على منتج مناسب.'
        : 'Hi AzkaSmart! I need help finding a smart home product.'),
  )}`;

  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'no-results'
        ? SearchX
        : variant === 'out-of-stock'
          ? PackageX
          : ShoppingBag;

  const iconTone =
    variant === 'error' || variant === 'out-of-stock'
      ? 'bg-destructive/15 text-destructive border-destructive/30'
      : 'bg-primary/10 text-primary border-primary/25';

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-2xl azka-glass border border-dashed border-border/80 px-5 py-12 sm:py-16 text-center',
        className,
      )}
    >
      <div
        className={cn(
          'mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border',
          iconTone,
        )}
      >
        <Icon className="h-6 w-6" strokeWidth={2} />
      </div>

      <h2 className="font-display text-lg sm:text-xl font-bold text-foreground mb-2">
        {title}
      </h2>

      {description && (
        <p className="mx-auto max-w-md text-sm text-muted-foreground mb-6 leading-relaxed">
          {description}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <Button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] rounded-full px-5 gap-2 font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{retryLabel || (isRTL ? 'إعادة المحاولة' : 'Try Again')}</span>
          </Button>
        )}

        {onClearFilters && (
          <Button
            type="button"
            variant="outline"
            onClick={onClearFilters}
            className="min-h-[44px] rounded-full px-5 font-semibold"
          >
            {clearLabel || (isRTL ? 'مسح جميع الفلاتر' : 'Clear All Filters')}
          </Button>
        )}

        {browseTo && (
          <Link to={browseTo}>
            <Button variant="outline" className="min-h-[44px] rounded-full px-5 gap-2 font-medium">
              <ShoppingBag className="h-4 w-4" />
              <span>{browseLabel || (isRTL ? 'تصفح المنتجات' : 'Browse Products')}</span>
            </Button>
          </Link>
        )}

        {showWhatsApp && (
          <a href={waHref} target="_blank" rel="noopener noreferrer" {...waTrigger}>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px] rounded-full px-5 gap-2 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 font-medium"
            >
              <WhatsappIcon ref={waRef} size={18} strokeWidth={2} />
              <span>{isRTL ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}</span>
            </Button>
          </a>
        )}
      </div>
    </div>
  );
}

export default StateCard;
