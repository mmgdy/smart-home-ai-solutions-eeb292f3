import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Volume2,
  VolumeX,
  Sun,
  Film,
  ShieldCheck,
  Moon,
  Lightbulb,
  Blinds,
  Thermometer,
  Camera,
  Zap,
  ArrowRight,
  X,
  Package,
} from 'lucide-react';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import heroBg from '@/assets/hero-bg.jpg';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { ShimmerButton } from '@/components/magicui/ShimmerButton';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { getProductImage } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getProductSceneMoment } from '@/lib/productSummary';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';

const HERO_VIDEO = '/hero.mp4';

type SceneId = 'morning' | 'movie' | 'away' | 'sleep';
type HotspotId = 'lights' | 'curtains' | 'ac' | 'security' | 'energy';

interface HeroScene {
  id: SceneId;
  labelEn: string;
  labelAr: string;
  hookEn: string;
  hookAr: string;
  supportEn: string;
  supportAr: string;
  icon: typeof Sun;
  auraClass: string;
  stageTint: string;
  dotClass: string;
  curtainOpenPct: number;
  lampOpacity: number;
  screenGlowOpacity: number;
  states: Record<HotspotId, { en: string; ar: string }>;
}

const HERO_SCENES: HeroScene[] = [
  {
    id: 'morning',
    labelEn: 'Morning',
    labelAr: 'الصباح',
    hookEn: 'Sunlight wakes you, not the alarm',
    hookAr: 'نور الشمس يصحّيك، مش المنبه',
    supportEn: '7:05am. The curtains open slowly while the coffee is still brewing.',
    supportAr: '٧:٠٥ الصبح، الستائر تفتح على مهلها وريحة القهوة لسه بتتظبط.',
    icon: Sun,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.28),transparent_64%)]',
    stageTint: 'from-amber-400/30 via-sky-300/12 to-[#070D16]/85',
    dotClass: 'bg-amber-400',
    curtainOpenPct: 86,
    lampOpacity: 0.9,
    screenGlowOpacity: 0.08,
    states: {
      lights: { en: 'Warm Sunrise', ar: 'دفء الصباح' },
      curtains: { en: 'Gliding Open', ar: 'مفتوحة بهدوء' },
      ac: { en: '24°C Gentle', ar: '٢٤°م هادئ' },
      security: { en: 'Home & Calm', ar: 'البيت مطمّن' },
      energy: { en: 'Balanced Morning', ar: 'استهلاك هادئ' },
    },
  },
  {
    id: 'movie',
    labelEn: 'Movie Night',
    labelAr: 'سهرة فيلم',
    hookEn: 'Now the night begins',
    hookAr: 'كده الليلة بدأت',
    supportEn: '9:30pm on the sofa. Overhead glare melts away and the curtains close on the street.',
    supportAr: '٩:٣٠ بالليل على الكنبة، وهج السقف يختفي والستائر تقفل على دوشة الشارع.',
    icon: Film,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.32),transparent_64%)]',
    stageTint: 'from-violet-500/35 via-indigo-600/20 to-[#050911]/94',
    dotClass: 'bg-violet-400',
    curtainOpenPct: 6,
    lampOpacity: 0.22,
    screenGlowOpacity: 0.85,
    states: {
      lights: { en: 'Cinema Glow', ar: 'إضاءة سينما' },
      curtains: { en: 'Drawn Shut', ar: 'مقفولة بالكامل' },
      ac: { en: '22°C Cool', ar: '٢٢°م منعش' },
      security: { en: 'Latch Locked', ar: 'الباب مقفول' },
      energy: { en: 'Watching Live', ar: 'متابعة لحظية' },
    },
  },
  {
    id: 'away',
    labelEn: 'Away',
    labelAr: 'خارج المنزل',
    hookEn: 'The door is locked, and you can relax',
    hookAr: 'الباب مقفول… وانت مطمّن',
    supportEn: '8:45am, halfway down the road — forgotten ACs rest and the front door stands sealed.',
    supportAr: '٨:٤٥ الصبح وانت في الطريق، التكييف المنسي اتطفى وباب الشقة مقفول وراك.',
    icon: ShieldCheck,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(32,197,137,0.26),transparent_64%)]',
    stageTint: 'from-emerald-500/26 via-teal-600/12 to-[#060B14]/95',
    dotClass: 'bg-emerald-400',
    curtainOpenPct: 0,
    lampOpacity: 0.04,
    screenGlowOpacity: 0,
    states: {
      lights: { en: 'All Resting', ar: 'الكل مطفي' },
      curtains: { en: 'Heat Blocked', ar: 'حاجبة للشمس' },
      ac: { en: 'Paused Outside', ar: 'متوقف للتوفير' },
      security: { en: 'Guarding Door', ar: 'حراسة نشطة' },
      energy: { en: 'Quiet Standby', ar: 'بلا أي هدر' },
    },
  },
  {
    id: 'sleep',
    labelEn: 'Sleep',
    labelAr: 'النوم',
    hookEn: 'One word, and the house sleeps',
    hookAr: 'كلمة واحدة والبيت ينام',
    supportEn: '11:55pm, head on the pillow — hallway lights fade out and the room stays quietly cool.',
    supportAr: '١١:٥٥ بالليل وانت على المخدة، أنوار الطرقة تطفي والجو يفضل هادي لحد الصبح.',
    icon: Moon,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(23,207,185,0.24),transparent_64%)]',
    stageTint: 'from-teal-500/22 via-slate-900/72 to-[#040810]/96',
    dotClass: 'bg-teal-400',
    curtainOpenPct: 0,
    lampOpacity: 0.1,
    screenGlowOpacity: 0,
    states: {
      lights: { en: 'Soft Night Path', ar: 'خافت لليلي' },
      curtains: { en: 'Sealed for Rest', ar: 'مغلقة للنوم' },
      ac: { en: '25°C Whisper', ar: '٢٥°م هادئ' },
      security: { en: 'Night Sealed', ar: 'مؤمّن ليلاً' },
      energy: { en: 'Night Calm', ar: 'توفير ليلي' },
    },
  },
];

interface HotspotDef {
  id: HotspotId;
  x: number;
  y: number;
  icon: typeof Lightbulb;
  titleEn: string;
  titleAr: string;
  momentEn: string;
  momentAr: string;
  preferredSlugs: string[];
  matchRegex: RegExp;
  categorySlug: string;
  bundleId: string;
  bundleLabelEn: string;
  bundleLabelAr: string;
}

const HOTSPOTS: HotspotDef[] = [
  {
    id: 'lights',
    x: 20,
    y: 34,
    icon: Lightbulb,
    titleEn: 'Lights',
    titleAr: 'الإضاءة',
    momentEn: 'Midnight in bed — turn off the forgotten hallway light without getting up.',
    momentAr: 'نص الليل تحت البطانية، وتطفي نور الطرقة المنسي من غير ما تقوم.',
    preferredSlugs: [
      'sonoff-tx-ultimate-smart-touch-wall-switch-t5',
      'sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m',
    ],
    matchRegex: /\b(tx ultimate|minir4m|smart.*switch)\b/i,
    categorySlug: 'smart-switches',
    bundleId: 'studio',
    bundleLabelEn: 'Studio Kit',
    bundleLabelAr: 'باقة الاستوديو',
  },
  {
    id: 'curtains',
    x: 49,
    y: 28,
    icon: Blinds,
    titleEn: 'Curtains',
    titleAr: 'الستائر',
    momentEn: '7:00am — morning sun slips into the room five minutes before you wake.',
    momentAr: '٧:٠٠ الصبح — ضوء الشمس يدخل الأوضة على مهله قبل ما تصحى بخمس دقايق.',
    preferredSlugs: ['smart-curtain-3-meters-1305'],
    matchRegex: /\b(smart curtain|curtain motor|curtain switch|zemismart)\b/i,
    categorySlug: 'curtains-blinds',
    bundleId: 'villa-full',
    bundleLabelEn: 'Full Villa Kit',
    bundleLabelAr: 'باقة الفيلا الكاملة',
  },
  {
    id: 'ac',
    x: 76,
    y: 25,
    icon: Thermometer,
    titleEn: 'AC & Breeze',
    titleAr: 'التكييف',
    momentEn: 'Remembered the AC in traffic? Tap it off before you reach the bridge.',
    momentAr: 'افتكرت التكييف وانت في الزحمة؟ اطفيه بلمسة قبل ما تكمل طريقك.',
    preferredSlugs: [
      'wifi-ir-remote-control-2069',
      'sonoff-snzb-02d-zigbee-lcd-smart-temperature-humidity-sensor',
    ],
    matchRegex: /\b(wifi ir remote|thermostat|mcohome|snzb-02d)\b/i,
    categorySlug: 'climate-energy',
    bundleId: '2bed',
    bundleLabelEn: '2-Bedroom Kit',
    bundleLabelAr: 'باقة شقة غرفتين',
  },
  {
    id: 'security',
    x: 83,
    y: 63,
    icon: Camera,
    titleEn: 'Door & Camera',
    titleAr: 'الباب والكاميرا',
    momentEn: '11:40pm on the couch, and a quick glance confirms the front door is locked.',
    momentAr: '١١:٤٠ بالليل وانت على الكنبة، ونظرة سريعة تطمّنك إن الباب مقفول.',
    preferredSlugs: [
      'levana-k1i-black-fingerprint-smart-door-lock',
      'ezviz-c6-2k-pan-tilt-indoor-camera',
      'lezn-k80-black-2393',
    ],
    matchRegex: /\b(levana|lezn|ezviz|cam-pt2)\b/i,
    categorySlug: 'smart-locks',
    bundleId: 'villa-security',
    bundleLabelEn: 'Villa Security Kit',
    bundleLabelAr: 'باقة أمان الفيلا',
  },
  {
    id: 'energy',
    x: 29,
    y: 68,
    icon: Zap,
    titleEn: 'Energy',
    titleAr: 'الطاقة',
    momentEn: 'Month-end arrives calmer when forgotten appliances pause on their own.',
    momentAr: 'آخر الشهر ييجي أهدى لما البيت يوقف استهلاك الأجهزة المنسية لوحده.',
    preferredSlugs: [
      'sonoff-pow-elite-smart-power-meter-switch-powr320d',
      'sonoff-zigbee-human-presence-sensor-snzb-06p',
    ],
    matchRegex: /\b(pow elite|powr320d|power meter)\b/i,
    categorySlug: 'smart-plugs',
    bundleId: 'energy',
    bundleLabelEn: 'Energy Kit',
    bundleLabelAr: 'باقة توفير الطاقة',
  },
];

export function HeroSection() {
  const { isRTL, formatPrice } = useLanguage();
  const { reducedMotion } = useMotionPreferences();
  const { products, bundles, bundlesSettled } = useHomeCatalog();
  const { iconRef: ctaArrowRef, triggerProps: ctaTrigger } = useAnimatedIconTrigger();

  // Scene-first canonical hero copy (immune to legacy non-scene DB text overrides)
  const headline = isRTL ? 'البيت صاحي قبلك' : 'Your home wakes up before you';
  const ctaLabel = isRTL ? 'ابني خطتي' : 'Build my plan';

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [activeSceneId, setActiveSceneId] = useState<SceneId>('morning');
  const [activeHotspotId, setActiveHotspotId] = useState<HotspotId | null>(null);

  const activeScene = HERO_SCENES.find((s) => s.id === activeSceneId) ?? HERO_SCENES[0];
  const activeHotspot = HOTSPOTS.find((h) => h.id === activeHotspotId) ?? null;

  const hotspotProduct = useMemo(() => {
    if (!activeHotspot || products.length === 0) return null;
    const inStock = products.filter(
      (p) =>
        (p.stock ?? 0) > 0 &&
        !/\b(belt|bracket|cable|gigabit|unmanaged|door-bell)\b/i.test(`${p.name} ${p.slug}`),
    );
    for (const slug of activeHotspot.preferredSlugs) {
      const exact = inStock.find((p) => p.slug === slug) || products.find((p) => p.slug === slug);
      if (exact) return exact;
    }
    return (
      inStock.find((p) => activeHotspot.matchRegex.test(p.name)) ||
      inStock.find((p) => p.category?.slug === activeHotspot.categorySlug) ||
      inStock[0] ||
      products[0]
    );
  }, [activeHotspot, products]);

  const hotspotBundle = useMemo(() => {
    if (!activeHotspot) return null;
    return bundles.find((b) => b.id === activeHotspot.bundleId) ?? null;
  }, [activeHotspot, bundles]);

  useEffect(() => {
    if (reducedMotion) return;
    const video = videoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;

    const startPlayback = () => {
      video.play().catch(() => {});
    };

    if (video.readyState >= 2) {
      startPlayback();
      return;
    }

    video.addEventListener('loadeddata', startPlayback, { once: true });
    return () => {
      video.removeEventListener('loadeddata', startPlayback);
    };
  }, [reducedMotion]);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const video = videoRef.current;
    if (video) {
      video.muted = nextMuted;
      if (video.paused) {
        video.play().catch(() => {});
      }
    }
  }, [isMuted]);

  return (
    <section
      data-testid="living-home-hero"
      data-active-scene={activeScene.id}
      className="relative min-h-[90svh] flex flex-col justify-center overflow-hidden bg-[#070D16] text-slate-50 pt-20 pb-8 sm:pt-24 sm:pb-12"
    >
      {/* Background Video + Dynamic Scene Lighting Mood */}
      <div className="absolute inset-0">
        <img
          src={heroBg}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 z-0 h-full w-full object-cover opacity-55"
        />
        {!reducedMotion && (
          <video
            ref={videoRef}
            className="absolute inset-0 z-[1] h-full w-full object-cover opacity-65"
            autoPlay
            muted={isMuted}
            loop
            playsInline
            preload="metadata"
            poster={heroBg}
          >
            <source src={HERO_VIDEO} type="video/mp4" />
          </video>
        )}
        <div className="absolute inset-0 z-[2] bg-gradient-to-b from-[#070D16]/82 via-[#070D16]/56 to-[#070D16]" />
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 z-[2] transition-all duration-500',
            activeScene.auraClass,
          )}
        />
      </div>

      <div className="container relative z-10 px-4 sm:px-6 md:px-10 max-w-6xl">
        {/* First-Viewport Copy + Single Primary CTA + 4 Reachable Scene Chips */}
        <div className="max-w-3xl mx-auto text-center">
          <div
            data-testid="hero-active-scene"
            className="azka-gradient-ring inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0D1726]/88 backdrop-blur-xl mb-3 shadow-[0_0_24px_-8px_rgba(45,212,191,0.45)]"
          >
            <span className={cn('h-2 w-2 rounded-full transition-colors', activeScene.dotClass)} aria-hidden="true" />
            <span data-testid="hero-scene-hook" className="text-xs sm:text-[13px] font-semibold text-slate-100">
              {isRTL ? activeScene.hookAr : activeScene.hookEn}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.16] sm:leading-[1.1] mb-2.5">
            <span className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              {headline}
            </span>
          </h1>

          <p
            data-testid="hero-supporting-line"
            className="text-sm sm:text-base md:text-lg text-slate-200 max-w-2xl mx-auto mb-4 leading-relaxed text-balance"
          >
            {isRTL ? activeScene.supportAr : activeScene.supportEn}
          </p>

          <div className="flex justify-center mb-4">
            <Link to="/ai-consultant" className="w-full sm:w-auto max-w-xs sm:max-w-none" {...ctaTrigger}>
              <ShimmerButton className="w-full sm:w-auto min-h-[48px] h-12 px-7">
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

          {/* 4 Interactive Scene Chips — Compact & reachable without crowding on 360px mobile */}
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
                  <span>{isRTL ? scene.labelAr : scene.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Smart Egyptian Home Hotspot Stage */}
        <div
          data-testid="hero-hotspot-stage"
          className="relative mx-auto max-w-4xl rounded-3xl border border-slate-700/75 bg-[#0A1322]/80 backdrop-blur-md overflow-hidden shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]"
        >
          <div className="relative h-[220px] sm:h-[290px] md:h-[330px] w-full overflow-hidden">
            {/* Architectural Living Scene Canvas */}
            <img
              src={heroBg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-58"
            />
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-0 bg-gradient-to-b transition-all duration-500',
                activeScene.stageTint,
              )}
            />

            {/* Reactive Warm Ceiling Lamp Glow */}
            <div
              aria-hidden="true"
              style={{ opacity: activeScene.lampOpacity }}
              className="pointer-events-none absolute -top-4 left-[10%] h-44 w-56 rounded-full bg-amber-300/45 blur-3xl transition-opacity duration-500"
            />

            {/* Reactive Cinema Screen Ambient Aura */}
            <div
              aria-hidden="true"
              style={{ opacity: activeScene.screenGlowOpacity }}
              className="pointer-events-none absolute bottom-6 left-[18%] h-32 w-48 rounded-full bg-violet-400/35 blur-3xl transition-opacity duration-500"
            />

            {/* Animated Balcony Window & Motorized Curtain Panels */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 left-[34%] right-[32%] h-[68%] rounded-xl border border-white/15 overflow-hidden flex justify-between shadow-inner"
            >
              <div
                style={{ width: `${Math.max(8, (100 - activeScene.curtainOpenPct) / 2)}%` }}
                className="h-full bg-slate-900/80 border-e border-teal-300/25 transition-all duration-500"
              />
              <div
                style={{ width: `${Math.max(8, (100 - activeScene.curtainOpenPct) / 2)}%` }}
                className="h-full bg-slate-900/80 border-s border-teal-300/25 transition-all duration-500"
              />
            </div>

            {/* 5 Tappable Hotspots */}
            {HOTSPOTS.map((spot) => {
              const Icon = spot.icon;
              const isSelected = activeHotspotId === spot.id;
              const spotState = activeScene.states[spot.id];
              return (
                <button
                  key={spot.id}
                  type="button"
                  data-testid={`hero-hotspot-${spot.id}`}
                  aria-expanded={isSelected}
                  aria-label={`${isRTL ? spot.titleAr : spot.titleEn} — ${isRTL ? spotState.ar : spotState.en}`}
                  onClick={() => setActiveHotspotId(isSelected ? null : spot.id)}
                  style={{ left: `${spot.x}%`, top: `${spot.y}%`, transform: 'translate(-50%, -50%)' }}
                  className={cn(
                    'absolute z-20 inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400',
                    isSelected
                      ? 'bg-teal-400 text-[#070D16] border-white shadow-[0_0_24px_rgba(45,212,191,0.9)] scale-105'
                      : 'bg-[#070D16]/88 text-slate-100 border-teal-400/60 hover:border-teal-300 hover:bg-[#0D1726]',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                    {isRTL ? spot.titleAr : spot.titleEn}
                  </span>
                  <span className="hidden md:inline text-[11px] opacity-80 whitespace-nowrap">
                    · {isRTL ? spotState.ar : spotState.en}
                  </span>
                </button>
              );
            })}

            {/* Scene moment caption pill when no hotspot card is open */}
            {!activeHotspot && (
              <div className="pointer-events-none absolute bottom-3 inset-x-3 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#070D16]/88 border border-slate-700/80 px-3.5 py-1 text-[11px] sm:text-xs text-slate-100 backdrop-blur-md">
                  <span className={cn('h-2 w-2 rounded-full shrink-0', activeScene.dotClass)} aria-hidden="true" />
                  <span className="truncate">
                    {isRTL
                      ? 'اضغط على أي نقطة مضيئة في الغرفة لاكتشاف الجهاز الحقيقي'
                      : 'Tap any glowing spot in the room to see the live device behind the moment'}
                  </span>
                </span>
              </div>
            )}
          </div>

          {/* Docked Hotspot Discovery Card (opens on hotspot tap, never clips on 360px) */}
          {activeHotspot && (
            <div
              data-testid="hero-hotspot-card"
              dir={isRTL ? 'rtl' : 'ltr'}
              className="border-t border-teal-400/35 bg-[#0B1526]/95 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {hotspotProduct && (
                  <Link
                    to={`/products/${hotspotProduct.slug}`}
                    className="h-14 w-14 shrink-0 rounded-xl overflow-hidden"
                  >
                    <SmartProductImage
                      src={getProductImage(hotspotProduct)}
                      alt={hotspotProduct.name}
                      priority
                      variant="thumb"
                      sizes="56px"
                      className="h-full w-full rounded-xl"
                    />
                  </Link>
                )}

                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs font-medium text-teal-300 leading-snug">
                    {isRTL
                      ? activeHotspot.momentAr
                      : hotspotProduct
                        ? activeHotspot.momentEn || getProductSceneMoment(hotspotProduct, false)
                        : activeHotspot.momentEn}
                  </p>

                  {hotspotProduct ? (
                    <Link
                      to={`/products/${hotspotProduct.slug}`}
                      dir={getTextDirection(hotspotProduct.name)}
                      style={{ unicodeBidi: 'isolate' }}
                      className="block text-sm font-semibold text-white hover:text-teal-300 truncate"
                    >
                      {isolateBidiUnits(hotspotProduct.name)}
                    </Link>
                  ) : (
                    <span className="block text-sm font-semibold text-white">
                      {isRTL ? activeHotspot.titleAr : activeHotspot.titleEn}
                    </span>
                  )}

                  {hotspotProduct && (
                    <div
                      dir={isRTL ? 'rtl' : 'ltr'}
                      style={{ unicodeBidi: 'isolate' }}
                      className="text-xs font-bold text-slate-200 tabular-nums"
                    >
                      {formatPrice(hotspotProduct.price)}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {hotspotProduct && (
                  <Link
                    to={`/products/${hotspotProduct.slug}`}
                    data-testid="hero-hotspot-product-link"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full bg-teal-400 text-[#070D16] text-xs font-bold hover:bg-teal-300 transition-colors"
                  >
                    <span>{isRTL ? 'عرض الجهاز' : 'View Device'}</span>
                    <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} aria-hidden="true" />
                  </Link>
                )}

                <Link
                  to={`/bundles#${activeHotspot.bundleId}`}
                  data-testid="hero-hotspot-bundle-link"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full border border-slate-600 bg-slate-900/80 text-slate-100 text-xs font-semibold hover:border-teal-400/60 transition-colors"
                >
                  <Package className="h-3.5 w-3.5 text-teal-400 shrink-0" aria-hidden="true" />
                  <span>
                    {isRTL ? activeHotspot.bundleLabelAr : activeHotspot.bundleLabelEn}
                    {bundlesSettled && hotspotBundle ? ` · ${formatPrice(hotspotBundle.priceEgp)}` : ''}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => setActiveHotspotId(null)}
                  aria-label={isRTL ? 'إغلاق البطاقة' : 'Close card'}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-slate-300 hover:text-white hover:bg-slate-800/80"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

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

      {!reducedMotion && (
        <button
          type="button"
          onClick={toggleMute}
          aria-label={
            isMuted
              ? (isRTL ? 'تشغيل صوت الفيديو' : 'Unmute hero video')
              : (isRTL ? 'كتم صوت الفيديو' : 'Mute hero video')
          }
          title={
            isMuted
              ? (isRTL ? 'تشغيل صوت الفيديو' : 'Unmute hero video')
              : (isRTL ? 'كتم صوت الفيديو' : 'Mute hero video')
          }
          className="absolute bottom-3 start-4 sm:start-6 z-20 flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-[#0D1726]/85 hover:bg-[#0D1726] border border-slate-700/75 hover:border-teal-400/60 text-slate-100 backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070D16]"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-teal-400" />}
        </button>
      )}
    </section>
  );
}
