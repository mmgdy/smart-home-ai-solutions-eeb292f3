import { useRef } from 'react';
import { Lightbulb, Shield, Thermometer, Zap, Smartphone } from 'lucide-react';
import { AnimatedBeam } from '@/components/magicui/AnimatedBeam';
import { useLanguage } from '@/lib/i18n';
import { useInViewActive } from '@/hooks/useInViewActive';

/**
 * Calm Magic UI connection visual for the Homepage Hero showing real smart-home
 * device categories connecting into one unified AzkaSmart app/hub.
 */
export function SmartHubBeamVisual() {
  const { isRTL } = useLanguage();
  const { ref: viewRef, inView } = useInViewActive<HTMLDivElement>('40px', true);
  const containerRef = useRef<HTMLDivElement>(null);
  const lightingRef = useRef<HTMLDivElement>(null);
  const securityRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const climateRef = useRef<HTMLDivElement>(null);
  const energyRef = useRef<HTMLDivElement>(null);

  const setContainerRef = (node: HTMLDivElement | null) => {
    containerRef.current = node;
    viewRef.current = node;
  };

  return (
    <div
      ref={setContainerRef}
      dir="ltr"
      aria-label={
        isRTL
          ? 'الأجهزة الذكية متصلة بتطبيق ومركز تحكم واحد'
          : 'Smart lighting, security, climate, and energy connected to one app'
      }
      className="relative mx-auto mb-8 max-w-3xl rounded-2xl border border-slate-700/60 bg-[#0B1422]/85 backdrop-blur-xl px-4 py-5 sm:px-8 sm:py-6 shadow-[0_14px_40px_-16px_rgba(0,0,0,0.65)]"
    >
      <div className="relative z-10 grid grid-cols-3 items-center gap-3 sm:gap-6">
        {/* Left devices */}
        <div className="flex flex-col items-start gap-4">
          <div
            ref={lightingRef}
            className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0F1B2E] px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-sm"
          >
            <Lightbulb className="h-4 w-4 text-amber-400 shrink-0" strokeWidth={2} />
            <span className="text-[11px] sm:text-xs font-medium text-slate-100 whitespace-nowrap">
              {isRTL ? 'الإضاءة' : 'Lighting'}
            </span>
          </div>
          <div
            ref={securityRef}
            className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0F1B2E] px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-sm"
          >
            <Shield className="h-4 w-4 text-sky-400 shrink-0" strokeWidth={2} />
            <span className="text-[11px] sm:text-xs font-medium text-slate-100 whitespace-nowrap">
              {isRTL ? 'الأمان' : 'Security'}
            </span>
          </div>
        </div>

        {/* Center AzkaSmart App / Hub */}
        <div className="flex justify-center">
          <div
            ref={hubRef}
            className="azka-gradient-ring flex flex-col items-center justify-center gap-1 rounded-2xl bg-[#070D16] px-4 py-3 sm:px-6 sm:py-4 border border-teal-400/40 shadow-[0_0_28px_-8px_rgba(45,212,191,0.55)]"
          >
            <Smartphone className="h-5 w-5 sm:h-6 sm:w-6 text-teal-400 shrink-0" strokeWidth={2} />
            <span className="text-[11px] sm:text-xs font-bold text-white whitespace-nowrap">
              {isRTL ? 'تطبيق واحد' : 'One App & Hub'}
            </span>
          </div>
        </div>

        {/* Right devices */}
        <div className="flex flex-col items-end gap-4">
          <div
            ref={climateRef}
            className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0F1B2E] px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-sm"
          >
            <Thermometer className="h-4 w-4 text-cyan-400 shrink-0" strokeWidth={2} />
            <span className="text-[11px] sm:text-xs font-medium text-slate-100 whitespace-nowrap">
              {isRTL ? 'التكييف' : 'Climate'}
            </span>
          </div>
          <div
            ref={energyRef}
            className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0F1B2E] px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-sm"
          >
            <Zap className="h-4 w-4 text-emerald-400 shrink-0" strokeWidth={2} />
            <span className="text-[11px] sm:text-xs font-medium text-slate-100 whitespace-nowrap">
              {isRTL ? 'الطاقة' : 'Energy'}
            </span>
          </div>
        </div>
      </div>

      <AnimatedBeam containerRef={containerRef} fromRef={lightingRef} toRef={hubRef} curvature={-24} duration={3.6} active={inView} />
      <AnimatedBeam containerRef={containerRef} fromRef={securityRef} toRef={hubRef} curvature={24} duration={3.9} delay={0.3} active={inView} />
      <AnimatedBeam containerRef={containerRef} fromRef={climateRef} toRef={hubRef} curvature={-24} reverse duration={3.7} delay={0.15} active={inView} />
      <AnimatedBeam containerRef={containerRef} fromRef={energyRef} toRef={hubRef} curvature={24} reverse duration={4.1} delay={0.45} active={inView} />
    </div>
  );
}

export default SmartHubBeamVisual;
