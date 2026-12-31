"""Public guest-only checks. No user input, auth, payment session or order writes."""
import hashlib, re, sys
from playwright.sync_api import sync_playwright
from deploy import DIGEST, URL

def verify():
    base='https://www.azkasmart.com'
    product=base+'/products/sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'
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
        def record(response):
            if response.url=='https://'+URL+'/v1/catalogue.json' and response.status==200:
                responses.append(response)
        page.on('response',record)
        page.goto(product,wait_until='domcontentloaded')
        card=page.get_by_test_id('product-purchase-card')
        button=card.get_by_role('button',name=re.compile('Add to Cart|أضف للسلة',re.I))
        button.wait_for()
        page.get_by_role('heading',level=1,name=re.compile('MINIR4M')).wait_for()
        if responses and hashlib.sha256(responses[-1].body()).hexdigest()==DIGEST:
            print('Production browser received the pinned D1 projection.')
        else:
            print('D1 response not observed in the storefront. A live or local source may be active.')
        button.click()
        page.goto(base+'/cart',wait_until='domcontentloaded')
        page.get_by_role('heading',name=re.compile('MINIR4M')).wait_for()
        page.locator('a[href="/checkout"]').click()
        page.wait_for_url('**/checkout')
        page.get_by_role('heading',name=re.compile('Payment Method|طريقة الدفع')).wait_for()
        print('Product, cart and payment section reached. All network writes blocked.')
        page.locator('button[disabled]').filter(has_text=re.compile('Checking…|جاري التحقق…')).wait_for(state='hidden')
        retry=page.get_by_role('button',name=re.compile('Check again|إعادة التحقق'))
        if retry.is_visible():
            if not page.locator('form button[type="submit"]').is_disabled():
                raise RuntimeError()
            print('::warning::Payment verification unavailable. Order submission is disabled.')
        else:
            methods=page.locator('[role="radio"]:visible').evaluate_all('(nodes)=>nodes.map(n=>n.getAttribute("value"))')
            if any(m not in ('xpay','instapay') for m in methods):raise RuntimeError()
            print('XPay option visible:', 'xpay' in methods, 'InstaPay option visible:', 'instapay' in methods)
            if not methods:print('::warning::No verified payment methods available')
        context.close()
        browser.close()

if __name__=='__main__':
    try:verify()
    except Exception as e:
        print('::error::Guest checkout observation incomplete ('+type(e).__name__+'). No form submitted.')
        sys.exit(1)
