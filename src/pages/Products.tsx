import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  X,
  LayoutGrid,
  Lightbulb,
  Lock,
  Camera,
  Blinds,
  Thermometer,
  Plug,
  Radio,
  Router,
  Shield,
  RotateCcw,
  Wrench,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import WhatsappIcon from '@/components/icons/whatsapp-icon';
import {
  MAINTENANCE_WHATSAPP_DISPLAY,
  MAINTENANCE_WHATSAPP_URL,
  useMaintenanceBanner,
} from '@/hooks/useMaintenanceBanner';
import SlidersHorizontalIcon from '@/components/icons/sliders-horizontal-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { Layout } from '@/components/layout/Layout';
import { ProductCard } from '@/components/products/ProductCard';
import { SearchBar } from '@/components/products/SearchBar';
import { ProductFilters, defaultFilters, FilterState } from '@/components/products/ProductFilters';
import { SortSelect } from '@/components/products/SortSelect';
import { Button } from '@/components/ui/button';
import { StateCard } from '@/components/ui/state-card';
import { AnswerFirstSummary } from '@/components/aeo/AnswerFirstSummary';
import { FaqSection } from '@/components/aeo/FaqSection';
import { buildBreadcrumbSchema, SITE_URL } from '@/lib/aeo';
import { getCategoryAeo } from '@/lib/aeoContent';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { supabase } from '@/integrations/supabase/client';
import { Category } from '@/types/store';
import { useLanguage } from '@/lib/i18n';
import { normalizeBrand } from '@/lib/brands';
import {
  getLocalizedCategoryName,
  getPublicShopCategories,
  sortCategories,
} from '@/lib/categories';
import { useBrowseCatalog } from '@/hooks/useBrowseCatalog';
import { matchCatalog, readCatalogFilters } from '@/lib/catalogSearch';
import { SMART_ROOMS, isRoomId, matchesProductRoom, type RoomId } from '@/lib/rooms';
import { cn } from '@/lib/utils';

type QuickProtoId = 'matter' | 'zigbee' | 'wifi';

function isQuickProtoId(value: string | null | undefined): value is QuickProtoId {
  return value === 'matter' || value === 'zigbee' || value === 'wifi';
}

function getCategoryTileIcon(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes('switch') || s.includes('light')) return Lightbulb;
  if (s.includes('lock')) return Lock;
  if (s.includes('camera') || s.includes('intercom')) return Camera;
  if (s.includes('curtain') || s.includes('blind')) return Blinds;
  if (s.includes('climate') || s.includes('energy')) return Thermometer;
  if (s.includes('plug')) return Plug;
  if (s.includes('sensor')) return Radio;
  if (s.includes('hub') || s.includes('network')) return Router;
  if (s.includes('security')) return Shield;
  return LayoutGrid;
}

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    searchParams.get('category')
  );
  const initialRoomParam = searchParams.get('room');
  const [selectedRoom, setSelectedRoom] = useState<RoomId | null>(
    isRoomId(initialRoomParam) ? initialRoomParam : null
  );
  const initialProtoParam = searchParams.get('protocol')?.toLowerCase();
  const [quickProtocol, setQuickProtocol] = useState<QuickProtoId | null>(
    isQuickProtoId(initialProtoParam) ? initialProtoParam : null
  );
  const [filters, setFilters] = useState<FilterState>({
    ...defaultFilters,
    priceRange: [readCatalogFilters(searchParams).minPrice ?? 0, readCatalogFilters(searchParams).maxPrice ?? 150000],
    brands: searchParams.getAll('brand').filter(Boolean),
  });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(32);
  const { t, isRTL } = useLanguage();
  const { enabled: maintenanceEnabled } = useMaintenanceBanner();
  const { iconRef: filterIconRef, triggerProps: filterTrigger } = useAnimatedIconTrigger();

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category'));
    const paramRoom = searchParams.get('room');
    setSelectedRoom(isRoomId(paramRoom) ? paramRoom : null);
    const paramProto = searchParams.get('protocol')?.toLowerCase();
    setQuickProtocol(isQuickProtoId(paramProto) ? paramProto : null);
  }, [searchParams]);

  useEffect(() => {
    setVisibleCount(32);
  }, [selectedCategory, selectedRoom, quickProtocol, search, filters.brands, filters.protocols, filters.availability, filters.sortBy, filters.priceRange]);

  const { data: liveCategories } = useQuery({
    queryKey: ['categories'],
    staleTime: 60 * 1000,
    retry: maintenanceEnabled ? false : 3,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw error;
      return sortCategories((data ?? []) as Category[]);
    },
  });

  const {
    data: products = [],
    index: catalogIndex,
    isLoading,
    isError: productsError,
    refetch: refetchProducts,
    archived,
  } = useBrowseCatalog({ retry: maintenanceEnabled ? false : 1 });
  const rawCategories = useMemo(() => archived
    ? Array.from(new Map(products.flatMap(p=>p.category ? [[p.category.id,p.category] as const] : [])).values())
    : liveCategories, [archived, products, liveCategories]);

  // Public shop category filter: ONLY active categories (never Uncategorized) with >= 1 published product, in sort_order
  const categories = useMemo(
    () => getPublicShopCategories(rawCategories ?? [], products),
    [rawCategories, products]
  );

  // Derive available brands/protocols from loaded products
  const availableBrands = useMemo(() => {
    if (!products) return [];
    return [...new Set(products.map((p) => normalizeBrand(p.brand)).filter(Boolean))].sort((a, b) =>
      String(a).localeCompare(String(b))
    ) as string[];
  }, [products]);

  const availableProtocols = useMemo(() => {
    if (!products) return [];
    return [...new Set(products.map((p) => p.protocol).filter(Boolean))] as string[];
  }, [products]);

  const maxPrice = useMemo(() => {
    if (!products) return 150000;
    const urlRange = readCatalogFilters(searchParams);
    return Math.max(...products.map((p) => p.price), 150000, urlRange.minPrice ?? 0, urlRange.maxPrice ?? 0);
  }, [products, searchParams]);

  // Category product counts for visual category tiles
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) || 0) + 1);
    }
    return counts;
  }, [products]);

  // Apply all filters, search, sorting
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    let result = [...products];

    // Category filter (real DB category match takes priority over legacy solution shortcuts)
    if (selectedCategory) {
      const matchedRealCat = rawCategories?.find(
        (c) => c.slug === selectedCategory || c.id === selectedCategory
      );
      if (matchedRealCat) {
        result = result.filter(
          (p) =>
            p.category_id === matchedRealCat.id ||
            p.category?.slug === matchedRealCat.slug
        );
      } else if (selectedCategory === 'lighting') {
        result = result.filter(
          (p) =>
            p.category?.slug === 'smart-switches' ||
            p.name.toLowerCase().includes('switch') ||
            p.name.toLowerCase().includes('light') ||
            p.name.toLowerCase().includes('dimmer')
        );
      } else if (selectedCategory === 'security') {
        result = result.filter(
          (p) =>
            p.category?.slug === 'smart-locks' ||
            p.category?.slug === 'smart-sensors' ||
            p.name.toLowerCase().includes('lock') ||
            p.name.toLowerCase().includes('camera') ||
            p.name.toLowerCase().includes('sensor')
        );
      } else if (selectedCategory === 'energy') {
        result = result.filter(
          (p) =>
            p.category?.slug === 'smart-plugs' ||
            p.name.toLowerCase().includes('plug') ||
            p.name.toLowerCase().includes('meter') ||
            p.name.toLowerCase().includes('power')
        );
      } else if (selectedCategory === 'climate') {
        result = result.filter(
          (p) =>
            p.name.toLowerCase().includes('thermostat') ||
            p.name.toLowerCase().includes('temperature') ||
            p.name.toLowerCase().includes('ac ') ||
            p.name.toLowerCase().includes('remote')
        );
      } else if (selectedCategory === 'curtains') {
        result = result.filter(
          (p) =>
            p.name.toLowerCase().includes('curtain') ||
            p.name.toLowerCase().includes('blind') ||
            p.name.toLowerCase().includes('roller') ||
            p.name.toLowerCase().includes('motor')
        );
      } else {
        result = result.filter(
          (p) =>
            p.category?.slug === selectedCategory ||
            p.category_id === selectedCategory
        );
      }
    }

    // Same bilingual / fuzzy relevance ranking used by the homepage suggestions.
    if (search.trim()) {
      const selected = new Set(result.map(p => p.id));
      result = matchCatalog(catalogIndex, search).matches
        .map(hit => hit.product).filter(p => selected.has(p.id));
    }

    // Price range
    result = result.filter(
      (p) => p.price >= filters.priceRange[0] && p.price <= filters.priceRange[1]
    );

    // Brands
    if (filters.brands.length > 0) {
      result = result.filter((p) => p.brand && filters.brands.includes(p.brand));
    }

    // Protocols (sidebar exact + quick tactile chips)
    if (filters.protocols.length > 0) {
      result = result.filter((p) => p.protocol && filters.protocols.includes(p.protocol));
    }
    if (quickProtocol) {
      result = result.filter((p) => {
        const text = `${p.protocol || ''} ${p.name || ''}`.toLowerCase();
        if (quickProtocol === 'matter') return /matter/.test(text);
        if (quickProtocol === 'zigbee') return /zigbee/.test(text);
        return /wi-fi|wifi/.test(text);
      });
    }

    // Room filter
    if (selectedRoom) {
      result = result.filter((p) => matchesProductRoom(p, selectedRoom));
    }

    // Availability is unknown in a dated snapshot.
    if (!archived && filters.availability === 'in-stock') {
      result = result.filter((p) => p.stock > 0);
    } else if (!archived && filters.availability === 'out-of-stock') {
      result = result.filter((p) => p.stock === 0);
    }

    // Sorting
    switch (filters.sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'name-asc':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'featured':
      default:
        if (!search.trim()) result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        break;
    }

    return result;
  }, [archived, products, catalogIndex, rawCategories, search, selectedCategory, selectedRoom, quickProtocol, filters]);

  const urlBrandKey = searchParams.getAll('brand').filter(Boolean).join('\0');
  const urlPrices = readCatalogFilters(searchParams);
  const minUrlPrice = urlPrices.minPrice;
  const maxUrlPrice = urlPrices.maxPrice;
  useEffect(() => {
    const nextBrands = urlBrandKey ? urlBrandKey.split('\0') : [];
    const nextRange: [number, number] = [minUrlPrice ?? 0, maxUrlPrice ?? maxPrice];
    setFilters(previous => ({
      ...previous, brands: nextBrands, priceRange: nextRange,
    }));
  }, [urlBrandKey, minUrlPrice, maxUrlPrice, maxPrice]);

  const handleFiltersChange = useCallback((next: FilterState) => {
    setFilters(next);
    setSearchParams(prev => {
      const params = new URLSearchParams(prev);
      params.delete('brand');
      next.brands.forEach(brand => params.append('brand', brand));
      if (next.priceRange[0] > 0) params.set('minPrice', String(next.priceRange[0]));
      else params.delete('minPrice');
      if (next.priceRange[1] < maxPrice) params.set('maxPrice', String(next.priceRange[1]));
      else params.delete('maxPrice');
      return params;
    }, { replace: true });
  }, [maxPrice, setSearchParams]);

  const handleQuickProtocolChange = useCallback((next: QuickProtoId | null) => {
    setQuickProtocol(next);
    setSearchParams(prev => {
      const params = new URLSearchParams(prev);
      if (next) params.set('protocol', next);
      else params.delete('protocol');
      return params;
    });
  }, [setSearchParams]);

  const handleRoomChange = useCallback((roomId: RoomId | null) => {
    setSelectedRoom(roomId);
    if (roomId) {
      setSearchParams((prev) => {
        prev.set('room', roomId);
        return prev;
      });
    } else {
      setSearchParams((prev) => {
        prev.delete('room');
        return prev;
      });
    }
  }, [setSearchParams]);

  const handleCategoryChange = useCallback((slug: string | null) => {
    setSelectedCategory(slug);
    if (slug) {
      setSearchParams((prev) => {
        prev.set('category', slug);
        return prev;
      });
    } else {
      setSearchParams((prev) => {
        prev.delete('category');
        return prev;
      });
    }
  }, [setSearchParams]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    if (value) {
      setSearchParams((prev) => { prev.set('q', value); return prev; }, { replace: true });
    } else {
      setSearchParams((prev) => { prev.delete('q'); return prev; }, { replace: true });
    }
  }, [setSearchParams]);

  const activeFilterCount =
    (selectedCategory ? 1 : 0) +
    (selectedRoom ? 1 : 0) +
    (quickProtocol ? 1 : 0) +
    filters.brands.length +
    filters.protocols.length +
    (filters.availability !== 'all' ? 1 : 0) +
    (filters.priceRange[0] > 0 || filters.priceRange[1] < maxPrice ? 1 : 0);

  const resetAllFilters = useCallback(() => {
    setSearch('');
    setSelectedCategory(null);
    setSelectedRoom(null);
    setQuickProtocol(null);
    setFilters({ ...defaultFilters, priceRange: [0, maxPrice] });
    setSearchParams((prev) => {
      prev.delete('q');
      prev.delete('category');
      prev.delete('room');
      prev.delete('protocol');
      prev.delete('brand');
      prev.delete('minPrice');
      prev.delete('maxPrice');
      return prev;
    });
  }, [maxPrice, setSearchParams]);

  const activeCategoryObj = useMemo(
    () => (selectedCategory ? rawCategories?.find((c) => c.slug === selectedCategory || c.id === selectedCategory) : undefined),
    [rawCategories, selectedCategory],
  );
  const categorySlugForSeo = activeCategoryObj?.slug || selectedCategory;
  const rawCategoryName =
    activeCategoryObj?.name ||
    (selectedCategory
      ? selectedCategory
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      : null);
  const categoryNameForDisplay = rawCategoryName
    ? getLocalizedCategoryName({ slug: categorySlugForSeo, name: rawCategoryName }, isRTL)
    : null;
  const canonicalUrl = categorySlugForSeo
    ? `${SITE_URL}/products?category=${encodeURIComponent(categorySlugForSeo)}`
    : `${SITE_URL}/products`;
  const categoryAeo = getCategoryAeo(categorySlugForSeo, categoryNameForDisplay, isRTL);
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: isRTL ? 'المنتجات' : 'Products', url: `${SITE_URL}/products` },
    ...(categorySlugForSeo && categoryNameForDisplay
      ? [{ name: categoryNameForDisplay, url: canonicalUrl }]
      : []),
  ]);



  return (
    <>
      <Helmet>
        <title>
          {categoryNameForDisplay
            ? `${categoryNameForDisplay} | AzkaSmart`
            : `${t('smartHomeProducts')} | AzkaSmart`}
        </title>
        <meta name="description" content={categoryAeo.summary} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>
      <Layout>
        <div className="container max-w-[1440px] py-24 md:py-28">
          {/* Header */}
          <div className="mb-5 rounded-2xl azka-glass p-5 sm:p-6 relative overflow-hidden">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-foreground md:text-3xl">
                  {categoryNameForDisplay
                    ? (isRTL ? `${t('smartHomeProducts')} — ${categoryNameForDisplay}` : `${categoryNameForDisplay} | Smart Home Egypt`)
                    : t('smartHomeProducts')}
                </h1>
                {archived && <p role="status" className="mt-1 text-xs text-muted-foreground">{isRTL?'أسعار ٣٠ ديسمبر ٢٠٢٦ · التوافر يتأكد قبل الدفع':'Prices from 30 Dec 2026 · Availability checked before payment'}</p>}
              </div>
              {!isLoading && !productsError && (
                <span className="inline-flex items-center self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-primary/15 border border-primary/30 text-xs font-semibold text-primary shrink-0">
                  {isRTL ? `${filteredProducts.length} منتج` : `${filteredProducts.length} Smart Devices`}
                </span>
              )}
            </div>
          </div>

          {/* Visual Category Tiles */}
          <div
            data-testid="shop-category-tiles"
            className="mb-5 flex items-center gap-2.5 overflow-x-auto pb-1.5 -mx-1 px-1"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === null}
              onClick={() => handleCategoryChange(null)}
              className={cn(
                'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-2xl border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all',
                selectedCategory === null
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-card/80 text-foreground/85 border-border/80 hover:border-primary/50',
              )}
            >
              <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('allProducts')}</span>
              {!isLoading && !productsError && (
                <span className="text-[11px] opacity-80 tabular-nums">({products.length})</span>
              )}
            </button>

            {categories.map((cat) => {
              const Icon = getCategoryTileIcon(cat.slug);
              const isSelected = selectedCategory === cat.slug;
              const count = categoryCounts.get(cat.id) || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleCategoryChange(isSelected ? null : cat.slug)}
                  className={cn(
                    'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-2xl border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all',
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-card/80 text-foreground/85 border-border/80 hover:border-primary/50',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{getLocalizedCategoryName(cat, isRTL)}</span>
                  <span className="text-[11px] opacity-80 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Sticky Mobile & Desktop Search, Sort & Quick Filter Bar */}
          <div
            data-testid="shop-sticky-filter-bar"
            className="sticky top-16 md:top-20 z-30 -mx-4 px-4 sm:mx-0 sm:px-4 py-3 mb-6 rounded-none sm:rounded-2xl bg-background/92 backdrop-blur-2xl border-y sm:border border-border/75 space-y-3 shadow-sm"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <SearchBar
                value={search}
                onChange={handleSearchChange}
                className="flex-1 md:max-w-md"
              />

              <div className="flex items-center gap-3">
                <SortSelect
                  value={filters.sortBy}
                  onChange={(sortBy) => setFilters((f) => ({ ...f, sortBy }))}
                />

                {/* Mobile filter button */}
                <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                  <SheetTrigger asChild>
                    <Button variant="outline" className="gap-2 lg:hidden relative h-11 min-w-[44px] px-4 shrink-0" {...filterTrigger}>
                      <SlidersHorizontalIcon ref={filterIconRef} size={16} strokeWidth={2} />
                      {isRTL ? 'الفلاتر' : 'Filters'}
                      {activeFilterCount > 0 && (
                        <span className={cn(
                          "absolute -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground",
                          isRTL ? "-left-2" : "-right-2",
                        )}>
                          {activeFilterCount}
                        </span>
                      )}
                    </Button>
                  </SheetTrigger>
                  <SheetContent side={isRTL ? 'right' : 'left'} className="w-[88vw] max-w-sm flex flex-col p-0">
                    <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
                      <SheetTitle>{isRTL ? 'الفلاتر' : 'Filters'}</SheetTitle>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto px-5 py-4">
                      {/* Category buttons in mobile */}
                      <div className="mb-6">
                        <h4 className="mb-3 font-display font-semibold text-foreground text-sm">{t('categories')}</h4>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant={selectedCategory === null ? 'secondary' : 'ghost'}
                            size="sm"
                            className="min-h-[44px]"
                            onClick={() => { handleCategoryChange(null); }}
                          >
                            {t('allProducts')}
                          </Button>
                          {categories?.map((category) => (
                            <Button
                              key={category.id}
                              variant={selectedCategory === category.slug ? 'secondary' : 'ghost'}
                              size="sm"
                              className="min-h-[44px]"
                              onClick={() => { handleCategoryChange(category.slug); }}
                            >
                              {getLocalizedCategoryName(category, isRTL)}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <ProductFilters
                        filters={filters}
                        onFiltersChange={handleFiltersChange}
                        availableBrands={availableBrands}
                        availableProtocols={availableProtocols}
                        maxPrice={maxPrice}
                        isMobile
                      />
                    </div>
                    <div className="p-4 border-t border-border bg-background/95 backdrop-blur">
                      <Button
                        className="w-full h-11 rounded-full font-semibold"
                        onClick={() => setMobileFiltersOpen(false)}
                      >
                        {isRTL
                          ? `تطبيق الفلاتر (${filteredProducts.length})`
                          : `Apply Filters (${filteredProducts.length})`}
                      </Button>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>

            {/* Quick Room & Protocol Chips + Reset */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {SMART_ROOMS.map((r) => {
                const active = selectedRoom === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleRoomChange(active ? null : r.id)}
                    className={cn(
                      'inline-flex items-center min-h-[44px] lg:min-h-[34px] px-3 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
                      active
                        ? 'bg-teal-400/15 text-primary border-primary/50'
                        : 'bg-card/70 text-muted-foreground border-border/75 hover:border-primary/40 hover:text-foreground',
                    )}
                  >
                    {isRTL ? r.nameAr : r.nameEn}
                  </button>
                );
              })}

              <span className="h-4 w-px bg-border/80 shrink-0" aria-hidden="true" />

              {(['matter', 'zigbee', 'wifi'] as QuickProtoId[]).map((proto) => {
                const label = proto === 'matter' ? 'Matter' : proto === 'zigbee' ? 'Zigbee' : 'Wi-Fi';
                const active = quickProtocol === proto;
                return (
                  <button
                    key={proto}
                    type="button"
                    dir="ltr"
                    aria-pressed={active}
                    onClick={() => handleQuickProtocolChange(active ? null : proto)}
                    className={cn(
                      'inline-flex items-center min-h-[44px] lg:min-h-[34px] px-3 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors',
                      active
                        ? 'bg-sky-500/20 text-sky-300 border-sky-400/60'
                        : 'bg-card/70 text-muted-foreground border-border/75 hover:border-primary/40 hover:text-foreground',
                    )}
                  >
                    {label}
                  </button>
                );
              })}

              {(activeFilterCount > 0 || search) && (
                <button
                  type="button"
                  data-testid="shop-reset-filters"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 min-h-[44px] lg:min-h-[34px] px-3 rounded-full border border-destructive/40 bg-destructive/10 text-xs font-semibold text-destructive whitespace-nowrap shrink-0 hover:bg-destructive/20 transition-colors"
                >
                  <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{isRTL ? 'مسح الكل' : 'Reset'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block space-y-6 rounded-2xl azka-glass p-4 h-fit">
              {/* Categories */}
              <div>
                <h3 className="mb-4 font-display font-semibold text-foreground">{t('categories')}</h3>
                <div className="space-y-1">
                  <Button
                    variant={selectedCategory === null ? 'secondary' : 'ghost'}
                    className="w-full justify-start text-sm"
                    size="sm"
                    onClick={() => handleCategoryChange(null)}
                  >
                    {t('allProducts')}
                  </Button>
                  {categories?.map((category) => (
                    <Button
                      key={category.id}
                      variant={selectedCategory === category.slug ? 'secondary' : 'ghost'}
                      className="w-full justify-start text-sm"
                      size="sm"
                      onClick={() => handleCategoryChange(category.slug)}
                    >
                      {getLocalizedCategoryName(category, isRTL)}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Filters */}
              <ProductFilters
                filters={filters}
                onFiltersChange={handleFiltersChange}
                availableBrands={availableBrands}
                availableProtocols={availableProtocols}
                maxPrice={maxPrice}
              />
            </aside>

            {/* Products Grid */}
            <div>
              {/* Active filters bar */}
              {(selectedCategory || search || activeFilterCount > 0) && (
                <div className="mb-6 flex flex-wrap items-center gap-2">
                  <span className="text-sm text-muted-foreground">{t('activeFilters')}</span>
                  {selectedCategory && (
                    <Button variant="secondary" size="sm" className="gap-1.5 min-h-[44px] lg:min-h-[28px] lg:h-7" onClick={() => handleCategoryChange(null)}>
                      {getLocalizedCategoryName(
                        rawCategories?.find((c) => c.slug === selectedCategory || c.id === selectedCategory) ?? {
                          slug: selectedCategory,
                          name: selectedCategory,
                        },
                        isRTL,
                      )}
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {selectedRoom && (
                    <Button variant="secondary" size="sm" className="gap-1.5 min-h-[44px] lg:min-h-[28px] lg:h-7" onClick={() => handleRoomChange(null)}>
                      {(() => {
                        const r = SMART_ROOMS.find((item) => item.id === selectedRoom);
                        return r ? (isRTL ? r.nameAr : r.nameEn) : selectedRoom;
                      })()}
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {quickProtocol && (
                    <Button variant="secondary" size="sm" className="gap-1.5 min-h-[44px] lg:min-h-[28px] lg:h-7" onClick={() => handleQuickProtocolChange(null)}>
                      {quickProtocol === 'matter' ? 'Matter' : quickProtocol === 'zigbee' ? 'Zigbee' : 'Wi-Fi'}
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {search && (
                    <Button variant="secondary" size="sm" className="gap-1.5 min-h-[44px] lg:min-h-[28px] lg:h-7" onClick={() => handleSearchChange('')}>
                      "{search}"
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {filters.brands.map((brand) => (
                    <Button
                      key={brand}
                      variant="secondary"
                      size="sm"
                      className="gap-1.5 min-h-[44px] lg:min-h-[28px] lg:h-7"
                      onClick={() => handleFiltersChange({ ...filters, brands: filters.brands.filter(b => b !== brand) })}
                    >
                      {brand}
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  ))}
                  {filters.protocols.map((protocol) => (
                    <Button
                      key={protocol}
                      variant="secondary"
                      size="sm"
                      className="gap-1.5 min-h-[44px] lg:min-h-[28px] lg:h-7"
                      onClick={() => setFilters((f) => ({ ...f, protocols: f.protocols.filter((p) => p !== protocol) }))}
                    >
                      {protocol}
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  ))}
                </div>
              )}

              {isLoading ? (
                <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-border bg-card overflow-hidden p-3 sm:p-4 space-y-3 animate-pulse"
                    >
                      <div className="aspect-square rounded-lg bg-muted" />
                      <div className="h-3 w-1/3 rounded bg-muted" />
                      <div className="h-4 w-4/5 rounded bg-muted" />
                      <div className="h-5 w-1/2 rounded bg-muted" />
                      <div className="h-10 w-full rounded-lg bg-muted" />
                    </div>
                  ))}
                </div>
                ) : productsError ? (
                maintenanceEnabled ? (
                  <div
                    role="status"
                    aria-live="polite"
                    dir={isRTL ? 'rtl' : 'ltr'}
                    className="rounded-2xl azka-glass border border-dashed border-border/80 px-5 py-12 sm:py-16 text-center"
                  >
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border bg-[#070D16] text-[#FF8A1E] border-[#FF8A1E]/35 shadow-sm">
                      <Wrench className="h-6 w-6" strokeWidth={2} />
                    </div>

                    <p className="mx-auto max-w-xl font-display text-base sm:text-xl font-bold text-foreground mb-6 leading-relaxed">
                      {isRTL ? (
                        <>
                          {'بنحدّث الموقع دلوقتي، المنتجات هترجع خلال وقت قصير. للطلب واتساب: '}
                          <a
                            href={MAINTENANCE_WHATSAPP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="font-bold text-[#FF8A1E] hover:text-[#FFA94D] underline underline-offset-4 whitespace-nowrap transition-colors"
                          >
                            {MAINTENANCE_WHATSAPP_DISPLAY}
                          </a>
                        </>
                      ) : (
                        <>
                          {"We're updating the site, products will be back shortly. WhatsApp: "}
                          <a
                            href={MAINTENANCE_WHATSAPP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="font-bold text-[#FF8A1E] hover:text-[#FFA94D] underline underline-offset-4 whitespace-nowrap transition-colors"
                          >
                            {MAINTENANCE_WHATSAPP_DISPLAY}
                          </a>
                        </>
                      )}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <a href={MAINTENANCE_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                        <Button
                          type="button"
                          className="min-h-[44px] rounded-full px-5 gap-2 bg-[#FF8A1E] hover:bg-[#FFA94D] text-[#070D16] font-semibold"
                        >
                          <WhatsappIcon size={18} strokeWidth={2} />
                          <span>{isRTL ? 'تواصل عبر واتساب' : 'Order via WhatsApp'}</span>
                        </Button>
                      </a>

                      <Link to="/bundles">
                        <Button variant="outline" className="min-h-[44px] rounded-full px-5 gap-2 font-medium">
                          <ShoppingBag className="h-4 w-4" />
                          <span>{isRTL ? 'تصفح الباقات' : 'Browse Bundles'}</span>
                        </Button>
                      </Link>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => refetchProducts()}
                        className="min-h-[44px] rounded-full px-5 gap-2 font-medium"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>{isRTL ? 'إعادة المحاولة' : 'Try Again'}</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <StateCard
                    variant="error"
                    title={isRTL ? 'تعذر تحميل المنتجات' : 'Could not load products'}
                    description={isRTL ? 'حدث خطأ أثناء تحميل الكتالوج. يمكنك المحاولة مرة أخرى أو التواصل معنا على واتساب.' : 'Something went wrong while loading the catalog. Retry or chat with our team on WhatsApp.'}
                    onRetry={() => refetchProducts()}
                    browseTo="/bundles"
                    browseLabel={isRTL ? 'تصفح الباقات' : 'Browse Bundles'}
                  />
                )
              ) : filteredProducts.length > 0 ? (
                <>
                  <p className="mb-6 text-sm text-muted-foreground">
                    {isRTL
                      ? `عرض ${Math.min(visibleCount, filteredProducts.length)} من ${filteredProducts.length} منتج`
                      : `Showing ${Math.min(visibleCount, filteredProducts.length)} of ${filteredProducts.length} ${filteredProducts.length !== 1 ? 'products' : 'product'}`}
                  </p>
                  <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredProducts.slice(0, visibleCount).map((product, idx) => (
                      <ProductCard key={product.id} product={product} priority={idx < 4} />
                    ))}
                  </div>

                  {visibleCount < filteredProducts.length && (
                    <div className="mt-8 flex justify-center">
                      <Button
                        size="lg"
                        variant="outline"
                        onClick={() => setVisibleCount((prev) => prev + 32)}
                        className="px-8 font-medium border-primary/30 hover:bg-primary/5 text-foreground"
                      >
                        {isRTL ? 'عرض المزيد من المنتجات' : 'Load More Products'} ({filteredProducts.length - visibleCount} {isRTL ? 'متبقي' : 'remaining'})
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <StateCard
                  variant="no-results"
                  title={t('noProducts')}
                  description={
                    isRTL
                      ? 'لم نعثر على منتجات مطابقة لبحثك أو الفلاتر الحالية. امسح الفلاتر أو اختر فئة أو تواصل معنا على واتساب.'
                      : 'No products matched your current search or filters. Clear filters, browse categories, or ask us on WhatsApp.'
                  }
                  onClearFilters={resetAllFilters}
                  browseTo="/bundles"
                  browseLabel={isRTL ? 'تصفح الباقات' : 'Browse Bundles'}
                />
              )}
            </div>
          </div>

          <AnswerFirstSummary
            heading={categoryAeo.heading}
            summary={categoryAeo.summary}
            compact
            className="mt-12"
          />

          <FaqSection
            title={
              categoryNameForDisplay
                ? (isRTL ? `أسئلة شائعة حول ${categoryNameForDisplay}` : `Frequently Asked Questions About ${categoryNameForDisplay}`)
                : (isRTL ? 'الأسئلة الشائعة حول منتجات أزكاسمارت' : 'Frequently Asked Questions About AzkaSmart Products')
            }
            items={categoryAeo.faqs}
            defaultOpenAll={false}
            className="mt-8"
          />
        </div>
      </Layout>
    </>
  );
};

export default Products;
