import { Link } from 'react-router-dom';
import { Camera, Sparkles, ReceiptText, ArrowRight, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { ScenePhoto } from '@/components/home/InteractiveSceneStage';
import { SCENE_IMAGES } from '@/lib/sceneVisuals';
import { cn } from '@/lib/utils';

export function AIRoomPlannerStrip() {
  const { isRTL, formatPrice } = useLanguage();
  const { bundles, bundlesSettled } = useHomeCatalog();
  const studioBundle = bundles.find((b) => b.id === 'studio');

  const steps = [
    {
      num: '01',
      icon: Camera,
      titleEn: 'Upload room photo',
      titleAr: 'ارفع صورة أوضتك',
      noteEn: 'Standing on the rug with your phone — snap the wall and window.',
      noteAr: 'وانت واقف في الصالة بموبايلك — صوّر الحيطة والشباك في لقطة.',
      badgeEn: '1 Photo',
      badgeAr: 'صورة واحدة',
    },
    {
      num: '02',
      icon: Sparkles,
      titleEn: 'See suggested devices',
      titleAr: 'شوف أماكن الأجهزة',
      noteEn: 'Watch switches, curtains, and sensors appear right where they belong.',
      noteAr: 'تشوف المفاتيح والستائر والحساسات متوزعة قدّامك على نفس الغرفة.',
      badgeEn: 'Visual Pins',
      badgeAr: 'توزيع بصري',
    },
    {
      num: '03',
      titleEn: 'Get plan with live prices',
      titleAr: 'استلم خطتك بالسعر الفعلي',
      icon: ReceiptText,
      noteEn: 'Ready to add to cart in EGP — no waiting days for a callback.',
      noteAr: 'جاهزة للسلة فوراً بالجنيه المصري من غير انتظار مكالمات.',
      badgeEn:
        bundlesSettled && studioBundle?.liveTotalVerified
          ? `Kits from ${formatPrice(studioBundle.priceEgp)}`
          : 'Room plan',
      badgeAr:
        bundlesSettled && studioBundle?.liveTotalVerified
          ? `تبدأ من ${formatPrice(studioBundle.priceEgp)}`
          : 'خطة الغرفة',
    },
  ];

  return (
    <section
      data-testid="ai-room-planner"
      aria-labelledby="ai-planner-heading"
      className="py-16 sm:py-20 bg-background relative overflow-hidden"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="rounded-3xl border border-primary/30 bg-gradient-to-br from-[#0D1728] via-[#091220] to-[#070D16] p-6 sm:p-8 md:p-10 text-slate-100 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 end-0 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl"
          />

          <div className="relative z-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] items-center mb-8">
            <div className="space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-400/15 border border-teal-400/35 text-xs font-semibold text-teal-300 mb-2.5">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {isRTL ? 'مخطط الغرفة بالذكاء الاصطناعي' : 'AI Room Planner'}
                </span>
                <h2 id="ai-planner-heading" className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug">
                  {isRTL
                    ? 'واقف في نص الصالة ومحتار تبدأ منين؟ صوّرها بموبايلك وشوفها جاهزة'
                    : 'Standing in your living room unsure where to start? Snap one photo and see the plan'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link to="/home-designer">
                  <Button
                    size="lg"
                    className="min-h-[48px] h-12 px-6 rounded-full font-semibold bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 border-0"
                  >
                    <Camera className="me-2 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isRTL ? 'ارفع صورة غرفتك' : 'Upload Room Photo'}</span>
                    <ArrowRight className={cn('ms-1.5 h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
                  </Button>
                </Link>

                <Link to="/ai-consultant">
                  <Button
                    size="lg"
                    variant="outline"
                    className="min-h-[48px] h-12 px-5 rounded-full font-semibold border-slate-600 bg-slate-900/80 text-slate-100 hover:border-teal-400/60 hover:bg-slate-800"
                  >
                    <Bot className="me-2 h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
                    <span>{isRTL ? 'المستشار الذكي' : 'AI Advisor'}</span>
                  </Button>
                </Link>
              </div>
            </div>

            <Link to="/home-designer" className="block overflow-hidden rounded-2xl border border-slate-700/75 shadow-lg">
              <ScenePhoto
                src={SCENE_IMAGES.livingRoom}
                alt={
                  isRTL
                    ? 'مثال لصورة غرفة معيشة مصرية جاهزة للتخطيط الذكي'
                    : 'Example Egyptian living room photo ready for AI device planning'
                }
                sizes="(max-width: 1024px) 92vw, 480px"
              />
            </Link>
          </div>

          {/* 3 Short Visual Steps */}
          <div className="relative z-10 grid gap-4 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-2xl border border-slate-700/75 bg-[#0B1526]/85 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/15 border border-teal-400/35 text-teal-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span
                      dir={isRTL ? 'rtl' : 'ltr'}
                      style={{ unicodeBidi: 'isolate' }}
                      className="rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300"
                    >
                      {isRTL ? step.badgeAr : step.badgeEn}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold text-slate-400">{step.num}</div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-white">
                      {isRTL ? step.titleAr : step.titleEn}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {isRTL ? step.noteAr : step.noteEn}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
