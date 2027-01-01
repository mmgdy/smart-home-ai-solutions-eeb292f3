"""Public guest-only checks. No user input, auth, payment session or order writes."""
import hashlib, os, re, sys
from http.client import HTTPSConnection
from pathlib import Path
from playwright.sync_api import sync_playwright
from deploy import DIGEST, URL

def report(markdown):
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8') as target:
            print(markdown,file=target)
    print(markdown)

def preflight():
    # Use only the public app key. Do not request any order, account or settings values.
    config = (Path(__file__).resolve().parents[2]/'src/integrations/supabase/config.ts').read_text()
    key = re.search(r"DEFAULT_SUPABASE_PUBLISHABLE_KEY\s*=\s*'([^']+)'",config)[1]
    routes = [
        ('Catalogue read','GET','/rest/v1/products?select=slug&is_published=eq.true&limit=1'),
        ('Payment settings read','GET','/rest/v1/site_info?select=section&section=eq.payment&limit=1'),
        ('Auth service','GET','/auth/v1/health'),
        ('Admin sign-in preflight','OPTIONS','/functions/v1/admin-auth'),
        ('Order API preflight','OPTIONS','/rest/v1/orders'),
        ('Order items preflight','OPTIONS','/rest/v1/order_items'),
        ('XPay session preflight','OPTIONS','/functions/v1/xpay-checkout'),
        ('Receipt storage','GET','/storage/v1/status'),
    ]
    report('## Service checks\n\nOnly GET and OPTIONS requests were made. A successful preflight does not prove that an order or login would succeed.\n\n| Service | Result |\n|---|---|')
    for name,method,path in routes:
        conn=HTTPSConnection('djsibxhkfvwtjzvnjmhp.supabase.co',timeout=6)
        try:
            headers={'apikey':key,'Origin':'https://www.azkasmart.com'}
            if method=='OPTIONS':
                headers.update({'Access-Control-Request-Method':'POST',
                                'Access-Control-Request-Headers':'apikey,authorization,content-type,x-client-info'})
            conn.request(method,path,headers=headers)
            response=conn.getresponse()
            result='HTTP '+str(response.status)
            if response.status==402:
                result+=' · quota restriction' if b'quota' in response.read(8192).lower() else ' · service restriction'
        except Exception:
            result='Unverified'
        finally:
            conn.close()
        report('| '+name+' | '+result+' |')

def exercise_methods(page,quote):
    # Inspect only flags. Never log the response, keys or transfer destination.
    data=quote.json()
    payment=data.get('payment',{})
    if not (data.get('backend')=='azka-d1-v1' and payment.get('xpay_mode')=='live'
            and payment.get('xpay_enabled')=='true' and payment.get('xpay_secret_configured')=='true'
            and payment.get('xpay_publishable_key','').startswith('pk_live_')
            and payment.get('instapay_enabled')=='true' and payment.get('instapay_address','').strip()):
        raise RuntimeError('Unconfirmed payment configuration')
    report('- D1 quote · live XPay configuration and enabled InstaPay destination confirmed.')
    for width,height in [(1280,800),(390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        for method,caption in [('xpay','XPay'),('instapay','InstaPay')]:
            radio=page.locator('button[role="radio"][value="'+method+'"]')
            radio.click(timeout=8000)
            page.locator('button[role="radio"][value="'+method+'"][aria-checked="true"]').wait_for(timeout=5000)
            submit=page.locator('form button[type="submit"]')
            if not submit.is_visible() or not submit.is_enabled():
                raise RuntimeError('Submit unavailable')
            if method=='xpay':
                if 'XPay' not in submit.inner_text(): raise RuntimeError('Unexpected action')
            else:
                page.locator('#instapayRef').wait_for(timeout=5000)
                if not re.search('Place Order|إتمام الطلب',submit.inner_text(),re.I): raise RuntimeError('Unexpected action')
            report('- '+str(width)+'px · '+caption+' selected and corresponding submit button enabled. No submission.')

def verify_bundles(page,base,quotes):
    import json,time
    from deploy import call
    host='azka-commerce-31dec26.azka-worker-cli.workers.dev'
    code,raw=call(host,'GET','/bundles')
    if code!=200:raise RuntimeError('Bundle service unavailable')
    available=[b for b in json.loads(raw)['bundles'] if b['available']]
    if not available:raise RuntimeError('No eligible bundles')
    # Wait for the separate storefront build. Never use an order endpoint.
    for attempt in range(6):
        page.goto(base+'/bundles',wait_until='domcontentloaded')
        try:
            page.locator('[data-bundle-order]').first.wait_for(timeout=7000)
            break
        except Exception:
            if attempt==5:raise
            time.sleep(8)
    controls=page.locator('[data-bundle-order]').evaluate_all('(buttons)=>buttons.map(b=>b.dataset.bundleOrder)')
    if set(controls)!={b['id'] for b in available}:raise RuntimeError('Availability mismatch')
    report('- Bundles · '+str(len(controls))+' complete compositions available.')
    for b in available:
        label=b.get('nameEn','').lower()
        name=next((safe for safe in ['studio','airbnb','villa-full','villa-security','2bed','3bed','energy'] if safe==b['id'] or safe in label), 'other')
        quotes.clear()
        button=page.locator('[data-bundle-order]').nth(controls.index(b['id']))
        button.click(timeout=12000)
        page.wait_for_url('**/cart',timeout=10000)
        page.locator('a[href="/checkout"]').click()
        page.wait_for_url('**/checkout')
        page.locator('#xpay').wait_for(timeout=14000)
        page.locator('#instapay').wait_for(timeout=5000)
        quote=quotes[-1].json()
        expected=round(b['priceEgp']*100)
        if (quote.get('bundleId')!=b['id'] or quote['subtotal']!=expected or quote['cairoInstallation']!=0
            or quote['shipping']!=(0 if expected>5000000 else 20000) or not page.locator('form button[type="submit"]').is_enabled()):
            raise RuntimeError('Quote mismatch')
        page.locator('[data-bundle-free="yes"]').wait_for(timeout=5000)
        page.locator('#governorate').click()
        page.get_by_role('option',name=re.compile('^Giza$|^الجيزة$')).click(timeout=6000)
        page.locator('[data-bundle-free="no"]').wait_for(timeout=5000)
        report('- Bundle verified · '+name+' · EGP '+str(b['priceEgp'])+' · shipping EGP '+str(quote['shipping']//100)+' · Cairo free, Giza paid · both methods available.')
        page.goto(base+'/bundles',wait_until='domcontentloaded')
        page.locator('[data-bundle-order]').first.wait_for(timeout=13000)

def verify():
    base='https://www.azkasmart.com'
    product=base+'/products/sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'
    report('# AzkaSmart storefront verification\n\nA green workflow means the check ran. Review payment availability below before accepting orders.\n')
    preflight()
    from deploy import call
    import json
    state={}
    try:
        code,raw=call('azka-commerce-31dec26.azka-worker-cli.workers.dev','GET','/health')
        state=json.loads(raw) if code==200 else {}
        if state.get('backend')=='azka-d1-v1':
            report('- Commerce Worker · '+('accepting orders' if state.get('active') else 'paused')+' · configuration checks only')
        else:report('- Commerce Worker · unavailable, HTTP '+str(code))
    except Exception:report('- Commerce Worker · unavailable')
    if os.getenv('AZKA_EXPECT_ACTIVE')=='true' and not state.get('active'):
        raise RuntimeError('Active health required')
    report('\n## Public guest browser\n')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True)
        context=browser.new_context(locale='en-US',service_workers='block')
        def guard(route):
            if route.request.method in ('GET','HEAD','OPTIONS'):
                route.continue_()
            else:
                route.abort()
        context.route('**/*',guard)
        page=context.new_page()
        page.set_default_timeout(35000)
        responses=[]
        quotes=[]
        methods=[]
        health=[]
        def record(response):
            if response.url=='https://azka-commerce-31dec26.azka-worker-cli.workers.dev/health':
                health.append(response.status)
            if response.url.startswith('https://azka-commerce-31dec26.azka-worker-cli.workers.dev/quote?') and response.status==200:
                quotes.append(response)
            if response.url.split('?')[0].endswith('/api/recovery-catalogue') or response.url=='https://'+URL+'/v1/catalogue.json':
                responses.append(response)
        page.on('response',record)
        def source():
            marker=page.locator('html').get_attribute('data-retail-source')
            if marker=='D1' and responses and responses[-1].status==200 and responses[-1].headers.get('x-azka-source')=='D1-2026-12-30' and hashlib.sha256(responses[-1].body()).hexdigest()==DIGEST:
                report('- Catalogue · browser accepted D1 and its checksum matched.')
            else:
                status=str(responses[-1].status) if responses else 'unobserved'
                report('- Catalogue · D1 unverified, HTTP '+status+', '+('local fallback' if marker=='local' else 'source unknown'))
            responses.clear()
        page.goto(base+'/products',wait_until='domcontentloaded')
        try:page.wait_for_selector('html[data-retail-source]',state='attached',timeout=12000)
        except Exception:pass
        source()
        page.goto(product,wait_until='domcontentloaded')
        card=page.get_by_test_id('product-purchase-card')
        button=card.get_by_role('button',name=re.compile('Add to Cart|أضف للسلة',re.I))
        button.wait_for()
        page.get_by_role('heading',level=1,name=re.compile('MINIR4M')).wait_for()
        source()
        button.click()
        page.goto(base+'/cart',wait_until='domcontentloaded')
        page.get_by_role('heading',name=re.compile('MINIR4M')).wait_for()
        page.locator('a[href="/checkout"]').click()
        page.wait_for_url('**/checkout')
        page.get_by_role('heading',name=re.compile('Payment Method|طريقة الدفع')).wait_for()
        report('- MINIR4M · product, cart and payment section reached with browser writes blocked.')
        page.locator('button[disabled]').filter(has_text=re.compile('Checking…|جاري التحقق…')).wait_for(state='hidden')
        retry=page.get_by_role('button',name=re.compile('Check again|إعادة التحقق'))
        if retry.is_visible():
            if not page.locator('form button[type="submit"]').is_disabled():
                raise RuntimeError()
            report('- **Checkout blocked** · XPay and InstaPay unavailable. Place Order is disabled.')
            print('::warning::Payment verification unavailable. Order submission is disabled.')
        else:
            methods=page.locator('[role="radio"]:visible').evaluate_all('(nodes)=>nodes.map(n=>n.getAttribute("value"))')
            if any(m not in ('xpay','instapay') for m in methods):raise RuntimeError()
            for value,label in [('xpay','XPay'),('instapay','InstaPay')]:
                report('- '+label+' · '+('visible' if value in methods else 'not visible'))
            if set(methods)!={'xpay','instapay'}:
                print('::warning::One or more expected payment options missing')
        if health:report('- Commerce · browser health response HTTP '+str(health[-1]))
        if quotes:report('- Commerce · browser received a verified D1 cart quote.')
        if quotes and set(methods)=={'xpay','instapay'}:
            exercise_methods(page,quotes[-1])
        if (os.getenv('AZKA_EXPECT_ACTIVE')=='true' or state.get('active')) and (not quotes or retry.is_visible() or set(methods)!={'xpay','instapay'} or page.locator('form button[type="submit"]').is_disabled()):
            raise RuntimeError('Payment step incomplete')
        page.set_viewport_size({'width':1280,'height':800})
        if state.get('active'):
            verify_bundles(page,base,quotes)
        page.goto(base+'/admin?recovery=1',wait_until='domcontentloaded')
        page.get_by_role('heading',name='Admin Login',exact=True).wait_for()
        if page.get_by_text('Recovery key',exact=True).is_visible():
            report('- Recovery login form rendered. No authentication attempted.')
        else:report('- Recovery login form not observed.')
        page.goto(base+'/admin',wait_until='domcontentloaded')
        page.get_by_role('heading',name='Admin Login',exact=True).wait_for()
        # The independent frontend deployment can finish after the Worker checks.
        for attempt in range(9):
            try:
                page.locator('a[href="/admin?recovery=1"]').first.wait_for(timeout=8000)
                break
            except Exception:
                if attempt==8:raise
                page.reload(wait_until='domcontentloaded')
        report('- Admin · login form and recovery link rendered. See separate private authentication check.')
        report('\nNo form was submitted. No credentials, order, transfer or payment session were used.')
        context.close()
        browser.close()

if __name__=='__main__':
    try:verify()
    except Exception as e:
        print('::error::Guest checkout observation incomplete ('+type(e).__name__+'). No form submitted.')
        sys.exit(1)
