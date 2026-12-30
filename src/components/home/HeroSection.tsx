import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Sun, Film, ShieldCheck, Moon } from 'lucide-react';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { ShimmerButton } from '@/components/magicui/ShimmerButton';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { SearchBar } from '@/components/products/SearchBar';
import { InteractiveSceneStage } from '@/components/home/InteractiveSceneStage';
import {
  MINI_DIM_SLUG,
  MINIR4M_SLUG,
  SCENE_IMAGES,
  type SceneHotspotConfig,
} from '@/lib/sceneVisuals';

type SceneId = 'morning' | 'movie' | 'away' | 'sleep';

interface HeroSceneDef {
  id: SceneId;
  imageSrc: string;
  imageAltEn: string;
  imageAltAr: string;
  chipEn: string;
  chipAr: string;
  headlineEn: string;
  headlineAr: string;
  badgeEn: string;
  badgeAr: string;
  supportEn: string;
  supportAr: string;
  icon: typeof Sun;
  auraClass: string;
  dotClass: string;
  hotspots: SceneHotspotConfig[];
}

const HERO_SCENES: HeroSceneDef[] = [
  {
    id: 'morning',
    imageSrc: SCENE_IMAGES.heroMorning,
    imageAltEn: 'Egyptian smart living room at morning sunrise with wall switch, sheer curtains, and navy sofa',
    imageAltAr: 'غرفة معيشة مصرية ذكية وقت شروق الصباح مع مفتاح حائط وستائر وأريكة',
    chipEn: 'Morning',
    chipAr: 'الصباح',
    headlineEn: 'Your home wakes up before you',
    headlineAr: 'البيت صاحي قبلك',
    badgeEn: 'Sunlight wakes you, not the alarm',
    badgeAr: 'نور الشمس يصحّيك، مش المنبه',
    supportEn: '7:05am. The curtains open slowly while the coffee is still brewing.',
    supportAr: '٧:٠٥ الصبح، الستائر تفتح على مهلها وريحة القهوة لسه بتتظبط.',
    icon: Sun,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.26),transparent_65%)]',
    dotClass: 'bg-amber-400',
    hotspots: [
      {
        id: 'morning-ceiling-light',
        x: 69,
        y: 9,
        pinLabelEn: 'Morning Light Dimmer · MINI-DIM',
        pinLabelAr: 'ديمر إضاءة الصباح · MINI-DIM',
        targetKind: 'product',
        preferredSlugs: [MINI_DIM_SLUG],
        productMatch: /\b(mini-dim|dimmer)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Dimmer Switches',
        fallbackTitleAr: 'مفاتيح التعتيم الذكية',
        benefitEn: '7:05am — ceiling lighting eases up softly with your morning, never harsh glare.',
        benefitAr: '٧:٠٥ الصبح — إضاءة السقف تعلى تدريجياً بنعومة مع بداية يومك.',
        ctaLabelEn: 'View Dimmer',
        ctaLabelAr: 'عرض الديمر',
      },
      {
        id: 'morning-curtains',
        x: 78,
        y: 30,
        pinLabelEn: 'Smart Curtains',
        pinLabelAr: 'الستائر الذكية',
        targetKind: 'category',
        preferredSlugs: ['smart-curtain-3-meters-1305'],
        categorySlug: 'curtains-blinds',
        fallbackHref: '/products?category=curtains-blinds',
        fallbackTitleEn: 'Smart Curtains & Blinds',
        fallbackTitleAr: 'الستائر والشيش الذكي',
        benefitEn: 'Sheer drapes glide open five minutes before your alarm rings.',
        benefitAr: 'الستائر تفتح على مهلها قبل المنبه بخمس دقايق.',
        ctaLabelEn: 'Explore Curtains',
        ctaLabelAr: 'تصفح الستائر',
      },
      {
        id: 'morning-sofa-scene',
        x: 82,
        y: 68,
        pinLabelEn: 'Morning Living Setup',
        pinLabelAr: 'باقة غرفة المعيشة',
        targetKind: 'bundle',
        bundleId: 'studio',
        preferredSlugs: ['sonoff-zigbee-bridge-pro-zbbridge-p'],
        fallbackHref: '/bundles#studio',
        fallbackTitleEn: 'Studio & 2BR Smart Kits',
        fallbackTitleAr: 'باقات الاستوديو والشقة',
        benefitEn: 'One room that starts to feel alive — with free certified installation.',
        benefitAr: 'أوضة واحدة تبدأ تحس بيك — شاملة التركيب الاحترافي مجاناً.',
        ctaLabelEn: 'View Bundle',
        ctaLabelAr: 'عرض الباقة',
      },
    ],
  },
  {
    id: 'movie',
    imageSrc: SCENE_IMAGES.heroMovieNight,
    imageAltEn: 'Smart Egyptian living room in warm dimmed Movie Night mode with TV, curtains, ceiling ring light, and scene controller',
    imageAltAr: 'غرفة معيشة ذكية في وضع سهرة الفيلم مع إضاءة دافئة وستائر مغلقة وريموت مشاهد',
    chipEn: 'Movie Night',
    chipAr: 'سهرة فيلم',
    headlineEn: 'Now the night begins',
    headlineAr: 'كده الليلة بدأت',
    badgeEn: 'One tap, and the living room becomes a cinema',
    badgeAr: 'بضغطة واحدة، الصالة تبقى سينما',
    supportEn: '9:30pm on the sofa. Overhead glare softens and the curtains close on the street.',
    supportAr: '٩:٣٠ بالليل على الكنبة، وهج السقف يهدى والستائر تقفل على دوشة الشارع.',
    icon: Film,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.22),transparent_65%)]',
    dotClass: 'bg-amber-300',
    hotspots: [
      {
        id: 'movie-scene-controller',
        x: 86,
        y: 74,
        pinLabelEn: 'Scene Controller',
        pinLabelAr: 'متحكم المشاهد',
        targetKind: 'product',
        preferredSlugs: ['sonoff-switchman-r5-white-scene-controller-1114'],
        productMatch: /\b(switchman|r5|scene)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Scene Controllers & Switches',
        fallbackTitleAr: 'متحكمات المشاهد والمفاتيح',
        benefitEn: 'One tap beside the sofa dims lights, closes curtains, and starts cinema mode.',
        benefitAr: 'ضغطة واحدة جنبك على الكنبة تهدّي النور وتقفل الستائر.',
        ctaLabelEn: 'View Controller',
        ctaLabelAr: 'عرض المتحكم',
      },
      {
        id: 'movie-tv-ir',
        x: 48,
        y: 33,
        pinLabelEn: 'TV & AC Control',
        pinLabelAr: 'تحكم التلفزيون والتكييف',
        targetKind: 'product',
        preferredSlugs: ['wifi-ir-remote-control-2069'],
        productMatch: /\b(wifi ir remote|ir remote)\b/i,
        categorySlug: 'climate-energy',
        fallbackHref: '/products?category=climate-energy',
        fallbackTitleEn: 'Smart IR & Climate Control',
        fallbackTitleAr: 'تحكم التلفزيون والتكييف الذكي',
        benefitEn: 'Powers on the screen and sets a quiet 22°C breeze without hunting for remotes.',
        benefitAr: 'يشغّل التلفزيون ويظبط التكييف من غير ما تدور على الريموت.',
        ctaLabelEn: 'View IR Remote',
        ctaLabelAr: 'عرض الريموت الذكي',
      },
      {
        id: 'movie-curtains',
        x: 76,
        y: 30,
        pinLabelEn: 'Blackout Curtains',
        pinLabelAr: 'ستائر التعتيم الذكية',
        targetKind: 'category',
        preferredSlugs: ['smart-curtain-3-meters-1305'],
        categorySlug: 'curtains-blinds',
        fallbackHref: '/products?category=curtains-blinds',
        fallbackTitleEn: 'Smart Curtains & Blinds',
        fallbackTitleAr: 'الستائر والشيش الذكي',
        benefitEn: 'Seals street glare outside the moment the opening credits roll.',
        benefitAr: 'تقفل على إضاءة ودوشة الشارع أول ما الفيلم يبدأ.',
        ctaLabelEn: 'Explore Curtains',
        ctaLabelAr: 'تصفح الستائر',
      },
      {
        id: 'movie-ceiling-light',
        x: 74,
        y: 9,
        pinLabelEn: 'Ceiling Light Dimmer · MINI-DIM',
        pinLabelAr: 'ديمر إضاءة السقف · MINI-DIM',
        targetKind: 'product',
        preferredSlugs: [MINI_DIM_SLUG],
        productMatch: /\b(mini-dim|dimmer)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Dimmer Switches',
        fallbackTitleAr: 'مفاتيح التعتيم الذكية',
        benefitEn: 'Dims overhead ceiling lighting smoothly to a warm cinema glow.',
        benefitAr: 'يهدّي إضاءة السقف بسلاسة لدرجة سينمائية دافئة.',
        ctaLabelEn: 'View Dimmer',
        ctaLabelAr: 'عرض الديمر',
      },
    ],
  },
  {
    id: 'away',
    imageSrc: SCENE_IMAGES.heroAway,
    imageAltEn: 'Apartment entrance hallway with smart fingerprint lock, indoor security camera, door sensor, and smartphone on table',
    imageAltAr: 'مدخل شقة ذكية مع قفل باب ذكي وكاميرا مراقبة وحساس باب وهاتف على الطاولة',
    chipEn: 'Away',
    chipAr: 'خارج المنزل',
    headlineEn: 'The door is locked, and you can relax',
    headlineAr: 'الباب مقفول… وانت مطمّن',
    badgeEn: 'Forgot the door? Check your phone and relax',
    badgeAr: 'نسيت الباب؟ بص من موبايلك وارتاح',
    supportEn: '8:45am on the road — the front door stands sealed and clear on your phone.',
    supportAr: '٨:٤٥ الصبح وانت في الطريق، باب الشقة مقفول ومأمن قدّامك على الموبايل.',
    icon: ShieldCheck,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(32,197,137,0.24),transparent_65%)]',
    dotClass: 'bg-emerald-400',
    hotspots: [
      {
        id: 'away-door-lock',
        x: 72,
        y: 43,
        pinLabelEn: 'Smart Door Lock',
        pinLabelAr: 'قفل الباب الذكي',
        targetKind: 'category',
        preferredSlugs: ['levana-k1i-black-fingerprint-smart-door-lock', 'lezn-k80-black-2393'],
        categorySlug: 'smart-locks',
        fallbackHref: '/products?category=smart-locks',
        fallbackTitleEn: 'Smart Door Locks',
        fallbackTitleAr: 'الأقفال الذكية',
        benefitEn: '11:40pm or 20km away — know the front latch is locked without turning back.',
        benefitAr: 'سواء على الكنبة أو بره البيت — تطمّن إن القفل مأمن من غير ما ترجع.',
        ctaLabelEn: 'Explore Locks',
        ctaLabelAr: 'تصفح الأقفال',
      },
      {
        id: 'away-camera',
        x: 85,
        y: 10,
        pinLabelEn: 'Hallway Camera',
        pinLabelAr: 'كاميرا المدخل',
        targetKind: 'category',
        preferredSlugs: [
          'ezviz-c6-2k-pan-tilt-indoor-camera',
          'sonoff-cam-pan-tilt-2-smart-indoor-home-security-camera-cam-pt2',
        ],
        categorySlug: 'cameras',
        fallbackHref: '/products?category=cameras',
        fallbackTitleEn: 'Smart Security Cameras',
        fallbackTitleAr: 'كاميرات المراقبة الذكية',
        benefitEn: 'Check the entrance live in seconds whenever movement is detected.',
        benefitAr: 'شوف المدخل مباشر على موبايلك في ثانية مع أي حركة.',
        ctaLabelEn: 'Explore Cameras',
        ctaLabelAr: 'تصفح الكاميرات',
      },
      {
        id: 'away-wall-sensor',
        x: 70,
        y: 20,
        pinLabelEn: 'Door Frame Sensor',
        pinLabelAr: 'حساس إطار الباب',
        targetKind: 'product',
        preferredSlugs: [
          'zigbee-door-and-window-sensor-2030',
          'sonoff-zigbee-door-window-sensor-snzb-04p',
        ],
        productMatch: /\b(door.*window.*sensor|snzb-04)\b/i,
        categorySlug: 'smart-sensors',
        fallbackHref: '/products?category=smart-sensors',
        fallbackTitleEn: 'Door & Window Sensors',
        fallbackTitleAr: 'حساسات الأبواب والشبابيك',
        benefitEn: 'Sends an instant quiet alert the moment an entry opens while you are away.',
        benefitAr: 'تنبيه فوري على موبايلك لو اتفتح الباب وأنت خارج المنزل.',
        ctaLabelEn: 'View Sensor',
        ctaLabelAr: 'عرض الحساس',
      },
      {
        id: 'away-phone',
        x: 68,
        y: 82,
        pinLabelEn: 'Whole-Home Guard',
        pinLabelAr: 'حماية البيت من موبايلك',
        targetKind: 'bundle',
        bundleId: 'villa-security',
        preferredSlugs: ['lezn-k80-black-2393'],
        fallbackHref: '/bundles#villa-security',
        fallbackTitleEn: 'Villa Security Kit',
        fallbackTitleAr: 'باقة أمان الفيلا',
        benefitEn: 'The house stays guarded while you are out — lock, cameras, and sensors in one kit.',
        benefitAr: 'البيت مقفول عليك وانت برا — قفل وكاميرات وحساسات في باقة متكاملة.',
        ctaLabelEn: 'View Security Kit',
        ctaLabelAr: 'عرض باقة الأمان',
      },
    ],
  },
  {
    id: 'sleep',
    imageSrc: SCENE_IMAGES.heroSleep,
    imageAltEn: 'Quiet dimmed Egyptian home at night in Sleep mode with touch wall switch, soft floor lamp, and closed curtains',
    imageAltAr: 'منزل مصري هادئ ليلاً في وضع النوم مع مفتاح لمس وأباجورة خافتة وستائر مغلقة',
    chipEn: 'Sleep',
    chipAr: 'النوم',
    headlineEn: 'One word, and the house sleeps',
    headlineAr: 'كلمة واحدة والبيت ينام',
    badgeEn: '11:55pm — every room settles into quiet rest',
    badgeAr: '١١:٥٥ بالليل — كل أوضة تهدى وتنام في ثانية',
    supportEn: '11:55pm, head on the pillow — hallway lights fade out and the room stays quietly cool.',
    supportAr: '١١:٥٥ بالليل وانت على المخدة، أنوار الصالة والطرقة تهدى والبيت ينام لحد الصبح.',
    icon: Moon,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(23,207,185,0.22),transparent_65%)]',
    dotClass: 'bg-teal-400',
    hotspots: [
      {
        id: 'sleep-wall-switch',
        x: 49,
        y: 39,
        pinLabelEn: 'Hallway Switch (On/Off)',
        pinLabelAr: 'مفتاح الطرقة الذكي',
        targetKind: 'product',
        preferredSlugs: [MINIR4M_SLUG],
        productMatch: /\b(minir4m)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Switches',
        fallbackTitleAr: 'المفاتيح الذكية',
        benefitEn: 'Turns off forgotten hallway and reception lights without leaving your bed.',
        benefitAr: 'يطفي نور الصالة والطرقة المنسي من غير ما تقوم من سريرك.',
        ctaLabelEn: 'View Switch',
        ctaLabelAr: 'عرض المفتاح',
      },
      {
        id: 'sleep-curtains',
        x: 78,
        y: 30,
        pinLabelEn: 'Night Curtains',
        pinLabelAr: 'ستائر الليل',
        targetKind: 'category',
        preferredSlugs: ['smart-curtain-3-meters-1305'],
        categorySlug: 'curtains-blinds',
        fallbackHref: '/products?category=curtains-blinds',
        fallbackTitleEn: 'Smart Curtains & Blinds',
        fallbackTitleAr: 'الستائر والشيش الذكي',
        benefitEn: 'Closes silently at bedtime and wakes with gentle daylight in the morning.',
        benefitAr: 'تقفل بهدوء وقت النوم وتستعد لفتح شمس الصبح.',
        ctaLabelEn: 'Explore Curtains',
        ctaLabelAr: 'تصفح الستائر',
      },
      {
        id: 'sleep-lamp-scene',
        x: 67,
        y: 34,
        pinLabelEn: 'Sleep Lamp Dimmer · MINI-DIM',
        pinLabelAr: 'ديمر إضاءة النوم · MINI-DIM',
        targetKind: 'product',
        preferredSlugs: [MINI_DIM_SLUG],
        productMatch: /\b(mini-dim|dimmer)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Dimmer Switches',
        fallbackTitleAr: 'مفاتيح التعتيم الذكية',
        benefitEn: '11:55pm — dims the evening floor lamp into a quiet bedtime glow before sleep.',
        benefitAr: '١١:٥٥ بالليل — يهدّي إضاءة الأباجورة تدريجياً لراحة العين قبل النوم.',
        ctaLabelEn: 'View Dimmer',
        ctaLabelAr: 'عرض الديمر',
      },
    ],
  },
];

export function HeroSection() {
  const { isRTL } = useLanguage();
  const { products, bundles, bundlesSettled } = useHomeCatalog();
  const { iconRef: ctaArrowRef, triggerProps: ctaTrigger } = useAnimatedIconTrigger();

  const [activeSceneId, setActiveSceneId] = useState<SceneId>('morning');
  const activeScene = HERO_SCENES.find((s) => s.id === activeSceneId) ?? HERO_SCENES[0];
  const ctaLabel = isRTL ? 'ابني خطتي' : 'Build my plan';

  // Warm browser image cache for the other 3 hero scenes after mount so scene switching is instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      HERO_SCENES.slice(1).forEach((scene) => {
        const preloadImg = new Image();
        preloadImg.decoding = 'async';
        preloadImg.src = scene.imageSrc;
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <section
      data-testid="living-home-hero"
      data-active-scene={activeScene.id}
      className="relative z-20 overflow-visible bg-[#070D16] text-slate-50 pt-20 pb-8 sm:pt-24 sm:pb-12"
    >
      {/* Dynamic Scene Ambient Aura */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 transition-all duration-500',
          activeScene.auraClass,
        )}
      />

      <div className="container relative z-10 px-4 sm:px-6 md:px-10 max-w-6xl">
        {/* Scene-First Headline + Single Supporting Line + Primary CTA + 4 Scene Chips */}
        <div className="max-w-3xl mx-auto text-center">
          <div
            data-testid="hero-active-scene"
            className="azka-gradient-ring inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0D1726]/88 backdrop-blur-xl mb-2.5 shadow-[0_0_24px_-8px_rgba(45,212,191,0.45)]"
          >
            <span className={cn('h-2 w-2 rounded-full transition-colors', activeScene.dotClass)} aria-hidden="true" />
            <span data-testid="hero-scene-hook" className="text-xs sm:text-[13px] font-semibold text-slate-100">
              {isRTL ? activeScene.badgeAr : activeScene.badgeEn}
            </span>
          </div>

          <h1
            data-testid="hero-headline"
            className="font-display text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.18] sm:leading-[1.12] mb-2"
          >
            <span className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              {isRTL ? activeScene.headlineAr : activeScene.headlineEn}
            </span>
          </h1>

          <SearchBar hero className="mx-auto mb-3.5 mt-3 max-w-2xl text-start" />

          <p
            data-testid="hero-supporting-line"
            className="text-xs sm:text-base text-slate-200 max-w-2xl mx-auto mb-3.5 leading-relaxed text-balance"
          >
            {isRTL ? activeScene.supportAr : activeScene.supportEn}
          </p>

          <div className="flex justify-center mb-3.5">
            <Link to="/ai-consultant" className="w-full sm:w-auto max-w-xs sm:max-w-none" {...ctaTrigger}>
              <ShimmerButton className="w-full sm:w-auto min-h-[46px] h-11 sm:h-12 px-7">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{ctaLabel}</span>
                <ArrowNarrowRightIcon
                  ref={ctaArrowRef}
                  size={18}
                  strokeWidth={2}
                  className={cn(isRTL && 'rotate-180')}
                />
              </ShimmerButton>
            </Link>
          </div>

          {/* 4 Interactive Scene Chips — Morning / Movie Night / Away / Sleep */}
          <div
            role="group"
            aria-label={isRTL ? 'اختر مشهد المنزل' : 'Choose home scene'}
            className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2 max-w-md sm:max-w-none mx-auto mb-4"
          >
            {HERO_SCENES.map((scene) => {
              const Icon = scene.icon;
              const isActive = scene.id === activeSceneId;
              return (
                <button
                  key={scene.id}
                  type="button"
                  data-testid={`scene-chip-${scene.id}`}
                  aria-pressed={isActive}
                  onClick={() => setActiveSceneId(scene.id)}
                  className={cn(
                    'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 sm:px-4 rounded-full border text-xs sm:text-sm font-semibold transition-all backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400',
                    isActive
                      ? 'bg-teal-400 text-[#070D16] border-teal-300 shadow-[0_0_22px_-6px_rgba(45,212,191,0.8)]'
                      : 'bg-[#0D1726]/82 text-slate-200 border-slate-700/80 hover:border-teal-400/50 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isRTL ? scene.chipAr : scene.chipEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Full-Width 16:9 Supplied Scene Photograph + Exact Coordinate Hotspots */}
        <InteractiveSceneStage
          imageSrc={activeScene.imageSrc}
          imageAlt={isRTL ? activeScene.imageAltAr : activeScene.imageAltEn}
          hotspots={activeScene.hotspots}
          products={products}
          bundles={bundles}
          bundlesSettled={bundlesSettled}
          priority
          stageTestId="hero-hotspot-stage"
          hotspotTestIdPrefix="hero-hotspot"
          cardTestId="hero-hotspot-card"
          className="mx-auto max-w-5xl"
        />

        {/* Illustrative Simulation Disclaimer */}
        <p
          data-testid="hero-simulation-note"
          className="mt-2.5 text-center text-[11px] sm:text-xs text-slate-300/85 max-w-2xl mx-auto"
        >
          {isRTL
            ? 'المحاكاة التفاعلية توضيحية — تعتمد المزايا الفعلية على طراز الجهاز والمنصة وتأسيس المنزل.'
            : 'Interactive preview is illustrative — real features depend on selected product, platform, and home setup.'}
        </p>
      </div>
    </section>
  );
}
