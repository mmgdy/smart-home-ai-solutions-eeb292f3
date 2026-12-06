import { useLocation } from 'react-router-dom';
import { useLanguage } from '@/lib/i18n';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { cn } from '@/lib/utils';
import WhatsappIcon from '@/components/icons/whatsapp-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';

export function WhatsAppButton() {
  const { isRTL } = useLanguage();
  const { pathname } = useLocation();
  const { get } = useSiteInfo();
  const { iconRef, triggerProps } = useAnimatedIconTrigger();
  const raw = get('contact', 'whatsapp', '201501896456') || '201501896456';
  const digits = raw.replace(/\D/g, '');
  const phone = digits.startsWith('0') ? '2' + digits : (digits || '201501896456');
  const message = encodeURIComponent(
    isRTL ? 'مرحباً أزكاسمارت! أود الاستفسار عن منتجات وخدمات المنزل الذكي.' : 'Hi AzkaSmart! I need help with smart home products.'
  );

  const isProductDetail = /^\/products\/[^/]+/.test(pathname);
  const hasBottomActionArea = isProductDetail || pathname === '/cart' || pathname === '/checkout';

  if (!phone) return null;

  return (
    <div className="w-full bg-background border-t border-border/50 px-4 py-3.5 flex justify-center lg:p-0 lg:border-0 lg:bg-transparent lg:contents">
      <a
        href={`https://wa.me/${phone}?text=${message}`}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="whatsapp-cta-button"
        aria-label={isRTL ? 'تحدث معنا عبر واتساب' : 'Chat with us on WhatsApp'}
        title={isRTL ? 'تحدث معنا عبر واتساب' : 'Chat with us on WhatsApp'}
        {...triggerProps}
        className={cn(
          'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white border border-emerald-300/30 shadow-[0_10px_28px_-8px_rgba(16,185,129,0.65)] hover:shadow-[0_14px_34px_-8px_rgba(16,185,129,0.85)] transition-all duration-300 lg:fixed lg:z-whatsapp lg:min-h-[40px] lg:h-10 lg:w-10 lg:p-0 2xl:w-auto 2xl:px-4 2xl:h-11 lg:hover:scale-105 group',
          hasBottomActionArea ? 'lg:bottom-24 xl:bottom-5' : 'lg:bottom-5',
          isRTL ? 'lg:left-1.5 2xl:left-5' : 'lg:right-1.5 2xl:right-5',
        )}
      >
        <WhatsappIcon ref={iconRef} size={19} strokeWidth={2} />
        <span className="text-sm font-semibold lg:hidden 2xl:inline">
          {isRTL ? 'تحدث معنا عبر واتساب' : 'Chat with us on WhatsApp'}
        </span>
      </a>
    </div>
  );
}
