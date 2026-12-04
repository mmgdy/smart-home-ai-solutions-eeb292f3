import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CreditCard, Mail, MapPin, Phone, Smartphone } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { useLanguage } from '@/lib/i18n';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { StateCard } from '@/components/ui/state-card';
import { buildBreadcrumbSchema, SITE_URL } from '@/lib/aeo';

type PolicyKey = 'terms' | 'privacy' | 'refund' | 'shipping' | 'warranty';

interface PolicyData {
  titleEn: string;
  titleAr: string;
  contentEn: string;
  contentAr: string;
}

function buildPolicies(opts: {
  email: string;
  shippingFlatFormatted: string;
  shippingThresholdFormatted: string;
  hasThreshold: boolean;
  paymentLineEn: string;
  paymentLineAr: string;
}): Record<PolicyKey, PolicyData> {
  const {
    email,
    shippingFlatFormatted,
    shippingThresholdFormatted,
    hasThreshold,
    paymentLineEn,
    paymentLineAr,
  } = opts;

  return {
    terms: {
      titleEn: 'Terms & Conditions',
      titleAr: 'الشروط والأحكام',
      contentEn: `
# Terms & Conditions

**Last Updated: February 2026**

## 1. General
These Terms and Conditions govern your use of the AzkaSmart website (azkasmart.com) and the purchase of products and services from our platform. By accessing this website or placing an order, you agree to these terms.

## 2. Company Information
AzkaSmart is a smart home products and solutions provider operating in Egypt. All transactions are conducted in Egyptian Pounds (EGP).

## 3. Products & Pricing
- All prices are listed in Egyptian Pounds (EGP) and include applicable taxes unless otherwise stated.
- We reserve the right to change prices at any time without prior notice.
- Product availability is subject to stock levels and may change without notice.
- Product images are for illustration purposes. Actual products may vary slightly.

## 4. Orders & Payment
- An order is confirmed only after successful payment processing.
- ${paymentLineEn}
- We reserve the right to cancel orders if we suspect fraud or if products are out of stock.

## 5. Account Registration
- You are responsible for maintaining the confidentiality of your account.
- You must provide accurate and complete information when creating an account.
- You are responsible for all activities under your account.

## 6. Intellectual Property
All content on this website, including logos, product images, text, and design, is owned by AzkaSmart and is protected by intellectual property laws.

## 7. Limitation of Liability
AzkaSmart shall not be liable for indirect, incidental, or consequential damages arising from the use of our products or services, to the maximum extent permitted by Egyptian law.

## 8. Governing Law
These terms are governed by the laws of the Arab Republic of Egypt.

## 9. Contact
For any questions regarding these terms, please contact us at ${email}.

## Azka Friday offer terms
Azka Friday offer terms: Valid Friday, Nov 27, 2026 only. Minimum order value: EGP 2,000. Accessories are excluded from the offer. One free smart device per eligible order, while stock lasts. Terms and conditions apply.
      `,
      contentAr: `
# الشروط والأحكام

**آخر تحديث: فبراير 2026**

## 1. عام
تحكم هذه الشروط والأحكام استخدامك لموقع أزكاسمارت (azkasmart.com) وشراء المنتجات والخدمات من منصتنا. بالدخول إلى هذا الموقع أو تقديم طلب، فإنك توافق على هذه الشروط.

## 2. معلومات الشركة
أزكاسمارت هي مزود منتجات وحلول المنزل الذكي وتعمل في مصر. تتم جميع المعاملات بالجنيه المصري (EGP).

## 3. المنتجات والأسعار
- جميع الأسعار مدرجة بالجنيه المصري وتشمل الضرائب المطبقة ما لم يُذكر خلاف ذلك.
- نحتفظ بالحق في تغيير الأسعار في أي وقت دون إشعار مسبق.
- توفر المنتجات يخضع لمستويات المخزون وقد يتغير دون إشعار.

## 4. الطلبات والدفع
- يتم تأكيد الطلب فقط بعد معالجة الدفع بنجاح.
- ${paymentLineAr}
- نحتفظ بالحق في إلغاء الطلبات إذا اشتبهنا في الاحتيال أو نفاد المنتجات.

## 5. تسجيل الحساب
- أنت مسؤول عن الحفاظ على سرية حسابك.
- يجب تقديم معلومات دقيقة وكاملة عند إنشاء حساب.

## 6. الملكية الفكرية
جميع المحتويات على هذا الموقع محمية بقوانين الملكية الفكرية.

## 7. القانون الحاكم
تخضع هذه الشروط لقوانين جمهورية مصر العربية.

## 8. التواصل
لأي أسئلة تتعلق بهذه الشروط، يرجى التواصل معنا على ${email}.

## شروط عرض أزكا فرايدي
شروط عرض أزكا فرايدي: العرض ساري يوم الجمعة 27 نوفمبر 2026 فقط. الحد الأدنى لقيمة الطلب 2000 جنيه. الإكسسوارات غير مشمولة في العرض. جهاز سمارت واحد هدية لكل طلب مؤهل، وحتى نفاد الكمية. تطبق الشروط والأحكام.
      `,
    },
    privacy: {
      titleEn: 'Privacy Policy',
      titleAr: 'سياسة الخصوصية',
      contentEn: `
# Privacy Policy

**Last Updated: February 2026**

## 1. Information We Collect
We collect information you provide directly, including:
- Name, email address, phone number
- Shipping and billing addresses
- Payment information (processed securely via XPay, or transfer verification details for InstaPay)
- Order history and preferences

## 2. How We Use Your Information
- Processing and fulfilling orders
- Communicating order updates and shipping status
- Providing customer support
- Sending promotional offers (with your consent)
- Improving our products and services
- Loyalty points tracking and rewards

## 3. Data Protection
- We use industry-standard SSL encryption for all data transmission.
- Payment card data is processed securely through XPay and is never stored on our servers.
- Access to personal data is restricted to authorized personnel only.

## 4. Cookies
We use cookies to improve your browsing experience, remember your preferences, and analyze website traffic.

## 5. Third-Party Services
We may share your data with trusted partners for order fulfillment, payment processing, and delivery services. These partners are bound by data protection agreements.

## 6. Your Rights
You have the right to:
- Access your personal data
- Correct inaccurate information
- Request deletion of your data
- Opt out of marketing communications

## 7. Data Retention
We retain your data for as long as your account is active or as needed for legal and business purposes.

## 8. Contact
For privacy concerns, contact us at ${email}.
      `,
      contentAr: `
# سياسة الخصوصية

**آخر تحديث: فبراير 2026**

## 1. المعلومات التي نجمعها
نجمع المعلومات التي تقدمها مباشرة، بما في ذلك:
- الاسم، البريد الإلكتروني، رقم الهاتف
- عناوين الشحن والفوترة
- معلومات الدفع (تتم معالجتها بأمان عبر XPay، أو مرجع التحويل لمدفوعات إنستاباي)
- سجل الطلبات والتفضيلات

## 2. كيف نستخدم معلوماتك
- معالجة وتنفيذ الطلبات
- إرسال تحديثات الطلبات وحالة الشحن
- تقديم دعم العملاء
- إرسال العروض الترويجية (بموافقتك)
- تحسين منتجاتنا وخدماتنا

## 3. حماية البيانات
- نستخدم تشفير SSL لجميع عمليات نقل البيانات.
- يتم معالجة بيانات البطاقات بأمان من خلال XPay ولا تُخزن على خوادمنا.
- الوصول إلى البيانات الشخصية مقيد بالموظفين المصرح لهم فقط.

## 4. حقوقك
لديك الحق في الوصول إلى بياناتك الشخصية وتصحيحها وطلب حذفها.

## 5. التواصل
لأي مخاوف تتعلق بالخصوصية، تواصل معنا على ${email}.
      `,
    },
    refund: {
      titleEn: 'Returns & Refund Policy',
      titleAr: 'سياسة الإرجاع والاسترداد',
      contentEn: `
# Returns & Refund Policy

**Last Updated: February 2026**

## 1. Eligibility & Return Window
- You may return eligible products within **14 days** of delivery, provided the items are in their original condition and packaging.
- Proof of purchase (order confirmation or invoice) is required.

## 2. Product Condition & Non-Returnable Items
- Products must be unused, undamaged, and in original packaging.
- All accessories, manuals, and included items must be returned.
- Products must not have been installed (unless defective).
- Non-returnable items: products that have been installed and used, products damaged by the customer, products without original packaging, and custom or special-order items.

## 3. Return Process
1. Contact us at ${email} with your order number.
2. Our team will provide return instructions.
3. Ship the product back in its original packaging.
4. Once we receive and inspect the item, your refund is processed.

## 4. Refund Timing & Method
- Refunds are processed within **7-14 business days** after we receive and inspect the returned item.
- Refunds are issued to the original payment method (for card payments, back to the original payment card within 7-14 business days).
- Shipping costs are non-refundable unless the return is due to our error.

## 5. Defective Products & Warranty Claims
- If you receive a defective product, contact us within **48 hours** of delivery. We will arrange a free pickup and replacement or full refund.
- For products under warranty, please refer to our Warranty Policy for details on coverage and claims.

## 6. Contact
For return requests, email ${email} with your order number.
      `,
      contentAr: `
# سياسة الإرجاع والاسترداد

**آخر تحديث: فبراير 2026**

## 1. الأهلية وفترة الإرجاع
- يمكنك إرجاع المنتجات المؤهلة خلال **14 يومًا** من التسليم، بشرط أن تكون المنتجات في حالتها وتغليفها الأصلي.
- مطلوب إثبات الشراء (تأكيد الطلب أو الفاتورة).

## 2. حالة المنتج والمنتجات غير القابلة للإرجاع
- يجب أن تكون المنتجات غير مستخدمة وغير تالفة وفي تغليفها الأصلي.
- يجب إرجاع جميع الملحقات والأدلة والمكونات المرفقة.
- يجب عدم تركيب المنتجات (ما لم تكن معيبة).
- المنتجات غير القابلة للإرجاع: المنتجات التي تم تركيبها واستخدامها، المنتجات التالفة من قبل العميل، المنتجات بدون تغليف أصلي، والطلبات المخصصة.

## 3. خطوات عملية الإرجاع
1. تواصل معنا على ${email} مع رقم طلبك.
2. سنقدم لك تعليمات الإرجاع.
3. أعد شحن المنتج في تغليفه الأصلي.
4. يتم فحص المنتج عند الاستلام ثم معالجة الاسترداد.

## 4. مدة وطريقة الاسترداد
- تتم معالجة الاسترداد خلال **7-14 يوم عمل** بعد استلام وفحص المنتج.
- يتم الاسترداد إلى وسيلة الدفع الأصلية.
- رسوم الشحن غير قابلة للاسترداد ما لم يكن الإرجاع بسبب خطأ من جانبنا.

## 5. المنتجات المعيبة ومطالبات الضمان
- إذا استلمت منتجًا معيبًا، تواصل معنا خلال **48 ساعة** من التسليم.

## 6. التواصل
لطلبات الإرجاع، تواصل معنا على ${email} مع رقم الطلب.
      `,
    },
    shipping: {
      titleEn: 'Shipping Policy',
      titleAr: 'سياسة الشحن',
      contentEn: `
# Shipping Policy

**Last Updated: February 2026**

## 1. Delivery Areas
We deliver across Egypt, covering all governorates including:
- Greater Cairo (Cairo, Giza, 6th of October)
- Alexandria
- Delta region
- Upper Egypt
- Red Sea & Sinai regions

## 2. Delivery Timing & Shipping Calculation
Shipping cost is calculated at checkout (${shippingFlatFormatted} standard shipping${hasThreshold ? `; free on orders over ${shippingThresholdFormatted}` : ''}). You can review the exact shipping charge and final order total in the **Order Summary** on the Checkout page before completing payment.

| Region | Delivery Time | Cost |
|--------|--------------|------|
| Greater Cairo | 1-3 business days | Calculated at checkout |
| Alexandria | 2-4 business days | Calculated at checkout |
| Other Governorates | 3-7 business days | Calculated at checkout |

## 3. Order Processing
- Orders are processed within 1-2 business days.
- You will receive an email confirmation with tracking information.
- Business days are Sunday through Thursday.

## 4. Delivery
- Delivery is made to the address provided during checkout.
- Someone must be available to receive the delivery.
- For large or heavy items, delivery is to the ground floor unless otherwise arranged.

## 5. Installation Delivery
For products with installation service:
- Our technician will coordinate a suitable installation date.
- Installation typically occurs within 3-5 business days after delivery.
- You will be contacted to schedule the installation appointment.

## 6. Tracking
You will receive tracking information via email and/or WhatsApp once your order is shipped.

## 7. Contact
For shipping inquiries, contact us at ${email}.
      `,
      contentAr: `
# سياسة الشحن

**آخر تحديث: فبراير 2026**

## 1. مناطق التوصيل
نوصل في جميع أنحاء مصر، بما في ذلك:
- القاهرة الكبرى
- الإسكندرية
- الدلتا
- صعيد مصر
- البحر الأحمر وسيناء

## 2. مدة التوصيل وحساب تكلفة الشحن
يتم احتساب تكلفة الشحن عند الدفع (${shippingFlatFormatted} للشحن القياسي${hasThreshold ? `؛ ومجانًا للطلبات التي تتجاوز ${shippingThresholdFormatted}` : ''}). يظهر مبلغ الشحن والإجمالي النهائي بوضوح في **ملخص الطلب** بصفحة إتمام الطلب قبل الدفع.

| المنطقة | مدة التوصيل | التكلفة |
|---------|------------|--------|
| القاهرة الكبرى | 1-3 أيام عمل | تحسب عند الدفع |
| الإسكندرية | 2-4 أيام عمل | تحسب عند الدفع |
| محافظات أخرى | 3-7 أيام عمل | تحسب عند الدفع |

## 3. معالجة الطلبات
- تتم معالجة الطلبات خلال 1-2 يوم عمل.
- ستتلقى تأكيدًا بالبريد الإلكتروني مع معلومات التتبع.
- أيام العمل من الأحد إلى الخميس.

## 4. التواصل
لاستفسارات الشحن، تواصل معنا على ${email}.
      `,
    },
    warranty: {
      titleEn: 'Warranty Policy',
      titleAr: 'سياسة الضمان',
      contentEn: `
# Warranty Policy

**Last Updated: February 2026**

## 1. Warranty Coverage
All products sold by AzkaSmart come with the manufacturer's warranty. Warranty periods vary by brand:

| Brand | Warranty Period |
|-------|----------------|
| SONOFF | 1 year |
| MOES | 1 year |
| TP-Link | 2 years |
| Akubela | 2 years |
| Other brands | As specified by manufacturer |

## 2. What's Covered
- Manufacturing defects
- Hardware malfunctions under normal use
- Firmware/software issues (within the warranty period)

## 3. What's NOT Covered
- Damage from improper installation (unless installed by AzkaSmart)
- Physical damage (drops, water, fire, power surges)
- Modification or tampering
- Normal wear and tear
- Damage from using non-compatible accessories

## 4. Warranty Claim Process
1. Contact us at ${email} with:
   - Order number
   - Product name and serial number
   - Description of the issue
   - Photos/videos of the defect
2. Our support team will evaluate your claim within 48 hours.
3. If approved, we will arrange pickup or provide return instructions.
4. Replacement or repair will be completed within 7-14 business days.

## 5. Installation Warranty
Products installed by AzkaSmart technicians include an additional **6-month installation warranty** covering:
- Wiring and connection issues
- Configuration errors
- Integration problems with other smart home devices

## 6. Extended Warranty
Extended warranty plans may be available for select products. Ask our team for details.

## 7. Contact
For warranty claims, contact ${email} or WhatsApp us.
      `,
      contentAr: `
# سياسة الضمان

**آخر تحديث: فبراير 2026**

## 1. تغطية الضمان
جميع المنتجات المباعة من أزكاسمارت تأتي مع ضمان الشركة المصنعة.

| العلامة التجارية | فترة الضمان |
|-----------------|------------|
| SONOFF | سنة واحدة |
| MOES | سنة واحدة |
| TP-Link | سنتان |
| Akubela | سنتان |

## 2. ما يغطيه الضمان
- عيوب التصنيع
- أعطال الأجهزة في ظل الاستخدام العادي

## 3. ما لا يغطيه الضمان
- الأضرار الناتجة عن التركيب غير السليم
- الأضرار المادية
- التعديل أو العبث

## 4. عملية المطالبة بالضمان
1. تواصل معنا على ${email} مع رقم الطلب ووصف المشكلة.
2. سيقيم فريق الدعم مطالبتك خلال 48 ساعة.
3. سيتم الاستبدال أو الإصلاح خلال 7-14 يوم عمل.

## 5. ضمان التركيب
المنتجات المركبة بواسطة فنيي أزكاسمارت تشمل ضمان تركيب إضافي لمدة **6 أشهر**.

## 6. التواصل
لمطالبات الضمان، تواصل معنا على ${email}.
      `,
    },
  };
}

function renderPolicyHtml(content: string): string {
  return content
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/\n{2,}/g, '</p><p>')
    .replace(/\|(.+)\|/g, (match) => {
      const cells = match.split('|').filter(Boolean).map((c) => c.trim());
      return `<tr>${cells
        .map((c) => (c.match(/^[-]+$/) ? '' : `<td class="border border-border px-3 py-2">${c}</td>`))
        .join('')}</tr>`;
    })
    .replace(/(<tr>.*<\/tr>\n?)+/g, '<table class="w-full border-collapse border border-border my-4">$&</table>')
    .replace(/<tr><\/tr>/g, '');
}

const Legal = () => {
  const { page } = useParams<{ page: string }>();
  const { language, formatPrice } = useLanguage();
  const { get } = useSiteInfo();
  const isRTL = language === 'ar';

  const normalizedKey = page === 'returns' ? 'refund' : page;
  const policyKey = normalizedKey as PolicyKey;

  const email = get('contact', 'email', 'info@azkasmart.com') || 'info@azkasmart.com';
  const phone = get('contact', 'phone', '01501896456') || '01501896456';
  const address = isRTL
    ? (get('contact', 'address_ar', 'برج 4، شارع التسعين الشمالي، القاهرة الجديدة، مصر') || 'برج 4، شارع التسعين الشمالي، القاهرة الجديدة، مصر')
    : (get('contact', 'address_en', 'Tower 4, Northern 90th St, New Cairo, Egypt') || 'Tower 4, Northern 90th St, New Cairo, Egypt');

  const xpayMode: 'test' | 'live' = get('payment', 'xpay_mode', 'test') === 'live' ? 'live' : 'test';
  const xpayPublishableKey = (
    get('payment', 'xpay_publishable_key', '') ||
    get('payment', xpayMode === 'live' ? 'xpay_publishable_key_live' : 'xpay_publishable_key_test', '')
  ).trim();
  const xpayKeyValid = xpayMode === 'live'
    ? xpayPublishableKey.startsWith('pk_live_')
    : xpayPublishableKey.startsWith('pk_test_');
  const xpaySecretConfigured = get('payment', 'xpay_secret_configured', 'false') === 'true';
  const xpayEnabled =
    get('payment', 'xpay_enabled', 'false') === 'true' &&
    (xpayKeyValid ? (xpaySecretConfigured || xpayMode === 'live') : false);
  const instapayEnabled = get('payment', 'instapay_enabled', 'true') !== 'false';
  const instapayAddress = (get('payment', 'instapay_address', 'azkasmart@instapay') || 'azkasmart@instapay').trim();

  const shippingFlat = Number(get('service_prices', 'shipping_flat', '200')) || 0;
  const shippingThreshold = Number(get('service_prices', 'shipping_free_threshold', '50000')) || 0;

  const enabledEn: string[] = [];
  const enabledAr: string[] = [];
  if (xpayEnabled) {
    enabledEn.push('credit/debit cards & wallets via XPay');
    enabledAr.push('البطاقات البنكية والمحافظ عبر XPay');
  }
  if (instapayEnabled) {
    enabledEn.push(`InstaPay (${instapayAddress})`);
    enabledAr.push(`إنستاباي (${instapayAddress})`);
  }

  const paymentLineEn = enabledEn.length
    ? `We accept ${enabledEn.join(' and ')}.`
    : 'Accepted payment methods are shown at checkout.';
  const paymentLineAr = enabledAr.length
    ? `نقبل الدفع عبر ${enabledAr.join(' و')}.`
    : 'تظهر طرق الدفع المتاحة عند إتمام الطلب.';

  const policies = buildPolicies({
    email,
    shippingFlatFormatted: formatPrice(shippingFlat),
    shippingThresholdFormatted: formatPrice(shippingThreshold),
    hasThreshold: shippingThreshold > 0,
    paymentLineEn,
    paymentLineAr,
  });

  const policy = policies[policyKey];

  if (!policy) {
    return (
      <Layout>
        <div className="container py-28 max-w-2xl">
          <StateCard
            variant="empty"
            title={isRTL ? 'الصفحة غير موجودة' : 'Policy Page Not Found'}
            description={isRTL ? 'يمكنك تصفح سياسات المتجر أو العودة للصفحة الرئيسية.' : 'Browse our store policies below or return to the homepage.'}
            browseTo="/legal/refund"
            browseLabel={isRTL ? 'سياسة الإرجاع' : 'Returns & Refunds'}
          />
        </div>
      </Layout>
    );
  }

  const title = isRTL ? policy.titleAr : policy.titleEn;
  const content = isRTL ? policy.contentAr : policy.contentEn;
  const canonicalUrl = `${SITE_URL}/legal/${policyKey}`;
  const legalBreadcrumb = buildBreadcrumbSchema([
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: title, url: canonicalUrl },
  ]);

  return (
    <>
      <Helmet>
        <title>{title} | AzkaSmart</title>
        <meta name="description" content={`${title} for AzkaSmart smart home products store (${email}).`} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(legalBreadcrumb)}</script>
      </Helmet>
      <Layout>
        <div className="container max-w-4xl py-24 md:py-28" dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="rounded-2xl azka-glass p-6 sm:p-10">
            <article
              className={`prose dark:prose-invert prose-headings:font-display prose-headings:text-foreground prose-p:text-foreground/85 prose-li:text-foreground/85 prose-strong:text-foreground prose-a:text-primary max-w-none${isRTL ? ' text-right' : ''}`}
              dangerouslySetInnerHTML={{ __html: renderPolicyHtml(content) }}
            />
          </div>

          {/* Accepted Payment Methods & Business Contact Block */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl azka-glass p-5 space-y-2.5">
              <h2 className="font-display text-base font-semibold text-foreground">
                {isRTL ? 'طرق الدفع المعتمدة' : 'Accepted Payment Methods'}
              </h2>
              <div className="space-y-2 text-xs sm:text-sm text-foreground/85">
                {xpayEnabled && (
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-primary shrink-0" />
                    <span>{isRTL ? 'بطاقات الائتمان والخصم عبر XPay (فيزا / ماستركارد / ميزة)' : 'Credit/Debit Card via XPay (Visa / Mastercard / Meeza)'}</span>
                  </div>
                )}
                {instapayEnabled && (
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-primary shrink-0" />
                    <span>
                      {isRTL ? 'إنستاباي:' : 'InstaPay:'}{' '}
                      <code dir="ltr" style={{ unicodeBidi: 'isolate' }} className="font-mono font-semibold text-primary">
                        {instapayAddress}
                      </code>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl azka-glass p-5 space-y-2 text-xs sm:text-sm text-foreground/85">
              <h2 className="font-display text-base font-semibold text-foreground">
                {isRTL ? 'بيانات التواصل — أزكاسمارت' : 'Contact AzkaSmart'}
              </h2>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary shrink-0" />
                <a href={`mailto:${email}`} dir="ltr" style={{ unicodeBidi: 'isolate' }} className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-primary underline-offset-4 hover:underline">
                  {email}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary shrink-0" />
                <a href={`tel:${phone.replace(/\s/g, '')}`} dir="ltr" style={{ unicodeBidi: 'isolate' }} className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-primary underline-offset-4 hover:underline">
                  {phone}
                </a>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>{address}</span>
              </div>
            </div>
          </div>

          {/* Quick links to other policies */}
          <div className="mt-10 border-t border-border pt-8">
            <h3 className="mb-4 font-display text-lg font-semibold text-foreground">
              {isRTL ? 'سياسات أخرى' : 'Other Policies'}
            </h3>
            <div className="flex flex-wrap gap-3">
              {Object.entries(policies)
                .filter(([key]) => key !== policyKey)
                .map(([key, val]) => (
                  <Link
                    key={key}
                    to={`/legal/${key}`}
                    className="inline-flex items-center min-h-[44px] rounded-xl border border-border bg-card/60 px-4 py-2 text-sm text-foreground/85 hover:border-primary/50 hover:text-primary transition-colors"
                  >
                    {isRTL ? val.titleAr : val.titleEn}
                  </Link>
                ))}
              <Link
                to="/contact"
                className="inline-flex items-center min-h-[44px] rounded-xl border border-border bg-card/60 px-4 py-2 text-sm text-foreground/85 hover:border-primary/50 hover:text-primary transition-colors"
              >
                {isRTL ? 'تواصل معنا' : 'Contact Us'}
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
};

export default Legal;
