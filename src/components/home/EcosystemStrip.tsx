import { Link } from 'react-router-dom';
import { Radio, Wifi, Cpu, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';

const PROTOCOLS = [
  {
    name: 'Matter',
    icon: Cpu,
    href: '/products?q=Matter',
    noteEn: 'Cross-platform local standard',
    noteAr: 'معيار موحّد محلي وسريع',
  },
  {
    name: 'Zigbee',
    icon: Radio,
    href: '/products?q=Zigbee',
    noteEn: 'Low-power sensor & switch mesh',
    noteAr: 'شبكة مستقرة للحساسات والمفاتيح',
  },
  {
    name: 'Wi-Fi',
    icon: Wifi,
    href: '/products?q=Wi-Fi',
    noteEn: 'Direct router connection, no hub',
    noteAr: 'اتصال مباشر بالراوتر بدون هاب',
  },
];

const PLATFORMS = [
  'Apple Home',
  'Google Home',
  'Amazon Alexa',
  'SmartThings',
  'Home Assistant',
  'eWeLink',
];

export function EcosystemStrip() {
  const { isRTL } = useLanguage();

  return (
    <section
      data-testid="matter-ecosystem-strip"
      aria-labelledby="ecosystem-strip-heading"
      className="py-14 bg-card/25 border-t border-border/60"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold uppercase tracking-[0.14em] text-primary mb-2">
            {isRTL ? 'البروتوكولات والمنصات' : 'Protocols & Ecosystems'}
          </span>
          <h2 id="ecosystem-strip-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            {isRTL ? 'أجهزة متنوعة، لغة ذكية واحدة' : 'Different Devices, One Shared Language'}
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 max-w-4xl mx-auto mb-6">
          {PROTOCOLS.map((proto) => {
            const Icon = proto.icon;
            return (
              <Link
                key={proto.name}
                to={proto.href}
                className="flex items-center gap-3.5 min-h-[64px] p-4 rounded-2xl azka-glass border border-border/80 hover:border-primary/55 transition-colors"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 text-start">
                  <div dir="ltr" style={{ unicodeBidi: 'isolate' }} className="font-display text-sm sm:text-base font-bold text-foreground">
                    {proto.name}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {isRTL ? proto.noteAr : proto.noteEn}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          {PLATFORMS.map((platform) => (
            <span
              key={platform}
              dir="ltr"
              style={{ unicodeBidi: 'isolate' }}
              className="inline-flex items-center gap-1.5 rounded-full bg-card/80 border border-border/75 px-3.5 py-1.5 text-xs font-semibold text-foreground/90"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>{platform}</span>
            </span>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground max-w-2xl mx-auto">
          {isRTL
            ? 'يتوقف توافق كل منصة (مثل Apple Home أو Google Home أو Alexa) على بروتوكول الموديل والهاب المستخدم — راجع شارات التوافق داخل صفحة كل منتج.'
            : 'Platform support (Apple Home, Google Home, Alexa, SmartThings, Home Assistant) depends on each model’s protocol and hub — check verified badges on every product page.'}
        </p>
      </div>
    </section>
  );
}
