import { Link } from 'react-router-dom';
import { CreditCard, Headphones } from 'lucide-react';
import ShieldCheck from '@/components/icons/shield-check';
import GearIcon from '@/components/icons/gear-icon';
import { useLanguage } from '@/lib/i18n';

export const TrustAndStats = () => {
  const { isRTL } = useLanguage();

  const trustItems = [
    {
      icon: ShieldCheck,
      animated: true,
      label: isRTL ? 'ضمان رسمي معتمد' : 'Official Warranty',
      to: '/legal/warranty',
    },
    {
      icon: GearIcon,
      animated: true,
      label: isRTL ? 'تركيب احترافي معتمد' : 'Pro Installation',
      to: '/services',
    },
    {
      icon: CreditCard,
      animated: false,
      label: isRTL ? 'دفع XPay وإنستاباي' : 'XPay & InstaPay',
      to: '/legal/shipping',
    },
    {
      icon: Headphones,
      animated: false,
      label: isRTL ? 'دعم واتساب المباشر' : 'WhatsApp Support',
      to: '/contact',
    },
  ];

  return (
    <section
      data-testid="homepage-trust-strip"
      aria-label={isRTL ? 'مزايا الثقة والخدمة' : 'Store trust highlights'}
      className="py-10 bg-card/35 border-y border-border/60"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {trustItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 min-h-[56px] px-4 py-3 rounded-2xl azka-glass border border-border/75 hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 border border-primary/25 text-primary">
                  {item.animated ? (
                    <Icon size={18} strokeWidth={2} />
                  ) : (
                    <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                  )}
                </span>
                <span className="font-display text-xs sm:text-sm font-semibold text-foreground leading-snug">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};
