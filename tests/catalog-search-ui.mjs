// Local integration test. It NEVER queries production; all catalogue requests are isolated fixtures.
// Run after npm run build and npm run preview -- --host 127.0.0.1.
// Requires Playwright (npm install --no-save playwright; npx playwright install chromium),
// or set PLAYWRIGHT_MODULE to an installed Playwright entry and CHROMIUM_EXECUTABLE if needed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
if (!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(base)) throw new Error('This fixture test must use a loopback preview URL.');

const cats = [
  { id: 'switches', slug: 'smart-switches', name: 'Smart Switches', is_active:true, sort_order:1 },
  { id: 'cameras', slug: 'cameras', name: 'Cameras', is_active:true, sort_order:2 },
  { id: 'locks', slug: 'smart-locks', name: 'Smart Locks', is_active:true, sort_order:3 },
];
const make = (id,name,brand,price,stock,category,extra={}) => ({
  id, name, slug:id, brand, price, stock, protocol:'Wi-Fi', original_price:null, featured:false,
  category_id:category.id,categories:category, parent_id:null, is_published:true, image_url:'/fixture-img.png',
  images:[],description:'',description_ar:'', sku:null, created_at:'2026-01-01T00:00:00Z', ...extra,
});
// All prices, stock and identifiers are synthetic and must not be treated as real store data.
const rows = [
  make('mini-r4m','SONOFF MINI-R4M Matter Relay','SONOFF',777,3,cats[0], {protocol:'Matter',sku:'M4-TEST'}),
  make('mini-r4','SONOFF MINIR4 Wi-Fi Relay','SONOFF',555,0,cats[0]),
  make('aqara-lock','Aqara Smart Door Lock','Aqara',3333,2,cats[2]),
  make('hidden-device','SONOFF MINI-R4M Hidden Test','SONOFF',1,99,cats[0]),
  make('unpublished-device','SONOFF MINI-R4M Unpublished Test','SONOFF',1,99,cats[0],{is_published:false}),
  ...Array.from({length:501}, (_, i) => make('fixture-'+i,'Synthetic Module '+i,'SONOFF',999,1,cats[0])),
  make('ezviz-c6','EZVIZ C6 Indoor Camera (SmartZoom)','EZVIZ',1888,4,cats[1]),
];
const hidden = ['hidden-device'];
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY1kAAAAASUVORK5CYII=', 'base64');
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE || undefined, args:['--no-sandbox']});
const report=[];
try {
  for (const language of ['en','ar']) {
    for (const device of ['desktop','mobile']) {
      const viewport=device==='desktop'?{width:1440,height:900}:{width:390,height:844};
      const context=await browser.newContext({ viewport, isMobile:device==='mobile', hasTouch:device==='mobile' });
      await context.addInitScript(lang => { localStorage.setItem('language', lang); }, language);
      let remoteAdvisorCalls=0;
      await context.route('**/*', async route => {
        const url=new URL(route.request().url());
        if (url.origin===base) {
          if (url.pathname==='/api/maintenance-status') return route.fulfill({json:{enabled:false}});
          if (url.pathname==='/fixture-img.png') return route.fulfill({body:pixel,contentType:'image/png'});
          if (url.pathname==='/api/smart-home-consultant') { remoteAdvisorCalls++; return route.fulfill({status:500,json:{error:'fixture should not call remote advisor'}}); }
          return route.continue();
        }
        if (url.pathname.startsWith('/rest/v1/')) {
          const table=url.pathname.split('/').pop(), params=url.searchParams;
          let data=[];
          if (table==='products') {
            data=rows.filter(row => {
              if (params.get('is_published')==='eq.true' && !row.is_published) return false;
              if (params.get('is_published')==='neq.false' && !row.is_published) return false;
              const slug=params.get('slug');
              if(slug?.startsWith('eq.') && row.slug!==slug.slice(3)) return false;
              if(slug?.startsWith('in.(') && !slug.slice(4,-1).split(',').map(s=>s.replace(/"/g,'')).includes(row.slug)) return false;
              const id=params.get('id');
              if(id?.startsWith('in.(') && !id.slice(4,-1).split(',').map(s=>s.replace(/"/g,'')).includes(row.id)) return false;
              return true;
            });
            const offset=Number(params.get('offset')||0),limit=Number(params.get('limit')||500);
            data=data.slice(offset,offset+limit);
          } else if (table==='categories') data=cats;
          else if (table==='site_info' && params.get('key')==='eq.hidden_ids') data=[{section:'products',key:'hidden_ids',value:JSON.stringify(hidden)}];
          const accept=route.request().headers().accept || '';
          if (accept.includes('vnd.pgrst.object') && data.length===1) data=data[0];
          return route.fulfill({json:data,headers:{'access-control-allow-origin':'*','content-range':'0-4/5'}});
        }
        if (url.pathname.includes('smart-home-consultant')||url.pathname.includes('site-assistant')) remoteAdvisorCalls++;
        return route.abort();
      });
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      await page.goto(base);
      const hero=page.getByTestId('hero-product-search');
      await hero.waitFor({state:'visible',timeout:15000});
      const rect=await hero.boundingBox();
      assert.ok(rect && rect.y>=0 && rect.y+rect.height<viewport.height, 'hero search visible first screen');
      assert.equal(await page.locator('html').getAttribute('dir'),language==='ar'?'rtl':'ltr');
      const placeholder1=await hero.getAttribute('placeholder');
      await page.waitForFunction(({old}) => document.querySelector('[data-testid="hero-product-search"]')?.getAttribute('placeholder')!==old,{old:placeholder1},{timeout:5000});
      await hero.fill(language==='ar'?'كاميرات ايزفيز':'camrea ezviz');
      const suggestion=page.getByTestId('catalog-search-result').filter({hasText:'EZVIZ C6'});
      await suggestion.waitFor({state:'visible',timeout:15000});
      assert.match(await suggestion.innerText(),/[١1][٬,.]?[٨8][٨8][٨8]/);
      assert.ok(!(await suggestion.innerText()).toLowerCase().includes('smartzoom'));
      assert.match(await suggestion.innerText(), language==='ar'?/متوفر/:/In Stock/);
      assert.match(await suggestion.getAttribute('href'),/\/products\/ezviz-c6$/);
      assert.ok(await suggestion.locator('img').count()>0);
      const filterButton=page.getByRole('button',{name:language==='ar'?'فلاتر المنتجات':'Product filters'});
      await filterButton.click();
      await page.getByLabel(language==='ar'?'الفئة':'Category',{exact:true}).selectOption('cameras');
      await page.getByLabel(language==='ar'?'الماركة':'Brand',{exact:true}).selectOption('EZVIZ');
      await page.getByLabel(language==='ar'?'أعلى سعر (ج.م)':'Max price (EGP)').fill('2000');
      await hero.press('Enter');
      await page.waitForURL(/\/products\?/);
      const url=new URL(page.url());
      assert.equal(url.searchParams.get('category'),'cameras');
      assert.equal(url.searchParams.get('brand'),'EZVIZ');
      assert.equal(url.searchParams.get('maxPrice'),'2000');
      const card=page.getByTestId('product-card').filter({hasText:'EZVIZ C6'});
      await card.waitFor({state:'visible',timeout:15000});
      assert.equal(await page.getByTestId('product-card').count(),1);
      // Test advisor exact model, no unverified LLM endpoint or hidden products.
      await page.goto(base+'/ai-consultant');
      const input=page.getByRole('textbox');
      await input.waitFor({state:'visible',timeout:10000});
      await input.fill(language==='ar'?'هل عندكم سونوف ميني ار ٤ ام وبكام؟':'Do you have SONOFF MINIR4M?');
      await input.press('Enter');
      const ai=page.getByTestId('advisor-product-card').filter({hasText:'MINI-R4M'});
      await ai.waitFor({state:'visible',timeout:15000});
      assert.match(await ai.getAttribute('href'),/\/products\/mini-r4m$/);
      assert.ok(!(await page.getByTestId('advisor-product-cards').innerText()).match(/Hidden Test|Unpublished Test/));
      assert.equal(remoteAdvisorCalls,0);
      await input.fill(language==='ar'?'هل عندكم XYZ99999؟':'Do you have XYZ99999?');
      await input.press('Enter');
      await page.getByText(language==='ar'?'ملقتش منتج مطابق أو بديل قريب':'I couldn’t find a matching product or a relevant alternative',{exact:false}).waitFor({state:'visible',timeout:15000});
      assert.equal(remoteAdvisorCalls,0);
      await input.fill(language==='ar'?'سعر MINIR4Z':'MINIR4Z price');
      await input.press('Enter');
      await page.getByText(language==='ar'?'ملقتش تطابق دقيق لطلبك':'I couldn’t find an exact match',{exact:false}).waitFor({state:'visible',timeout:15000});
      assert.ok(await page.getByTestId('advisor-product-card').count()>1);
      assert.equal(remoteAdvisorCalls,0);
      // Header advisor uses the same deterministic product path.
      const headerAdvisor=page.getByRole('button',{name:language==='ar'?'مستشار أزكا الذكي':'Azka AI Advisor'});
      await headerAdvisor.click();
      const dialogInput=page.getByPlaceholder(language==='ar'?'اسأل عن أي منتج أو باقة أو ميزانية...':'Ask about any product, bundle, or budget...');
      await dialogInput.fill(language==='ar'?'كاميرات ايزفيز':'EZVIZ cameras');
      await dialogInput.press('Enter');
      const dialogCard=page.getByTestId('advisor-product-card').filter({hasText:'EZVIZ C6'});
      await dialogCard.waitFor({state:'visible',timeout:15000});
      assert.match(await dialogCard.getAttribute('href'),/\/products\/ezviz-c6$/);
      assert.equal(remoteAdvisorCalls,0);
      assert.equal(errors.length,0,errors.join('\n'));
      report.push({language,device,heroY:Math.round(rect.y),heroBottom:Math.round(rect.y+rect.height),result:'PASS'});
      await context.close();
    }
  }
  console.table(report);
} finally { await browser.close(); }
