import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Lightbulb,
  Thermometer,
  Router,
  Shield,
  Lock,
  Camera,
  Home,
  SlidersHorizontal,
} from 'lucide-react';
import GearIcon from '@/components/icons/gear-icon';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  defaultBundles,
  getBundleProductRefs,
  normalizeBundles,
  syncBundlesWithCatalog,
  type AdminBundle,
} from '@/lib/bundles';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/store';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { BorderBeam } from '@/components/vengeance/BorderBeam';
import { AnimatedButton } from '@/components/vengeance/AnimatedButton';

const ROOM_COUNT_LABELS: Record<string, { en: string; ar: string }> = {
  studio: { en: '1 Room · Studio', ar: 'غرفة واحدة · استوديو' },
  '2bed': { en: '2 Bedrooms', ar: 'غرفتين نوم' },
  '3bed': { en: '3 Bedrooms', ar: '٣ غرف نوم' },
  'villa-security': { en: 'Villa Perimeter', ar: 'تأمين الفيلا' },
  energy: { en: 'Whole Home AC', ar: 'إدارة الطاقة والتكييف' },
  'villa-full': { en: 'Full Villa', ar: 'فيلا كاملة' },
};

function getBundleDeviceChips(bundle: AdminBundle, isRTL: boolean) {
  const items = bundle.items ?? [];
  let switches = 0;
  let ac = 0;
  let hubs = 0;
  let sensors = 0;
  let locks = 0;
  let cameras = 0;

  for (const item of items) {
    const n = `${item.nameMatch} ${item.slug || ''}`.toLowerCase();
    const qty = Number(item.qty) || 1;
    if (/minir4|switch(?!man)|relay|pow/.test(n)) switches += qty;
    else if (/ir remote|thermostat/.test(n)) ac += qty;
    else if (/bridge|hub/.test(n)) hubs += qty;
    else if (/sensor|smoke|leak|switchman/.test(n)) sensors += qty;
    else if (/lock/.test(n)) locks += qty;
    else if (/cam/.test(n)) cameras += qty;
  }

  const chips: Array<{ icon: typeof Lightbulb; label: string }> = [];
  if (switches > 0) chips.push({ icon: Lightbulb, label: isRTL ? `${switches} مفاتيح` : `${switches} Switches` });
  if (ac > 0) chips.push({ icon: Thermometer, label: isRTL ? `${ac} تكييف` : `${ac} AC` });
  if (locks > 0) chips.push({ icon: Lock, label: isRTL ? `${locks} قفل` : `${locks} Lock` });
  if (cameras > 0) chips.push({ icon: Camera, label: isRTL ? `${cameras} كاميرا` : `${cameras} Cams` });
  if (hubs > 0) chips.push({ icon: Router, label: isRTL ? `${hubs} هاب` : `${hubs} Hub` });
  if (sensors > 0) chips.push({ icon: Shield, label: isRTL ? `${sensors} حساس` : `${sensors} Sensors` });

  return chips.slice(0, 5);
}

export function SmartBundles() {
  const { isRTL, formatPrice } = useLanguage();
  const { reducedMotion } = useMotionPreferences();
  const { iconRef: viewAllArrowRef, triggerProps: viewAllTrigger } = useAnimatedIconTrigger();
  const [displayBundles, setDisplayBundles] = useState(normalizeBundles(defaultBundles).slice(0, 4));
  const [bundlesSettled, setBundlesSettled] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [{ data: bundleRow }, { data: hiddenRow }] = await Promise.all([
          supabase
            .from('site_info')
            .select('value')
            .eq('section', 'bundles')
            .eq('key', 'list')
            .maybeSingle(),
          supabase
            .from('site_info')
            .select('value')
            .eq('section', 'products')
            .eq('key', 'hidden_ids')
            .maybeSingle(),
        ]);

        let baseBundles = normalizeBundles(defaultBundles);
        if (bundleRow?.value) {
          try {
            const parsed = JSON.parse(bundleRow.value);
            if (Array.isArray(parsed) && parsed.length) baseBundles = normalizeBundles(parsed);
          } catch {
            // Keep built-in bundles as fallback.
          }
        }

        let hiddenSet = new Set<string>();
        if (hiddenRow?.value) {
          try {
            const parsedHidden = JSON.parse(hiddenRow.value);
            if (Array.isArray(parsedHidden)) {
              hiddenSet = new Set(parsedHidden.map((id) => String(id)));
            }
          } catch {
            // Ignore malformed hidden_ids value.
          }
        }

        const refs = getBundleProductRefs(baseBundles);
        const cols = 'id, name, slug, price, original_price, image_url, brand, stock, featured, description, protocol, is_published';
        const [{ data: byIdData }, { data: bySlugData }] = await Promise.all([
          refs.ids.length
            ? supabase.from('products').select(cols).in('id', refs.ids)
            : Promise.resolve({ data: [] as any[] }),
          refs.slugs.length
            ? supabase.from('products').select(cols).in('slug', refs.slugs)
            : Promise.resolve({ data: [] as any[] }),
        ]);

        const byId = new Map<string, Product>();
        [...(byIdData ?? []), ...(bySlugData ?? [])].forEach((p: any) => {
          if (p?.id && !byId.has(p.id)) byId.set(p.id, p as Product);
        });

        const prodList = Array.from(byId.values());
        setDisplayBundles(syncBundlesWithCatalog(baseBundles, prodList, hiddenSet).slice(0, 4));
      } finally {
        setBundlesSettled(true);
      }
    })();
  }, []);

  return (
    <section
      data-testid="homepage-bundles-section"
      className="py-16 sm:py-20 bg-card/30 relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary font-semibold text-xs uppercase tracking-[0.14em] mb-2">
              {isRTL ? 'تركيب مجاني + أسعار الكتالوج المباشرة' : 'Free Certified Install · Live Totals'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
              {isRTL ? 'باقات المنزل الذكي الجاهزة' : 'Smart Home Bundles'}
            </h2>
          </div>

          <Link to="/bundles" className="inline-flex items-center self-start sm:self-auto" {...viewAllTrigger}>
            <AnimatedButton azkaVariant="glass" className="min-h-[44px] h-11 px-6 text-sm">
              <span>{isRTL ? 'عرض جميع الباقات' : 'View All Bundles'}</span>
              <ArrowNarrowRightIcon ref={viewAllArrowRef} size={16} strokeWidth={2} className={cn(isRTL && 'rotate-180')} />
            </AnimatedButton>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {displayBundles.map((bundle) => {
            const installSaving = Math.max(0, bundle.originalPrice - bundle.priceEgp);
            const roomLabel = ROOM_COUNT_LABELS[bundle.id];
            const deviceChips = getBundleDeviceChips(bundle, isRTL);

            return (
              <article
                key={bundle.id}
                className={cn(
                  'relative overflow-hidden rounded-2xl azka-glass border p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all hover:border-primary/50',
                  bundle.popular ? 'border-primary/45' : 'border-border/80',
                )}
              >
                {bundle.popular && !reducedMotion && (
                  <BorderBeam size={200} duration={12} borderWidth={1.5} colorFrom="#2DD4BF" colorTo="#8B5CF6" />
                )}

                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {roomLabel && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary/80 border border-border/70 px-2.5 py-0.5 text-[11px] font-semibold text-foreground/85">
                          <Home className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                          <span>{isRTL ? roomLabel.ar : roomLabel.en}</span>
                        </span>
                      )}
                      {bundle.popular && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] text-[11px] font-bold">
                          {isRTL ? 'الأكثر مبيعاً' : 'Popular'}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-bold text-foreground break-words">
                      {isRTL ? bundle.nameAr : bundle.nameEn}
                    </h3>
                  </div>

                  <div className={cn('shrink-0', isRTL ? 'text-right sm:text-left' : 'text-left sm:text-right')}>
                    {bundlesSettled ? (
                      <>
                        <div
                          dir={isRTL ? 'rtl' : 'ltr'}
                          style={{ unicodeBidi: 'isolate' }}
                          className="font-display text-2xl font-bold text-foreground tabular-nums"
                        >
                          {formatPrice(bundle.priceEgp)}
                        </div>
                        <div
                          dir={isRTL ? 'rtl' : 'ltr'}
                          style={{ unicodeBidi: 'isolate' }}
                          className="text-xs sm:text-sm azka-old-price"
                        >
                          {formatPrice(bundle.originalPrice)}
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1.5" aria-label={isRTL ? 'جاري حساب السعر الفعلي' : 'Calculating live total'}>
                        <div className="h-7 w-28 rounded bg-muted animate-pulse" />
                        <div className="h-4 w-20 rounded bg-muted animate-pulse ms-auto" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Device Icon Chips */}
                <div className="flex flex-wrap items-center gap-2">
                  {deviceChips.map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <span
                        key={chip.label}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-background/60 border border-border/65 px-2.5 py-1.5 text-xs font-medium text-foreground/90"
                      >
                        <Icon className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span>{chip.label}</span>
                      </span>
                    );
                  })}
                </div>

                {/* Savings Badges + Customize Action */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-border/60">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/15 border border-success/30 px-2.5 py-1 text-[11px] font-semibold text-success">
                      <GearIcon size={12} strokeWidth={2} />
                      <span>{isRTL ? 'تركيب مجاني' : 'Free Install'}</span>
                    </span>
                    {bundlesSettled && installSaving > 0 && (
                      <span
                        dir={isRTL ? 'rtl' : 'ltr'}
                        style={{ unicodeBidi: 'isolate' }}
                        className="inline-flex items-center rounded-full bg-primary/10 border border-primary/25 px-2.5 py-1 text-[11px] font-semibold text-primary"
                      >
                        {isRTL ? `وفّر ${formatPrice(installSaving)}` : `Save ${formatPrice(installSaving)}`}
                      </span>
                    )}
                  </div>

                  <Link to={`/bundles#${bundle.id}`} className="shrink-0">
                    <Button
                      size="sm"
                      className="min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 border-0"
                    >
                      <SlidersHorizontal className="me-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{isRTL ? 'تخصيص الباقة' : 'Customize'}</span>
                      <ArrowRight className={cn('ms-1 h-3.5 w-3.5 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
