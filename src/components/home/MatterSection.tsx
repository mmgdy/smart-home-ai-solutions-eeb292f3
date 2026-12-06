import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Router,
  Smartphone,
  Network,
  ChevronDown,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Lightbulb,
  Pause,
  Play,
} from 'lucide-react';
import { COMMON_PROTOCOLS } from '@/lib/protocolIcon';
import WhatsappIcon from '@/components/icons/whatsapp-icon';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useLanguage } from '@/lib/i18n';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { MINI_DIM_SLUG, MINIR4M_SLUG } from '@/lib/sceneVisuals';
import { getProductImage } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import { cn } from '@/lib/utils';

type PlatformId =
  | 'apple-home'
  | 'google-home'
  | 'alexa'
  | 'smartthings'
  | 'home-assistant';

type ConnectionPathId = 'thread' | 'wifi' | 'bridge';

interface EcosystemPlatformDef {
  id: PlatformId;
  name: string;
  shortLabel: string;
  ringColor: string;
  lineColor: string;
  accentText: string;
  roleEn: string;
  roleAr: string;
  setupNoteEn: string;
  setupNoteAr: string;
}

const ECOSYSTEM_PLATFORMS: EcosystemPlatformDef[] = [
  {
    id: 'apple-home',
    name: 'Apple Home',
    shortLabel: 'Apple Home',
    ringColor: '#F59E0B',
    lineColor: '#FBBF24',
    accentText: 'text-amber-300',
    roleEn: 'iPhone, iPad & Siri ecosystem',
    roleAr: 'منظومة iPhone وiPad وSiri',
    setupNoteEn:
      'Pair compatible Matter devices in the Apple Home app; automations, remote control, and Thread devices require a supported Apple Home hub such as HomePod mini or Apple TV 4K.',
    setupNoteAr:
      'اربط أجهزة Matter المتوافقة داخل تطبيق Apple Home؛ ويتطلب التحكم عن بُعد والأتمتة وأجهزة Thread وجود هاب Apple مدعوم مثل HomePod mini أو Apple TV 4K.',
  },
  {
    id: 'google-home',
    name: 'Google Home',
    shortLabel: 'Google Home',
    ringColor: '#3B82F6',
    lineColor: '#38BDF8',
    accentText: 'text-sky-300',
    roleEn: 'Android & Google Nest ecosystem',
    roleAr: 'منظومة أندرويد وGoogle Nest',
    setupNoteEn:
      'Set up supported Matter devices in the Google Home app with a compatible Nest hub or speaker controller; Matter over Thread models need a Nest hub with Thread border router.',
    setupNoteAr:
      'أضف أجهزة Matter المدعومة في تطبيق Google Home مع متحكم Nest متوافق؛ وتحتاج أجهزة Matter عبر Thread إلى شاشة أو هاب Nest يدعم Thread Border Router.',
  },
  {
    id: 'alexa',
    name: 'Amazon Alexa',
    shortLabel: 'Alexa',
    ringColor: '#00CAFF',
    lineColor: '#22D3EE',
    accentText: 'text-cyan-300',
    roleEn: 'Amazon Echo voice & routines',
    roleAr: 'أوامر الصوت والروتين عبر Echo',
    setupNoteEn:
      'Add compatible Matter switches, plugs, and sensors in the Alexa app using a supported Echo controller; check each Echo generation for Thread or Wi-Fi Matter support.',
    setupNoteAr:
      'وصّل مفاتيح وفيش وحساسات Matter المتوافقة عبر تطبيق Alexa مع جهاز Echo مدعوم، مع التحقق من دعم جيل Echo لـ Thread أو Wi-Fi.',
  },
  {
    id: 'smartthings',
    name: 'SmartThings',
    shortLabel: 'SmartThings',
    ringColor: '#0D8BFF',
    lineColor: '#60A5FA',
    accentText: 'text-blue-300',
    roleEn: 'Samsung home & TV hub control',
    roleAr: 'منظومة Samsung SmartThings',
    setupNoteEn:
      'Control compatible Matter devices in Samsung SmartThings; local routines, remote access, and Thread devices require a compatible SmartThings Hub, Station, or supported Samsung TV.',
    setupNoteAr:
      'تحكّم في أجهزة Matter المتوافقة عبر تطبيق SmartThings؛ وتتطلب الأتمتة المحلية وأجهزة Thread والتحكم عن بُعد بوابة SmartThings متوافقة.',
  },
  {
    id: 'home-assistant',
    name: 'Home Assistant',
    shortLabel: 'Home Assistant',
    ringColor: '#18BCF2',
    lineColor: '#2DD4BF',
    accentText: 'text-teal-300',
    roleEn: 'Local-first open automation',
    roleAr: 'أتمتة محلية متقدمة ومفتوحة',
    setupNoteEn:
      'Commission compatible Matter devices locally on your home network with Home Assistant; Matter over Thread devices also require a configured Thread border router.',
    setupNoteAr:
      'اربط أجهزة Matter المتوافقة محلياً على شبكتك المنزلية عبر Home Assistant؛ وتحتاج أجهزة Thread كذلك إلى موجه حدود Thread مهيأ.',
  },
];

/** Standard 120°-symmetric Matter tri-radial converging arrows mark */
function MatterMarkSvg({ className = 'h-11 w-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      {[0, 120, 240].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 32 32)`}>
          <path
            d="M32 9.5V25.5"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M22.2 18.8L32 26.2L41.8 18.8"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </svg>
  );
}

/** Ecosystem icon marks rendered cleanly inside frosted squircle badges */
function PlatformMark({ id, className = 'h-8 w-8' }: { id: PlatformId; className?: string }) {
  switch (id) {
    case 'apple-home':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id="azka-apple-home-outer" x1="24" y1="7" x2="24" y2="41" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFB800" />
              <stop offset="100%" stopColor="#FF7A00" />
            </linearGradient>
            <linearGradient id="azka-apple-home-inner" x1="24" y1="20" x2="24" y2="41" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF6D6" />
              <stop offset="100%" stopColor="#FFD166" />
            </linearGradient>
          </defs>
          <rect x="31" y="10" width="4.5" height="9" rx="1.4" fill="#FF8C00" />
          <path
            d="M24 7.5L40.8 21.4C41.8 22.2 41.2 23.8 39.9 23.8H37.2V37.5C37.2 39.4 35.6 41 33.7 41H14.3C12.4 41 10.8 39.4 10.8 37.5V23.8H8.1C6.8 23.8 6.2 22.2 7.2 21.4L24 7.5Z"
            fill="url(#azka-apple-home-outer)"
          />
          <path
            d="M24 19.5L32.2 26.4V37.5C32.2 38.3 31.5 39 30.7 39H17.3C16.5 39 15.8 38.3 15.8 37.5V26.4L24 19.5Z"
            fill="url(#azka-apple-home-inner)"
          />
        </svg>
      );

    case 'google-home':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <defs>
            <clipPath id="azka-ghome-clip">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M22.2 8.4C23.2 7.5 24.8 7.5 25.8 8.4L38.8 20.1C39.6 20.8 40 21.8 40 22.9V37.2C40 39.3 38.3 41 36.2 41H11.8C9.7 41 8 39.3 8 37.2V22.9C8 21.8 8.4 20.8 9.2 20.1L22.2 8.4ZM24 17.6L15.5 25.3V33.6H32.5V25.3L24 17.6Z"
              />
            </clipPath>
          </defs>
          <g clipPath="url(#azka-ghome-clip)">
            <path d="M6 6H25V26H6V6Z" fill="#EA4335" />
            <path d="M24 6H43V42H24V6Z" fill="#4285F4" />
            <path d="M6 22H19V42H6V22Z" fill="#FBBC05" />
            <path d="M13 33H36V43H13V33Z" fill="#34A853" />
          </g>
        </svg>
      );

    case 'alexa':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M24 7C14.6 7 7 14.6 7 24C7 33.4 14.6 41 24 41C33.4 41 41 33.4 41 24C41 14.6 33.4 7 24 7ZM24 12.6C30.3 12.6 35.4 17.7 35.4 24C35.4 29.8 31.1 34.6 25.5 35.3V39.2C20.2 38.7 12.6 33.2 12.6 24C12.6 17.7 17.7 12.6 24 12.6Z"
            fill="#28C3F3"
          />
        </svg>
      );

    case 'smartthings':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <rect x="6" y="6" width="36" height="36" rx="12" fill="#0D8BFF" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const sx = 24 + 10.2 * Math.cos(rad);
            const sy = 24 + 10.2 * Math.sin(rad);
            return (
              <g key={deg}>
                <line
                  x1="24"
                  y1="24"
                  x2={sx}
                  y2={sy}
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                />
                <circle cx={sx} cy={sy} r="2.3" fill="#0D8BFF" stroke="#FFFFFF" strokeWidth="1.7" />
              </g>
            );
          })}
          <circle cx="24" cy="24" r="3.6" fill="#0D8BFF" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );

    case 'home-assistant':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M24 6.5L40.5 20.5V38.5C40.5 40.2 39.2 41.5 37.5 41.5H10.5C8.8 41.5 7.5 40.2 7.5 38.5V20.5L24 6.5Z"
            fill="#18BCF2"
          />
          <path
            d="M24 41.5V19M24 33L16.5 25.8M24 29.5L31.5 22.5"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="17.5" r="2.6" fill="#FFFFFF" />
          <circle cx="15.5" cy="24.8" r="2.6" fill="#FFFFFF" />
          <circle cx="32.5" cy="21.5" r="2.6" fill="#FFFFFF" />
        </svg>
      );
  }
}

interface PathNodeDef {
  labelEn: string;
  labelAr: string;
  kind: 'device' | 'thread' | 'wifi' | 'bridge' | 'network' | 'app';
}

interface ConnectionPathDef {
  id: ConnectionPathId;
  tabEn: string;
  tabAr: string;
  summaryEn: string;
  summaryAr: string;
  nodes: PathNodeDef[];
}

const CONNECTION_PATHS: ConnectionPathDef[] = [
  {
    id: 'thread',
    tabEn: 'Matter over Thread',
    tabAr: 'Matter عبر Thread',
    summaryEn:
      'Low-power mesh path for compatible battery sensors, locks, and Thread switches through a Thread border router.',
    summaryAr:
      'مسار شبكي منخفض الطاقة للحساسات والأقفال والمفاتيح المدعومة عبر موجه حدود Thread.',
    nodes: [
      { labelEn: 'Device', labelAr: 'الجهاز', kind: 'device' },
      { labelEn: 'Thread Border Router', labelAr: 'موجه حدود Thread', kind: 'thread' },
      { labelEn: 'Home Network', labelAr: 'شبكة المنزل', kind: 'network' },
      { labelEn: 'App / Controller', labelAr: 'التطبيق / المتحكم', kind: 'app' },
    ],
  },
  {
    id: 'wifi',
    tabEn: 'Matter over Wi-Fi',
    tabAr: 'Matter عبر Wi-Fi',
    summaryEn:
      'Direct home Wi-Fi path used by compatible wall modules and dimmers like SONOFF MINI-DIM and MINIR4M.',
    summaryAr:
      'اتصال عبر راوتر الواي فاي المنزلي لوحدات الإضاءة والديمر المتوافقة مثل SONOFF MINI-DIM وMINIR4M.',
    nodes: [
      { labelEn: 'Device', labelAr: 'الجهاز', kind: 'device' },
      { labelEn: 'Wi-Fi Router', labelAr: 'راوتر Wi-Fi', kind: 'wifi' },
      { labelEn: 'Controller / App', labelAr: 'المتحكم / التطبيق', kind: 'app' },
    ],
  },
  {
    id: 'bridge',
    tabEn: 'Bridge',
    tabAr: 'جسر Matter (Bridge)',
    summaryEn:
      'Brings supported Zigbee child devices into Matter ecosystems through a compatible Matter bridge hub.',
    summaryAr:
      'يربط أجهزة Zigbee المدعومة بمنصات Matter عبر هاب يعمل كجسر Matter متوافق.',
    nodes: [
      { labelEn: 'Supported Existing Device', labelAr: 'جهاز مدعوم حالي', kind: 'device' },
      { labelEn: 'Matter Bridge', labelAr: 'جسر Matter', kind: 'bridge' },
      { labelEn: 'Home Network', labelAr: 'شبكة المنزل', kind: 'network' },
      { labelEn: 'App / Controller', labelAr: 'التطبيق / المتحكم', kind: 'app' },
    ],
  },
];

const MATTER_FAQS = [
  {
    id: 'is-matter-an-app',
    qEn: 'Is Matter an app?',
    aEn: 'No — Matter is a connectivity standard, not a standalone app. You add and control compatible devices inside the app of your chosen platform, such as Apple Home, Google Home, Alexa, SmartThings, or Home Assistant.',
    qAr: 'هل Matter تطبيق منفصل؟',
    aAr: 'لا، Matter معيار اتصال موحّد وليس تطبيقاً مستقلاً؛ يتم الإعداد والتحكم من داخل تطبيق المنصة التي تختارها مثل Apple Home أو Google Home أو Alexa أو SmartThings أو Home Assistant.',
  },
  {
    id: 'does-matter-need-thread',
    qEn: 'Does every Matter device need Thread?',
    aEn: 'No. Matter over Thread devices require a Thread network/border router, whereas Matter over Wi-Fi devices connect over your home Wi-Fi alongside a compatible platform controller.',
    qAr: 'هل كل جهاز Matter يحتاج إلى Thread؟',
    aAr: 'لا. أجهزة Matter عبر Thread تحتاج إلى شبكة Thread وموجه حدود (Border Router)، بينما تتصل أجهزة Matter عبر Wi-Fi بشبكة الواي فاي المنزلية مع متحكم المنصة.',
  },
  {
    id: 'multi-admin',
    qEn: 'Can one device work in more than one app?',
    aEn: 'Sometimes — if the device and chosen platforms support Matter Multi-Admin, it can be shared across more than one app, though available controls and settings may differ.',
    qAr: 'هل يمكن لجهاز واحد العمل في أكثر من تطبيق؟',
    aAr: 'أحياناً، إذا كان الجهاز والمنصات يدعمان ميزة المشاركة المتعددة (Multi-Admin) في Matter، مع احتمال اختلاف بعض المزايا المتاحة بين تطبيق وآخر.',
  },
  {
    id: 'every-feature-everywhere',
    qEn: 'Will every feature work everywhere?',
    aEn: 'No. Device type, model, firmware, hub, and platform support decide which controls, energy readings, or advanced settings are available.',
    qAr: 'هل تعمل كل المزايا في جميع المنصات؟',
    aAr: 'لا. نوع الجهاز وموديله والهاب وتوافق المنصة هي ما يحدد المزايا والإعدادات المتاحة داخل كل تطبيق.',
  },
];

const FEATURED_MATTER_SLUGS = [
  {
    slug: MINI_DIM_SLUG,
    tagEn: 'Matter over Wi-Fi · Dimmer',
    tagAr: 'Matter عبر Wi-Fi · ديمر',
  },
  {
    slug: MINIR4M_SLUG,
    tagEn: 'Matter over Wi-Fi · On/Off Switch',
    tagAr: 'Matter عبر Wi-Fi · مفتاح تشغيل/إيقاف',
  },
  {
    slug: 'aqara-hub-m100-matter-hub-with-thread-and-zigbee',
    tagEn: 'Matter + Thread + Zigbee Bridge',
    tagAr: 'جسر Matter + Thread + Zigbee',
  },
];

/**
 * Interactive Cartesian elliptical Matter orbit:
 * - 5 frosted squircle platform cards revolve smoothly upright (`0deg`) around the central Matter squircle (`60s` period).
 * - SVG connection lines link every platform node to the Matter hub and glow on hover/selection.
 * - Hovering any node or toggling Pause freezes the orbit; respects `prefers-reduced-motion`.
 */
function MatterOrbitVisual({
  activePlatformId,
  onSelectPlatform,
  reducedMotion,
  isRTL,
}: {
  activePlatformId: PlatformId;
  onSelectPlatform: (id: PlatformId) => void;
  reducedMotion: boolean;
  isRTL: boolean;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lineRefs = useRef<Array<SVGLineElement | null>>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [isHoveringNode, setIsHoveringNode] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const angleRef = useRef(-Math.PI / 2);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let rafId = 0;
    let lastTime = performance.now();

    const applyPositions = (theta: number) => {
      const rect = stageEl.getBoundingClientRect();
      const w = rect.width || 420;
      const h = rect.height || 365;
      const rx = w * 0.37;
      const ry = h * 0.37;
      const count = ECOSYSTEM_PLATFORMS.length;

      for (let i = 0; i < count; i++) {
        const a = theta + (i * 2 * Math.PI) / count;
        const dx = rx * Math.cos(a);
        const dy = ry * Math.sin(a);
        const node = nodeRefs.current[i];
        if (node) {
          node.style.transform = `translate(-50%, -50%) translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
        }
        const line = lineRefs.current[i];
        if (line) {
          const pctX = 50 + (dx / w) * 100;
          const pctY = 50 + (dy / h) * 100;
          line.setAttribute('x2', pctX.toFixed(2));
          line.setAttribute('y2', pctY.toFixed(2));
        }
      }
    };

    applyPositions(angleRef.current);

    const resizeObs = new ResizeObserver(() => {
      applyPositions(angleRef.current);
    });
    resizeObs.observe(stageEl);

    if (reducedMotion || isPaused || isHoveringNode) {
      return () => {
        resizeObs.disconnect();
      };
    }

    const speedRadPerMs = (2 * Math.PI) / 60000; // 60s full clockwise revolution

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 64);
      lastTime = now;
      angleRef.current = (angleRef.current + dt * speedRadPerMs) % (2 * Math.PI);
      applyPositions(angleRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObs.disconnect();
    };
  }, [reducedMotion, isPaused, isHoveringNode]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      rx: Number((-ny * 1.8).toFixed(2)),
      ry: Number((nx * 2.2).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
    setIsHoveringNode(false);
  };

  return (
    <div className="space-y-2.5 min-w-0">
      {/* Desktop Elliptical Orbit Stage (md+) */}
      <div
        style={{ perspective: '1100px' }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="hidden md:block w-full"
      >
        <div
          ref={stageRef}
          dir="ltr"
          data-testid="matter-orbit-stage"
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                  transition: 'transform 220ms ease-out',
                }
          }
          className="relative mx-auto w-full max-w-[440px] aspect-[1.15] rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.22),rgba(13,27,48,0.92)_68%)] border border-slate-700/80 overflow-hidden select-none"
        >
          {/* Outer & Inner Luminous Elliptical Orbit Rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[13%] right-[13%] bottom-[13%] left-[13%] rounded-full border border-sky-200/35 shadow-[0_0_34px_rgba(125,211,252,0.14)]"
          />
          <div
            aria-hidden="true"
            style={{ transform: 'rotate(-18deg)' }}
            className="pointer-events-none absolute top-[24%] right-[23%] bottom-[24%] left-[23%] rounded-full border border-teal-200/20"
          />

          {/* Dynamic Connection Lines from Center Matter Card to Each Orbiting Platform */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full z-[4]"
          >
            {ECOSYSTEM_PLATFORMS.map((platform, idx) => {
              const isSelected = platform.id === activePlatformId;
              const initAngle = -Math.PI / 2 + (idx * 2 * Math.PI) / ECOSYSTEM_PLATFORMS.length;
              const initX = 50 + 37 * Math.cos(initAngle);
              const initY = 50 + 37 * Math.sin(initAngle);
              return (
                <line
                  key={platform.id}
                  ref={(el) => {
                    lineRefs.current[idx] = el;
                  }}
                  x1="50"
                  y1="50"
                  x2={initX.toFixed(2)}
                  y2={initY.toFixed(2)}
                  stroke={isSelected ? platform.lineColor : 'rgba(186, 230, 253, 0.4)'}
                  strokeWidth={isSelected ? '2.6' : '1.2'}
                  strokeDasharray={isSelected ? undefined : '3 3'}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </svg>

          {/* Central Frosted Matter Squircle Card (outer wrapper holds exact 50%/50% centering) */}
          <div
            style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}
            className="absolute z-10"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
              whileInView={reducedMotion ? undefined : { opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center justify-center gap-1 w-[112px] min-h-[118px] rounded-[28px] border border-white bg-gradient-to-br from-white via-[#F4FAFF] to-[#E6F4FF] text-[#0E1E32] shadow-[inset_0_2px_12px_#ffffff,0_18px_42px_rgba(7,15,28,0.58)] px-2 py-2.5 text-center"
            >
              <MatterMarkSvg className="h-11 w-11 text-[#132338]" />
              <strong className="font-display text-[20px] font-extrabold tracking-tight leading-none text-[#0F1E32]">
                Matter
              </strong>
              <span className="text-[11px] font-medium text-slate-600 leading-tight">
                {isRTL ? 'لغة مشتركة' : 'One standard'}
              </span>
            </motion.div>
          </div>

          {/* 5 Upright Orbiting Frosted Squircle Ecosystem Nodes */}
          {ECOSYSTEM_PLATFORMS.map((platform, idx) => {
            const isSelected = platform.id === activePlatformId;
            return (
              <button
                key={platform.id}
                ref={(el) => {
                  nodeRefs.current[idx] = el;
                }}
                type="button"
                data-testid={`matter-platform-node-${platform.id}`}
                aria-pressed={isSelected}
                onMouseEnter={() => {
                  setIsHoveringNode(true);
                  onSelectPlatform(platform.id);
                }}
                onMouseLeave={() => setIsHoveringNode(false)}
                onFocus={() => {
                  setIsHoveringNode(true);
                  onSelectPlatform(platform.id);
                }}
                onBlur={() => setIsHoveringNode(false)}
                onClick={() => onSelectPlatform(platform.id)}
                style={{
                  left: '50%',
                  top: '50%',
                  boxShadow: isSelected
                    ? `0 14px 32px rgba(8, 20, 38, 0.55), 0 0 0 2.5px ${platform.ringColor}`
                    : '0 12px 26px rgba(8, 20, 38, 0.42)',
                }}
                className={cn(
                  'absolute z-20 flex flex-col items-center justify-center gap-1.5 w-[86px] min-h-[82px] px-1.5 py-2 rounded-[21px] border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 cursor-pointer',
                  isSelected
                    ? 'bg-white border-white text-[#0E1E32]'
                    : 'bg-[#F3F8FE] hover:bg-white border-white/95 text-[#142436]',
                )}
              >
                <PlatformMark id={platform.id} className="h-8 w-8 shrink-0" />
                <span className="text-[11px] font-bold text-[#142436] text-center leading-[1.15]">
                  {platform.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Orbit Caption + Play/Pause Control */}
      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        className="hidden md:flex items-center justify-center gap-2.5 text-xs text-slate-300"
      >
        <span>
          {isRTL
            ? 'اختر منصتك المنزلية لمعرفة متطلبات التشغيل'
            : 'Choose your home platform'}
        </span>
        {!reducedMotion && (
          <button
            type="button"
            data-testid="matter-orbit-pause"
            aria-pressed={isPaused}
            aria-label={
              isPaused
                ? isRTL
                  ? 'تشغيل حركة الأيقونات'
                  : 'Resume icon orbit'
                : isRTL
                  ? 'إيقاف حركة الأيقونات مؤقتاً'
                  : 'Pause icon orbit'
            }
            onClick={() => setIsPaused((p) => !p)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-600/85 bg-[#0E1B30] text-slate-100 hover:border-teal-400/60 hover:text-teal-300 transition-colors"
          >
            {isPaused ? (
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Mobile Horizontal Selectable Row (< md) — all 5 icons visible in one row, zero drag required */}
      <div className="md:hidden space-y-2.5 min-w-0">
        <div
          dir={isRTL ? 'rtl' : 'ltr'}
          className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#08111F] px-3 py-2"
        >
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#132338] shadow-sm">
              <MatterMarkSvg className="h-5 w-5 text-[#132338]" />
            </span>
            <span
              dir="ltr"
              style={{ unicodeBidi: 'isolate' }}
              className="font-display text-sm font-extrabold text-white"
            >
              Matter
            </span>
          </div>
          <span className="text-[11px] text-slate-300 truncate">
            {isRTL ? 'اضغط على أي منصة بالأسفل' : 'Tap any platform below'}
          </span>
        </div>

        <div
          role="tablist"
          aria-label={isRTL ? 'منصات المنزل الذكي' : 'Smart home platforms'}
          data-testid="matter-mobile-platform-row"
          dir="ltr"
          className="grid grid-cols-5 gap-1.5 w-full"
        >
          {ECOSYSTEM_PLATFORMS.map((platform) => {
            const isSelected = platform.id === activePlatformId;
            return (
              <button
                key={platform.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`matter-mobile-platform-${platform.id}`}
                onClick={() => onSelectPlatform(platform.id)}
                style={{
                  boxShadow: isSelected
                    ? `0 8px 18px rgba(8, 20, 38, 0.45), 0 0 0 2px ${platform.ringColor}`
                    : undefined,
                }}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 min-h-[64px] px-1 py-1.5 rounded-2xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 min-w-0',
                  isSelected
                    ? 'bg-white border-white text-[#0E1E32]'
                    : 'bg-[#F3F8FE] border-white/85 text-[#142436]',
                )}
              >
                <PlatformMark id={platform.id} className="h-6 w-6 shrink-0" />
                <span className="text-[9.5px] font-bold text-[#142436] text-center leading-[1.1] line-clamp-2 w-full">
                  {platform.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MatterSection() {
  const { isRTL, formatPrice, t } = useLanguage();
  const { reducedMotion } = useMotionPreferences();
  const { get: getInfo } = useSiteInfo();
  const { products } = useHomeCatalog();

  const [selectedPlatformId, setSelectedPlatformId] = useState<PlatformId>('apple-home');
  const [selectedPathId, setSelectedPathId] = useState<ConnectionPathId>('wifi');

  const threadProtocolDef =
    COMMON_PROTOCOLS.find((p) => p.name === 'Thread') ?? COMMON_PROTOCOLS[3];
  const wifiProtocolDef =
    COMMON_PROTOCOLS.find((p) => p.name === 'WiFi') ?? COMMON_PROTOCOLS[0];
  const zigbeeProtocolDef =
    COMMON_PROTOCOLS.find((p) => p.name === 'Zigbee') ?? COMMON_PROTOCOLS[1];

  const ThreadMarkIcon = threadProtocolDef.icon;
  const WifiMarkIcon = wifiProtocolDef.icon;
  const ZigbeeMarkIcon = zigbeeProtocolDef.icon;

  const activePlatform =
    ECOSYSTEM_PLATFORMS.find((p) => p.id === selectedPlatformId) ?? ECOSYSTEM_PLATFORMS[0];
  const activePath =
    CONNECTION_PATHS.find((p) => p.id === selectedPathId) ?? CONNECTION_PATHS[1];

  const rawWa = (getInfo('contact', 'whatsapp', '201501896456') || '201501896456').replace(/\D/g, '');
  const waPhone = rawWa.startsWith('0') ? `2${rawWa}` : rawWa || '201501896456';
  const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    isRTL
      ? 'مرحباً أزكاسمارت، أريد التأكد من توافق أجهزة Matter مع تطبيقي والهاب قبل الطلب.'
      : 'Hi AzkaSmart, I want to verify Matter device & hub compatibility before ordering.',
  )}`;

  const liveMatterExamples = useMemo(() => {
    const inStock = products.filter((p) => p.is_published !== false && (p.stock ?? 0) > 0);
    const picked: Array<{ product: (typeof products)[number]; tagEn: string; tagAr: string }> = [];
    const seenIds = new Set<string>();

    for (const item of FEATURED_MATTER_SLUGS) {
      const found = inStock.find((p) => p.slug === item.slug);
      if (found && !seenIds.has(found.id)) {
        seenIds.add(found.id);
        picked.push({ product: found, tagEn: item.tagEn, tagAr: item.tagAr });
      }
    }

    if (picked.length < 3) {
      for (const p of inStock) {
        if (picked.length >= 3) break;
        if (seenIds.has(p.id)) continue;
        if (/\bmatter\b/i.test(`${p.protocol || ''} ${p.name || ''}`)) {
          seenIds.add(p.id);
          picked.push({
            product: p,
            tagEn: 'Compatible Matter Device',
            tagAr: 'جهاز متوافق مع Matter',
          });
        }
      }
    }

    return picked;
  }, [products]);

  const renderNodeIcon = (kind: PathNodeDef['kind']) => {
    switch (kind) {
      case 'device':
        return <Lightbulb className="h-4 w-4 text-teal-300" aria-hidden="true" />;
      case 'thread':
        return <ThreadMarkIcon className="h-4 w-4 text-indigo-300" aria-hidden="true" />;
      case 'wifi':
        return <WifiMarkIcon className="h-4 w-4 text-sky-300" aria-hidden="true" />;
      case 'bridge':
        return <ZigbeeMarkIcon className="h-4 w-4 text-amber-300" aria-hidden="true" />;
      case 'network':
        return <Network className="h-4 w-4 text-emerald-300" aria-hidden="true" />;
      case 'app':
        return <Smartphone className="h-4 w-4 text-cyan-300" aria-hidden="true" />;
    }
  };

  const compactCards = [
    {
      id: 'choose-app',
      icon: Smartphone,
      titleEn: 'Choose your app',
      titleAr: 'اختر تطبيقك المفضل',
      bodyEn:
        'Apple Home, Google Home, Alexa, SmartThings, or Home Assistant where supported by the device.',
      bodyAr:
        'استخدم Apple Home أو Google Home أو Alexa أو SmartThings أو Home Assistant حيثما يدعمها الجهاز.',
    },
    {
      id: 'control-close',
      icon: ShieldCheck,
      titleEn: 'Control stays close',
      titleAr: 'تحكم محلي قريب وسريع',
      bodyEn:
        'Matter supports local control on the home network; remote access and voice features depend on the platform and setup.',
      bodyAr:
        'يدعم Matter التحكم المحلي على شبكة المنزل، بينما يعتمد التحكم عن بُعد والصوت على المنصة وإعداداتك.',
    },
    {
      id: 'start-one-room',
      icon: Router,
      titleEn: 'Start with one room',
      titleAr: 'ابدأ بغرفة واحدة',
      bodyEn:
        'Begin with lighting or one scene, then add devices after checking protocol, hub, and platform support.',
      bodyAr:
        'ابدأ بالإضاءة أو مشهد واحد، ثم أضف الأجهزة بعد مراجعة البروتوكول والهاب وتوافق المنصة.',
    },
  ];

  return (
    <section
      id="matter"
      data-testid="matter-section"
      aria-labelledby="matter-section-heading"
      className="py-16 sm:py-20 bg-[#070E1A] text-slate-100 border-y border-slate-800/80 relative overflow-hidden"
    >
      {/* Subtle Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-80 w-[38rem] rounded-full bg-sky-500/10 blur-3xl"
      />

      <div className="container relative z-10 px-4 sm:px-6 md:px-12 max-w-[1440px] space-y-10">
        {/* Top Row: How Matter Works Copy + Upright Elliptical Matter Orbit Visual */}
        <div className="grid gap-8 lg:grid-cols-[1.02fr_0.98fr] items-center">
          {/* Scene-First Headline, Short Explanation & 3 Compact Cards */}
          <div className="space-y-5 min-w-0">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-300">
                <MatterMarkSvg className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                  Matter
                </span>
                <span>·</span>
                <span>{isRTL ? 'كيف يعمل داخل بيتك' : 'How Matter Works'}</span>
              </span>

              <h2
                id="matter-section-heading"
                data-testid="matter-headline"
                className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-snug"
              >
                {isRTL
                  ? 'لمسة واحدة عند الباب… والبيت فاهم.'
                  : 'One tap at the door. The home already understands.'}
              </h2>

              <p
                data-testid="matter-explanation"
                className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl"
              >
                {isRTL
                  ? 'Matter لغة مشتركة للأجهزة المتوافقة. يساعد الأجهزة المدعومة من علامات مختلفة على العمل داخل التطبيق الذي تستخدمه، مع اختلاف المزايا حسب المنتج والمنصة.'
                  : 'Matter is a shared language for compatible smart-home devices. It helps supported devices from different brands work in the app you already use, while the exact features depend on the product and platform.'}
              </p>
            </div>

            {/* 3 Compact Cards */}
            <div className="grid gap-3 sm:grid-cols-3">
              {compactCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.id}
                    data-testid={`matter-pillar-${card.id}`}
                    className="rounded-2xl border border-slate-700/75 bg-[#0C1728]/90 p-4 space-y-2"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-sm font-bold text-white leading-snug">
                      {isRTL ? card.titleAr : card.titleEn}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {isRTL ? card.bodyAr : card.bodyEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Elliptical Matter Orbit + Selected Platform Setup Card */}
          <div className="min-w-0 rounded-3xl border border-slate-700/80 bg-[#0B1526]/95 p-4 sm:p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] space-y-4">
            <MatterOrbitVisual
              activePlatformId={activePlatform.id}
              onSelectPlatform={setSelectedPlatformId}
              reducedMotion={reducedMotion}
              isRTL={isRTL}
            />

            {/* Selected Platform Setup Note Card */}
            <div
              data-testid="matter-platform-card"
              data-active-platform={activePlatform.id}
              dir={isRTL ? 'rtl' : 'ltr'}
              className="rounded-2xl border border-slate-700/80 bg-[#08111F] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white p-1 shadow-sm">
                    <PlatformMark id={activePlatform.id} className="h-5 w-5" />
                  </span>
                  <span
                    dir="ltr"
                    style={{ unicodeBidi: 'isolate' }}
                    className="font-display text-sm font-bold text-white"
                  >
                    {activePlatform.name}
                  </span>
                </div>
                <span className={cn('text-[11px] font-semibold', activePlatform.accentText)}>
                  {isRTL ? activePlatform.roleAr : activePlatform.roleEn}
                </span>
              </div>

              <p
                data-testid="matter-platform-setup-note"
                className="text-xs sm:text-sm text-slate-200 leading-relaxed"
              >
                {isRTL ? activePlatform.setupNoteAr : activePlatform.setupNoteEn}
              </p>

              <p className="text-[11px] text-slate-400">
                {isRTL
                  ? 'تختلف أجهزة Matter المتوافقة ودعم المنصات والمزايا حسب كل منتج.'
                  : 'Compatible Matter devices and platform support vary by product.'}
              </p>
            </div>
          </div>
        </div>

        {/* Selectable Connection Paths Visual: Thread / Wi-Fi / Bridge */}
        <div
          data-testid="matter-paths-panel"
          className="rounded-3xl border border-slate-700/80 bg-[#0B1526]/90 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="space-y-1">
              <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                {isRTL ? 'ثلاث طرق اتصال لأجهزة Matter' : 'Three Ways Compatible Matter Devices Connect'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                {isRTL ? activePath.summaryAr : activePath.summaryEn}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={isRTL ? 'اختر مسار اتصال Matter' : 'Select Matter connection path'}
              className="flex flex-wrap items-center gap-2"
            >
              {CONNECTION_PATHS.map((pathItem) => {
                const isSelected = pathItem.id === activePath.id;
                return (
                  <button
                    key={pathItem.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-testid={`matter-path-tab-${pathItem.id}`}
                    onClick={() => setSelectedPathId(pathItem.id)}
                    className={cn(
                      'inline-flex items-center min-h-[42px] px-3.5 sm:px-4 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400',
                      isSelected
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-[#070D16] border-transparent'
                        : 'bg-[#08111F] border-slate-700 text-slate-200 hover:border-teal-400/50',
                    )}
                  >
                    <span style={{ unicodeBidi: 'isolate' }}>
                      {isRTL ? pathItem.tabAr : pathItem.tabEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Connection Path Mini Diagram */}
          <div
            data-testid="matter-path-diagram"
            data-active-path={activePath.id}
            className="rounded-2xl border border-slate-800 bg-[#08111F] p-4 sm:p-5"
          >
            <ol className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-2">
              {activePath.nodes.map((node, index) => {
                const isLast = index === activePath.nodes.length - 1;
                return (
                  <li
                    key={`${activePath.id}-${node.labelEn}`}
                    className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-2 flex-1 min-w-0"
                  >
                    <div
                      data-testid="matter-path-node"
                      className="flex items-center gap-2.5 rounded-xl border border-slate-700/85 bg-[#0D192C] px-3.5 py-2.5 min-h-[48px] flex-1 min-w-0"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 border border-white/10">
                        {renderNodeIcon(node.kind)}
                      </span>
                      <span
                        style={{ unicodeBidi: 'isolate' }}
                        className="text-xs sm:text-sm font-semibold text-white leading-snug"
                      >
                        {isRTL ? node.labelAr : node.labelEn}
                      </span>
                    </div>

                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className="flex items-center justify-center sm:w-10 shrink-0 py-0.5 sm:py-0"
                      >
                        <div className="relative h-5 w-0.5 sm:h-0.5 sm:w-full bg-slate-700 overflow-hidden rounded-full">
                          {!reducedMotion && (
                            <motion.span
                              className="absolute block h-2 w-2 -left-[3px] sm:-top-[3px] sm:left-0 rounded-full bg-teal-300 shadow-[0_0_8px_#2DD4BF]"
                              animate={
                                isRTL
                                  ? { x: ['32px', '0px'] }
                                  : { x: ['0px', '32px'] }
                              }
                              transition={{
                                duration: 1.5,
                                repeat: Infinity,
                                ease: 'linear',
                                delay: index * 0.25,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            <p
              data-testid="matter-hub-note"
              className="mt-3.5 pt-3 border-t border-slate-800/90 text-xs text-slate-300"
            >
              {isRTL
                ? 'تحتاج إلى هاب أو موجه حدود Thread أو جسر فقط عندما يتطلب المنتج أو المنصة ذلك.'
                : 'A hub, border router, or bridge is needed only when the product/platform requires it.'}
            </p>
          </div>
        </div>

        {/* Live Azka Matter Product Examples (MINI-DIM, MINIR4M, Matter Hub) */}
        {liveMatterExamples.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-teal-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isRTL ? 'أمثلة حية من أجهزة Matter لدى أزكاسمارت' : 'Live Matter Devices at AzkaSmart'}</span>
              </div>
              <span className="text-xs text-slate-400">
                {isRTL ? 'أسعار وتوفر مباشر من الكتالوج' : 'Live catalog pricing & stock'}
              </span>
            </div>

            <div
              data-testid="matter-live-products"
              className="grid gap-3 md:grid-cols-3"
            >
              {liveMatterExamples.map(({ product, tagEn, tagAr }) => {
                const titleDir = getTextDirection(product.name);
                return (
                  <Link
                    key={product.id}
                    to={`/products/${product.slug}`}
                    data-testid={`matter-product-${product.slug}`}
                    className="group flex items-center gap-3.5 rounded-2xl border border-slate-700/80 bg-[#0B1526]/90 p-3.5 hover:border-teal-400/60 transition-colors"
                  >
                    <div className="h-16 w-16 shrink-0 rounded-xl overflow-hidden">
                      <SmartProductImage
                        src={getProductImage(product)}
                        alt={product.name}
                        variant="thumb"
                        sizes="64px"
                        className="h-full w-full rounded-xl"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          style={{ unicodeBidi: 'isolate' }}
                          className="text-[11px] font-semibold text-emerald-300"
                        >
                          {isRTL ? tagAr : tagEn}
                        </span>
                      </div>

                      <h4
                        dir={titleDir}
                        style={{ unicodeBidi: 'isolate' }}
                        className={cn(
                          'text-xs sm:text-sm font-bold text-white group-hover:text-teal-300 line-clamp-2 leading-snug transition-colors',
                          isRTL && titleDir === 'ltr' ? 'text-right' : 'text-start',
                        )}
                      >
                        {isolateBidiUnits(product.name)}
                      </h4>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          style={{ unicodeBidi: 'isolate' }}
                          className="text-xs sm:text-sm font-bold text-teal-300 tabular-nums"
                        >
                          {formatPrice(product.price)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-400">
                          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{t('inStock')}</span>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Grid: 4 Collapsed-by-Default Matter FAQs + Dual CTAs */}
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] items-start">
          {/* 4 Collapsed FAQ Accordions */}
          <div data-testid="matter-faq-list" className="grid gap-2.5 min-w-0">
            {MATTER_FAQS.map((faq) => (
              <details
                key={faq.id}
                data-testid={`matter-faq-${faq.id}`}
                className="group rounded-2xl border border-slate-700/80 bg-[#0B1526]/90 px-4 py-2.5 transition-colors open:border-teal-400/50"
              >
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 py-1 font-display text-xs sm:text-sm font-semibold text-white select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-lg">
                  <span style={{ unicodeBidi: 'isolate' }}>
                    {isRTL ? faq.qAr : faq.qEn}
                  </span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pt-2 pb-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800 mt-1.5">
                  {isRTL ? faq.aAr : faq.aEn}
                </p>
              </details>
            ))}
          </div>

          {/* Compact CTA Card */}
          <div className="min-w-0 rounded-3xl border border-teal-400/30 bg-gradient-to-br from-[#0D1B2E] to-[#08111F] p-5 sm:p-6 space-y-4">
            <div className="space-y-1.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                {isRTL
                  ? 'غير متأكد أي جهاز Matter يناسب تطبيقك أو الهاب لديك؟'
                  : 'Checking whether a Matter switch, dimmer, or hub fits your setup?'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {isRTL
                  ? 'تصفح أجهزة Matter المتوفرة حالياً أو تواصل مع فريق أزكاسمارت لمراجعة التوافق وسلك النيوترال قبل الطلب.'
                  : 'Browse in-stock Matter devices or message AzkaSmart on WhatsApp (01501896456) to verify platform, hub, and wiring fit before ordering.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-2.5">
              <Link
                to="/products?protocol=matter"
                data-testid="matter-shop-cta"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 text-[#070D16] text-xs sm:text-sm font-bold hover:from-emerald-300 hover:to-teal-300 transition-colors whitespace-nowrap"
              >
                <span style={{ unicodeBidi: 'isolate' }}>
                  {isRTL ? 'تسوّق أجهزة Matter' : 'Shop Matter devices'}
                </span>
                <ArrowNarrowRightIcon
                  size={16}
                  strokeWidth={2}
                  className={cn(isRTL && 'rotate-180')}
                />
              </Link>

              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="matter-whatsapp-cta"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-full border border-emerald-400/45 bg-emerald-500/12 text-emerald-200 text-xs sm:text-sm font-semibold hover:bg-emerald-500/20 hover:text-white transition-colors whitespace-nowrap"
              >
                <WhatsappIcon size={17} strokeWidth={2} />
                <span>{isRTL ? 'اسأل أزكاسمارت قبل الطلب' : 'Ask Azka before ordering'}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
