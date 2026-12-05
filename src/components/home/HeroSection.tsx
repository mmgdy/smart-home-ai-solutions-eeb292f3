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
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { ShimmerButton } from '@/components/magicui/ShimmerButton';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { getProductImage, productPlaceholder } from '@/lib/productImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';

const HERO_VIDEO = '/hero.mp4';

type SceneId = 'morning' | 'movie' | 'away' | 'sleep';
type HotspotId = 'lights' | 'curtains' | 'ac' | 'security' | 'energy';

interface HeroScene {
  id: SceneId;
  labelEn: string;
  labelAr: string;
  copyEn: string;
  copyAr: string;
  icon: typeof Sun;
  auraClass: string;
  stageTint: string;
  dotClass: string;
  curtainOpenPct: number;
  lampOpacity: number;
  states: Record<HotspotId, { en: string; ar: string }>;
}

const HERO_SCENES: HeroScene[] = [
  {
    id: 'morning',
    labelEn: 'Morning',
    labelAr: 'الصباح',
    copyEn: 'Curtains glide open, warm lights rise, and AC eases into comfort.',
    copyAr: 'تفتح الستائر بهدوء، وتعلو الإضاءة الدافئة، ويعتدل التكييف تلقائياً.',
    icon: Sun,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.22),transparent_62%)]',
    stageTint: 'from-amber-400/25 via-sky-400/10 to-[#070D16]/85',
    dotClass: 'bg-amber-400',
    curtainOpenPct: 82,
    lampOpacity: 0.85,
    states: {
      lights: { en: 'Warm 80%', ar: 'دافئة ٨٠٪' },
      curtains: { en: 'Open 85%', ar: 'مفتوحة ٨٥٪' },
      ac: { en: '24°C Comfort', ar: '٢٤°م مريح' },
      security: { en: 'Home Mode', ar: 'وضع التواجد' },
      energy: { en: 'Solar / Eco', ar: 'استهلاك متوازن' },
    },
  },
  {
    id: 'movie',
    labelEn: 'Movie Night',
    labelAr: 'سهرة فيلم',
    copyEn: 'Lights dim to cinema glow, curtains close, and the front door locks.',
    copyAr: 'تخفت الإضاءة لأجواء السينما، وتُغلق الستائر، ويُؤمَّن باب المنزل بضغطة.',
    icon: Film,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.26),transparent_62%)]',
    stageTint: 'from-violet-500/30 via-indigo-500/15 to-[#070D16]/92',
    dotClass: 'bg-violet-400',
    curtainOpenPct: 8,
    lampOpacity: 0.25,
    states: {
      lights: { en: 'Cinema 15%', ar: 'سينما ١٥٪' },
      curtains: { en: 'Blackout Closed', ar: 'مغلقة بالكامل' },
      ac: { en: '22°C Cool', ar: 'تبريد ٢٢°م' },
      security: { en: 'Door Locked', ar: 'الباب مقفول' },
      energy: { en: 'AV Active', ar: 'قياس فوري' },
    },
  },
  {
    id: 'away',
    labelEn: 'Away',
    labelAr: 'خارج المنزل',
    copyEn: 'Lights and AC power down while smart locks, cameras, and sensors stand guard.',
    copyAr: 'تنطفئ الإضاءة والتكييف لتوفير الكهرباء وتعمل الأقفال والكاميرات لحماية بيتك.',
    icon: ShieldCheck,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(32,197,137,0.22),transparent_62%)]',
    stageTint: 'from-emerald-500/22 via-teal-500/10 to-[#070D16]/94',
    dotClass: 'bg-emerald-400',
    curtainOpenPct: 0,
    lampOpacity: 0.05,
    states: {
      lights: { en: 'All Off', ar: 'الكل مطفأ' },
      curtains: { en: 'Sun Shield', ar: 'مغلقة للحرارة' },
      ac: { en: 'Off · Saving', ar: 'مطفأ للتوفير' },
      security: { en: 'Armed 24/7', ar: 'حماية شاملة' },
      energy: { en: 'Standby 0.1kW', ar: 'أقل استهلاك' },
    },
  },
  {
    id: 'sleep',
    labelEn: 'Sleep',
    labelAr: 'النوم',
    copyEn: 'Room lights turn off gently, AC holds quiet sleep mode, and entry stays sealed.',
    copyAr: 'تنطفئ إضاءة الغرف بهدوء، ويعمل التكييف على وضع النوم، وتظل المداخل مؤمّنة.',
    icon: Moon,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(23,207,185,0.22),transparent_62%)]',
    stageTint: 'from-teal-500/20 via-slate-900/60 to-[#070D16]/95',
    dotClass: 'bg-teal-400',
    curtainOpenPct: 0,
    lampOpacity: 0.12,
    states: {
      lights: { en: 'Night 5%', ar: 'خافت ٥٪' },
      curtains: { en: 'Sealed 100%', ar: 'مغلقة ١٠٠٪' },
      ac: { en: '25°C Quiet', ar: '٢٥°م هادئ' },
      security: { en: 'Perimeter Armed', ar: 'تأمين ليلي' },
      energy: { en: 'Night Eco', ar: 'توفير ليلي' },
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
    x: 22,
    y: 34,
    icon: Lightbulb,
    titleEn: 'Smart Lighting',
    titleAr: 'الإضاءة الذكية',
    preferredSlugs: [
      'sonoff-tx-ultimate-smart-touch-wall-switch-t5',
      'sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m',
    ],
    matchRegex: /\b(tx ultimate|minir4m|smart.*switch)\b/i,
    categorySlug: 'smart-switches',
    bundleId: 'studio',
    bundleLabelEn: 'Studio Smart Kit',
    bundleLabelAr: 'باقة الاستوديو',
  },
  {
    id: 'curtains',
    x: 48,
    y: 28,
    icon: Blinds,
    titleEn: 'Smart Curtains',
    titleAr: 'الستائر الذكية',
    preferredSlugs: ['smart-curtain-3-meters-1305'],
    matchRegex: /\b(smart curtain|curtain motor|curtain switch|zemismart)\b/i,
    categorySlug: 'curtains-blinds',
    bundleId: 'villa-full',
    bundleLabelEn: 'Full Villa Kit',
    bundleLabelAr: 'باقة الفيلا الكاملة',
  },
  {
    id: 'ac',
    x: 74,
    y: 26,
    icon: Thermometer,
    titleEn: 'Smart AC & Climate',
    titleAr: 'التكييف والمناخ',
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
    x: 82,
    y: 62,
    icon: Camera,
    titleEn: 'Camera & Door Lock',
    titleAr: 'الكاميرا وقفل الباب',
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
    x: 30,
    y: 68,
    icon: Zap,
    titleEn: 'Energy Metering',
    titleAr: 'مراقبة وتوفير الطاقة',
    preferredSlugs: [
      'sonoff-pow-elite-smart-power-meter-switch-powr320d',
      'sonoff-zigbee-human-presence-sensor-snzb-06p',
    ],
    matchRegex: /\b(pow elite|powr320d|power meter)\b/i,
    categorySlug: 'smart-plugs',
    bundleId: 'energy',
    bundleLabelEn: 'Energy Saving Kit',
    bundleLabelAr: 'باقة توفير الطاقة',
  },
];

export function HeroSection() {
  const { isRTL, formatPrice } = useLanguage();
  const { get } = useSiteInfo();
  const { reducedMotion } = useMotionPreferences();
  const { products, bundles, bundlesSettled } = useHomeCatalog();
  const { iconRef: ctaArrowRef, triggerProps: ctaTrigger } = useAnimatedIconTrigger();

  const headline = get(
    'hero',
    isRTL ? 'headline_ar' : 'headline_en',
    isRTL ? 'بيت مصري ذكي يتفاعل مع كل لحظة' : 'Step Inside a Living Smart Home',
  );
  const ctaLabel = get(
    'hero',
    isRTL ? 'cta_ar' : 'cta_en',
    isRTL ? 'ابدأ بناء بيتك الذكي' : 'Start Building Your Smart Home',
  );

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
      className="relative min-h-[94svh] flex flex-col justify-center overflow-hidden bg-[#070D16] text-slate-50 pt-20 pb-10 sm:pt-24 sm:pb-14"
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
            className="absolute inset-0 z-[1] h-full w-full object-cover opacity-70"
            autoPlay
            muted={isMuted}
            loop
            playsInline
            preload="auto"
            poster={heroBg}
          >
            <source src={HERO_VIDEO} type="video/mp4" />
          </video>
        )}
        <div className="absolute inset-0 z-[2] bg-gradient-to-b from-[#070D16]/80 via-[#070D16]/58 to-[#070D16]" />
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 z-[2] transition-all duration-500',
            activeScene.auraClass,
          )}
        />
      </div>

      <div className="container relative z-10 px-4 sm:px-6 md:px-10 max-w-6xl">
        {/* First-Viewport Copy + Single Primary CTA + Scene Chips */}
        <div className="max-w-3xl mx-auto text-center">
          <div
            data-testid="hero-active-scene"
            className="azka-gradient-ring inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0D1726]/85 backdrop-blur-xl mb-3.5 shadow-[0_0_24px_-8px_rgba(45,212,191,0.45)]"
          >
            <span className={cn('h-2 w-2 rounded-full transition-colors', activeScene.dotClass)} aria-hidden="true" />
            <span className="text-xs font-medium text-slate-100">
              {isRTL
                ? `المشهد النشط: ${activeScene.labelAr}`
                : `Scene Active: ${activeScene.labelEn}`}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.15] sm:leading-[1.1] mb-3">
            <span className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              {headline}
            </span>
          </h1>

          <p
            data-testid="hero-supporting-line"
            className="text-sm sm:text-base md:text-lg text-slate-200 max-w-2xl mx-auto mb-5 leading-relaxed text-balance"
          >
            {isRTL ? activeScene.copyAr : activeScene.copyEn}
          </p>

          <div className="flex justify-center mb-5">
            <Link to="/bundles" className="w-full sm:w-auto max-w-xs sm:max-w-none" {...ctaTrigger}>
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

          {/* 4 Interactive Scene Chips */}
          <div
            role="group"
            aria-label={isRTL ? 'اختر مشهد المنزل' : 'Choose home scene'}
            className="flex flex-wrap items-center justify-center gap-2 mb-5"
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
                    'inline-flex items-center gap-1.5 min-h-[44px] px-3.5 sm:px-4 rounded-full border text-xs sm:text-sm font-semibold transition-all backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400',
                    isActive
                      ? 'bg-teal-400 text-[#070D16] border-teal-300 shadow-[0_0_22px_-6px_rgba(45,212,191,0.8)]'
                      : 'bg-[#0D1726]/80 text-slate-200 border-slate-700/80 hover:border-teal-400/50 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isRTL ? scene.labelAr : scene.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Smart Room Hotspot Stage */}
        <div
          data-testid="hero-hotspot-stage"
          className="relative mx-auto max-w-4xl rounded-3xl border border-slate-700/75 bg-[#0A1322]/75 backdrop-blur-md overflow-hidden shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]"
        >
          <div className="relative h-[230px] sm:h-[290px] md:h-[330px] w-full overflow-hidden">
            {/* Architectural Living Scene Canvas */}
            <img
              src={heroBg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-0 bg-gradient-to-b transition-all duration-500',
                activeScene.stageTint,
              )}
            />

            {/* Reactive Ceiling Warm Lamp Glow & Animated Curtain Slats */}
            <div
              aria-hidden="true"
              style={{ opacity: activeScene.lampOpacity }}
              className="pointer-events-none absolute top-0 left-[12%] h-40 w-48 rounded-full bg-amber-300/40 blur-3xl transition-opacity duration-500"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 left-[36%] right-[34%] h-[68%] rounded-xl border border-white/10 overflow-hidden flex justify-between"
            >
              <div
                style={{ width: `${Math.max(8, (100 - activeScene.curtainOpenPct) / 2)}%` }}
                className="h-full bg-slate-900/75 border-e border-teal-300/20 transition-all duration-500"
              />
              <div
                style={{ width: `${Math.max(8, (100 - activeScene.curtainOpenPct) / 2)}%` }}
                className="h-full bg-slate-900/75 border-s border-teal-300/20 transition-all duration-500"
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

            {/* Prompt pill when no hotspot is open */}
            {!activeHotspot && (
              <div className="pointer-events-none absolute bottom-3 inset-x-3 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#070D16]/85 border border-slate-700/80 px-3.5 py-1 text-[11px] sm:text-xs text-slate-200 backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-teal-400" aria-hidden="true" />
                  {isRTL
                    ? 'اضغط على أي نقطة مضيئة لاستكشاف الأجهزة الحقيقية'
                    : 'Tap any glowing point to inspect live AzkaSmart devices'}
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
                    className="h-14 w-14 shrink-0 rounded-xl azka-studio-surface p-1.5 flex items-center justify-center"
                  >
                    <img
                      src={getProductImage(hotspotProduct)}
                      alt={hotspotProduct.name}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = productPlaceholder;
                      }}
                      className="h-full w-full object-contain"
                    />
                  </Link>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-teal-300 font-semibold">
                    <span>{isRTL ? activeHotspot.titleAr : activeHotspot.titleEn}</span>
                    <span>·</span>
                    <span>
                      {isRTL
                        ? activeScene.states[activeHotspot.id].ar
                        : activeScene.states[activeHotspot.id].en}
                    </span>
                  </div>

                  {hotspotProduct ? (
                    <Link
                      to={`/products/${hotspotProduct.slug}`}
                      dir={getTextDirection(hotspotProduct.name)}
                      style={{ unicodeBidi: 'isolate' }}
                      className="block text-sm font-semibold text-white hover:text-teal-300 truncate mt-0.5"
                    >
                      {isolateBidiUnits(hotspotProduct.name)}
                    </Link>
                  ) : (
                    <span className="block text-sm font-semibold text-white mt-0.5">
                      {isRTL ? activeHotspot.titleAr : activeHotspot.titleEn}
                    </span>
                  )}

                  {hotspotProduct && (
                    <div
                      dir={isRTL ? 'rtl' : 'ltr'}
                      style={{ unicodeBidi: 'isolate' }}
                      className="text-xs font-bold text-teal-300 tabular-nums mt-0.5"
                    >
                      {formatPrice(hotspotProduct.price)}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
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
          className="mt-3 text-center text-[11px] sm:text-xs text-slate-300/85 max-w-2xl mx-auto"
        >
          {isRTL
            ? 'المحاكاة التفاعلية توضيحية — تعتمد المزايا الفعلية على طراز الجهاز والمنصة وتأسيس الكهرباء بالمنزل.'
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
          className="absolute bottom-4 start-4 sm:start-6 z-20 flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-[#0D1726]/85 hover:bg-[#0D1726] border border-slate-700/75 hover:border-teal-400/60 text-slate-100 backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070D16]"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-teal-400" />}
        </button>
      )}
    </section>
  );
}
