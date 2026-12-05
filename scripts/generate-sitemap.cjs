const fs = require('fs');
const path = require('path');

const SUPABASE_URL = 'https://djsibxhkfvwtjzvnjmhp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tfQAgq9bXUVRQnvZ1WjgWg_e7dF_T6W';
const DOMAIN = 'https://www.azkasmart.com';

const STATIC_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/products', changefreq: 'daily', priority: '0.9' },
  { path: '/bundles', changefreq: 'weekly', priority: '0.8' },
  { path: '/brands', changefreq: 'weekly', priority: '0.7' },
  { path: '/services', changefreq: 'monthly', priority: '0.7' },
  { path: '/guides', changefreq: 'weekly', priority: '0.8' },
  { path: '/ai-consultant', changefreq: 'monthly', priority: '0.8' },
  { path: '/calculator', changefreq: 'monthly', priority: '0.7' },
  { path: '/home-designer', changefreq: 'monthly', priority: '0.7' },
  { path: '/loyalty', changefreq: 'monthly', priority: '0.5' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/company-profile', changefreq: 'monthly', priority: '0.6' },
  { path: '/legal/refund', changefreq: 'monthly', priority: '0.5' },
  { path: '/legal/shipping', changefreq: 'monthly', priority: '0.5' },
  { path: '/legal/terms', changefreq: 'monthly', priority: '0.4' },
  { path: '/legal/privacy', changefreq: 'monthly', priority: '0.4' },
  { path: '/legal/warranty', changefreq: 'monthly', priority: '0.5' },
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

async function fetchCatalogData() {
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
  const [hiddenRes, catRes] = await Promise.all([
    fetch(`${SUPABASE_URL}/rest/v1/site_info?section=eq.products&key=eq.hidden_ids&select=value`, { headers }),
    fetch(`${SUPABASE_URL}/rest/v1/categories?select=id,name,slug,is_active,sort_order&order=sort_order.asc,name.asc`, { headers }),
  ]);

  const hiddenRows = await hiddenRes.json();
  let hiddenIds = new Set();
  if (Array.isArray(hiddenRows) && hiddenRows[0]?.value) {
    try {
      const parsed = JSON.parse(hiddenRows[0].value);
      if (Array.isArray(parsed)) hiddenIds = new Set(parsed.map((id) => String(id)));
    } catch {
      // ignore malformed hidden_ids
    }
  }

  const categories = await catRes.json();

  const all = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/products?select=id,name,slug,price,stock,category_id,parent_id,image_url,is_published,updated_at,created_at&order=updated_at.desc.nullslast,id.asc`,
      { headers: { ...headers, Range: `${from}-${from + pageSize - 1}` } },
    );
    if (!res.ok) throw new Error(`Supabase products fetch failed: ${res.status}`);
    const batch = await res.json();
    all.push(...batch);
    if (batch.length < pageSize) break;
  }

  return { all, hiddenIds, categories: Array.isArray(categories) ? categories : [] };
}

(async () => {
  const { all, hiddenIds, categories } = await fetchCatalogData();
  const seenUrls = new Set();
  const entries = [];

  for (const r of STATIC_ROUTES) {
    const loc = `${DOMAIN}${r.path}`;
    seenUrls.add(loc);
    entries.push({ loc, changefreq: r.changefreq, priority: r.priority, lastmod: null });
  }

  const publicMasterCategoryIds = new Set();
  const productEntries = [];
  let skipped = 0;

  for (const p of all) {
    if (p.is_published === false || hiddenIds.has(String(p.id))) continue;
    const slug = typeof p.slug === 'string' ? p.slug.trim() : '';
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    const price = Number(p.price);
    if (!slug || !name || /^zz-throwaway/i.test(slug) || !Number.isFinite(price) || price <= 0) {
      skipped++;
      continue;
    }
    if (!p.parent_id && p.category_id) {
      publicMasterCategoryIds.add(String(p.category_id));
    }
    const loc = `${DOMAIN}/products/${encodeURIComponent(slug)}`;
    if (seenUrls.has(loc)) {
      skipped++;
      continue;
    }
    seenUrls.add(loc);
    productEntries.push({
      loc,
      changefreq: 'weekly',
      priority: '0.8',
      lastmod: toIsoDate(p.updated_at || p.created_at),
    });
  }

  let categoryCount = 0;
  for (const cat of categories) {
    const slug = typeof cat.slug === 'string' ? cat.slug.trim() : '';
    if (!slug || slug === 'uncategorized' || cat.is_active === false) continue;
    if (!publicMasterCategoryIds.has(String(cat.id))) continue;
    const loc = `${DOMAIN}/products?category=${encodeURIComponent(slug)}`;
    if (seenUrls.has(loc)) continue;
    seenUrls.add(loc);
    categoryCount++;
    entries.push({ loc, changefreq: 'weekly', priority: '0.8', lastmod: null });
  }

  entries.push(...productEntries);

  const xmlLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((e) => {
      const parts = [
        '  <url>',
        `    <loc>${escapeXml(e.loc)}</loc>`,
      ];
      if (e.lastmod) parts.push(`    <lastmod>${e.lastmod}</lastmod>`);
      parts.push(`    <changefreq>${e.changefreq}</changefreq>`);
      parts.push(`    <priority>${e.priority}</priority>`);
      parts.push('  </url>');
      return parts.join('\n');
    }),
    '</urlset>',
    '',
  ];

  const outPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  fs.writeFileSync(outPath, xmlLines.join('\n'), 'utf8');
  console.log(
    `Generated ${outPath}: ${entries.length} URLs (${STATIC_ROUTES.length} static + ${categoryCount} categories + ${productEntries.length} products, skipped=${skipped}).`,
  );
})();
