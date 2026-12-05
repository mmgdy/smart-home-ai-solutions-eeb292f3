import { useRef, useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ShoppingBag,
  Volume2,
  VolumeX,
  Sun,
  Film,
  ShieldCheck,
  Moon,
  Lightbulb,
  Blinds,
  Thermometer,
  Lock,
} from 'lucide-react';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import heroBg from '@/assets/hero-bg.jpg';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { ShimmerButton } from '@/components/magicui/ShimmerButton';

const HERO_VIDEO = '/hero.mp4';

type SceneId = 'morning' | 'movie' | 'away' | 'sleep';

interface HeroScene {
  id: SceneId;
  labelEn: string;
  labelAr: string;
  icon: typeof Sun;
  auraClass: string;
  dotClass: string;
  states: {
    lightsEn: string;
    lightsAr: string;
    curtainsEn: string;
    curtainsAr: string;
    acEn: string;
    acAr: string;
    securityEn: string;
    securityAr: string;
  };
}

const HERO_SCENES: HeroScene[] = [
  {
    id: 'morning',
    labelEn: 'Morning',
    labelAr: 'الصباح',
    icon: Sun,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.18),transparent_62%)]',
    dotClass: 'bg-amber-400',
    states: {
      lightsEn: 'Daylight 80%',
      lightsAr: 'إضاءة ٨٠٪',
      curtainsEn: 'Curtains Open',
      curtainsAr: 'الستائر مفتوحة',
      acEn: 'AC 24°C',
      acAr: 'تكييف ٢٤°م',
      securityEn: 'Disarmed',
      securityAr: 'مفتوح بأمان',
    },
  },
  {
    id: 'movie',
    labelEn: 'Movie Night',
    labelAr: 'سهرة فيلم',
    icon: Film,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.22),transparent_62%)]',
    dotClass: 'bg-violet-400',
    states: {
      lightsEn: 'Ambient 15%',
      lightsAr: 'خافت ١٥٪',
      curtainsEn: 'Blackout Closed',
      curtainsAr: 'بلاك أوت مغلق',
      acEn: 'AC 22°C',
      acAr: 'تكييف ٢٢°م',
      securityEn: 'Door Locked',
      securityAr: 'الباب مقفول',
    },
  },
  {
    id: 'away',
    labelEn: 'Away',
    labelAr: 'خارج المنزل',
    icon: ShieldCheck,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(32,197,137,0.2),transparent_62%)]',
    dotClass: 'bg-emerald-400',
    states: {
      lightsEn: 'All Off',
      lightsAr: 'الكل مطفأ',
      curtainsEn: 'Closed',
      curtainsAr: 'مغلقة',
      acEn: 'Eco Off',
      acAr: 'توفير طاقة',
      securityEn: 'Armed 24/7',
      securityAr: 'حماية مفعّلة',
    },
  },
  {
    id: 'sleep',
    labelEn: 'Sleep',
    labelAr: 'النوم',
    icon: Moon,
    auraClass: 'bg-[radial-gradient(ellipse_at_top,rgba(23,207,185,0.22),transparent_62%)]',
    dotClass: 'bg-teal-400',
    states: {
      lightsEn: 'Night Off',
      lightsAr: 'إطفاء ليلي',
      curtainsEn: 'Sealed 100%',
      curtainsAr: 'مغلقة ١٠٠٪',
      acEn: 'Sleep 25°C',
      acAr: 'نوم ٢٥°م',
      securityEn: 'Night Guard',
      securityAr: 'تأمين ليلي',
    },
  },
];

export function HeroSection() {
  const { isRTL } = useLanguage();
  const { get } = useSiteInfo();
  const { reducedMotion } = useMotionPreferences();
  const { iconRef: ctaArrowRef, triggerProps: ctaTrigger } = useAnimatedIconTrigger();

  const headline = get(
    'hero',
    isRTL ? 'headline_ar' : 'headline_en',
    isRTL ? 'تحكم في بيتك الذكي بلمسة' : 'Your Living Smart Home',
  );
  const ctaLabel = get(
    'hero',
    isRTL ? 'cta_ar' : 'cta_en',
    isRTL ? 'ابدأ بناء بيتك الذكي' : 'Start Building Your Smart Home',
  );
  const supportingLine = isRTL
    ? 'إضاءة، أقفال، ستائر وتكييف ذكي — مع تركيب احترافي معتمد في مصر.'
    : 'Smart lighting, locks, curtains & climate — installed across Egypt.';

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [activeSceneId, setActiveSceneId] = useState<SceneId>('morning');

  const activeScene = HERO_SCENES.find((s) => s.id === activeSceneId) ?? HERO_SCENES[0];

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

  const statusPills = [
    {
      icon: Lightbulb,
      label: isRTL ? 'الإضاءة' : 'Lights',
      value: isRTL ? activeScene.states.lightsAr : activeScene.states.lightsEn,
    },
    {
      icon: Blinds,
      label: isRTL ? 'الستائر' : 'Curtains',
      value: isRTL ? activeScene.states.curtainsAr : activeScene.states.curtainsEn,
    },
    {
      icon: Thermometer,
      label: isRTL ? 'المناخ' : 'AC',
      value: isRTL ? activeScene.states.acAr : activeScene.states.acEn,
    },
    {
      icon: Lock,
      label: isRTL ? 'الأمان' : 'Security',
      value: isRTL ? activeScene.states.securityAr : activeScene.states.securityEn,
    },
  ];

  return (
    <section
      data-testid="living-home-hero"
      className="relative min-h-[92svh] sm:min-h-[100svh] flex items-center overflow-hidden bg-[#070D16] text-slate-50"
    >
      {/* Background Media & Atmospheric Scene Glow */}
      <div className="absolute inset-0">
        <img
          src={heroBg}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 z-0 h-full w-full object-cover opacity-60"
        />
        {!reducedMotion && (
          <video
            ref={videoRef}
            className="absolute inset-0 z-[1] h-full w-full object-cover opacity-75"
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
        <div className="absolute inset-0 z-[2] bg-gradient-to-b from-[#070D16]/75 via-[#070D16]/55 to-[#070D16]/95" />
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 z-[2] transition-all duration-500',
            activeScene.auraClass,
          )}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(circle at 50% 35%, black 25%, transparent 78%)',
          }}
        />
      </div>

      <div className="container relative z-10 px-4 sm:px-6 md:px-10 pt-24 pb-16 sm:pt-28 sm:pb-20">
        <div className="max-w-4xl mx-auto text-center">
          {/* Active OS Scene Pill */}
          <div
            data-testid="hero-active-scene"
            className="azka-gradient-ring inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0D1726]/85 backdrop-blur-xl mb-5 shadow-[0_0_28px_-8px_rgba(45,212,191,0.4)]"
          >
            <span className={cn('h-2 w-2 rounded-full transition-colors', activeScene.dotClass)} aria-hidden="true" />
            <span className="text-xs sm:text-sm font-medium text-slate-100">
              {isRTL
                ? `المشهد النشط: ${activeScene.labelAr}`
                : `Scene Active: ${activeScene.labelEn}`}
            </span>
          </div>

          {/* Headline (immediate paint) */}
          <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.15] sm:leading-[1.1] mb-4">
            <span className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              {headline}
            </span>
          </h1>

          {/* One supporting line */}
          <p
            data-testid="hero-supporting-line"
            className="text-sm sm:text-base md:text-xl text-slate-200 max-w-2xl mx-auto mb-7 leading-relaxed font-normal text-balance"
          >
            {supportingLine}
          </p>

          {/* 1 Primary CTA + 1 Secondary CTA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 mb-8">
            <Link to="/bundles" className="w-full sm:w-auto" {...ctaTrigger}>
              <ShimmerButton className="w-full sm:w-auto min-h-[48px] h-12 sm:h-13">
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

            <Link to="/products" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto min-h-[48px] h-12 sm:h-13 px-6 text-sm font-semibold rounded-full border-slate-500/70 bg-[#0D1726]/80 backdrop-blur-xl hover:bg-slate-800/85 hover:border-teal-400/60 text-slate-100"
              >
                <ShoppingBag className="me-2 h-4 w-4 text-teal-400 shrink-0" />
                {isRTL ? 'تصفح الأجهزة الذكية' : 'Shop Smart Devices'}
              </Button>
            </Link>
          </div>

          {/* Interactive Scene Chips */}
          <div
            role="group"
            aria-label={isRTL ? 'مشاهد المنزل الذكي' : 'Smart home scenes'}
            className="flex flex-wrap items-center justify-center gap-2 mb-4"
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
                    'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold transition-all backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400',
                    isActive
                      ? 'bg-teal-400 text-[#070D16] border-teal-300 shadow-[0_0_24px_-6px_rgba(45,212,191,0.75)]'
                      : 'bg-[#0D1726]/80 text-slate-200 border-slate-700/80 hover:border-teal-400/50 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isRTL ? scene.labelAr : scene.labelEn}</span>
                </button>
              );
            })}
          </div>

          {/* Live Home State Bar */}
          <div
            data-testid="hero-scene-status-bar"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-2xl mx-auto"
          >
            {statusPills.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0D1726]/80 border border-slate-700/65 backdrop-blur-xl text-xs"
                >
                  <Icon className="h-3.5 w-3.5 text-teal-400 shrink-0" aria-hidden="true" />
                  <span className="text-slate-300">{item.label}:</span>
                  <span className="font-semibold text-white">{item.value}</span>
                </div>
              );
            })}
          </div>
        </div>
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
          className="absolute bottom-5 start-4 sm:start-6 z-20 flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-[#0D1726]/85 hover:bg-[#0D1726] border border-slate-700/75 hover:border-teal-400/60 text-slate-100 backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070D16]"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-teal-400" />}
        </button>
      )}
    </section>
  );
}
