import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Sun,
  Film,
  DoorClosed,
  Baby,
  Snowflake,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { getProductImage, productPlaceholder } from '@/lib/productImage';

interface MomentCardDef {
  id: string;
  icon: typeof Sun;
  titleEn: string;
  titleAr: string;
  hookEn: string;
  hookAr: string;
  ctaLabelEn: string;
  ctaLabelAr: string;
  to: string;
  gradientClass: string;
  accentTextClass: string;
  productMatch: RegExp;
}

const MOMENTS: MomentCardDef[] = [
  {
    id: 'wake-up',
    icon: Sun,
    titleEn: 'Wake up to sunlight',
    titleAr: 'استيقظ على ضوء الشمس',
    hookEn: 'Curtains part gently right at 7:00 AM — no harsh alarm needed.',
    hookAr: 'تفتح الستائر بهدوء مع شروق الصباح لبداية يوم مريحة.',
    ctaLabelEn: 'Shop Smart Curtains',
    ctaLabelAr: 'تصفح الستائر الذكية',
    to: '/products?category=curtains-blinds',
    gradientClass: 'from-amber-500/22 via-orange-500/8 to-[#0B1424]',
    accentTextClass: 'text-amber-300',
    productMatch: /\b(curtain|blind|shutter)\b/i,
  },
  {
    id: 'movie-tap',
    icon: Film,
    titleEn: 'Movie night in one tap',
    titleAr: 'سهرة سينما بضغطة واحدة',
    hookEn: 'Dim lights, close blackout blinds, and cool the room together.',
    hookAr: 'خفّت الإضاءة وأغلق الستائر واضبط التكييف بلمسة واحدة.',
    ctaLabelEn: 'See Living Kits',
    ctaLabelAr: 'استعرض باقات الشقق',
    to: '/bundles#2bed',
    gradientClass: 'from-violet-500/25 via-indigo-500/10 to-[#0B1424]',
    accentTextClass: 'text-violet-300',
    productMatch: /\b(switchman|tx ultimate|minir4m)\b/i,
  },
  {
    id: 'check-door',
    icon: DoorClosed,
    titleEn: 'Left home? Check the door',
    titleAr: 'خرجت؟ اطمئن على الباب',
    hookEn: 'Verify lock status and entry alerts from anywhere on your phone.',
    hookAr: 'تأكد من قفل الباب وتنبيهات المدخل من هاتفك في أي مكان.',
    ctaLabelEn: 'Explore Smart Locks',
    ctaLabelAr: 'تصفح الأقفال الذكية',
    to: '/products?category=smart-locks',
    gradientClass: 'from-emerald-500/22 via-teal-500/10 to-[#0B1424]',
    accentTextClass: 'text-emerald-300',
    productMatch: /\b(levana|lezn|lock)\b/i,
  },
  {
    id: 'kids-check',
    icon: Baby,
    titleEn: 'Kids room check',
    titleAr: 'اطمئن على غرفة الأطفال',
    hookEn: 'Quietly check live 2K video and room temperature while they sleep.',
    hookAr: 'تابع أطفالك بهدوء بالصوت والصورة وراقب حرارة الغرفة.',
    ctaLabelEn: 'Kids Room Devices',
    ctaLabelAr: 'أجهزة غرفة الأطفال',
    to: '/products?room=kids-room',
    gradientClass: 'from-sky-500/22 via-cyan-500/10 to-[#0B1424]',
    accentTextClass: 'text-sky-300',
    productMatch: /\b(ezviz c6|cam-pt2|indoor)\b/i,
  },
  {
    id: 'ac-left-on',
    icon: Snowflake,
    titleEn: 'AC left on?',
    titleAr: 'نسيت التكييف شغّال؟',
    hookEn: 'Turn off forgotten split ACs remotely or auto-pause when empty.',
    hookAr: 'أطفئ التكييف من خارج البيت أو أوقفه تلقائياً عند خلو الغرفة.',
    ctaLabelEn: 'Smart AC Controls',
    ctaLabelAr: 'أجهزة التحكم بالتكييف',
    to: '/products?category=climate-energy',
    gradientClass: 'from-cyan-500/22 via-blue-500/10 to-[#0B1424]',
    accentTextClass: 'text-cyan-300',
    productMatch: /\b(wifi ir remote|thermostat|mcohome)\b/i,
  },
  {
    id: 'bill-shock',
    icon: Zap,
    titleEn: 'Stop bill shock',
    titleAr: 'ودّع مفاجآت فاتورة الكهرباء',
    hookEn: 'Spot power-hungry loads in real time and schedule smart cutoffs.',
    hookAr: 'راقب استهلاك الكهرباء لحظياً وجدول إيقاف الأحمال المهدرة.',
    ctaLabelEn: 'Energy Saving Kit',
    ctaLabelAr: 'باقة توفير الطاقة',
    to: '/bundles#energy',
    gradientClass: 'from-teal-500/24 via-emerald-500/10 to-[#0B1424]',
    accentTextClass: 'text-teal-300',
    productMatch: /\b(pow elite|powr320d|snzb-06p)\b/i,
  },
];

export function MomentHooks() {
  const { isRTL } = useLanguage();
  const { products } = useHomeCatalog();

  const momentProducts = useMemo(() => {
    const inStock = products.filter((p) => (p.stock ?? 0) > 0);
    return MOMENTS.map((m) =>
      inStock.find((p) => m.productMatch.test(p.name)) ||
      products.find((p) => m.productMatch.test(p.name)) ||
      null,
    );
  }, [products]);

  return (
    <section
      data-testid="moment-hooks-section"
      aria-labelledby="moment-hooks-heading"
      className="py-14 sm:py-18 bg-card/25 border-y border-border/50 overflow-hidden"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-7">
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold uppercase tracking-[0.14em] text-primary mb-2">
              {isRTL ? 'لحظات يومية حقيقية' : 'Everyday Smart Moments'}
            </span>
            <h2 id="moment-hooks-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              {isRTL ? 'مواقف يومية يحلّها بيتك الذكي' : 'Built for How You Actually Live'}
            </h2>
          </div>

          <Link
            to="/ai-consultant"
            className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-primary hover:underline self-start sm:self-auto"
          >
            <span>{isRTL ? 'صمّم سيناريوهات بيتك بالذكاء الاصطناعي' : 'Plan Your Moments with AI Advisor'}</span>
            <ArrowRight className={cn('h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile horizontal swipe rail / Desktop 3-column poster grid */}
        <div className="flex lg:grid lg:grid-cols-3 gap-4 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 lg:pb-0 -mx-1 px-1">
          {MOMENTS.map((moment, idx) => {
            const Icon = moment.icon;
            const matchedProd = momentProducts[idx];
            return (
              <Link
                key={moment.id}
                to={moment.to}
                data-testid={`moment-card-${moment.id}`}
                className={cn(
                  'group snap-start shrink-0 w-[82vw] max-w-[330px] lg:w-auto lg:max-w-none relative overflow-hidden rounded-3xl border border-slate-700/75 bg-gradient-to-br p-5 sm:p-6 flex flex-col justify-between min-h-[210px] transition-all hover:border-primary/60 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  moment.gradientClass,
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      'inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#070D16]/75 border border-white/10',
                      moment.accentTextClass,
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>

                  {matchedProd && (
                    <div className="h-14 w-14 rounded-2xl azka-studio-surface p-1.5 shadow-md transition-transform duration-300 group-hover:scale-105 shrink-0">
                      <img
                        src={getProductImage(matchedProd)}
                        alt={matchedProd.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = productPlaceholder;
                        }}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-1.5">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                    {isRTL ? moment.titleAr : moment.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                    {isRTL ? moment.hookAr : moment.hookEn}
                  </p>
                </div>

                <div className={cn('mt-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold', moment.accentTextClass)}>
                  <span>{isRTL ? moment.ctaLabelAr : moment.ctaLabelEn}</span>
                  <ArrowRight
                    className={cn(
                      'h-4 w-4 transition-transform group-hover:translate-x-1',
                      isRTL && 'rotate-180 group-hover:-translate-x-1',
                    )}
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
