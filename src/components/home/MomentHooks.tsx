import { Link } from 'react-router-dom';
import {
  Sun,
  Baby,
  Snowflake,
  Zap,
  Film,
  DoorClosed,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { InteractiveSceneStage, ScenePhoto } from '@/components/home/InteractiveSceneStage';
import { SCENE_IMAGES, type SceneHotspotConfig } from '@/lib/sceneVisuals';
import { BEDROOM_SCENE_HOTSPOTS, KITCHEN_ENERGY_HOTSPOTS } from '@/lib/rooms';

interface MomentCardDef {
  id: string;
  icon: typeof Sun;
  sceneSrc: string;
  sceneAltEn: string;
  sceneAltAr: string;
  tagEn: string;
  tagAr: string;
  hookEn: string;
  hookAr: string;
  ctaLabelEn: string;
  ctaLabelAr: string;
  to: string;
  accentTextClass: string;
  hotspots: SceneHotspotConfig[];
}

const KIDS_CHECK_HOTSPOTS: SceneHotspotConfig[] = [
  {
    id: 'kids-check-camera',
    x: 31,
    y: 12,
    pinLabelEn: 'Indoor Camera',
    pinLabelAr: 'كاميرا داخلية ذكية',
    targetKind: 'category',
    preferredSlugs: [
      'ezviz-c6-2k-pan-tilt-indoor-camera',
      'sonoff-cam-pan-tilt-2-smart-indoor-home-security-camera-cam-pt2',
    ],
    categorySlug: 'cameras',
    fallbackHref: '/products?category=cameras',
    fallbackTitleEn: 'Indoor Security Cameras',
    fallbackTitleAr: 'كاميرات المراقبة الداخلية',
    benefitEn: 'A small sound from the room — check live HD video right from the couch.',
    benefitAr: 'صوت صغير من الأوضة… وتشوف كل حاجة بوضوح من مكانك على الكنبة.',
    ctaLabelEn: 'Explore Cameras',
    ctaLabelAr: 'تصفح الكاميرات',
  },
  {
    id: 'kids-check-sensor',
    x: 33,
    y: 33,
    pinLabelEn: 'Motion & Door Sensor',
    pinLabelAr: 'حساس الحركة والباب',
    targetKind: 'category',
    preferredSlugs: [
      'sonoff-zigbee-motion-sensor-snzb-03p',
      'zigbee-door-and-window-sensor-2030',
    ],
    categorySlug: 'smart-sensors',
    fallbackHref: '/products?category=smart-sensors',
    fallbackTitleEn: 'Motion & Door Sensors',
    fallbackTitleAr: 'حساسات الحركة والأبواب',
    benefitEn: 'Quietly alerts your phone and lights the corridor if they step out at night.',
    benefitAr: 'ينبّه موبايلك بهدوء وينوّر الممر لو الأولاد خرجوا بالليل.',
    ctaLabelEn: 'Explore Sensors',
    ctaLabelAr: 'تصفح الحساسات',
  },
  {
    id: 'kids-check-doorway',
    x: 58,
    y: 45,
    pinLabelEn: 'Kids Room Check Plan',
    pinLabelAr: 'خطة غرفة الأطفال',
    targetKind: 'advisor',
    preferredSlugs: ['ezviz-c6-2k-pan-tilt-indoor-camera'],
    categorySlug: 'cameras',
    fallbackHref: '/ai-consultant',
    fallbackTitleEn: 'Plan Kids Room Check with AI Advisor',
    fallbackTitleAr: 'صمّم متابعة غرفة الأطفال بالذكاء الاصطناعي',
    benefitEn: 'Build a calm night-monitoring setup with live AzkaSmart prices.',
    benefitAr: 'رتّب منظومة متابعة ليلية هادئة لغرفة أطفالك بالأسعار الفعلية.',
    ctaLabelEn: 'Ask AI Advisor',
    ctaLabelAr: 'ابدأ مع المستشار',
  },
  {
    id: 'kids-check-lamp',
    x: 25,
    y: 50,
    pinLabelEn: 'Hallway Lamp Switch',
    pinLabelAr: 'مفتاح الإضاءة الجانبية',
    targetKind: 'product',
    preferredSlugs: ['sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'],
    productMatch: /\b(minir4m|tx ultimate|switch)\b/i,
    categorySlug: 'smart-switches',
    fallbackHref: '/products?category=smart-switches',
    fallbackTitleEn: 'Smart Switches',
    fallbackTitleAr: 'المفاتيح الذكية',
    benefitEn: 'Keeps a gentle evening glow outside their doorway without harsh overhead glare.',
    benefitAr: 'يحافظ على إضاءة دافئة وهادئة أمام غرفتهم بدون إزعاج.',
    ctaLabelEn: 'View Switch',
    ctaLabelAr: 'عرض المفتاح',
  },
];

const AC_LEFT_HOTSPOTS: SceneHotspotConfig[] = [
  {
    id: 'ac-left-unit',
    x: 76,
    y: 14,
    pinLabelEn: 'Split AC Control',
    pinLabelAr: 'تحكم التكييف عن بُعد',
    targetKind: 'product',
    preferredSlugs: ['wifi-ir-remote-control-2069'],
    productMatch: /\b(wifi ir remote|ir remote)\b/i,
    categorySlug: 'climate-energy',
    fallbackHref: '/products?category=climate-energy',
    fallbackTitleEn: 'Smart AC Controllers',
    fallbackTitleAr: 'أجهزة التحكم بالتكييف الذكي',
    benefitEn: 'Remembered the AC after leaving? Turn it off in one tap while on the way.',
    benefitAr: 'خرجت وافتكرت التكييف؟ اطفيه بلمسة واحدة وانت في الطريق.',
    ctaLabelEn: 'View IR Remote',
    ctaLabelAr: 'عرض الريموت الذكي',
  },
  {
    id: 'ac-left-curtains',
    x: 40,
    y: 35,
    pinLabelEn: 'Sun-Shield Curtains',
    pinLabelAr: 'ستائر العزل الحراري الذكية',
    targetKind: 'category',
    preferredSlugs: ['smart-curtain-3-meters-1305'],
    categorySlug: 'curtains-blinds',
    fallbackHref: '/products?category=curtains-blinds',
    fallbackTitleEn: 'Smart Curtains & Blinds',
    fallbackTitleAr: 'الستائر والشيش الذكي',
    benefitEn: 'Closes automatically during midday Cairo sun so the room stays cooler.',
    benefitAr: 'تقفل تلقائياً وقت شمس الضهر عشان تحفظ برودة الغرفة.',
    ctaLabelEn: 'Explore Curtains',
    ctaLabelAr: 'تصفح الستائر',
  },
  {
    id: 'ac-left-switch',
    x: 91,
    y: 39,
    pinLabelEn: 'Wall Switch',
    pinLabelAr: 'مفتاح الحائط الذكي',
    targetKind: 'product',
    preferredSlugs: ['sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'],
    productMatch: /\b(minir4m|tx ultimate|switch)\b/i,
    categorySlug: 'smart-switches',
    fallbackHref: '/products?category=smart-switches',
    fallbackTitleEn: 'Smart Switches',
    fallbackTitleAr: 'المفاتيح الذكية',
    benefitEn: 'Shuts off forgotten room lights automatically whenever you head out.',
    benefitAr: 'يطفي الإضاءة المنسية تلقائياً أول ما تخرج من البيت.',
    ctaLabelEn: 'View Switch',
    ctaLabelAr: 'عرض المفتاح',
  },
  {
    id: 'ac-left-phone',
    x: 54,
    y: 81,
    pinLabelEn: 'Energy Bundle & AI Plan',
    pinLabelAr: 'باقة توفير الطاقة',
    targetKind: 'bundle',
    bundleId: 'energy',
    preferredSlugs: ['sonoff-powr3-high-power-smart-switch'],
    fallbackHref: '/bundles#energy',
    fallbackTitleEn: 'Energy Saving Kit',
    fallbackTitleAr: 'باقة توفير الطاقة',
    benefitEn: 'Stops forgotten cooling and wasted loads — with free certified installation.',
    benefitAr: 'يمنع هدر التكييف والأحمال المنسية — شاملة التركيب المجاني.',
    ctaLabelEn: 'View Energy Kit',
    ctaLabelAr: 'عرض الباقة',
  },
];

const MOMENTS_PRIMARY_PORTRAIT: MomentCardDef[] = [
  {
    id: 'wake-up',
    icon: Sun,
    sceneSrc: SCENE_IMAGES.bedroom,
    sceneAltEn: 'Bedroom at 6am with morning sunlight waking you through sheer curtains, climate sensor, and wall switch',
    sceneAltAr: 'غرفة نوم الساعة ٦ صباحاً مع ضوء الشمس وحساس الحرارة ومفتاح الحائط',
    tagEn: 'Wake up to sunlight',
    tagAr: 'تصحى على نور الشمس',
    hookEn: '6am, sunlight wakes you, not the alarm',
    hookAr: '٦ الصبح، تصحى على نور الشمس مش المنبه',
    ctaLabelEn: 'See Curtain Devices',
    ctaLabelAr: 'شوف الستائر الذكية',
    to: '/products?category=curtains-blinds',
    accentTextClass: 'text-amber-300',
    hotspots: BEDROOM_SCENE_HOTSPOTS,
  },
  {
    id: 'kids-check',
    icon: Baby,
    sceneSrc: SCENE_IMAGES.kidsCheck,
    sceneAltEn: 'Checking the kids bedroom from the living room couch with indoor camera, wall sensor, and soft lamp',
    sceneAltAr: 'الاطمئنان على غرفة الأطفال من الكنبة مع كاميرا داخلية وحساس حائط وإضاءة دافئة',
    tagEn: 'Kids room check',
    tagAr: 'تطمّن على أوضة الأولاد',
    hookEn: 'A small sound from the room, and you can see everything',
    hookAr: 'صوت صغير من الأوضة… وانت شايف كل حاجة',
    ctaLabelEn: 'Kids Room Setup',
    ctaLabelAr: 'أجهزة أوضة الأطفال',
    to: '/products?room=kids-room',
    accentTextClass: 'text-sky-300',
    hotspots: KIDS_CHECK_HOTSPOTS,
  },
  {
    id: 'ac-left-on',
    icon: Snowflake,
    sceneSrc: SCENE_IMAGES.acLeft,
    sceneAltEn: 'Sunlit living room with split AC, curtains, wall switch, and smartphone control',
    sceneAltAr: 'غرفة معيشة مع تكييف وستائر ومفتاح ذكي وتحكم من الهاتف عن بُعد',
    tagEn: 'AC left on',
    tagAr: 'التكييف اتنسى شغّال',
    hookEn: 'Remembered the AC after leaving? Turn it off on the way',
    hookAr: 'خرجت وافتكرت التكييف؟ اطفيه وانت في الطريق',
    ctaLabelEn: 'Smart AC Controls',
    ctaLabelAr: 'أجهزة التحكم بالتكييف',
    to: '/products?category=climate-energy',
    accentTextClass: 'text-cyan-300',
    hotspots: AC_LEFT_HOTSPOTS,
  },
  {
    id: 'bill-shock',
    icon: Zap,
    sceneSrc: SCENE_IMAGES.kitchenEnergy,
    sceneAltEn: 'Kitchen and living AC, wall energy monitor, smart plug, and countertop appliances',
    sceneAltAr: 'تكييف وعداد مراقبة طاقة وفيشة ذكية وأجهزة المطبخ لتوفير الاستهلاك',
    tagEn: 'Bill shock',
    tagAr: 'مفاجأة الفاتورة',
    hookEn: 'Month-end feels lighter when the home watches its own energy',
    hookAr: 'آخر الشهر ييجي أخف لما البيت يبقى صاحي لاستهلاكه',
    ctaLabelEn: 'Energy Saving Kit',
    ctaLabelAr: 'باقة توفير الطاقة',
    to: '/bundles#energy',
    accentTextClass: 'text-teal-300',
    hotspots: KITCHEN_ENERGY_HOTSPOTS,
  },
];

const QUICK_STORY_LINKS = [
  {
    id: 'movie-tap',
    icon: Film,
    sceneSrc: SCENE_IMAGES.heroMovieNight,
    sceneAltEn: 'Warm dimmed Cairo living room during movie night',
    sceneAltAr: 'غرفة معيشة دافئة وقت سهرة الفيلم',
    tagEn: 'Movie night in one tap',
    tagAr: 'سهرة الفيلم بلمسة',
    hookEn: 'Now the night begins',
    hookAr: 'كده الليلة بدأت',
    ctaLabelEn: 'Explore Living Kit',
    ctaLabelAr: 'استكشف باقة المعيشة',
    to: '/bundles#2bed',
    accentTextClass: 'text-amber-300',
  },
  {
    id: 'check-door',
    icon: DoorClosed,
    sceneSrc: SCENE_IMAGES.heroAway,
    sceneAltEn: 'Smart front door lock and entrance camera checked from the couch',
    sceneAltAr: 'قفل ذكي وكاميرا مدخل مطمّنين من الموبايل',
    tagEn: 'Left home? Check the door',
    tagAr: 'نزلت ونسيت الباب؟',
    hookEn: 'The door is locked, and you can relax',
    hookAr: 'الباب مقفول… وانت مطمّن',
    ctaLabelEn: 'See Smart Locks',
    ctaLabelAr: 'شوف الأقفال الذكية',
    to: '/products?category=smart-locks',
    accentTextClass: 'text-emerald-300',
  },
];

export function MomentHooks() {
  const { isRTL } = useLanguage();
  const { products, bundles, bundlesSettled } = useHomeCatalog();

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

        {/* 4 Interactive 4:5 Portrait Moment Story Stages (10-bedroom, 08-kids-check, 12-ac-left, 09-kitchen-energy) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 items-start">
          {MOMENTS_PRIMARY_PORTRAIT.map((moment) => {
            const Icon = moment.icon;
            return (
              <article
                key={moment.id}
                data-testid={`moment-card-${moment.id}`}
                className="rounded-3xl border border-slate-700/75 bg-[#0A1322] overflow-hidden flex flex-col justify-between transition-colors hover:border-primary/55"
              >
                <InteractiveSceneStage
                  imageSrc={moment.sceneSrc}
                  imageAlt={isRTL ? moment.sceneAltAr : moment.sceneAltEn}
                  hotspots={moment.hotspots}
                  products={products}
                  bundles={bundles}
                  bundlesSettled={bundlesSettled}
                  showTapHint={false}
                  stageTestId={`moment-stage-${moment.id}`}
                  hotspotTestIdPrefix={`moment-hotspot-${moment.id}`}
                  cardTestId={`moment-hotspot-card-${moment.id}`}
                  className="rounded-none border-0 shadow-none"
                />

                <div className="p-4 sm:p-5 border-t border-slate-800/90 space-y-3">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                      <Icon className={cn('h-3.5 w-3.5 shrink-0', moment.accentTextClass)} aria-hidden="true" />
                      <span>{isRTL ? moment.tagAr : moment.tagEn}</span>
                    </span>

                    <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                      {isRTL ? moment.hookAr : moment.hookEn}
                    </h3>
                  </div>

                  <Link
                    to={moment.to}
                    className={cn(
                      'inline-flex items-center gap-1.5 min-h-[38px] text-xs sm:text-sm font-semibold hover:underline',
                      moment.accentTextClass,
                    )}
                  >
                    <span>{isRTL ? moment.ctaLabelAr : moment.ctaLabelEn}</span>
                    <ArrowRight className={cn('h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Companion Quick-Jump Moment Cards (Movie Night & Door Check) */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUICK_STORY_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to={item.to}
                data-testid={`moment-card-${item.id}`}
                className="group rounded-2xl border border-slate-700/75 bg-gradient-to-r from-[#0C1729] to-[#091220] p-3 sm:p-4 flex items-center justify-between gap-3.5 hover:border-primary/55 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-24 sm:w-32 shrink-0 overflow-hidden rounded-xl border border-slate-700/80">
                    <ScenePhoto
                      src={item.sceneSrc}
                      alt={isRTL ? item.sceneAltAr : item.sceneAltEn}
                      sizes="140px"
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                      <Icon className={cn('h-3.5 w-3.5 shrink-0', item.accentTextClass)} aria-hidden="true" />
                      <span className="truncate">{isRTL ? item.tagAr : item.tagEn}</span>
                    </span>
                    <h3 className="font-display text-sm sm:text-base font-bold text-white leading-snug line-clamp-2">
                      {isRTL ? item.hookAr : item.hookEn}
                    </h3>
                  </div>
                </div>

                <span
                  className={cn(
                    'hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold shrink-0',
                    item.accentTextClass,
                  )}
                >
                  <span>{isRTL ? item.ctaLabelAr : item.ctaLabelEn}</span>
                  <ArrowRight className={cn('h-3.5 w-3.5 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
