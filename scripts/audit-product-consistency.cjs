const fs = require('fs');
const path = require('path');

const SUPABASE_URL = 'https://djsibxhkfvwtjzvnjmhp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tfQAgq9bXUVRQnvZ1WjgWg_e7dF_T6W';

async function checkImageUrl(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    let res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: controller.signal });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, { method: 'GET', redirect: 'follow', signal: controller.signal });
    }
    return { ok: res.ok, status: res.status, contentType: res.headers.get('content-type') || '' };
  } catch (err) {
    return { ok: false, status: 0, error: err?.name || String(err) };
  } finally {
    clearTimeout(timer);
  }
}

(async () => {
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
  const hiddenRes = await fetch(
    `${SUPABASE_URL}/rest/v1/site_info?section=eq.products&key=eq.hidden_ids&select=value`,
    { headers },
  );
  const hiddenRows = await hiddenRes.json();
  const hiddenIds = new Set(
    Array.isArray(hiddenRows) && hiddenRows[0]?.value ? JSON.parse(hiddenRows[0].value).map(String) : [],
  );

  const all = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/products?select=id,name,slug,price,original_price,stock,image_url,images,brand,parent_id,is_published&order=id.asc`,
      { headers: { ...headers, Range: `${from}-${from + 999}` } },
    );
    const batch = await res.json();
    all.push(...batch);
    if (batch.length < 1000) break;
  }

  const pub = all.filter((p) => p.is_published !== false && !hiddenIds.has(String(p.id)));
  const fieldIssues = [];
  const imageCandidates = [];

  for (const p of pub) {
    const issues = [];
    if (!p.name || !String(p.name).trim()) issues.push('missing_name');
    if (!p.slug || !String(p.slug).trim()) issues.push('missing_slug');
    if (p.price === null || p.price === undefined || !Number.isFinite(Number(p.price)) || Number(p.price) <= 0) {
      issues.push(`invalid_price:${p.price}`);
    }
    if (p.stock === null || p.stock === undefined || !Number.isFinite(Number(p.stock)) || Number(p.stock) < 0) {
      issues.push(`invalid_stock:${p.stock}`);
    }
    const img = (p.image_url || '').trim();
    if (!img) {
      issues.push('missing_image_url');
    } else if (/\.svg(\?|$)/i.test(img)) {
      issues.push('svg_main_image');
    } else {
      imageCandidates.push({ product: p, url: img });
    }
    if (issues.length) {
      fieldIssues.push({ id: p.id, slug: p.slug, name: p.name, price: p.price, stock: p.stock, issues });
    }
  }

  // Concurrent bounded check of unique main image URLs
  const uniqueUrls = Array.from(new Set(imageCandidates.map((c) => c.url)));
  const urlStatus = new Map();
  let idx = 0;
  const concurrency = 20;
  await Promise.all(
    Array.from({ length: concurrency }).map(async () => {
      while (idx < uniqueUrls.length) {
        const cur = uniqueUrls[idx++];
        urlStatus.set(cur, await checkImageUrl(cur));
      }
    }),
  );

  const brokenImages = [];
  for (const { product, url } of imageCandidates) {
    const st = urlStatus.get(url);
    if (!st?.ok) {
      brokenImages.push({
        id: product.id,
        slug: product.slug,
        name: product.name,
        image_url: url,
        status: st?.status ?? 0,
        error: st?.error || null,
      });
    }
  }

  // Validate sitemap.xml
  const sitemapPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  const sitemapText = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';
  const locMatches = Array.from(sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
  const duplicateLocs = locMatches.filter((u, i) => locMatches.indexOf(u) !== i);

  const report = {
    audited_at: new Date().toISOString(),
    public_products_count: pub.length,
    unique_main_images_checked: uniqueUrls.length,
    field_issues_count: fieldIssues.length,
    field_issues: fieldIssues,
    broken_images_count: brokenImages.length,
    broken_images: brokenImages,
    sitemap_url_count: locMatches.length,
    sitemap_duplicate_urls: duplicateLocs,
  };

  const outPath = path.resolve(
    process.cwd(),
    'backups',
    'pre-design-system-2026-12-04',
    'product-consistency-audit.json',
  );
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');

  console.log('PRODUCT_AUDIT_SUMMARY:', JSON.stringify({
    public_products_count: report.public_products_count,
    unique_main_images_checked: report.unique_main_images_checked,
    field_issues_count: report.field_issues_count,
    broken_images_count: report.broken_images_count,
    sitemap_url_count: report.sitemap_url_count,
    sitemap_duplicate_urls: report.sitemap_duplicate_urls.length,
  }));
  if (brokenImages.length > 0) {
    console.log('BROKEN_IMAGES_SAMPLE:', JSON.stringify(brokenImages.slice(0, 10), null, 2));
  }
})();
