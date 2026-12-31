import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Search, X, SlidersHorizontal, ArrowRight, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useBrowseCatalog } from '@/hooks/useBrowseCatalog';
import { isSaved } from '@/lib/savedRetail';
import { catalogResultsUrl, matchCatalog, type CatalogFilters } from '@/lib/catalogSearch';
import { getLocalizedCategoryName } from '@/lib/categories';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import type { Product } from '@/types/store';

interface SearchBarProps {
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
  hero?: boolean;
}

const EXAMPLES_EN = ['Search SONOFF MINIR4M', 'Search smart locks', 'Search Zigbee sensors', 'Search EZVIZ cameras'];
const EXAMPLES_AR = ['ابحث عن SONOFF MINIR4M', 'ابحث عن قفل ذكي', 'ابحث عن حساس زيجبي', 'ابحث عن كاميرات EZVIZ'];

function useTypingPlaceholder(isRTL: boolean, animate: boolean) {
  const examples = isRTL ? EXAMPLES_AR : EXAMPLES_EN;
  const [frame, setFrame] = useState({ index: 0, length: 0, deleting: false });

  useEffect(() => {
    setFrame({ index: 0, length: 0, deleting: false });
  }, [isRTL]);

  useEffect(() => {
    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const phrase = examples[frame.index];
    const finished = frame.length >= phrase.length;
    const delay = finished && !frame.deleting ? 1700 : frame.deleting ? 35 : 75;
    const timer = window.setTimeout(() => {
      setFrame(old => {
        if (old.deleting && old.length === 0) return { index: (old.index + 1) % examples.length, length: 0, deleting: false };
        if (!old.deleting && old.length >= phrase.length) return { ...old, deleting: true };
        return { ...old, length: old.length + (old.deleting ? -1 : 1) };
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [animate, examples, frame]);

  if (!animate || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    return isRTL ? 'ابحث عن منتج أو موديل' : 'Search products or models';
  }
  return examples[frame.index].slice(0, frame.length) || (isRTL ? 'ابحث…' : 'Search…');
}

function ProductSearchRow({ product, onNavigate, dark }: { product: Product; onNavigate: () => void; dark: boolean }) {
  const { formatPrice, t, isRTL } = useLanguage();
  return (
    <Link
      to={`/products/${encodeURIComponent(product.slug)}`}
      data-testid="catalog-search-result"
      onClick={onNavigate}
      className={cn('flex min-w-0 items-center gap-2.5 px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400', dark ? 'hover:bg-white/10' : 'hover:bg-primary/10')}
    >
      <SmartProductImage src={product.image_url || product.images?.[0]} alt="" variant="thumb" sizes="48px" className="h-12 w-12 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p dir={getTextDirection(product.name)} className="line-clamp-2 text-start text-sm font-medium [overflow-wrap:anywhere]">{isolateBidiUnits(product.name)}</p>
        {product.brand && <p dir="ltr" className={cn('text-start text-[11px] truncate', dark ? 'text-slate-400' : 'text-muted-foreground')}>{product.brand}</p>}
      </div>
      <div className="shrink-0 text-end max-w-[42%]">
        <p className={cn('text-sm font-bold tabular-nums', dark ? 'text-teal-300' : 'text-primary')}>{formatPrice(product.price)}</p>
        <p className={cn('text-[11px] font-medium', isSaved(product) ? 'text-muted-foreground' : product.stock > 0 ? (dark ? 'text-emerald-300' : 'text-success') : (dark ? 'text-rose-300' : 'text-destructive'))}>
          {isSaved(product) ? (isRTL?'٣٠ ديسمبر ٢٠٢٦':'30 Dec 2026') : product.stock > 0 ? t('inStock') : t('outOfStock')}
        </p>
      </div>
    </Link>
  );
}

/** Product-only search. On the hero, Enter opens the real catalogue and preserves selected filters. */
export function SearchBar({ value, onChange, className, hero = false }: SearchBarProps) {
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [localValue, setLocalValue] = useState(value ?? '');
  const query = value ?? localValue;
  const [open, setOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<CatalogFilters>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: products, index, isLoading, isError, refetch } = useBrowseCatalog();
  const placeholder = useTypingPlaceholder(isRTL, hero && !open && !query);

  const setQuery = (next: string) => {
    setLocalValue(next);
    onChange?.(next);
  };

  const hasFilters = Boolean(filters.category || filters.brand || filters.minPrice !== undefined || filters.maxPrice !== undefined);
  const eligible = query.trim().length >= 2 || hasFilters;
  const result = useMemo(() => eligible ? matchCatalog(index, query, filters) : null, [index, query, filters, eligible]);
  const suggestions = result?.matches.slice(0, 6) ?? [];
  const categories = useMemo(() => {
    const bySlug = new Map<string, Product['category']>();
    for (const p of products ?? []) if (p.category?.slug) bySlug.set(p.category.slug, p.category);
    return [...bySlug.values()].filter((c): c is NonNullable<Product['category']> => Boolean(c)).sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);
  const brands = useMemo(() => [...new Set((products ?? []).flatMap(p => p.brand ? [p.brand] : []))].sort(), [products]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);

  const close = () => setOpen(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    close();
    if (hero) navigate(catalogResultsUrl(query, filters));
    else onChange?.(query.trim());
  };
  const priceValue = (raw: string) => raw === '' ? undefined : Math.max(0, Number(raw));
  const invalidRange = filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice;
  const fieldClass = 'min-w-0 w-full h-10 rounded-lg border border-slate-600 bg-slate-900 px-2 text-sm text-white focus-visible:ring-2 focus-visible:ring-teal-400';
  const label = isRTL ? 'بحث أزكا الذكي' : 'Azka Smart Search';
  const dropdown = open && (eligible || (hero && showFilters));

  return (
    <div ref={containerRef} dir={isRTL ? 'rtl' : 'ltr'} className={cn('relative min-w-0', open && 'z-50', className)}
      onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) close(); }}
      onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); inputRef.current?.focus(); close(); }
      }}>
      {hero && <label htmlFor="hero-product-search" className="mb-1.5 block text-start text-xs sm:text-sm font-semibold text-teal-200">{label}</label>}
      <form role="search" aria-label={label} onSubmit={event => { if (invalidRange) { event.preventDefault(); return; } submit(event); }} className={cn('relative flex items-center gap-1 rounded-2xl border px-2',
        hero ? 'min-h-[54px] bg-[#101e2c] border-teal-400/70 shadow-[0_5px_30px_-10px_rgba(45,212,191,.55)]' : 'min-h-[44px] bg-background/60 border-border/80')}>
        <Search aria-hidden className={cn('ms-1 h-5 w-5 shrink-0', hero ? 'text-teal-300' : 'text-foreground/65')} />
        <input
          id={hero ? 'hero-product-search' : 'shop-product-search'}
          ref={inputRef}
          type="search"
          autoComplete="off"
          inputMode="search"
          maxLength={200}
          aria-label={isRTL ? 'ابحث عن المنتجات' : 'Search products'}
          aria-expanded={dropdown}
          aria-controls={hero ? 'hero-search-results' : 'shop-search-results'}
          placeholder={hero ? placeholder : t('searchProducts')}
          value={query}
          onChange={event => { setQuery(event.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          data-testid={hero ? 'hero-product-search' : 'shop-product-search'}
          className={cn('min-w-0 flex-1 h-11 bg-transparent outline-none text-[16px] sm:text-sm [&::-webkit-search-cancel-button]:hidden', hero ? 'text-white placeholder:text-slate-300' : 'text-foreground placeholder:text-muted-foreground')}
        />
        {query && <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label={isRTL ? 'مسح البحث' : 'Clear search'} className="h-10 w-9 shrink-0 grid place-items-center rounded-lg hover:bg-white/10"><X className="h-4 w-4" /></button>}
        {hero && <button type="button" aria-label={isRTL ? 'فلاتر المنتجات' : 'Product filters'} aria-expanded={showFilters && open} onClick={() => { setOpen(true); setShowFilters(s => !s); }} className={cn('min-h-[44px] w-10 shrink-0 grid place-items-center rounded-xl border', hasFilters ? 'border-teal-400 text-teal-300' : 'border-slate-600 text-slate-200')}><SlidersHorizontal className="h-4 w-4" /></button>}
        {hero && <button type="submit" disabled={invalidRange} className="min-h-[44px] px-3 sm:px-5 shrink-0 rounded-xl bg-teal-400 text-slate-950 font-bold text-sm hover:bg-teal-300 disabled:opacity-40">{isRTL ? 'بحث' : 'Search'}</button>}
      </form>
      {dropdown && (
        <div id={hero ? 'hero-search-results' : 'shop-search-results'} data-testid="catalog-search-dropdown" className={cn('absolute inset-x-0 top-full mt-2 rounded-2xl border shadow-2xl overflow-hidden text-start', hero ? 'bg-[#101e2c] text-white border-teal-400/30' : 'bg-card text-foreground border-border/80')}>
          {hero && showFilters && (
            <div className="grid grid-cols-2 gap-2 border-b border-slate-700 p-3">
              <label className="min-w-0 text-xs text-slate-300 space-y-1">{isRTL ? 'الفئة' : 'Category'}
                <select className={fieldClass} aria-label={isRTL ? 'الفئة' : 'Category'} value={filters.category ?? ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value || undefined }))}>
                  <option value="">{isRTL ? 'كل الفئات' : 'All categories'}</option>
                  {categories.map(c => <option key={c.slug} value={c.slug}>{getLocalizedCategoryName(c, isRTL)}</option>)}
                </select>
              </label>
              <label className="min-w-0 text-xs text-slate-300 space-y-1">{isRTL ? 'الماركة' : 'Brand'}
                <select className={fieldClass} aria-label={isRTL ? 'الماركة' : 'Brand'} value={filters.brand ?? ''} onChange={e => setFilters(f => ({ ...f, brand: e.target.value || undefined }))}>
                  <option value="">{isRTL ? 'كل الماركات' : 'All brands'}</option>
                  {brands.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label className="min-w-0 text-xs text-slate-300 space-y-1">{isRTL ? 'أقل سعر (ج.م)' : 'Min price (EGP)'}
                <input type="number" min={0} className={fieldClass} value={filters.minPrice ?? ''} onChange={e => setFilters(f => ({ ...f, minPrice: priceValue(e.target.value) }))} />
              </label>
              <label className="min-w-0 text-xs text-slate-300 space-y-1">{isRTL ? 'أعلى سعر (ج.م)' : 'Max price (EGP)'}
                <input type="number" min={0} className={fieldClass} value={filters.maxPrice ?? ''} onChange={e => setFilters(f => ({ ...f, maxPrice: priceValue(e.target.value) }))} />
              </label>
              {invalidRange && <p role="alert" className="col-span-2 text-xs text-rose-300">{isRTL ? 'أعلى سعر يجب أن يكون أكبر من أو يساوي أقل سعر.' : 'Maximum price must be at least the minimum.'}</p>}
              {hasFilters && <button type="button" onClick={() => setFilters({})} className="col-span-2 text-start text-xs text-teal-300 min-h-8">{isRTL ? 'مسح الفلاتر' : 'Clear filters'}</button>}
            </div>
          )}
          <div className="max-h-[min(36dvh,22rem)] overflow-y-auto overscroll-contain divide-y divide-border/30">
            {eligible && !invalidRange && (isLoading ? (
              <p role="status" className="flex items-center gap-2 px-4 py-4 text-sm"><Loader2 className="h-4 w-4 animate-spin" />{isRTL ? 'جاري تحميل المنتجات…' : 'Loading live products…'}</p>
            ) : isError ? (
              <div role="status" className="px-4 py-4 text-sm">{isRTL ? 'تعذر تحميل الكتالوج.' : 'Could not load the live catalogue.'} <button type="button" className="underline" onClick={() => void refetch()}>{isRTL ? 'إعادة المحاولة' : 'Retry'}</button></div>
            ) : suggestions.length ? (
              suggestions.map(({ product }) => <ProductSearchRow key={product.id} product={product} onNavigate={close} dark={hero} />)
            ) : (
              <p role="status" className="px-4 py-4 text-sm">{isRTL ? 'مفيش منتجات مطابقة. جرّب كلمة تانية أو غيّر الفلاتر.' : 'No matching products. Try a different term or change filters.'}</p>
            ))}
          </div>
          {eligible && !invalidRange && hero && !isLoading && !isError && (
            <Link to={catalogResultsUrl(query, filters)} onClick={close} className="flex items-center justify-between min-h-[44px] px-4 border-t border-slate-700 text-sm font-semibold text-teal-300 hover:bg-white/5">
              <span>{isRTL ? 'عرض كل النتائج' : 'View all results'} ({result?.matches.length ?? 0})</span>
              <ArrowRight className={cn('h-4 w-4', isRTL && 'rotate-180')} />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
