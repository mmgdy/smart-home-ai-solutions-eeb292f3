import { commerceBundles } from '@/lib/commerceBundles';
import { Helmet } from 'react-helmet-async';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Sparkles, Settings2, Loader2, AlertTriangle, Home, ChevronDown } from 'lucide-react';
import ShoppingCartIcon from '@/components/icons/shopping-cart-icon';
import GearIcon from '@/components/icons/gear-icon';
import { ShimmerButton } from '@/components/magicui/ShimmerButton';
import { StateCard } from '@/components/ui/state-card';
import { AnswerFirstSummary } from '@/components/aeo/AnswerFirstSummary';
import { FaqSection } from '@/components/aeo/FaqSection';
import { AZKA_ENTITY, buildBreadcrumbSchema, cleanSchema, SITE_URL } from '@/lib/aeo';
import { getBundlesPageAeo } from '@/lib/aeoContent';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n';
import { useCart } from '@/hooks/useCart';
import { useToast } from '@/hooks/use-toast';
import type { Product } from '@/types/store';
import { isProductHidden, parseHiddenIds } from '@/lib/productVisibility';
import {
  defaultBundles,
  getBundleCompositionBreakdown,
  getBundleProductRefs,
  getBundleSceneMoment,
  normalizeBundles,
  qualifyBundleDescription,
  offlineBundleLabel,
  syncBundlesWithCatalog,
  type ResolvedBundleEntry,
} from '@/lib/bundles';
import { PACKAGE_VISUALS, getBundleDeviceChips } from '@/components/home/SmartBundles';
import { ScenePhoto } from '@/components/home/InteractiveSceneStage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getProductImage } from '@/lib/productImage';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import { GlowBorderCard } from '@/components/vengeance/GlowBorderCard';
import { BorderBeam } from '@/components/vengeance/BorderBeam';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

const BundlesEcosystemStrip = lazy(() => import('@/components/bundles/BundlesEcosystemStrip'));

const Bundles = () => {
  const { isRTL, formatPrice } = useLanguage();
  const { reducedMotion } = useMotionPreferences();
  const navigate = useNavigate();
  const { addItem, clearCart, setActiveBundle: setCartBundle } = useCart();
  const { toast } = useToast();
  const [bundles, setBundles] = useState(normalizeBundles(defaultBundles));
  const [unavailable,setUnavailable]=useState(new Set<string>());
  const [bundlesSettled, setBundlesSettled] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [activeBundle, setActiveBundle] = useState<any>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [hiddenIdSet, setHiddenIdSet] = useState<Set<string>>(new Set());
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<Record<string, number>>({});
  const [unavailableItems, setUnavailableItems] = useState<ResolvedBundleEntry[]>([]);
  const [search, setSearch] = useState('');

  const loadCatalogProductsForBundles = async (
    targetBundles = bundles,
  ): Promise<{ products: Product[]; hiddenSet: Set<string> }> => {
    const refs = getBundleProductRefs(targetBundles);

    const results = await Promise.all([
      supabase
        .from('site_info')
        .select('value')
        .eq('section', 'products')
        .eq('key', 'hidden_ids')
        .maybeSingle(),
      refs.ids.length
        ? supabase.from('products').select('*').in('id', refs.ids)
        : Promise.resolve({ data: [] as any[] }),
      refs.slugs.length
        ? supabase.from('products').select('*').in('slug', refs.slugs)
        : Promise.resolve({ data: [] as any[] }),
      supabase
        .from('products')
        .select('*')
        .neq('is_published', false)
        .gt('stock', 0)
        .order('name')
        .range(0, 999),
    ]);

    for (const result of results) {
      if ('error' in result && result.error) throw result.error;
    }
    const [{ data: hiddenRow }, { data: byIdData }, { data: bySlugData }, { data: inStockData }] = results;
    if (hiddenRow?.value && !Array.isArray(JSON.parse(hiddenRow.value))) throw new Error('Invalid visibility data');
    const hiddenSet = new Set<string>(parseHiddenIds(hiddenRow?.value));

    const byId = new Map<string, Product>();
    [...(byIdData ?? []), ...(bySlugData ?? []), ...(inStockData ?? [])].forEach((p: any) => {
      if (!p?.id || isProductHidden(p, hiddenSet)) return;
      if (!byId.has(p.id)) {
        byId.set(p.id, p as Product);
      }
    });

    setHiddenIdSet(hiddenSet);
    const products = Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
    return { products, hiddenSet };
  };

  const ensureProductsLoaded = async (): Promise<{ products: Product[]; hiddenSet: Set<string> }> => {
    if (allProducts.length) return { products: allProducts, hiddenSet: hiddenIdSet };
    setProductsLoading(true);
    setProductsError(false);
    try {
      const res = await loadCatalogProductsForBundles(bundles);
      setAllProducts(res.products);
      return res;
    } catch {
      setProductsError(true);
      return { products: [], hiddenSet: hiddenIdSet };
    } finally {
      setProductsLoading(false);
    }
  };

  const openCustomize = async (bundle: any) => {
    setActiveBundle(bundle);
    setSearch('');
    setSelectedProducts({});
    setUnavailableItems([]);
    setCustomizeOpen(true);
    const { products, hiddenSet } = await ensureProductsLoaded();
    const breakdown = getBundleCompositionBreakdown(bundle, products, hiddenSet);
    setSelectedProducts(breakdown.availableSelection);
    setUnavailableItems(breakdown.unavailableEntries);
  };

  const addCustomizedToCart = () => {
    let added = 0;
    clearCart();
    Object.entries(selectedProducts).forEach(([id, qty]) => {
      if (qty <= 0) return;
      const p = allProducts.find((x) => x.id === id);
      if (p && !isProductHidden(p, hiddenIdSet) && (p.stock ?? 0) > 0) {
        addItem(p as any, qty);
        added += qty;
      }
    });
    if (added === 0) {
      toast({ title: isRTL ? 'لم يتم اختيار أي منتج متاح' : 'No available products selected', variant: 'destructive' });
      return;
    }
    const original=activeBundle?.items??[];
    const unchanged=original.length>0 && original.every((i:any)=>selectedProducts[i.productId]===i.qty)
      && original.reduce((sum:number,i:any)=>sum+i.qty,0)===added;
    if (activeBundle?.id && unchanged) {
      setCartBundle(activeBundle.id);
    }
    toast({
      title: isRTL ? 'تمت الإضافة للسلة' : 'Added to cart',
      description: isRTL ? `${added} منتج من ${activeBundle.nameAr}` : `${added} items from ${activeBundle.nameEn}`,
    });
    setCustomizeOpen(false);
    navigate('/cart');
  };

  const handleOrderBundle = async (bundle: ReturnType<typeof normalizeBundles>[number]) => {
    const { products, hiddenSet } = await ensureProductsLoaded();
    const breakdown = getBundleCompositionBreakdown(bundle, products, hiddenSet);
    const ids = Object.keys(breakdown.availableSelection);
    if (!ids.length || !breakdown.allResolved || breakdown.unavailableEntries.length>0) {
      toast({
        title: isRTL ? 'تعذّر إضافة الباقة' : "Couldn't auto-add bundle",
        description: isRTL ? 'افتح "تخصيص" لاختيار المنتجات المتاحة' : 'Open "Customize" to review available products',
        variant: 'destructive',
      });
      openCustomize(bundle);
      return;
    }
    clearCart();
    let total = 0;
    ids.forEach((id) => {
      const p = products.find((x) => x.id === id);
      const qty = breakdown.availableSelection[id];
      if (p && !isProductHidden(p, hiddenSet) && (p.stock ?? 0) > 0) {
        addItem(p as any, qty);
        total += qty;
      }
    });
    setCartBundle(bundle.id);
    const unavailableNote =
      breakdown.unavailableEntries.length > 0
        ? isRTL
          ? ` (تم استبعاد ${breakdown.unavailableEntries.length} مكون غير متوفر حالياً)`
          : ` (${breakdown.unavailableEntries.length} unavailable item(s) omitted)`
        : '';
    toast({
      title: isRTL ? 'تمت إضافة الباقة' : 'Bundle added to cart',
      description: (isRTL ? `${total} جهاز من ${bundle.nameAr}` : `${total} devices from ${bundle.nameEn}`) + unavailableNote,
    });
    navigate('/cart');
  };

  useEffect(() => {
    (async () => {
      try {
        const commerce=await commerceBundles().catch(()=>null);
        if(commerce){
          setAllProducts(commerce.products);
          setBundles(commerce.bundles);
          setUnavailable(new Set(commerce.bundles.filter(b=>!b.liveTotalVerified).map(b=>b.id)));
          return;
        }
        const { data: infoData, error: infoError } = await supabase
          .from('site_info')
          .select('value')
          .eq('section', 'bundles')
          .eq('key', 'list')
          .maybeSingle();

        if (infoError) throw infoError;
        let baseBundles = normalizeBundles(defaultBundles);
        if (infoData?.value) {
          try {
            const parsed = JSON.parse(infoData.value);
            if (Array.isArray(parsed) && parsed.length) {
              baseBundles = normalizeBundles(parsed);
            }
          } catch {
            throw new Error('Bundle settings unavailable');
          }
        }

        const { products: prodList, hiddenSet } = await loadCatalogProductsForBundles(baseBundles);
        if (prodList.length) {
          setAllProducts(prodList);
        }

        setBundles(syncBundlesWithCatalog(baseBundles, prodList, hiddenSet));
      } catch {
        setProductsError(true);
      } finally {
        setBundlesSettled(true);
      }
    })();
  }, []);

  const bundlesAeo = getBundlesPageAeo(isRTL);
  const bundlesCanonical = `${SITE_URL}/bundles`;
  const bundlesBreadcrumbSchema = buildBreadcrumbSchema([
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: isRTL ? 'باقات المنزل الذكي' : 'Smart Home Bundles', url: bundlesCanonical },
  ]);
  const bundlesItemListSchema = bundlesSettled && bundles.every(b => b.liveTotalVerified)
    ? cleanSchema({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: isRTL ? 'باقات المنزل الذكي من أزكاسمارت' : 'AzkaSmart Smart Home Bundles',
        url: bundlesCanonical,
        itemListElement: bundles.map((bundle, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Product',
            name: isRTL ? bundle.nameAr : bundle.nameEn,
            description: qualifyBundleDescription(isRTL ? bundle.descAr : bundle.descEn, isRTL),
            url: `${bundlesCanonical}#${bundle.id}`,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'EGP',
              price: Number(bundle.priceEgp),
              seller: { '@type': 'Organization', name: AZKA_ENTITY.name, url: SITE_URL },
            },
          },
        })),
      })
    : null;

  const getUnavailableLabel = (reason?: ResolvedBundleEntry['reason']) => {
    if (reason === 'hidden') return isRTL ? 'مخفي / غير متاح' : 'Unavailable (Hidden)';
    if (reason === 'out_of_stock') return isRTL ? 'نفد من المخزون' : 'Unavailable (Out of stock)';
    return isRTL ? 'غير موجود بالكتالوج' : 'Unavailable (Not found)';
  };

  return (
    <>
      <Helmet>
        <title>{isRTL ? 'باقات المنزل الذكي | أزكاسمارت' : 'Smart Home Bundles | AzkaSmart'}</title>
        <meta name="description" content={bundlesAeo.summary} />
        <link rel="canonical" href={bundlesCanonical} />
        <meta property="og:url" content={bundlesCanonical} />
        <script type="application/ld+json">{JSON.stringify(bundlesBreadcrumbSchema)}</script>
        {bundlesItemListSchema && (
          <script type="application/ld+json">{JSON.stringify(bundlesItemListSchema)}</script>
        )}
      </Helmet>
      <Layout>
        <div className="pt-24 pb-20">
          {/* Bundles header */}
          <div className="container px-6 md:px-12 text-center mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6"
            >
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                {isRTL ? 'تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام' : 'Free installation in Cairo only — terms and conditions apply'}
              </span>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-display text-3xl md:text-5xl font-bold mb-4 leading-snug"
            >
              {isRTL
                ? 'من أول ليلة في البيت… وكل أوضة بتشتغل مع التانية'
                : 'Walk in on day one, and every room already responds together'}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="text-muted-foreground max-w-2xl mx-auto"
            >
              {isRTL
                ? 'باقات منزلية متكاملة بأسعار الكتالوج المباشرة. تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام.'
                : 'Visual home packages priced directly from live catalog devices. Free installation in Cairo only — terms and conditions apply.'}
            </motion.p>
          </div>

          {/* Bundles grid */}
          <div className="container px-4 sm:px-6 md:px-12">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
              {bundles.map((bundle, index) => {
                const freeInstallValue = Math.max(0, bundle.originalPrice - bundle.priceEgp);
                const visual = PACKAGE_VISUALS[bundle.id] ?? PACKAGE_VISUALS.studio;
                const deviceChips = getBundleDeviceChips(bundle, isRTL);
                const sceneMoment = getBundleSceneMoment(bundle.id, isRTL);
                const itemThumbs = (bundle.items ?? [])
                  .map(
                    (it) =>
                      allProducts.find((p) => p.id === it.productId) ||
                      allProducts.find((p) => it.slug && p.slug === it.slug) ||
                      null,
                  )
                  .filter(Boolean)
                  .slice(0, 4);

                const cardBody = (
                  <motion.div
                    id={bundle.popular ? undefined : bundle.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={
                      bundle.popular
                        ? 'relative overflow-hidden rounded-2xl flex flex-col h-full'
                        : 'relative overflow-hidden rounded-2xl azka-glass border border-border/80 hover:border-primary/45 transition-all flex flex-col h-full'
                    }
                  >
                    {bundle.popular && (
                      <BorderBeam size={180} duration={12} borderWidth={1.5} colorFrom="#2DD4BF" colorTo="#8B5CF6" />
                    )}

                    {/* Unmodified Supplied Room/Home Photograph */}
                    <ScenePhoto
                      src={visual.sceneSrc}
                      alt={isRTL ? visual.sceneAltAr : visual.sceneAltEn}
                      frameAspectClass="aspect-[16/10]"
                      priority={index < 3}
                      sizes="(max-width: 768px) 94vw, (max-width: 1200px) 46vw, 31vw"
                    />

                    {/* Visual Room Package Header — Scene Moment First */}
                    <div
                      className={cn(
                        'p-5 pb-4 bg-gradient-to-br border-y border-border/50 space-y-3',
                        visual.aura,
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#070D16]/75 border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100">
                            <Home className="h-3 w-3 text-teal-400 shrink-0" aria-hidden="true" />
                            <span>{isRTL ? visual.roomBadgeAr : visual.roomBadgeEn}</span>
                          </span>
                          {bundle.popular && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] text-[10px] font-bold">
                              {isRTL ? 'الأكثر طلباً' : 'Most Popular'}
                            </span>
                          )}
                        </div>

                        {bundle.freeInstallation && (
                          <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 rounded-full shrink-0">
                            {isRTL ? 'تركيب مجاني في القاهرة فقط' : 'Free install · Cairo only'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-end justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                            {sceneMoment}
                          </h2>
                          <p className="text-xs font-semibold text-teal-200/90">
                            {isRTL ? bundle.nameAr : bundle.nameEn}
                          </p>
                        </div>

                        {itemThumbs.length > 0 && (
                          <div className="flex -space-x-2 rtl:space-x-reverse shrink-0">
                            {itemThumbs.map((prod, idx) => (
                              <div
                                key={`${bundle.id}-pthumb-${idx}`}
                                className="h-10 w-10 rounded-xl overflow-hidden ring-2 ring-[#0A1322] shadow-sm"
                              >
                                <SmartProductImage
                                  src={getProductImage(prod!)}
                                  alt={prod!.name}
                                  priority={index < 3}
                                  variant="thumb"
                                  sizes="40px"
                                  className="h-full w-full rounded-xl"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-4">
                        {/* Price & Free-Install Saving */}
                        <div data-testid={`bundle-price-${bundle.id}`}>
                          {bundlesSettled && !bundle.liveTotalVerified ? (
                            <p className="text-sm font-medium" role="status">{unavailable.has(bundle.id)?(isRTL?'بعض مكونات الباقة غير متاحة حالياً':'Some bundle items are currently unavailable'):offlineBundleLabel(bundle.id, isRTL, formatPrice)}</p>
                          ) : bundlesSettled ? (
                            <>
                              <div className="flex items-baseline gap-3 flex-wrap">
                                <span
                                  dir={isRTL ? 'rtl' : 'ltr'}
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-display text-2xl font-bold text-foreground tabular-nums"
                                >
                                  {formatPrice(bundle.priceEgp)}
                                </span>
                                <span
                                  dir={isRTL ? 'rtl' : 'ltr'}
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="text-sm azka-old-price"
                                >
                                  {formatPrice(bundle.originalPrice)}
                                </span>
                              </div>
                              {bundle.freeInstallation && (
                                <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                  <GearIcon size={13} strokeWidth={2} />
                                  <span>
                                    {isRTL
                                      ? `تركيب مجاني في القاهرة فقط — تطبق الشروط والأحكام (وفّر ${formatPrice(freeInstallValue)})`
                                      : `Free installation in Cairo only — terms and conditions apply (save ${formatPrice(freeInstallValue)})`}
                                  </span>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="space-y-2 py-1" aria-label={isRTL ? 'جاري احتساب السعر المباشر' : 'Calculating live total'}>
                              <div className="h-7 w-32 rounded bg-muted animate-pulse" />
                              <div className="h-4 w-48 rounded bg-muted animate-pulse" />
                            </div>
                          )}
                        </div>

                        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground" data-testid={`bundle-description-${bundle.id}`}>
                          {qualifyBundleDescription(isRTL ? bundle.descAr : bundle.descEn, isRTL)}
                        </p>

                        {/* Compact Included-Item Chips */}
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

                        {/* Collapsible Included Devices Accordion (never a wall of specs by default) */}
                        <details className="group rounded-xl border border-border/70 bg-background/40 px-3 py-2">
                          <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-foreground/90 select-none">
                            <span>
                              {isRTL
                                ? `عرض تفاصيل الأجهزة (${bundle.devicesAr.length}) · تركيب ${bundle.installTimeAr}`
                                : `See all included devices (${bundle.devicesEn.length}) · ${bundle.installTimeEn}`}
                            </span>
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                          </summary>
                          <div className="mt-2 pt-2 border-t border-border/50 space-y-1.5">
                            {(isRTL ? bundle.devicesAr : bundle.devicesEn).map((device) => (
                              <div key={device} className="flex items-start gap-2 text-xs text-muted-foreground">
                                <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                                <span dir={getTextDirection(device)} style={{ unicodeBidi: 'isolate' }}>
                                  {isolateBidiUnits(device)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </details>
                      </div>

                      {!bundle.liveTotalVerified ? (
                        <Button variant="outline" className="mt-2" disabled={!bundlesSettled || unavailable.has(bundle.id)} onClick={() => window.location.reload()}>
                          {unavailable.has(bundle.id)?(isRTL?'غير متاحة حالياً':'Currently unavailable'):isRTL ? 'إعادة تحميل الأسعار' : 'Retry live prices'}
                        </Button>
                      ) : (
                      <div className="flex gap-2 pt-1">
                        {bundle.popular ? (
                          <ShimmerButton
                            className="flex-1 h-11 min-h-[44px] px-4 text-sm"
                            data-bundle-order={bundle.id} onClick={() => handleOrderBundle(bundle)}
                          >
                            <ShoppingCartIcon size={15} strokeWidth={2} />
                            <span>{isRTL ? 'اطلب الباقة الآن' : 'Order Bundle Now'}</span>
                          </ShimmerButton>
                        ) : (
                          <Button
                            className="flex-1 rounded-full h-11 min-h-[44px] text-sm font-semibold bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 border-0"
                            data-bundle-order={bundle.id} onClick={() => handleOrderBundle(bundle)}
                          >
                            <ShoppingCartIcon size={15} strokeWidth={2} className="me-1.5" />
                            {isRTL ? 'اطلب الباقة الآن' : 'Order Bundle Now'}
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          className="rounded-full h-11 w-11 min-h-[44px] min-w-[44px] p-0 shrink-0"
                          onClick={() => openCustomize(bundle)}
                          title={isRTL ? 'تخصيص الباقة' : 'Customize bundle'}
                          aria-label={isRTL ? 'تخصيص الباقة' : 'Customize bundle'}
                        >
                          <Settings2 className="h-4 w-4" />
                        </Button>
                      </div>
                      )}
                    </div>
                  </motion.div>
                );

                return bundle.popular ? (
                  <GlowBorderCard key={bundle.id} id={bundle.id} colorPreset="azka" animationDuration={7} borderWidth="0.25rem" blurAmount="0.55rem" inset="-0.2rem">
                    {cardBody}
                  </GlowBorderCard>
                ) : (
                  <div key={bundle.id} className="flex">
                    {cardBody}
                  </div>
                );
              })}
            </div>

            {/* Below-the-fold lazy Magic UI ecosystem strip */}
            <Suspense fallback={null}>
              <BundlesEcosystemStrip />
            </Suspense>

            {/* Custom solution CTA */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mt-10 text-center p-8 rounded-2xl azka-glass border border-primary/25 max-w-4xl mx-auto"
            >
              <h3 className="font-display text-xl font-bold mb-2">
                {isRTL ? 'مش لاقي الباقة المناسبة؟' : "Can't find the right bundle?"}
              </h3>
              <p className="text-muted-foreground text-sm mb-4">
                {isRTL ? 'المستشار الذكي هيعملك خطة مخصصة لبيتك' : 'The AI Advisor will create a custom plan for your home'}
              </p>
              <Link to="/ai-consultant" className="inline-flex items-center">
                <Button size="lg" className="rounded-full min-h-[48px] h-12 px-8 bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 font-semibold border-0">
                  <Sparkles className="me-2 h-4 w-4" />
                  {isRTL ? 'ابدأ المستشار الذكي' : 'Start AI Advisor'}
                </Button>
              </Link>
            </motion.div>

            <AnswerFirstSummary
              heading={bundlesAeo.heading}
              summary={bundlesAeo.summary}
              compact
              className="mt-12 max-w-5xl mx-auto"
              links={[
                { label: isRTL ? 'تصفح جميع الأجهزة' : 'Browse All Devices', to: '/products' },
                { label: isRTL ? 'خدمات التركيب' : 'Installation Services', to: '/services' },
                { label: isRTL ? 'الأدلة والأسئلة' : 'Smart Home Guides', to: '/guides' },
              ]}
            />

            <FaqSection
              title={
                isRTL
                  ? 'الأسئلة الشائعة حول باقات المنزل الذكي'
                  : 'Frequently Asked Questions About AzkaSmart Bundles'
              }
              items={bundlesAeo.faqs}
              defaultOpenAll={false}
              className="mt-8 max-w-5xl mx-auto"
            />
          </div>
        </div>
      </Layout>
      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {isRTL ? `تخصيص: ${activeBundle?.nameAr ?? ''}` : `Customize: ${activeBundle?.nameEn ?? ''}`}
            </DialogTitle>
          </DialogHeader>
          <Input
            placeholder={isRTL ? 'بحث عن منتج بالاسم أو الرابط…' : 'Search products by name or slug…'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-3"
          />
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {productsLoading && <div className="flex justify-center py-8"><Loader2 className="animate-spin" /></div>}
            {!productsLoading && productsError && (
              <StateCard
                variant="error"
                title={isRTL ? 'تعذر تحميل مكونات الباقة' : 'Could not load bundle products'}
                onRetry={() => {
                  setAllProducts([]);
                  ensureProductsLoaded();
                }}
              />
            )}
            {!productsLoading && (() => {
              const outOfStockUnavailable = unavailableItems.filter((entry) => entry.reason === 'out_of_stock');
              if (outOfStockUnavailable.length === 0) return null;
              return (
              <div
                data-testid="unavailable-bundle-items"
                className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2 mb-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    {isRTL
                      ? 'مكونات من الباقة غير متوفرة حالياً (لم يتم تحديدها للطلب تلقائياً):'
                      : 'Unavailable bundle component(s) (not pre-selected for checkout):'}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {outOfStockUnavailable.map((entry, idx) => (
                    <div
                      key={`${entry.product?.id || entry.item.slug || entry.item.nameMatch}-${idx}`}
                      className="flex items-center gap-2.5 rounded-lg border border-amber-500/25 bg-background/70 p-2 opacity-80"
                    >
                      <img
                        src={entry.product?.image_url || '/placeholder.svg'}
                        alt={entry.product?.name || entry.item.nameMatch}
                        className="w-9 h-9 rounded-md object-contain p-0.5 bg-muted/30 border border-border/40 shrink-0 grayscale"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/placeholder.svg'; }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {entry.qty}× {entry.product?.name || entry.item.nameMatch}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {entry.product ? formatPrice(entry.product.price) : '—'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-200">
                        {getUnavailableLabel(entry.reason)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              );
            })()}
            {!productsLoading && (() => {
              const bundleIdSet = new Set<string>(
                (activeBundle?.items || []).map((it: any) => it.productId).filter(Boolean),
              );
              const q = search.trim().toLowerCase();
              return [...allProducts]
                .filter((p) => !isProductHidden(p, hiddenIdSet) && (p.stock ?? 0) > 0)
                .filter(
                  (p) =>
                    !q ||
                    p.name.toLowerCase().includes(q) ||
                    (p.slug || '').toLowerCase().includes(q) ||
                    (p.brand || '').toLowerCase().includes(q),
                )
                .sort((a, b) => {
                  const aInBundle = (selectedProducts[a.id] || 0) > 0 || bundleIdSet.has(a.id) ? 0 : 1;
                  const bInBundle = (selectedProducts[b.id] || 0) > 0 || bundleIdSet.has(b.id) ? 0 : 1;
                  if (aInBundle !== bInBundle) return aInBundle - bInBundle;
                  return a.name.localeCompare(b.name);
                })
                .slice(0, 100)
                .map((p) => {
                  const qty = selectedProducts[p.id] || 0;
                  return (
                    <div key={p.id} className="flex items-center gap-3 border border-border rounded-lg p-2">
                      <Checkbox
                        checked={qty > 0}
                        onCheckedChange={(v) => setSelectedProducts((s) => ({ ...s, [p.id]: v ? Math.max(1, qty) : 0 }))}
                      />
                      <img src={(p as any).image_url || '/placeholder.svg'} alt={p.name} loading="lazy" decoding="async" className="w-10 h-10 rounded-lg object-contain p-0.5 azka-studio-surface shrink-0" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/placeholder.svg'; }} />
                      <div className="flex-1 min-w-0">
                        <p dir={getTextDirection(p.name)} style={{ unicodeBidi: 'isolate' }} className="text-sm font-medium truncate">
                          {isolateBidiUnits(p.name)}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatPrice(p.price)}</p>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        value={qty}
                        onChange={(e) => setSelectedProducts((s) => ({ ...s, [p.id]: Math.max(0, parseInt(e.target.value || '0', 10)) }))}
                        className="w-16 h-8 text-center"
                      />
                    </div>
                  );
                });
            })()}
          </div>
          <DialogFooter className="flex flex-wrap items-center justify-between sm:justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-foreground">
                {isRTL ? 'إجمالي المختار: ' : 'Selected Total: '}
                <span className="text-primary text-sm">
                  {formatPrice(
                    Object.entries(selectedProducts).reduce((sum, [id, q]) => {
                      const p = allProducts.find((x) => x.id === id);
                      return sum + (p && !isProductHidden(p, hiddenIdSet) && (p.stock ?? 0) > 0 ? Number(p.price) * q : 0);
                    }, 0)
                  )}
                </span>
              </div>
              {!productsLoading && unavailableItems.length > 0 && activeBundle?.priceEgp > 0 && (
                <div className="text-[11px] text-muted-foreground">
                  {isRTL
                    ? `إجمالي مكونات الباقة الكامل: ${formatPrice(activeBundle.priceEgp)} (يستثني ${unavailableItems.length} مكون غير متوفر)`
                    : `Full bundle composition: ${formatPrice(activeBundle.priceEgp)} (excludes ${unavailableItems.length} unavailable)`}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={() => setCustomizeOpen(false)}>
                {isRTL ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button className="min-h-[44px] gap-2" onClick={addCustomizedToCart}>
                <ShoppingCartIcon size={16} strokeWidth={2} />
                {isRTL ? 'أضف المختار للسلة' : 'Add selected to cart'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Bundles;
