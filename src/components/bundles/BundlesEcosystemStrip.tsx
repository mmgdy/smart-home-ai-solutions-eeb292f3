import { BedDouble, DoorOpen, Lamp, ShieldCheck, Tv, Wrench } from 'lucide-react';
import { Marquee } from '@/components/magicui/Marquee';
import { useLanguage } from '@/lib/i18n';

const BUNDLE_HIGHLIGHTS = [
  { icon: Tv, en: 'Living Room Automation', ar: 'أتمتة غرفة المعيشة' },
  { icon: BedDouble, en: 'Bedroom Comfort & Curtains', ar: 'راحة غرفة النوم والستائر' },
  { icon: DoorOpen, en: 'Smart Entry & Locks', ar: 'الدخول الذكي والأقفال' },
  { icon: Lamp, en: 'Scene-Based Lighting', ar: 'إضاءة حسب المشهد' },
  { icon: ShieldCheck, en: 'Official Brand Warranty', ar: 'ضمان العلامة التجارية الرسمي' },
  { icon: Wrench, en: 'Free installation in Cairo only — terms and conditions apply', ar: 'تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام' },
];

export function BundlesEcosystemStrip() {
  const { isRTL } = useLanguage();

  return (
    <section
      aria-label={isRTL ? 'مزايا باقات أزكاسمارت' : 'AzkaSmart bundle benefits'}
      className="mt-12 rounded-2xl border border-border/70 bg-card/65 backdrop-blur-xl px-4 py-5 max-w-6xl mx-auto"
    >
      <p className="text-center text-xs font-semibold uppercase tracking-[0.16em] text-primary mb-3">
        {isRTL ? 'حلول متكاملة لكل غرفة في منزلك' : 'Designed Around Every Room & Bundle Benefit'}
      </p>
      <Marquee pauseOnHover className="[--duration:38s]">
        {BUNDLE_HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.en}
              dir={isRTL ? 'rtl' : 'ltr'}
              className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/80 px-4 py-2 text-xs sm:text-sm font-medium text-foreground shadow-sm shrink-0"
            >
              <Icon className="h-4 w-4 text-primary shrink-0" strokeWidth={2} />
              <span className="whitespace-nowrap">{isRTL ? item.ar : item.en}</span>
            </div>
          );
        })}
      </Marquee>
    </section>
  );
}

export default BundlesEcosystemStrip;
