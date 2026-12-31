import { isSaved, useSavedDetail } from '@/lib/savedRetail';
import { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { 
  ArrowRight, Loader2, Award, CreditCard, Maximize2, X, ChevronLeft, ChevronRight, Minus, Plus, Play, Zap, Check 
} from 'lucide-react';
import ArrowNarrowLeftIcon from '@/components/icons/arrow-narrow-left-icon';
import ShoppingCartIcon from '@/components/icons/shopping-cart-icon';
import CheckedIcon from '@/components/icons/checked-icon';
import ShieldCheck from '@/components/icons/shield-check';
import TruckElectricIcon from '@/components/icons/truck-electric-icon';
import WifiIcon from '@/components/icons/wifi-icon';
import BluetoothConnectedIcon from '@/components/icons/bluetooth-connected-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { StateCard } from '@/components/ui/state-card';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/store';
import { useCart } from '@/hooks/useCart';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/lib/i18n';
import { parseProtocols } from '@/lib/protocolIcon';
import { getProductImage, productPlaceholder } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getVideoEmbedInfo, type VideoEmbedInfo } from '@/lib/productGallery';
import { normalizeBrand } from '@/lib/brands';
import { getLocalizedCategoryName } from '@/lib/categories';
import { sanitizeProductDescription, stripDescriptionHtml } from '@/lib/sanitizeDescription';
import { CompleteYourSetup } from '@/components/products/CompleteYourSetup';
import { CompatibilityStrip } from '@/components/products/CompatibilityStrip';
import { FaqSection } from '@/components/aeo/FaqSection';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  buildBreadcrumbSchema,
  buildProductAnswerSummary,
  buildProductFaqs,
  buildProductSchema,
  getProductCompatibilityInfo,
  SITE_URL,
} from '@/lib/aeo';
import { extractProductHighlights, getProductSceneMoment, getShortProductBenefit } from '@/lib/productSummary';
import { fetchCatalogHiddenIds } from '@/lib/catalogProducts';
import { filterPublicProducts, isProductHidden } from '@/lib/productVisibility';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import { cn } from '@/lib/utils';

const SPEC_KEY_LABELS: Record<string, string> = {
  warranty: 'Warranty',
  installation: 'Installation Service',
  installation_service: 'Installation Service',
  mounting: 'Mounting Type',
  stockstatus: 'Stock Status',
  stock_status: 'Stock Status',
  neutral_required: 'Neutral Wire Required',
  neutral_wire_required: 'Neutral Wire Required',
  neutral_note: 'Wiring Note',
  wiring_note: 'Wiring Note',
  lock_type: 'Lock Type',
  door_thickness: 'Door Thickness',
  emergency_power: 'Emergency Power',
  rfid_frequency: 'RFID Frequency',
  fail_safe: 'Fail-Safe',
  bracket_required: 'Compatible Bracket',
  compatible_bracket: 'Compatible Bracket',
  power_supply_recommended: 'Recommended Power Supply',
  recommended_power_supply: 'Recommended Power Supply',
  voltage: 'Voltage',
  protocol: 'Protocol',
  brand: 'Brand',
  model: 'Model',
  categories: 'Categories',
  variants: 'Available Variants',
  antenna_gain: 'Antenna Gain',
  firmware_flashing: 'Firmware Flashing',
  usb_extension_cable: 'USB Extension Cable',
  wifi: 'Wi-Fi',
  'wi-fi': 'Wi-Fi',
  'wi‑fi': 'Wi-Fi',
  os: 'Operating System',
  id: 'Card Standard',
  ip_rating: 'IP Rating',
  em_card_frequency: 'EM Card Frequency',
};

const SPEC_VALUE_LABELS: Record<string, string> = {
  in_stock: 'In Stock',
  out_of_stock: 'Out of Stock',
  included: 'Included',
};

const HIDDEN_SPEC_KEYS = /^(source|sync_source|smartzoom_id|smartzoom_slug|cairo_sources|supplier_name|supplier_url|wholesale_price|stockstatus|stock_status|stock status|categories|brand|protocol)$/i;

/**
 * Identifies template-generated / auto-enriched specifications that were injected
 * by the legacy product enricher rather than entered as real hardware specs.
 */
function isTemplateGeneratedSpec(rawKey: string, rawVal: unknown, product: Product): boolean {
  const lowerKey = rawKey.trim().toLowerCase();
  if (HIDDEN_SPEC_KEYS.test(lowerKey)) return true;

  const strVal = rawVal === null || rawVal === undefined ? '' : String(rawVal).trim();

  if (lowerKey === 'model') {
    if (/^\d+$/.test(strVal)) return true;
    const slugLower = (product.slug || '').trim().toLowerCase();
    if (slugLower && strVal.toLowerCase() === slugLower) return true;
  }

  if (lowerKey === 'warranty') {
    return /official warranty in egypt/i.test(strVal);
  }

  if (lowerKey === 'installation' || lowerKey === 'installation_service' || lowerKey === 'installation service') {
    return /certified installation available/i.test(strVal);
  }

  if (lowerKey === 'neutral_required' || lowerKey === 'neutral_wire_required' || lowerKey === 'neutral wire required') {
    return typeof rawVal === 'boolean' || /^(yes|no|true|false)$/i.test(strVal);
  }

  if (lowerKey === 'neutral_note' || lowerKey === 'wiring_note' || lowerKey === 'wiring note') {
    return strVal.includes('سلك محايد') || strVal.includes('نيوترال');
  }

  if (lowerKey === 'lock_type' || lowerKey === 'lock type') {
    return /^(smart_biometric_lock|smart biometric lock|magnetic_lock|magnetic lock|drop_bolt|drop bolt lock|electric_strike|electric strike lock)$/i.test(strVal);
  }

  if (lowerKey === 'door_thickness' || lowerKey === 'door thickness') {
    return /^38\s*[-–]\s*70\s*mm$/i.test(strVal);
  }

  if (lowerKey === 'emergency_power' || lowerKey === 'emergency power') {
    return /^usb type-c \+ physical mechanical keys$/i.test(strVal);
  }

  if (lowerKey === 'rfid_frequency' || lowerKey === 'rfid frequency') {
    return /^(125khz \(em-marine\)|13\.56mhz \(mifare ic\))$/i.test(strVal);
  }

  if (lowerKey === 'fail_safe' || lowerKey === 'fail-safe') {
    return rawVal === true || /^(yes|true)$/i.test(strVal);
  }

  if (lowerKey === 'bracket_required' || lowerKey === 'compatible_bracket' || lowerKey === 'compatible bracket') {
    return /zl-bracket/i.test(strVal);
  }

  if (lowerKey === 'power_supply_recommended' || lowerKey === 'recommended_power_supply' || lowerKey === 'recommended power supply') {
    return /12v 5a power supply/i.test(strVal);
  }

  if (lowerKey === 'voltage') {
    return /^12v dc$/i.test(strVal);
  }

  return false;
}

function formatSpecKey(rawKey: string, rawVal?: unknown): string {
  const trimmed = rawKey.trim();
  if (trimmed === 'Installation' && String(rawVal).toLowerCase().includes('din rail')) {
    return 'Mounting Type';
  }
  const lower = trimmed.toLowerCase();
  if (SPEC_KEY_LABELS[lower]) return SPEC_KEY_LABELS[lower];

  // Convert snake_case or camelCase/PascalCase into human-readable Title Case
  const spaced = trimmed
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();

  return spaced
    .split(' ')
    .map((word) => {
      if (/^(USB|RFID|IP|OS|RAM|ROM|EM|RJ45|RS485|DC|AC|LED|LCD|PoE|UHF|NFC|IR|RF)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function formatSpecValue(rawKey: string, value: unknown, product: Product): string | null {
  if (value === null || value === undefined || value === '') return null;
  const lowerKey = rawKey.trim().toLowerCase();

  if (lowerKey === 'brand') {
    return normalizeBrand(String(value));
  }

  if (lowerKey === 'stockstatus' || lowerKey === 'stock_status' || lowerKey === 'stock status') {
    return (product.stock ?? 0) > 0 ? 'In Stock' : 'Out of Stock';
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (Array.isArray(value)) {
    const cleaned = value
      .map((item) => {
        const s = String(item).trim();
        if (s.toLowerCase() === 'sonoff') return 'SONOFF';
        if (s.toLowerCase() === 'ewelink' || s.toLowerCase() === 'ewelink products') return 'eWeLink';
        return s;
      })
      .filter(Boolean);
    return cleaned.length > 0 ? cleaned.join(', ') : null;
  }

  const strVal = String(value).trim();
  if (strVal === 'true') return 'Yes';
  if (strVal === 'false') return 'No';
  if (SPEC_VALUE_LABELS[strVal.toLowerCase()]) {
    return SPEC_VALUE_LABELS[strVal.toLowerCase()];
  }

  // Clean up any corrupted UTF-8 replacement character in neutral_note
  if (lowerKey === 'neutral_note' || lowerKey === 'wiring note') {
    if (strVal.includes('لا يتطلب')) {
      return 'لا يتطلب سلك محايد (نيوترال) - مثالي للمباني القديمة بدون نيوترال في العلب.';
    }
    if (strVal.includes('يتطلب سلك محايد')) {
      return 'يتطلب سلك محايد (نيوترال) في العلبة الكهربائية لضمان التغذية المستقرة.';
    }
  }

  return strVal;
}

function getFormattedSpecifications(product: Product): Array<[string, string]> {
  if (!product.specifications || typeof product.specifications !== 'object') return [];
  const map = new Map<string, string>();

  for (const [rawKey, rawVal] of Object.entries(product.specifications)) {
    if (isTemplateGeneratedSpec(rawKey, rawVal, product)) continue;
    const label = formatSpecKey(rawKey, rawVal);
    const formattedVal = formatSpecValue(rawKey, rawVal, product);
    if (!formattedVal) continue;

    // If duplicate key (e.g. "warranty" and "Warranty"), prefer the more descriptive entered string
    if (map.has(label)) {
      const existing = map.get(label)!;
      if (formattedVal.length > existing.length) {
        map.set(label, formattedVal);
      }
    } else {
      map.set(label, formattedVal);
    }
  }

  return Array.from(map.entries());
}

function getProductWarrantyBadgeLabel(product: Product, isRTL: boolean): string {
  const specs = (product.specifications ?? {}) as Record<string, unknown>;
  const rawWarrRaw = String(specs['Warranty'] || specs['warranty'] || '');
  const rawWarr = /official warranty in egypt/i.test(rawWarrRaw) ? '' : rawWarrRaw;

  const yearMatch = rawWarr.match(/(\d+)\s*-?\s*year/i);
  if (yearMatch) {
    const yrs = parseInt(yearMatch[1], 10);
    if (isRTL) {
      return yrs === 1 ? 'ضمان سنة واحدة' : yrs === 2 ? 'ضمان سنتين' : `ضمان ${yrs} سنوات`;
    }
    return `${yrs}-Year Warranty`;
  }

  const monthMatch = rawWarr.match(/(\d+)\s*-?\s*month/i);
  if (monthMatch) {
    const mos = parseInt(monthMatch[1], 10);
    if (mos % 12 === 0) {
      const yrs = mos / 12;
      if (isRTL) {
        return yrs === 1 ? 'ضمان سنة واحدة' : yrs === 2 ? 'ضمان سنتين' : `ضمان ${yrs} سنوات`;
      }
      return `${yrs}-Year Warranty`;
    }
    return isRTL ? `ضمان ${mos} شهر` : `${mos}-Month Warranty`;
  }

  const brand = (normalizeBrand(product.brand) || '').toLowerCase();
  if (brand === 'tp-link' || brand === 'akubela') {
    return isRTL ? 'ضمان سنتين' : '2-Year Warranty';
  }
  return isRTL ? 'ضمان سنة واحدة' : '1-Year Warranty';
}

type GalleryItem =
  | { kind: 'image'; id: string; url: string }
  | { kind: 'video'; id: string; url: string; video: VideoEmbedInfo };

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const addItem = useCart((state) => state.addItem);
  const { toast } = useToast();
  const { t, formatPrice, isRTL } = useLanguage();
  const { get: getInfo } = useSiteInfo();
  const { iconRef: backArrowRef, triggerProps: backTrigger } = useAnimatedIconTrigger();
  const { iconRef: addCartRef, triggerProps: addCartTrigger } = useAnimatedIconTrigger();
  const { iconRef: stickyCartRef, triggerProps: stickyCartTrigger } = useAnimatedIconTrigger();
  const { iconRef: deliveryTruckRef, triggerProps: deliveryTrigger } = useAnimatedIconTrigger();

  const { data: liveMaster, isLoading: loadingLive, isError, refetch } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const [slugRes, hiddenIds] = await Promise.all([
        supabase
          .from('products')
          .select('*, categories(*)')
          .eq('slug', slug)
          .maybeSingle(),
        queryClient.fetchQuery({
          queryKey: ['hidden-product-ids', 'strict'],
          queryFn: fetchCatalogHiddenIds,
          staleTime: 60_000,
        }),
      ]);

      if (slugRes.error) throw slugRes.error;
      let data = slugRes.data;

      if (!data && slug && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(slug)) {
        const res = await supabase
          .from('products')
          .select('*, categories(*)')
          .eq('id', slug)
          .maybeSingle();
        if (res.error) throw res.error;
        if (res.data) data = res.data;
      }

      if (!data || isProductHidden(data as any, hiddenIds)) {
        return null;
      }

      return {
        ...data,
        category: (data as any).categories || (data as any).category,
        images: Array.isArray((data as any).images) && (data as any).images.length > 0
          ? (data as any).images
          : (data as any).image_url ? [(data as any).image_url] : [],
      } as Product;
    },
    retry: 1,
    placeholderData: () => {
      if (!slug) return undefined;
      const listCaches = [
        queryClient.getQueryData<Product[]>(['products']),
        queryClient.getQueryData<Product[]>(['featured-products']),
      ];
      for (const list of listCaches) {
        const match = list?.find((p) => p.slug === slug || p.id === slug);
        if (match && match.is_published !== false) {
          return match;
        }
      }
      return undefined;
    },
    staleTime: 60_000,
    enabled: !!slug,
  });

  // Fetch all variants in this product family (both master and child variants)
  const recovery = useSavedDetail(slug, isError && !liveMaster);
  const master: Product | null | undefined = liveMaster || recovery.product;
  const isLoading = loadingLive || recovery.loading;
  const familyMasterId = master && !isSaved(master) ? (master.parent_id || master.id) : undefined;
  const { data: familyVariants = [] } = useQuery({
    queryKey: ['product-family-variants', familyMasterId],
    queryFn: async () => {
      if (!familyMasterId) return [] as Product[];
      const [{ data, error }, hiddenIds] = await Promise.all([
        supabase
          .from('products')
          .select('*, categories(*)')
          .or(`id.eq.${familyMasterId},parent_id.eq.${familyMasterId}`)
          .neq('is_published', false)
          .order('price'),
        queryClient.fetchQuery({
          queryKey: ['hidden-product-ids', 'strict'],
          queryFn: fetchCatalogHiddenIds,
          staleTime: 60_000,
        }),
      ]);
      if (error) throw error;
      const rows = ((data as any[]) || []).map((row) => ({
        ...row,
        category: row.categories || row.category,
      })) as Product[];
      return filterPublicProducts(rows, hiddenIds);
    },
    staleTime: 60_000,
    enabled: !!familyMasterId,
  });

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [activeInfoTab, setActiveInfoTab] = useState<'details' | 'specs' | 'compatibility' | 'delivery'>('details');
  const [scrolledPastBuyCard, setScrolledPastBuyCard] = useState(false);
  const purchaseCardRef = useRef<HTMLDivElement | null>(null);
  const viewerSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const lightboxSwipeStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      const el = purchaseCardRef.current;
      if (!el) {
        setScrolledPastBuyCard(window.scrollY > 420);
        return;
      }
      const rect = el.getBoundingClientRect();
      setScrolledPastBuyCard(rect.bottom < 88);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [master?.id]);

  // Sync selected variant with master when slug changes
  useEffect(() => {
    if (master?.id) {
      setSelectedVariantId(master.id);
      setActiveMediaIndex(0);
      setBrokenImages(new Set());
      setQuantity(1);
    }
  }, [master?.id]);

  const hasVariants = familyVariants.length > 1;

  const activeProduct = useMemo<Product | null>(() => {
    if (!master) return null;
    if (hasVariants) {
      const sel = familyVariants.find((v) => v.id === selectedVariantId);
      if (sel) {
        return sel.category ? sel : { ...sel, category: master.category };
      }
      const def = familyVariants.find((v) => v.id === master.id) || familyVariants[0];
      return def?.category ? def : { ...def, category: master.category };
    }
    return master;
  }, [master, familyVariants, selectedVariantId, hasVariants]);

  // Reset active slide, broken-image tracker, and info tab when variant/product changes
  useEffect(() => {
    // The saved description arrives after the product ID. Choose the default tab
    // only when both have settled, so Details opens just as it does for live data.
    if (activeProduct && !isLoading) {
      setActiveMediaIndex(0);
      setBrokenImages(new Set());
      setQuantity(1);
      const rawDesc = isRTL && activeProduct.description_ar?.trim()
        ? activeProduct.description_ar
        : activeProduct.description;
      const hasDetails = Boolean(sanitizeProductDescription(rawDesc));
      const hasSpecs = getFormattedSpecifications(activeProduct).length > 0;
      setActiveInfoTab(hasDetails ? 'details' : hasSpecs ? 'specs' : 'delivery');
    }
  }, [activeProduct?.id, isRTL, isLoading]);

  // Aggregate all unique product images (primary image_url first, then images[], plus variants)
  const allImages = useMemo(() => {
    if (!activeProduct) return [];
    const set = new Set<string>();
    const preferredPrimary =
      activeProduct.image_url?.trim() || getProductImage(activeProduct);
    if (preferredPrimary && preferredPrimary !== productPlaceholder) {
      set.add(preferredPrimary);
    }
    if (Array.isArray(activeProduct.images)) {
      activeProduct.images.forEach((img) => {
        if (img && typeof img === 'string' && img.trim()) set.add(img.trim());
      });
    }
    if (hasVariants) {
      familyVariants.forEach((v) => {
        if (v.image_url && v.image_url.trim()) set.add(v.image_url.trim());
        if (Array.isArray(v.images)) {
          v.images.forEach((img) => {
            if (img && typeof img === 'string' && img.trim()) set.add(img.trim());
          });
        }
      });
    }
    const list = Array.from(set).filter(Boolean);
    return list.length > 0 ? list : [productPlaceholder];
  }, [activeProduct, familyVariants, hasVariants]);

  const validImages = useMemo(() => {
    const filtered = allImages.filter((url) => !brokenImages.has(url));
    return filtered.length > 0 ? filtered : [productPlaceholder];
  }, [allImages, brokenImages]);

  const videoInfo = useMemo(
    () => getVideoEmbedInfo(activeProduct?.video_url),
    [activeProduct?.video_url]
  );

  const galleryItems = useMemo<GalleryItem[]>(() => {
    const list: GalleryItem[] = validImages.map((url, idx) => ({
      kind: 'image',
      id: `img-${idx}-${url}`,
      url,
    }));
    if (videoInfo) {
      list.push({
        kind: 'video',
        id: `vid-${videoInfo.url}`,
        url: videoInfo.url,
        video: videoInfo,
      });
    }
    return list;
  }, [validImages, videoInfo]);

  const safeMediaIndex = Math.min(activeMediaIndex, Math.max(0, galleryItems.length - 1));
  const activeItem = galleryItems[safeMediaIndex] ?? {
    kind: 'image' as const,
    id: 'fallback',
    url: productPlaceholder,
  };
  const activeImageUrl = activeItem.kind === 'image' ? activeItem.url : validImages[0] || productPlaceholder;

  const markImageBroken = (url: string) => {
    if (!url || url === productPlaceholder) return;
    setBrokenImages((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  const stepMedia = (delta: number) => {
    if (galleryItems.length <= 1) return;
    setActiveMediaIndex((prev) => (prev + delta + galleryItems.length) % galleryItems.length);
  };

  const protocolTokens = useMemo(
    () => parseProtocols(activeProduct?.protocol),
    [activeProduct?.protocol]
  );

  const handleAddToCart = () => {
    if (activeProduct) {
      addItem(activeProduct, quantity);
      toast({ title: t('addedToCart'), description: `${activeProduct.name} ${t('hasBeenAdded')}` });
    }
  };

  const handleBuyNow = () => {
    if (activeProduct) {
      addItem(activeProduct, quantity);
      navigate('/checkout');
    }
  };



  if (isLoading) {
    return (
      <Layout>
        <div className="container py-8 md:py-12 pt-24 pb-24 lg:pb-12" aria-busy="true">
          <div className="h-5 w-32 rounded bg-muted animate-pulse mb-6" />
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="aspect-[4/3] sm:aspect-square rounded-2xl bg-muted animate-pulse" />
            <div className="space-y-4">
              <div className="h-4 w-28 rounded bg-muted animate-pulse" />
              <div className="h-8 w-4/5 rounded bg-muted animate-pulse" />
              <div className="h-9 w-40 rounded bg-muted animate-pulse" />
              <div className="h-12 w-full md:w-56 rounded-full bg-muted animate-pulse" />
              <div className="space-y-2 pt-4">
                <div className="h-4 w-full rounded bg-muted animate-pulse" />
                <div className="h-4 w-11/12 rounded bg-muted animate-pulse" />
                <div className="h-4 w-3/4 rounded bg-muted animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!master || !activeProduct) {
    return (
      <Layout>
        <div className="container pt-28 pb-20 max-w-2xl">
          <StateCard
            variant={isError ? 'error' : 'empty'}
            title={isError ? (isRTL ? 'تعذر تحميل المنتج' : 'Could not load product') : t('productNotFound')}
            description={isError ? (isRTL ? 'حدث خطأ أثناء جلب بيانات المنتج. أعد المحاولة أو تصفح المنتجات.' : 'An error occurred loading this product. Retry or browse the catalog.') : t('productNotFoundDesc')}
            onRetry={isError ? () => refetch() : undefined}
            browseTo="/products"
            browseLabel={t('backToProducts')}
          />
        </div>
      </Layout>
    );
  }

  const product = activeProduct;
  const saved = isSaved(product);
  const unavailable = !saved && product.stock <= 0;
  const availability = isRTL ? 'أسعار ٣٠ ديسمبر ٢٠٢٦ · تأكيد التوافر قبل الدفع' : 'Prices from 30 Dec 2026 · Confirm availability before payment';
  const variantAxis = hasVariants
    ? (activeProduct.variant_axis || master.variant_axis || familyVariants[0]?.variant_axis)
    : null;

  const hasDiscount = Boolean(product.original_price && product.original_price > product.price);
  const discount = hasDiscount
    ? Math.round(((product.original_price! - product.price) / product.original_price!) * 100)
    : 0;

  const displayBrand = normalizeBrand(product.brand);
  const warrantyBadgeLabel = getProductWarrantyBadgeLabel(product, isRTL);
  const trustBadges = [
    { icon: CreditCard, animated: false, label: isRTL ? 'دفع آمن بالبطاقة وإنستاباي' : 'Secure Card & InstaPay' },
    { icon: ShieldCheck, animated: true, label: warrantyBadgeLabel },
    { icon: Award, animated: false, label: isRTL ? 'منتج أصلي' : 'Genuine Product' },
  ];

  const shippingFlat = Number(getInfo('service_prices', 'shipping_flat', '200')) || 0;
  const shippingThreshold = Number(getInfo('service_prices', 'shipping_free_threshold', '50000')) || 0;
  const canonicalUrl = `${SITE_URL}/products/${encodeURIComponent(product.slug)}`;
  const rawMainImage = validImages[0] && validImages[0] !== productPlaceholder
    ? validImages[0]
    : (product.image_url?.trim() || '');
  const primaryMetaImage = rawMainImage
    ? (rawMainImage.startsWith('http') ? rawMainImage : `${SITE_URL}${rawMainImage.startsWith('/') ? '' : '/'}${rawMainImage}`)
    : undefined;
  const rawWa = (getInfo('contact', 'whatsapp', '201501896456') || '201501896456').replace(/\D/g, '');
  const waPhone = rawWa.startsWith('0') ? '2' + rawWa : (rawWa || '201501896456');

  const formattedSpecs = getFormattedSpecifications(product);
  const hasArabicDescription = isRTL && Boolean(product.description_ar && product.description_ar.trim().length > 0);
  const activeDescriptionRaw = hasArabicDescription ? product.description_ar : product.description;
  const sanitizedDescriptionHtml = sanitizeProductDescription(activeDescriptionRaw);
  const plainDescriptionText = stripDescriptionHtml(activeDescriptionRaw);
  const protocolNames = protocolTokens.map((p) => p.name);
  const productSchema = buildProductSchema({
    product,
    canonicalUrl,
    description: product.seo_description || plainDescriptionText || undefined,
    image: primaryMetaImage,
    brand: displayBrand,
    protocolNames,
    formattedSpecs,
  });
  const hasValidCategory = Boolean(product.category?.name && product.category.slug && product.category.slug !== 'uncategorized');
  const localizedCategoryName = hasValidCategory
    ? getLocalizedCategoryName(product.category, isRTL)
    : '';
  const breadcrumbItems = [
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: isRTL ? 'المنتجات' : 'Products', url: `${SITE_URL}/products` },
    ...(hasValidCategory
      ? [{
          name: localizedCategoryName,
          url: `${SITE_URL}/products?category=${encodeURIComponent(product.category!.slug)}`,
        }]
      : []),
    { name: product.name, url: canonicalUrl },
  ];
  const breadcrumbSchema = buildBreadcrumbSchema(breadcrumbItems);
  const answerSummary = buildProductAnswerSummary({
    product,
    displayBrand,
    protocolNames,
    formattedSpecs,
    isRTL,
  });
  const productFaqs = buildProductFaqs({
    product,
    displayBrand,
    protocolNames,
    formattedSpecs,
    plainDescription: plainDescriptionText,
    isRTL,
  });
  // The saved catalogue has no live inventory. Never infer a sell-out from its stock placeholder.
  const productHighlights = saved
    ? [
        protocolNames.length ? (isRTL ? 'الاتصال المدعوم' : 'Connectivity') + ' · ' + protocolNames.join(' · ') : '',
        [localizedCategoryName, displayBrand].filter(Boolean).join(' · '),
        isRTL ? 'تأكيد التوافر قبل الدفع' : 'Confirm availability before payment',
      ].filter(Boolean)
    : extractProductHighlights(product, displayBrand, protocolNames, isRTL);
  const compatibilityInfo = getProductCompatibilityInfo({
    product,
    protocolNames,
    formattedSpecs,
    plainDescription: plainDescriptionText,
    isRTL,
  });

  return (
    <>
      <Helmet>
        <title>{product.seo_title || `${product.name} | AzkaSmart`}</title>
        <meta
          name="description"
          content={product.seo_description || plainDescriptionText || `Buy ${product.name} at AzkaSmart — Smart Home Egypt. Card payment via XPay & InstaPay.`}
        />
        {product.seo_keywords && product.seo_keywords.length > 0 && (
          <meta name="keywords" content={product.seo_keywords.join(", ")} />
        )}
        <link rel="canonical" href={canonicalUrl} />
        {/* Open Graph */}
        <meta property="og:type" content="product" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:title" content={product.seo_title || product.name} />
        <meta property="og:description" content={product.seo_description || plainDescriptionText || `Buy ${product.name} at AzkaSmart`} />
        {primaryMetaImage && <meta property="og:image" content={primaryMetaImage} />}
        <meta property="product:price:amount" content={String(product.price)} />
        <meta property="product:price:currency" content="EGP" />
        {saved ? <meta name="robots" content="noindex,follow" /> : <meta property="product:availability" content={product.stock > 0 ? 'in stock' : 'out of stock'} />}
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        {/* Product & Breadcrumb structured data */}
        {!saved && <script type="application/ld+json">{JSON.stringify(productSchema)}</script>}
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>
      <Layout>
        <div className="container pt-20 md:pt-24 pb-28 lg:pb-12">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <nav
              aria-label={isRTL ? 'مسار التنقل' : 'Breadcrumb'}
              className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
            >
              {breadcrumbItems.map((item, idx) => {
                const isLast = idx === breadcrumbItems.length - 1;
                const relativePath = item.url.replace(SITE_URL, '') || '/';
                return (
                  <span key={item.url + item.name} className="inline-flex items-center gap-1.5 min-w-0">
                    {idx > 0 && <span aria-hidden="true">/</span>}
                    {isLast ? (
                      <span className="truncate max-w-[200px] sm:max-w-xs text-foreground/85 font-medium" aria-current="page">
                        {item.name}
                      </span>
                    ) : (
                      <Link to={relativePath} className="hover:text-primary transition-colors">
                        {item.name}
                      </Link>
                    )}
                  </span>
                );
              })}
            </nav>
            <Link
              to="/products"
              {...backTrigger}
              className="inline-flex items-center gap-1.5 min-h-[36px] text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowNarrowLeftIcon ref={backArrowRef} size={15} strokeWidth={2} className={cn(isRTL && 'rotate-180')} />
              {t('backToProducts')}
            </Link>
          </div>

          <div className="grid gap-4 lg:gap-8 lg:grid-cols-2">
            {/* Image & Video Gallery */}
            <div className="space-y-2 sm:space-y-4 min-w-0">
              {/* Main Product Media Viewer */}
              <div
                data-testid="product-main-viewer"
                className={cn(
                  "relative aspect-[4/3] sm:aspect-square max-h-[300px] sm:max-h-[450px] lg:max-h-[480px] w-full overflow-hidden rounded-2xl flex items-center justify-center group shadow-sm touch-pan-y",
                  activeItem.kind === 'video' ? "p-0 bg-black border border-border/80" : "p-0"
                )}
                onTouchStart={(e) => {
                  const target = e.target as HTMLElement | null;
                  if (target?.closest('video')) return;
                  const t = e.touches[0];
                  if (t) viewerSwipeStart.current = { x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  const start = viewerSwipeStart.current;
                  viewerSwipeStart.current = null;
                  if (!start || galleryItems.length <= 1) return;
                  const t = e.changedTouches[0];
                  if (!t) return;
                  const dx = t.clientX - start.x;
                  const dy = t.clientY - start.y;
                  if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    const step = isRTL ? (dx > 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
                    stepMedia(step);
                  }
                }}
              >
                {activeItem.kind === 'video' ? (
                  activeItem.video.kind === 'direct' ? (
                    <video
                      key={activeItem.url}
                      src={activeItem.video.url}
                      className="w-full h-full object-contain bg-black"
                      controls
                      preload="metadata"
                      playsInline
                    />
                  ) : (
                    <iframe
                      key={activeItem.url}
                      src={activeItem.video.embedUrl ?? activeItem.url}
                      title={`${product.name} video`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )
                ) : (
                  <>
                    <SmartProductImage
                      key={activeItem.url}
                      src={activeItem.url}
                      alt={product.name}
                      priority
                      variant="gallery"
                      sizes="(max-width: 1024px) 94vw, 560px"
                      hoverZoom
                      onImageError={() => markImageBroken(activeItem.url)}
                      onClick={() => setLightboxOpen(true)}
                      className="h-full w-full rounded-2xl cursor-zoom-in"
                    />

                    {/* Click to view whole picture full-size button */}
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="absolute bottom-3 end-3 z-10 p-2.5 min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:p-2 flex items-center justify-center rounded-xl bg-background/85 hover:bg-background text-foreground/85 hover:text-foreground backdrop-blur-md border border-border/60 shadow-sm transition-all opacity-90 lg:opacity-0 group-hover:opacity-100"
                      title={isRTL ? "عرض الصورة كاملة مكبرة" : "View whole picture full size"}
                      aria-label={isRTL ? "عرض الصورة كاملة مكبرة" : "View whole picture full size"}
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>

                    <div className={cn("absolute top-3 sm:top-4 z-10 flex flex-col gap-2 pointer-events-none", isRTL ? "right-3 sm:right-4" : "left-3 sm:left-4")}>
                      {unavailable && (
                        <span className="rounded-full bg-destructive px-3 py-1 text-xs sm:text-sm font-semibold text-destructive-foreground shadow-sm">
                          {t('outOfStock')}
                        </span>
                      )}
                      {discount > 0 && (
                        <span className="rounded-full bg-destructive px-3 py-1 text-xs sm:text-sm font-medium text-destructive-foreground shadow-sm">
                          {t('save')} {discount}%
                        </span>
                      )}
                      {product.featured && (
                        <span className="rounded-full bg-[#070D16]/90 border border-teal-400/50 px-3 py-1 text-xs sm:text-sm font-medium text-teal-300 shadow-sm">
                          {t('featured')}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Multi-angle Images & Video Gallery Thumbnails */}
              {galleryItems.length > 1 && (
                <div
                  data-testid="product-gallery-thumbnails"
                  className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 max-w-full"
                >
                  {galleryItems.map((item, idx) => {
                    const isSelected = idx === safeMediaIndex;
                    if (item.kind === 'video') {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-testid="gallery-video-thumb"
                          onClick={() => setActiveMediaIndex(idx)}
                          className={cn(
                            "relative h-14 w-14 sm:h-20 sm:w-20 shrink-0 rounded-xl border-2 overflow-hidden bg-slate-900 transition-all flex items-center justify-center",
                            isSelected
                              ? "border-primary ring-2 ring-primary/20 shadow-md scale-105"
                              : "border-border/60 hover:border-border opacity-80 hover:opacity-100"
                          )}
                          title={isRTL ? 'فيديو المنتج' : 'Product Video'}
                          aria-label={isRTL ? 'فيديو المنتج' : 'Product Video'}
                        >
                          {item.video.posterUrl ? (
                            <img
                              src={item.video.posterUrl}
                              alt={`${product.name} video`}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover opacity-80"
                            />
                          ) : null}
                          <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white ring-1 ring-white/40 shadow">
                              <Play className="h-4 w-4 fill-white translate-x-[1px]" />
                            </span>
                          </span>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid="gallery-image-thumb"
                        onClick={() => setActiveMediaIndex(idx)}
                        className={cn(
                          "relative h-14 w-14 sm:h-20 sm:w-20 shrink-0 rounded-xl border-2 overflow-hidden transition-all flex items-center justify-center",
                          isSelected
                            ? "border-primary ring-2 ring-primary/25 shadow-md scale-105 opacity-100"
                            : "border-border/70 opacity-85 hover:opacity-100 hover:border-primary/40"
                        )}
                        title={isRTL ? `صورة ${idx + 1}` : `Image ${idx + 1}`}
                      >
                        <SmartProductImage
                          src={item.url}
                          alt={`${product.name} - ${idx + 1}`}
                          priority={idx < 4}
                          variant="thumb"
                          sizes="80px"
                          onImageError={() => markImageBroken(item.url)}
                          className="h-full w-full rounded-[10px]"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Buy Area Near Top + Scene-First Story */}
            <div className="flex flex-col min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {displayBrand && <span className="text-sm text-foreground/80 font-medium">{displayBrand}</span>}
                {displayBrand && product.category?.name && product.category.slug !== 'uncategorized' && (
                  <span className="text-muted-foreground">•</span>
                )}
                {product.category?.name && product.category.slug !== 'uncategorized' && (
                  <Link
                    to={`/products?category=${encodeURIComponent(product.category.slug)}`}
                    data-testid="product-category-label"
                    className="inline-flex min-h-[44px] lg:min-h-0 lg:h-7 items-center rounded-full border border-border bg-card/80 px-3 lg:px-2.5 text-xs font-medium text-foreground/85 hover:border-primary/50 hover:text-primary transition-colors"
                  >
                    {localizedCategoryName}
                  </Link>
                )}
              </div>

              <h1
                dir={getTextDirection(product.name)}
                style={{ unicodeBidi: 'isolate' }}
                className={cn(
                  "mb-2.5 font-display text-xl sm:text-2xl font-bold text-foreground md:text-3xl leading-snug",
                  isRTL && "text-right"
                )}
              >
                {isolateBidiUnits(product.name)}
              </h1>

              {/* Scene-First Story Lead: 1. The Moment -> 2. One Short Benefit */}
              <div
                data-testid="pdp-scene-story"
                className="mb-3 rounded-2xl border border-primary/25 bg-primary/[0.06] px-3.5 py-2.5 space-y-0.5"
              >
                <p className="font-display text-sm font-semibold text-foreground leading-snug">
                  {getProductSceneMoment(product, isRTL)}
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {getShortProductBenefit(product, isRTL)}
                </p>
              </div>

              {/* Purchase Block — Price, discount, stock, and shipping clarity near top */}
              <div
                ref={purchaseCardRef}
                data-testid="product-purchase-card"
                className="order-1 lg:order-1 azka-glass rounded-2xl p-3.5 sm:p-4 mb-3.5"
              >
                {/* Cohesive Price + Stock + Shipping Unit */}
                <div className="mb-4 space-y-2 pb-3.5 border-b border-border/60">
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span
                      className="font-display text-2xl sm:text-3xl font-bold text-foreground tabular-nums"
                      dir={isRTL ? 'rtl' : 'ltr'}
                      style={{ unicodeBidi: 'isolate' }}
                    >
                      {formatPrice(product.price)}
                    </span>
                    {discount > 0 && product.original_price && (
                      <span
                        className="text-base sm:text-lg azka-old-price"
                        dir={isRTL ? 'rtl' : 'ltr'}
                        style={{ unicodeBidi: 'isolate' }}
                      >
                        {formatPrice(product.original_price)}
                      </span>
                    )}
                    {discount > 0 && (
                      <span className="rounded-full bg-destructive/15 border border-destructive/30 px-2.5 py-0.5 text-xs font-bold text-destructive tabular-nums">
                        {t('save')} {discount}%
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex items-center gap-1.5">
                      {saved ? <span className="text-muted-foreground">{availability}{product.recoveryGroupImage && (isRTL ? " · صورة المجموعة" : " · Group photo")}</span> : product.stock > 0 ? (
                        <>
                          <CheckedIcon size={16} strokeWidth={2} className="text-success" />
                          <span className="text-success font-semibold">{t('inStock')} ({product.stock} {t('available')})</span>
                        </>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-destructive/15 border border-destructive/30 px-3 py-0.5 text-xs font-semibold text-destructive">
                          {t('outOfStock')}
                        </span>
                      )}
                    </div>
                    <Link
                      to="/legal/shipping"
                      className="inline-flex items-center min-h-[44px] lg:min-h-0 text-xs text-muted-foreground hover:text-primary underline-offset-4 hover:underline"
                    >
                      {shippingFlat > 0
                        ? (isRTL
                            ? `الشحن عند الدفع (${formatPrice(shippingFlat)}${shippingThreshold > 0 ? ` · مجاني فوق ${formatPrice(shippingThreshold)}` : ''})`
                            : `Shipping at checkout (${formatPrice(shippingFlat)}${shippingThreshold > 0 ? ` · free over ${formatPrice(shippingThreshold)}` : ''})`)
                        : (isRTL ? 'يُحسب الشحن عند الدفع' : 'Shipping calculated at checkout')}
                    </Link>
                  </div>
                </div>

                {/* Variant selector */}
                {hasVariants && (
                  <div className="mb-4">
                    <p className="text-sm font-medium mb-2 text-foreground">
                      {variantAxis === 'color'
                        ? (isRTL ? 'اللون' : 'Color')
                        : variantAxis === 'channels'
                          ? (isRTL ? 'عدد المفاتيح / الخيار' : 'Channels / Option')
                          : (isRTL ? 'الخيار' : 'Option')}
                      {activeProduct.variant_label && (
                        <span
                          dir={getTextDirection(activeProduct.variant_label)}
                          style={{ unicodeBidi: 'isolate' }}
                          className="text-foreground/75 font-normal"
                        >
                          {' '} : {isolateBidiUnits(activeProduct.variant_label)}
                        </span>
                      )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {familyVariants.map((v) => {
                        const isSelected = v.id === product.id;
                        const oos = v.stock === 0;
                        const labelText = v.variant_label || v.name;
                        return (
                          <button
                            key={v.id}
                            onClick={() => setSelectedVariantId(v.id)}
                            disabled={oos}
                            dir={getTextDirection(labelText)}
                            style={{ unicodeBidi: 'isolate' }}
                            className={cn(
                              "min-h-[44px] lg:min-h-0 px-3.5 py-1.5 rounded-full border text-sm transition font-medium",
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                : "border-border hover:border-primary/50 text-foreground bg-card",
                              oos && "opacity-40 line-through cursor-not-allowed"
                            )}
                          >
                            {isolateBidiUnits(labelText)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity Stepper + Add to Cart + Buy Now */}
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-4">
                    <div className="flex h-12 items-center rounded-full border border-border bg-card shrink-0">
                      <button
                        type="button"
                        aria-label={isRTL ? 'تقليل الكمية' : 'Decrease quantity'}
                        className="grid h-12 w-11 place-items-center text-foreground/80 hover:text-foreground disabled:opacity-40"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={unavailable || quantity <= 1}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-foreground">{quantity}</span>
                      <button
                        type="button"
                        aria-label={isRTL ? 'زيادة الكمية' : 'Increase quantity'}
                        className="grid h-12 w-11 place-items-center text-foreground/80 hover:text-foreground disabled:opacity-40"
                        onClick={() => setQuantity((q) => saved ? q + 1 : Math.min(product.stock || 1, q + 1))}
                        disabled={unavailable || (!saved && quantity >= product.stock)}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <Button
                      size="lg"
                      {...addCartTrigger}
                      className="flex-1 sm:flex-none gap-2 rounded-full h-12 px-5 sm:px-7 text-sm sm:text-base font-semibold bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 shadow-[0_0_24px_-6px_rgba(45,212,191,0.6)] border-0"
                      onClick={handleAddToCart}
                      disabled={unavailable}
                    >
                      <ShoppingCartIcon ref={addCartRef} size={20} strokeWidth={2} />
                      {t('addToCart')}
                    </Button>

                    <Button
                      size="lg"
                      variant="outline"
                      data-testid="buy-now-btn"
                      className="w-full sm:w-auto sm:flex-1 lg:flex-none gap-2 rounded-full h-12 px-5 sm:px-6 text-sm sm:text-base font-semibold border-primary/45 text-foreground hover:bg-primary/15 hover:border-primary"
                      onClick={handleBuyNow}
                      disabled={unavailable}
                    >
                      <Zap className="h-4 w-4 text-primary shrink-0" />
                      {isRTL ? 'اشترِ الآن' : 'Buy Now'}
                    </Button>
                  </div>

                  {/* Out-of-stock next actions */}
                  {unavailable && (
                    <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-foreground/90 font-medium">
                        {isRTL ? 'غير متوفر حالياً — اسأل عن موعد التوفر أو تصفح بدائل مشابهة:' : 'Currently out of stock — ask about restock or browse alternatives:'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                            isRTL ? `مرحباً، متى سيتوفر منتج: ${product.name}؟` : `Hi AzkaSmart, when will ${product.name} be back in stock?`,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center min-h-[44px] lg:min-h-[32px] px-3 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-semibold"
                        >
                          {isRTL ? 'اسأل عبر واتساب' : 'Ask on WhatsApp'}
                        </a>
                        <Link
                          to={product.category?.slug ? `/products?category=${encodeURIComponent(product.category.slug)}` : '/products'}
                          className="inline-flex items-center min-h-[44px] lg:min-h-[32px] px-3 rounded-full border border-border bg-card text-foreground font-medium hover:border-primary/50"
                        >
                          {isRTL ? 'تصفح الفئة' : 'Browse Category'}
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Trust badges inline */}
                  <div className="flex flex-wrap gap-3 sm:gap-4 pt-1">
                    {trustBadges.map((badge) => {
                      const BadgeIcon = badge.icon;
                      return (
                        <div key={badge.label} className="flex items-center gap-1.5 text-xs text-foreground/80 font-medium">
                          {badge.animated ? (
                            <BadgeIcon size={15} strokeWidth={2} className="text-primary" />
                          ) : (
                            <BadgeIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                          )}
                          <span>{badge.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Merchant trust policy links */}
                  <div className="mt-3 pt-2.5 border-t border-border/50 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <Link to="/legal/shipping" className="inline-flex min-h-[36px] items-center hover:text-primary underline-offset-4 hover:underline">
                      {isRTL ? 'الشحن' : 'Shipping'}
                    </Link>
                    <Link to="/legal/refund" className="inline-flex min-h-[36px] items-center hover:text-primary underline-offset-4 hover:underline">
                      {isRTL ? 'الإرجاع والاسترداد' : 'Returns'}
                    </Link>
                    <Link to="/legal/warranty" className="inline-flex min-h-[36px] items-center hover:text-primary underline-offset-4 hover:underline">
                      {isRTL ? 'الضمان' : 'Warranty'}
                    </Link>
                    <Link to="/services" className="inline-flex min-h-[36px] items-center hover:text-primary underline-offset-4 hover:underline">
                      {isRTL ? 'التركيب المعتمد' : 'Installation'}
                    </Link>
                    <Link to="/contact" className="inline-flex min-h-[36px] items-center hover:text-primary underline-offset-4 hover:underline">
                      {isRTL ? 'تواصل معنا' : 'Contact'}
                    </Link>
                  </div>
                </div>
              </div>

              {/* Quick Jump Pills to Specs / Compatibility Tabs */}
              <div className="order-2 flex flex-wrap items-center gap-2 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveInfoTab('specs');
                    document.getElementById('pdp-tabs-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[38px] rounded-full border border-border/80 bg-card/80 px-3 text-xs font-semibold text-foreground/85 hover:border-primary/50 hover:text-primary transition-colors"
                >
                  <span>{isRTL ? 'البروتوكول والمواصفات' : 'Protocol & Specs'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveInfoTab('compatibility');
                    document.getElementById('pdp-tabs-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[38px] rounded-full border border-border/80 bg-card/80 px-3 text-xs font-semibold text-foreground/85 hover:border-primary/50 hover:text-primary transition-colors"
                >
                  <span>{isRTL ? 'التوافق والنيوترال' : 'Compatibility & Wiring'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Details, Specs/Protocol, Compatibility & Delivery organized cleanly in Tabs */}
          <div id="pdp-tabs-anchor" className="scroll-mt-24">
            <Tabs
              value={activeInfoTab}
              onValueChange={(v) => setActiveInfoTab(v as 'details' | 'specs' | 'compatibility' | 'delivery')}
              dir={isRTL ? 'rtl' : 'ltr'}
              data-testid="pdp-info-tabs"
              className="mt-8"
            >
              <TabsList className="w-full sm:w-auto h-auto p-1 rounded-2xl bg-card/80 border border-border/75 grid grid-cols-2 sm:inline-flex gap-1">
                <TabsTrigger
                  value="details"
                  className="min-h-[44px] rounded-xl px-4 text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  {isRTL ? 'التفاصيل' : 'Details'}
                </TabsTrigger>
                <TabsTrigger
                  value="specs"
                  className="min-h-[44px] rounded-xl px-4 text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  {isRTL ? 'المواصفات والبروتوكول' : 'Specs & Protocol'}
                </TabsTrigger>
                <TabsTrigger
                  value="compatibility"
                  className="min-h-[44px] rounded-xl px-4 text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  {isRTL ? 'التوافق والمنصات' : 'Compatibility'}
                </TabsTrigger>
                <TabsTrigger
                  value="delivery"
                  className="min-h-[44px] rounded-xl px-4 text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  {isRTL ? 'التوصيل والتركيب' : 'Delivery & Install'}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="mt-4 space-y-4">
                <div data-testid="pdp-short-summary" className="rounded-2xl azka-glass p-5 space-y-2.5">
                  <p className="text-sm text-foreground/90 leading-relaxed">
                    {saved ? product.name : answerSummary.summary}
                  </p>
                  <ul className="space-y-1.5">
                    {productHighlights.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2 text-xs sm:text-sm text-muted-foreground">
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {sanitizedDescriptionHtml && (
                  <div
                    dir={hasArabicDescription ? "rtl" : getTextDirection(plainDescriptionText)}
                    style={{ unicodeBidi: 'isolate' }}
                    className={cn(
                      "rounded-2xl azka-glass p-5 sm:p-6 product-description text-sm sm:text-base text-foreground/85 whitespace-pre-line break-words leading-relaxed",
                      hasArabicDescription ? "text-right" : isRTL ? "text-left" : undefined,
                      "[&_p]:mb-3 [&_p:last-child]:mb-0",
                      "[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-4 [&_h3]:mb-2",
                      "[&_h4]:text-base [&_h4]:font-semibold [&_h4]:text-foreground [&_h4]:mt-3 [&_h4]:mb-1.5",
                      "[&_ul]:list-disc [&_ul]:ps-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:ps-5 [&_ol]:my-2 [&_li]:my-1",
                      "[&_strong]:font-semibold [&_strong]:text-foreground [&_b]:font-semibold [&_b]:text-foreground",
                      "[&_a]:text-primary [&_a]:underline [&_a:hover]:opacity-80",
                      "[&_img]:max-w-full [&_img]:h-auto [&_img]:my-3 [&_img]:rounded-xl [&_img]:block"
                    )}
                    dangerouslySetInnerHTML={{ __html: sanitizedDescriptionHtml }}
                  />
                )}
              </TabsContent>

              <TabsContent value="specs" className="mt-4">
                <div className="rounded-2xl azka-glass p-5 sm:p-6 space-y-4">
                  {protocolTokens.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-border/50">
                      <span className="text-xs font-semibold text-muted-foreground me-1">
                        {isRTL ? 'البروتوكول:' : 'Protocol:'}
                      </span>
                      {protocolTokens.map(({ name, icon: Icon, bg, fg, description }) => (
                        <span
                          key={name}
                          title={description}
                          aria-label={description}
                          dir="ltr"
                          style={{ unicodeBidi: 'isolate' }}
                          className={cn(
                            'inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium',
                            bg,
                            fg
                          )}
                        >
                          {name === 'Wi-Fi' ? (
                            <WifiIcon size={14} strokeWidth={2.2} />
                          ) : name === 'Bluetooth' ? (
                            <BluetoothConnectedIcon size={14} strokeWidth={2.2} />
                          ) : (
                            <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
                          )}
                          <span className="leading-none">{name}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <h3 className="font-display text-base font-semibold text-foreground">{t('specifications')}</h3>
                  <dl className="divide-y divide-border/50">
                    {displayBrand && (
                      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 py-2.5 first:pt-0 text-sm">
                        <dt className="text-foreground/75 font-medium shrink-0">{isRTL ? 'العلامة التجارية' : 'Brand'}</dt>
                        <dd dir="ltr" style={{ unicodeBidi: 'isolate' }} className="font-medium text-foreground sm:text-end">{displayBrand}</dd>
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 py-2.5 text-sm">
                      <dt className="text-foreground/75 font-medium shrink-0">{isRTL ? 'الضمان' : 'Warranty'}</dt>
                      <dd className="font-medium text-foreground sm:text-end">{warrantyBadgeLabel}</dd>
                    </div>
                    {formattedSpecs.map(([label, val]) => {
                      const valDir = getTextDirection(val);
                      return (
                        <div key={label} className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 py-2.5 last:pb-0 text-sm">
                          <dt className="text-foreground/75 font-medium shrink-0">{label}</dt>
                          <dd
                            dir={valDir}
                            style={{ unicodeBidi: 'isolate' }}
                            className="font-medium text-foreground sm:text-end break-words"
                          >
                            {isolateBidiUnits(val)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              </TabsContent>

              <TabsContent value="compatibility" className="mt-4 space-y-3">
                <CompatibilityStrip info={compatibilityInfo} />
                <div className="rounded-2xl azka-glass p-4 sm:p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {isRTL
                    ? 'هل تريد التأكد من توافق سلك النيوترال أو سماكة الباب المصفح قبل الطلب؟ أرسل صورة العلبة أو الباب على واتساب 01501896456 ليراجعها مهندسونا.'
                    : 'Unsure about your switch box neutral wire or armored door slab thickness? Send a quick photo on WhatsApp 01501896456 and our engineers will confirm fitment.'}
                </div>
              </TabsContent>

              <TabsContent value="delivery" className="mt-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-5 rounded-2xl azka-glass" {...deliveryTrigger}>
                    <div className="flex items-center gap-2 text-sm mb-2">
                      <TruckElectricIcon ref={deliveryTruckRef} size={18} strokeWidth={2} className="text-primary" />
                      <span className="font-semibold text-foreground">{isRTL ? 'التوصيل داخل مصر' : 'Delivery Across Egypt'}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                      {isRTL ? 'القاهرة والجيزة: ١-٣ أيام عمل | الإسكندرية: ٢-٤ أيام عمل | باقي المحافظات: ٣-٧ أيام عمل' : 'Greater Cairo: 1-3 business days | Alexandria: 2-4 business days | Other governorates: 3-7 business days'}
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl azka-glass border border-primary/25 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground mb-1">
                        {isRTL ? 'وفّر أكثر مع الباقات الجاهزة' : 'Save more with bundles'}
                      </p>
                      <p className="text-xs text-foreground/80 leading-relaxed">
                        {isRTL ? 'تركيب مجاني في القاهرة فقط — تُطبّق الشروط والأحكام' : 'Free installation in Cairo only — terms and conditions apply'}
                      </p>
                    </div>
                    <Link to="/bundles" className="inline-flex items-center self-start">
                      <Button variant="outline" size="sm" className="rounded-full min-h-[44px] lg:min-h-0 lg:h-9 text-xs px-4">
                        {isRTL ? 'عرض الباقات' : 'View Bundles'}
                        <ArrowRight className={cn("ms-1 h-3 w-3", isRTL && "rotate-180")} />
                      </Button>
                    </Link>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {!saved && <CompleteYourSetup mainProduct={product} mainQuantity={quantity} />}

          {!saved && <FaqSection
            title={
              isRTL
                ? `الأسئلة الشائعة حول ${product.name}`
                : `Quick FAQ: ${product.name}`
            }
            items={productFaqs}
            defaultOpenAll={false}
            className="mt-10"
          />}
        </div>

        {/* Sticky Buy Bar on Scroll (Desktop + Mobile) */}
        <div
          data-testid="mobile-sticky-add-to-cart"
          data-sticky-visible={scrolledPastBuyCard ? 'true' : 'mobile-only'}
          className={cn(
            "fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-2xl border-t border-primary/25 px-3 py-2.5 shadow-[0_-10px_35px_rgba(0,0,0,0.4)] transition-transform duration-200",
            scrolledPastBuyCard ? "translate-y-0" : "translate-y-0 lg:translate-y-full lg:pointer-events-none"
          )}
        >
          <div className="container max-w-6xl px-0 sm:px-4 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hidden sm:block h-11 w-11 shrink-0 rounded-xl overflow-hidden">
                <SmartProductImage
                  src={activeImageUrl}
                  alt={product.name}
                  variant="thumb"
                  sizes="44px"
                  className="h-full w-full rounded-xl"
                />
              </div>
              <div className="min-w-0">
                <div
                  dir={getTextDirection(product.name)}
                  style={{ unicodeBidi: 'isolate' }}
                  className="hidden md:block text-xs font-semibold text-foreground/85 truncate max-w-[260px] lg:max-w-sm"
                >
                  {isolateBidiUnits(product.name)}
                </div>
                <div className="flex items-center gap-2">
                  <div className="font-display text-sm sm:text-base font-bold text-foreground leading-tight tabular-nums" dir={isRTL ? 'rtl' : 'ltr'} style={{ unicodeBidi: 'isolate' }}>
                    {formatPrice(product.price * quantity)}
                  </div>
                  <div className={cn('text-[11px] font-semibold leading-tight', saved ? 'text-muted-foreground' : product.stock > 0 ? 'text-success' : 'text-destructive')}>
                    {saved ? (isRTL?'تأكيد التوافر':'Check availability') : product.stock > 0 ? t('inStock') : t('outOfStock')}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 justify-end">
              <div className="hidden sm:flex h-11 items-center rounded-full border border-border bg-card shrink-0">
                <button
                  type="button"
                  aria-label={isRTL ? 'تقليل الكمية' : 'Decrease quantity'}
                  className="grid h-11 w-10 place-items-center text-foreground/80 hover:text-foreground disabled:opacity-40"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={unavailable || quantity <= 1}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-5 text-center text-xs sm:text-sm font-semibold text-foreground">{quantity}</span>
                <button
                  type="button"
                  aria-label={isRTL ? 'زيادة الكمية' : 'Increase quantity'}
                  className="grid h-11 w-10 place-items-center text-foreground/80 hover:text-foreground disabled:opacity-40"
                  onClick={() => setQuantity((q) => saved ? q + 1 : Math.min(product.stock || 1, q + 1))}
                  disabled={unavailable || (!saved && quantity >= product.stock)}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button
                {...stickyCartTrigger}
                className="h-11 min-h-[44px] rounded-full gap-1.5 px-4 sm:px-5 text-xs sm:text-sm font-semibold whitespace-nowrap bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 shadow-[0_0_20px_-6px_rgba(45,212,191,0.55)] border-0"
                onClick={handleAddToCart}
                disabled={unavailable}
              >
                <ShoppingCartIcon ref={stickyCartRef} size={15} strokeWidth={2} />
                <span>{t('addToCart')}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                aria-label={isRTL ? 'اشترِ الآن' : 'Buy Now'}
                title={isRTL ? 'اشترِ الآن' : 'Buy Now'}
                className="h-11 min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-full border-primary/50 text-foreground hover:bg-primary/15 shrink-0 gap-1 text-xs font-semibold whitespace-nowrap"
                onClick={handleBuyNow}
                disabled={unavailable}
              >
                <Zap className="h-4 w-4 text-primary shrink-0" />
                <span className="hidden sm:inline">{isRTL ? 'اشترِ الآن' : 'Buy Now'}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Fullscreen Picture Modal to see the entire photo in high-resolution detail */}
        {lightboxOpen && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-8 animate-in fade-in-0 duration-200"
            onClick={() => setLightboxOpen(false)}
          >
            <div
              className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="absolute -top-12 end-0 min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-all"
                aria-label="Close"
              >
                <X className="h-6 w-6" />
              </button>

              {/* Big Uncropped Picture (swipeable on mobile) */}
              <div
                className="w-full max-h-[78vh] flex items-center justify-center overflow-hidden rounded-2xl bg-black/40 p-2 touch-pan-y"
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (t) lightboxSwipeStart.current = { x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  const start = lightboxSwipeStart.current;
                  lightboxSwipeStart.current = null;
                  if (!start || validImages.length <= 1) return;
                  const t = e.changedTouches[0];
                  if (!t) return;
                  const dx = t.clientX - start.x;
                  const dy = t.clientY - start.y;
                  if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    const step = isRTL ? (dx > 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
                    const curIdx = Math.max(0, validImages.indexOf(activeImageUrl));
                    setActiveMediaIndex((curIdx + step + validImages.length) % validImages.length);
                  }
                }}
              >
                <img
                  src={activeImageUrl}
                  alt={product.name}
                  className="max-h-[75vh] max-w-full object-contain drop-shadow-2xl select-none"
                />
              </div>

              {/* Prev / Next controls if multiple images */}
              {validImages.length > 1 && (
                <div className="flex items-center gap-3 mt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-[44px] lg:min-h-0 lg:h-9 px-3 rounded-full"
                    onClick={() => {
                      const curIdx = Math.max(0, validImages.indexOf(activeImageUrl));
                      const prevIdx = (curIdx - 1 + validImages.length) % validImages.length;
                      setActiveMediaIndex(prevIdx);
                    }}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="text-xs">{isRTL ? 'السابق' : 'Previous'}</span>
                  </Button>
                  <span className="text-xs text-white/70 font-medium">
                    {Math.max(0, validImages.indexOf(activeImageUrl)) + 1} / {validImages.length}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-[44px] lg:min-h-0 lg:h-9 px-3 rounded-full"
                    onClick={() => {
                      const curIdx = Math.max(0, validImages.indexOf(activeImageUrl));
                      const nextIdx = (curIdx + 1) % validImages.length;
                      setActiveMediaIndex(nextIdx);
                    }}
                  >
                    <span className="text-xs">{isRTL ? 'التالي' : 'Next'}</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </Layout>
    </>
  );
};

export default ProductDetail;
