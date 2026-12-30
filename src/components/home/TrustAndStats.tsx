import { Link } from 'react-router-dom';
import { Award, CreditCard, Sparkles, Package } from 'lucide-react';
import ShieldCheck from '@/components/icons/shield-check';
import GearIcon from '@/components/icons/gear-icon';
import WhatsappIcon from '@/components/icons/whatsapp-icon';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { useSiteInfo } from '@/hooks/useSiteInfo';

export const TrustAndStats = () => {
  const { isRTL } = useLanguage();
  const { get } = useSiteInfo();

  const rawWa = (get('contact', 'whatsapp', '201501896456') || '201501896456').replace(/\D/g, '');
  const waPhone = rawWa.startsWith('0') ? '2' + rawWa : rawWa || '201501896456';
  const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    isRTL
      ? 'مرحباً أزكاسمارت، أريد استشارة لتجهيز بيتي الذكي.'
      : 'Hi AzkaSmart, I would like help planning my smart home.',
  )}`;

  const trustItems = [
    {
      icon: Award,
      animated: false,
      label: isRTL ? 'منتجات أصلية ١٠٠٪' : 'Genuine Products',
      to: '/brands',
    },
    {
      icon: ShieldCheck,
      animated: true,
      label: isRTL ? 'ضمان رسمي معتمد' : 'Official Warranty',
      to: '/legal/warranty',
    },
    {
      icon: GearIcon,
      animated: true,
      label: isRTL ? 'تركيب احترافي معتمد' : 'Certified Installation',
      to: '/services',
    },
    {
      icon: CreditCard,
      animated: false,
      label: isRTL ? 'دفع آمن بالبطاقة وإنستاباي' : 'Secure Card & InstaPay',
      to: '/legal/shipping',
    },
  ];

  return (
    <section
      data-testid="homepage-trust-strip"
      aria-label={isRTL ? 'الثقة وبدء خطة المنزل الذكي' : 'Store trust and get started'}
      className="py-12 sm:py-16 bg-background border-t border-border/60"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px] space-y-8">
        {/* Compact 4-Item Trust Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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

        {/* Final Conversion Close — Scene-First Moment */}
        <div
          data-testid="conversion-close"
          className="rounded-3xl border border-primary/35 bg-gradient-to-r from-[#0C1728] via-[#0A1322] to-[#0D1A2B] p-6 sm:p-8 text-center space-y-5"
        >
          <div className="space-y-2 max-w-2xl mx-auto">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug">
              {isRTL
                ? 'الليلة الجاية وانت على الكنبة… خلي البيت هو اللي يطفي ويقفل ويطمّنك'
                : 'Tomorrow night on the couch, let the house lock the door and dim the lights for you'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              {isRTL
                ? 'ابدأ بخطة ذكية على مقاس غرفك، أو اختار باقة جاهزة بتركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام، أو ابعتلنا على واتساب.'
                : 'Start a room plan in two minutes, pick a ready package with free installation in Cairo only — terms and conditions apply — or message our New Cairo team.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <Link to="/ai-consultant" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full sm:w-auto min-h-[48px] h-12 px-6 rounded-full font-semibold bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 border-0"
              >
                <Sparkles className="me-2 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isRTL ? 'ابني خطتي' : 'Build my plan'}</span>
              </Button>
            </Link>

            <Link to="/bundles" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto min-h-[48px] h-12 px-6 rounded-full font-semibold border-slate-600 bg-slate-900/80 text-slate-100 hover:border-teal-400/60 hover:bg-slate-800"
              >
                <Package className="me-2 h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
                <span>{isRTL ? 'تسوّق الباقات' : 'Shop bundles'}</span>
              </Button>
            </Link>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto"
            >
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto min-h-[48px] h-12 px-6 rounded-full font-semibold border-emerald-500/45 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/22"
              >
                <WhatsappIcon size={18} strokeWidth={2} className="me-2 shrink-0" />
                <span>{isRTL ? 'واتساب أزكا' : 'WhatsApp Azka'}</span>
              </Button>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
