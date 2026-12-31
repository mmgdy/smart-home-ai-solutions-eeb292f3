import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { MAINTENANCE_WHATSAPP_URL } from '@/hooks/useMaintenanceBanner';

// Dated, read-only projection. Never use these rows in the live product cache,
// bundles, basket, checkout, availability checks or payment calculations.
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, '');
const fetchSaved = async () => {
  const rows = (await import('@/data/backup-catalogue.json')).default;
  return rows.map(([route, name, category, price]) => ({
    route, name, category, price, terms: norm(name + ' ' + category + ' ' + route),
  }));
};

export function BackupCatalogue({ slug, retry }: { slug?: string; retry: () => void }) {
  const { isRTL: ar } = useLanguage();
  const [params, setParams] = useSearchParams();
  const [limit, setLimit] = useState(40);
  const { data: rows = [], isLoading, isError } = useQuery({
    queryKey: ['dated-catalogue', '2026-12-30'], queryFn: fetchSaved, staleTime: Infinity,
  });
  const q = params.get('q') || '';
  const tokens = q.split(/\s+/).map(norm).filter(Boolean);
  const categories = [...new Set(rows.map(p => p.category))].sort();
  const category = categories.find(c => norm(c) === norm(params.get('category') || '')) || '';
  const hits = rows.filter(p => slug ? p.route === slug :
    (!category || category === p.category) && tokens.every(t => p.terms.includes(t)));
  function update(k: string, v: string) {
    setLimit(40);
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  }
  const money = (p: string) => new Intl.NumberFormat(ar ? 'ar-EG' : 'en-EG', {
    style: 'currency', currency: 'EGP', minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(Number(p));
  return <Layout>
    <Helmet><meta name="robots" content="noindex,follow" /></Helmet>
    <div className="container pt-28 pb-24 max-w-5xl" dir={ar ? 'rtl' : 'ltr'}>
      <div className="mb-6 flex flex-wrap items-center gap-3 justify-between">
        <Link className="font-semibold text-primary underline" to="/products">{ar ? 'كل المنتجات' : 'All products'}</Link>
        <Button variant="outline" onClick={retry}>{ar ? 'تحديث الأسعار' : 'Retry live prices'}</Button>
      </div>
      <div role="status" className="rounded-xl bg-muted p-4 mb-6">
        {ar ? 'أسعار ٣٠ ديسمبر ٢٠٢٦. الكتالوج للعرض فقط. تأكد من السعر الحالي والتوافر قبل الطلب.' :
          'Prices from 30 December 2026. Browse only. Confirm current price and availability before ordering.'}
      </div>
      {!slug && <>
        <h1 className="font-bold text-3xl mb-4">{ar ? 'كتالوج المنتجات' : 'Product catalogue'}</h1>
        <div className="flex gap-3 flex-wrap">
          <input className="p-3 flex-1 min-w-0 w-full rounded-lg border bg-background" value={q} type="search"
            aria-label={ar ? 'بحث' : 'Search'} placeholder={ar ? 'اسم المنتج أو الموديل' : 'Product or model number'}
            onChange={e => update('q', e.target.value)} />
          <select className="p-3 max-w-full rounded-lg border bg-background" aria-label={ar ? 'الفئة' : 'Category'}
            value={category} onChange={e => update('category', e.target.value)}>
            <option value="">{ar ? 'كل الفئات' : 'All categories'}</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        {!isLoading && !isError && <p className="my-4 text-muted-foreground">{hits.length} {ar ? 'منتج' : 'products'}</p>}
      </>}
      {isLoading ? <p>{ar ? 'جاري التحميل…' : 'Loading…'}</p> : isError || !hits.length ?
        <p>{ar ? 'لا توجد بيانات مطابقة في النسخة المحفوظة.' : 'No matching entry available in the saved catalogue.'}</p> :
        slug ? <article className="border rounded-xl p-6">
          <p className="text-muted-foreground">{hits[0].category}</p>
          <h1 className="text-2xl font-bold my-4"><bdi>{hits[0].name}</bdi></h1>
          <p className="font-bold text-xl mb-6">{money(hits[0].price)}</p>
          <a className="text-primary underline" href={MAINTENANCE_WHATSAPP_URL + '?text=' + encodeURIComponent(
            (ar ? 'ممكن تأكيد السعر والتوافر؟ ' : 'Please confirm the price and availability of ') + hits[0].name
          )} rel="noopener noreferrer" target="_blank">{ar ? 'تأكيد السعر عبر واتساب' : 'Confirm price on WhatsApp'}</a>
        </article> : <>
          <div className="divide-y border rounded-xl">{hits.slice(0,limit).map(p =>
            <Link className="flex justify-between gap-4 items-center p-4 hover:bg-muted" key={p.route} to={'/products/' + p.route}>
              <span className="min-w-0 break-words"><bdi>{p.name}</bdi><small className="block text-muted-foreground">{p.category}</small></span>
              <strong className="shrink-0">{money(p.price)}</strong>
            </Link>)}</div>
          {hits.length > limit && <Button className="mt-4" onClick={() => setLimit(n => n+40)}>{ar ? 'عرض المزيد' : 'Show more'}</Button>}
        </>}
    </div>
  </Layout>;
}
