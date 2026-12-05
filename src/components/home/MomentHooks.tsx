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
import { getProductImage } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';

interface MomentCardDef {
  id: string;
  icon: typeof Sun;
  tagEn: string;
  tagAr: string;
  hookEn: string;
  hookAr: string;
  ctaLabelEn: string;
  ctaLabelAr: string;
  to: string;
  gradientClass: string;
  orbClass: string;
  accentTextClass: string;
  productMatch: RegExp;
}

const MOMENTS: MomentCardDef[] = [
  {
    id: 'wake-up',
    icon: Sun,
    tagEn: 'Wake up to sunlight',
    tagAr: 'تصحى على نور الشمس',
    hookEn: 'Sunlight arrives five minutes before you',
    hookAr: 'الشمس تدخل قبلك بخمس دقايق',
    ctaLabelEn: 'See Curtain Devices',
    ctaLabelAr: 'شوف الستائر الذكية',
    to: '/products?category=curtains-blinds',
    gradientClass: 'from-amber-500/28 via-orange-500/10 to-[#0A1322]',
    orbClass: 'bg-amber-400/25',
    accentTextClass: 'text-amber-300',
    productMatch: /\b(curtain|blind|shutter)\b/i,
  },
  {
    id: 'movie-tap',
    icon: Film,
    tagEn: 'Movie night in one tap',
    tagAr: 'سهرة الفيلم بلمسة',
    hookEn: 'One tap, and the living room becomes a cinema',
    hookAr: 'بضغطة واحدة، الصالة تبقى سينما',
    ctaLabelEn: 'Explore Living Kit',
    ctaLabelAr: 'استكشف باقة المعيشة',
    to: '/bundles#2bed',
    gradientClass: 'from-violet-500/30 via-indigo-500/12 to-[#0A1322]',
    orbClass: 'bg-violet-400/25',
    accentTextClass: 'text-violet-300',
    productMatch: /\b(switchman|tx ultimate|minir4m)\b/i,
  },
  {
    id: 'check-door',
    icon: DoorClosed,
    tagEn: 'Left home? Check the door',
    tagAr: 'نزلت ونسيت الباب؟',
    hookEn: 'Forgot the door? Check your phone and relax',
    hookAr: 'نسيت الباب؟ بص من موبايلك وارتاح',
    ctaLabelEn: 'See Smart Locks',
    ctaLabelAr: 'شوف الأقفال الذكية',
    to: '/products?category=smart-locks',
    gradientClass: 'from-emerald-500/26 via-teal-500/10 to-[#0A1322]',
    orbClass: 'bg-emerald-400/25',
    accentTextClass: 'text-emerald-300',
    productMatch: /\b(levana|lezn|lock)\b/i,
  },
  {
    id: 'kids-check',
    icon: Baby,
    tagEn: 'Kids room check',
    tagAr: 'تطمّن على أوضة الأولاد',
    hookEn: 'A small sound from the room, and you can see everything',
    hookAr: 'صوت صغير من الأوضة… وانت شايف كل حاجة',
    ctaLabelEn: 'Kids Room Setup',
    ctaLabelAr: 'أجهزة أوضة الأطفال',
    to: '/products?room=kids-room',
    gradientClass: 'from-sky-500/26 via-cyan-500/10 to-[#0A1322]',
    orbClass: 'bg-sky-400/25',
    accentTextClass: 'text-sky-300',
    productMatch: /\b(ezviz c6|cam-pt2|indoor)\b/i,
  },
  {
    id: 'ac-left-on',
    icon: Snowflake,
    tagEn: 'AC left on',
    tagAr: 'التكييف اتنسى شغّال',
    hookEn: 'Remembered the AC after leaving? Turn it off on the way',
    hookAr: 'خرجت وافتكرت التكييف؟ اطفيه وانت في الطريق',
    ctaLabelEn: 'Plan with AI Advisor',
    ctaLabelAr: 'رتّبها مع المستشار الذكي',
    to: '/ai-consultant',
    gradientClass: 'from-cyan-500/26 via-blue-500/10 to-[#0A1322]',
    orbClass: 'bg-cyan-400/25',
    accentTextClass: 'text-cyan-300',
    productMatch: /\b(wifi ir remote|thermostat|mcohome)\b/i,
  },
  {
    id: 'bill-shock',
    icon: Zap,
    tagEn: 'Bill shock',
    tagAr: 'مفاجأة الفاتورة',
    hookEn: 'Month-end feels lighter when the home watches its own energy',
    hookAr: 'آخر الشهر ييجي أخف لما البيت يبقى صاحي لاستهلاكه',
    ctaLabelEn: 'Energy Saving Kit',
    ctaLabelAr: 'باقة توفير الطاقة',
    to: '/bundles#energy',
    gradientClass: 'from-teal-500/28 via-emerald-500/10 to-[#0A1322]',
    orbClass: 'bg-teal-400/25',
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
          <div className="max-w-2xl">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold uppercase tracking-[0.14em] text-primary mb-2">
              {isRTL ? 'مشاهد يومية بتحصل في كل بيت' : 'Everyday Moments at Home'}
            </span>
            <h2 id="moment-hooks-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground leading-snug">
              {isRTL
                ? 'الساعة ٩ الصبح على المحور… وتفتكر التكييف اللي سبته شغّال'
                : '9am in Cairo traffic, wondering if you left the bedroom AC running'}
            </h2>
          </div>

          <Link
            to="/ai-consultant"
            className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-primary hover:underline self-start sm:self-auto shrink-0"
          >
            <span>{isRTL ? 'احكي يومك للمستشار الذكي' : 'Tell AI Advisor Your Routine'}</span>
            <ArrowRight className={cn('h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile horizontal swipe rail / Desktop 3-column visual story poster grid */}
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
                  'group snap-start shrink-0 w-[82vw] max-w-[332px] lg:w-auto lg:max-w-none relative overflow-hidden rounded-3xl border border-slate-700/75 bg-gradient-to-br p-5 sm:p-6 flex flex-col justify-between min-h-[225px] transition-all hover:border-primary/60 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  moment.gradientClass,
                )}
              >
                {/* Atmospheric Scene Poster Glow */}
                <div
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute -top-12 -end-10 h-36 w-36 rounded-full blur-3xl opacity-80 transition-opacity group-hover:opacity-100',
                    moment.orbClass,
                  )}
                />

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#070D16]/75 border border-white/10 px-3 py-1.5">
                    <Icon className={cn('h-4 w-4 shrink-0', moment.accentTextClass)} aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-200">
                      {isRTL ? moment.tagAr : moment.tagEn}
                    </span>
                  </div>

                  {matchedProd && (
                    <div className="h-14 w-14 rounded-2xl overflow-hidden shadow-md shrink-0">
                      <SmartProductImage
                        src={getProductImage(matchedProd)}
                        alt={matchedProd.name}
                        variant="thumb"
                        sizes="56px"
                        hoverZoom
                        className="h-full w-full rounded-2xl"
                      />
                    </div>
                  )}
                </div>

                <div className="relative z-10 mt-6">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                    {isRTL ? moment.hookAr : moment.hookEn}
                  </h3>
                </div>

                <div className={cn('relative z-10 mt-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold', moment.accentTextClass)}>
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
