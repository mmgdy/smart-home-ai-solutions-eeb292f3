import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Lightbulb,
  Thermometer,
  Router,
  Shield,
  Lock,
  Camera,
  Blinds,
  Home,
  SlidersHorizontal,
} from 'lucide-react';
import GearIcon from '@/components/icons/gear-icon';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { getBundleSceneMoment, offlineBundleLabel, type AdminBundle } from '@/lib/bundles';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { BorderBeam } from '@/components/vengeance/BorderBeam';
import { AnimatedButton } from '@/components/vengeance/AnimatedButton';
import { getProductImage } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { ScenePhoto } from '@/components/home/InteractiveSceneStage';
import { SCENE_IMAGES } from '@/lib/sceneVisuals';

export const PACKAGE_VISUALS: Record<
  string,
  {
    roomBadgeEn: string;
    roomBadgeAr: string;
    aura: string;
    sceneSrc: string;
    sceneAltEn: string;
    sceneAltAr: string;
  }
> = {
  studio: {
    roomBadgeEn: 'Studio · 1 Room',
    roomBadgeAr: 'استوديو · غرفة واحدة',
    aura: 'from-teal-500/20 via-cyan-500/8 to-[#0B1424]',
    sceneSrc: SCENE_IMAGES.bedroom,
    sceneAltEn: 'Sunlit bedroom and studio smart kit scene',
    sceneAltAr: 'مشهد باقة الاستوديو الذكية',
  },
  '2bed': {
    roomBadgeEn: '2-Bedroom Home',
    roomBadgeAr: 'شقة غرفتين',
    aura: 'from-cyan-500/20 via-blue-500/8 to-[#0B1424]',
    sceneSrc: SCENE_IMAGES.livingRoom,
    sceneAltEn: 'Cairo 2-bedroom apartment living room smart package scene',
    sceneAltAr: 'مشهد باقة شقة غرفتين في غرفة المعيشة',
  },
  '3bed': {
    roomBadgeEn: '3-Bedroom Home',
    roomBadgeAr: 'شقة ٣ غرف',
    aura: 'from-teal-400/22 via-violet-500/10 to-[#0B1424]',
    sceneSrc: SCENE_IMAGES.kidsRoom,
    sceneAltEn: '3-bedroom family smart apartment rooms scene',
    sceneAltAr: 'مشهد باقة شقة ٣ غرف المتكاملة للعائلة',
  },
  'villa-security': {
    roomBadgeEn: 'Villa Perimeter',
    roomBadgeAr: 'حماية محيط الفيلا',
    aura: 'from-emerald-500/20 via-teal-500/8 to-[#0B1424]',
    sceneSrc: SCENE_IMAGES.villaExterior,
    sceneAltEn: 'Modern Egyptian villa entrance security package scene',
    sceneAltAr: 'مشهد باقة أمان الفيلا عند المدخل الخارجي',
  },
  energy: {
    roomBadgeEn: 'Smart Energy Home',
    roomBadgeAr: 'منزل ذكي موفّر',
    aura: 'from-amber-500/18 via-teal-500/8 to-[#0B1424]',
    sceneSrc: SCENE_IMAGES.kitchenEnergy,
    sceneAltEn: 'Smart AC, power monitor, and energy-saving home package scene',
    sceneAltAr: 'مشهد باقة توفير الطاقة والتكييف للمنزل الذكي',
  },
  'villa-full': {
    roomBadgeEn: 'Full Villa Estate',
    roomBadgeAr: 'فيلا ذكية متكاملة',
    aura: 'from-violet-500/22 via-sky-500/10 to-[#0B1424]',
    sceneSrc: SCENE_IMAGES.heroAway,
    sceneAltEn: 'Whole-villa smart automation, locks, curtains, and cameras scene',
    sceneAltAr: 'مشهد باقة الفيلا الذكية الكاملة',
  },
};

export function getBundleDeviceChips(bundle: AdminBundle, isRTL: boolean) {
  const items = bundle.items ?? [];
  let switches = 0;
  let ac = 0;
  let hubs = 0;
  let sensors = 0;
  let locks = 0;
  let cameras = 0;
  let curtains = 0;

  for (const item of items) {
    const n = `${item.nameMatch} ${item.slug || ''}`.toLowerCase();
    const qty = Number(item.qty) || 1;
    if (/curtain|blind|shutter/.test(n)) curtains += qty;
    else if (/minir4|switch(?!man)|relay|pow/.test(n)) switches += qty;
    else if (/ir remote|thermostat/.test(n)) ac += qty;
    else if (/bridge|hub/.test(n)) hubs += qty;
    else if (/sensor|smoke|leak|switchman/.test(n)) sensors += qty;
    else if (/lock|panda/.test(n)) locks += qty;
    else if (/cam/.test(n)) cameras += qty;
  }

  const chips: Array<{ icon: typeof Lightbulb; label: string }> = [];
  if (switches > 0) chips.push({ icon: Lightbulb, label: isRTL ? `${switches} مفاتيح` : `${switches} Switches` });
  if (curtains > 0) chips.push({ icon: Blinds, label: isRTL ? `${curtains} ستارة` : `${curtains} Curtain` });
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
  const { products:storeProducts, bundleProducts, bundles, bundlesSettled } = useHomeCatalog();
  const products=bundleProducts.length?bundleProducts:storeProducts;
  const { iconRef: viewAllArrowRef, triggerProps: viewAllTrigger } = useAnimatedIconTrigger();

  const productLookup = useMemo(() => {
    const byId = new Map<string, (typeof products)[number]>();
    const bySlug = new Map<string, (typeof products)[number]>();
    for (const p of products) {
      if ((p.stock ?? 0) <= 0) continue;
      byId.set(p.id, p);
      if (p.slug) bySlug.set(p.slug, p);
    }
    return { byId, bySlug };
  }, [products]);

  return (
    <section
      data-testid="homepage-bundles-section"
      aria-labelledby="visual-bundles-heading"
      className="py-16 sm:py-20 bg-card/30 relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 sm:mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary font-semibold text-xs uppercase tracking-[0.14em] mb-2">
              {isRTL ? 'باقات جاهزة · تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام' : 'Ready Home Packages · Free installation in Cairo only — terms and conditions apply'}
            </span>
            <h2 id="visual-bundles-heading" className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-foreground leading-snug">
              {isRTL
                ? 'من أول ليلة في شقتك الجديدة… والبيت جاهز يشتغل كله مع بعض'
                : 'Your first evening in the apartment, and every room already works together'}
            </h2>
          </div>

          <Link to="/bundles" className="inline-flex items-center self-start sm:self-auto shrink-0" {...viewAllTrigger}>
            <AnimatedButton azkaVariant="glass" className="min-h-[44px] h-11 px-6 text-sm">
              <span>{isRTL ? 'استعراض وتخصيص الباقات' : 'Compare & Customize All 6'}</span>
              <ArrowNarrowRightIcon ref={viewAllArrowRef} size={16} strokeWidth={2} className={cn(isRTL && 'rotate-180')} />
            </AnimatedButton>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {bundles.map((bundle) => {
            const installSaving = Math.max(0, bundle.originalPrice - bundle.priceEgp);
            const visual = PACKAGE_VISUALS[bundle.id] ?? PACKAGE_VISUALS.studio;
            const deviceChips = getBundleDeviceChips(bundle, isRTL);
            const sceneMoment = getBundleSceneMoment(bundle.id, isRTL);
            const itemThumbs = (bundle.items ?? [])
              .map(
                (it) =>
                  (it.productId && productLookup.byId.get(it.productId)) ||
                  (it.slug && productLookup.bySlug.get(it.slug)) ||
                  null,
              )
              .filter(Boolean)
              .slice(0, 4);

            return (
              <article
                key={bundle.id}
                data-testid={`home-bundle-card-${bundle.id}`}
                className={cn(
                  'group relative overflow-hidden rounded-3xl azka-glass border flex flex-col justify-between transition-all hover:border-primary/55',
                  bundle.popular ? 'border-primary/55' : 'border-border/80',
                )}
              >
                {bundle.popular && !reducedMotion && (
                  <BorderBeam size={200} duration={12} borderWidth={1.5} colorFrom="#2DD4BF" colorTo="#8B5CF6" />
                )}

                {/* Unmodified Supplied Room/Home Photograph */}
                <Link to={`/bundles#${bundle.id}`} className="block overflow-hidden">
                  <ScenePhoto
                    src={visual.sceneSrc}
                    alt={isRTL ? visual.sceneAltAr : visual.sceneAltEn}
                    frameAspectClass="aspect-[16/10]"
                    sizes="(max-width: 768px) 94vw, (max-width: 1200px) 46vw, 31vw"
                    imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>

                {/* Visual Home Package Header — Scene Moment First */}
                <div
                  className={cn(
                    'relative p-4 sm:p-5 pb-4 bg-gradient-to-br border-y border-border/50 space-y-2.5',
                    visual.aura,
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#070D16]/75 border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100">
                        <Home className="h-3 w-3 text-teal-400 shrink-0" aria-hidden="true" />
                        <span>{isRTL ? visual.roomBadgeAr : visual.roomBadgeEn}</span>
                      </span>
                      {bundle.popular && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] text-[11px] font-bold">
                          {isRTL ? 'الأكثر طلباً' : 'Most Popular'}
                        </span>
                      )}
                    </div>

                    {itemThumbs.length > 0 && (
                      <div className="flex -space-x-2 rtl:space-x-reverse shrink-0">
                        {itemThumbs.map((prod, idx) => (
                          <div
                            key={`${bundle.id}-thumb-${idx}`}
                            className="h-9 w-9 rounded-xl overflow-hidden ring-2 ring-[#0A1322] shadow-sm"
                          >
                            <SmartProductImage
                              src={getProductImage(prod!)}
                              alt={prod!.name}
                              variant="thumb"
                              sizes="36px"
                              className="h-full w-full rounded-xl"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-0.5">
                    <h3
                      data-testid={`bundle-moment-${bundle.id}`}
                      className="font-display text-base sm:text-lg font-bold text-white leading-snug"
                    >
                      {sceneMoment}
                    </h3>
                    <p className="text-xs font-medium text-teal-200/90">
                      {isRTL ? bundle.nameAr : bundle.nameEn}
                    </p>
                  </div>
                </div>

                {/* Package Body: Compact Included Chips + Live Total + CTA */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {deviceChips.map((chip) => {
                      const Icon = chip.icon;
                      return (
                        <span
                          key={chip.label}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-background/65 border border-border/70 px-2.5 py-1 text-xs font-medium text-foreground/90"
                        >
                          <Icon className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                          <span>{chip.label}</span>
                        </span>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-border/60 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      {bundlesSettled && !bundle.liveTotalVerified ? (
                        <p className="text-sm text-slate-200">{offlineBundleLabel(bundle.id, isRTL, formatPrice)}</p>
                      ) : bundlesSettled ? (
                        <div className="space-y-1">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span
                              data-testid={`bundle-live-price-${bundle.id}`}
                              dir={isRTL ? 'rtl' : 'ltr'}
                              style={{ unicodeBidi: 'isolate' }}
                              className="font-display text-xl sm:text-2xl font-bold text-foreground tabular-nums"
                            >
                              {formatPrice(bundle.priceEgp)}
                            </span>
                            <span
                              dir={isRTL ? 'rtl' : 'ltr'}
                              style={{ unicodeBidi: 'isolate' }}
                              className="text-xs azka-old-price"
                            >
                              {formatPrice(bundle.originalPrice)}
                            </span>
                          </div>

                          {bundle.freeInstallation && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success/15 border border-success/30 px-2 py-0.5 text-[11px] font-semibold text-success">
                              <GearIcon size={11} strokeWidth={2} />
                              <span>
                                {installSaving > 0
                                  ? isRTL
                                    ? `تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام · وفّر ${formatPrice(installSaving)}`
                                    : `Free installation in Cairo only — terms and conditions apply · Save ${formatPrice(installSaving)}`
                                  : isRTL
                                    ? 'تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام'
                                    : 'Free installation in Cairo only — terms and conditions apply'}
                              </span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1.5" aria-label={isRTL ? 'جاري حساب السعر الفعلي' : 'Calculating live total'}>
                          <div className="h-7 w-28 rounded bg-muted animate-pulse" />
                          <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                        </div>
                      )}
                    </div>

                    <Link to={`/bundles#${bundle.id}`} className="shrink-0">
                      <Button
                        size="sm"
                        className="min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 border-0"
                      >
                        <SlidersHorizontal className="me-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{isRTL ? 'عرض الباقة' : 'View Kit'}</span>
                        <ArrowRight className={cn('ms-1 h-3.5 w-3.5 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
