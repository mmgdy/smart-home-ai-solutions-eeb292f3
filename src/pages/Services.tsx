import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { Wrench, Settings, Phone, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { AnswerFirstSummary } from '@/components/aeo/AnswerFirstSummary';
import { FaqSection } from '@/components/aeo/FaqSection';
import { AZKA_ENTITY, buildBreadcrumbSchema, cleanSchema, SITE_URL } from '@/lib/aeo';
import { getServicesPageAeo } from '@/lib/aeoContent';

const Services = () => {
  const { t, formatPrice, isRTL } = useLanguage();
  const { get } = useSiteInfo();

  const phone = get('contact', 'phone', '01501896456');
  const rawWa = (get('contact', 'whatsapp', '201501896456') || '201501896456').replace(/\D/g, '');
  const whatsapp = rawWa.startsWith('0') ? '2' + rawWa : (rawWa || '201501896456');
  const email = get('contact', 'email', 'info@azkasmart.com');

  // Editable prices (Site Info → service_prices)
  const rawInstall = get('service_prices', 'installation', '1500').trim();
  const rawConfig = get('service_prices', 'configuration', '').trim();
  const installPrice = Number.parseInt(rawInstall, 10) || 1500;
  const configPrice = rawConfig ? (Number.parseInt(rawConfig, 10) || 750) : null;

  const services = [
    {
      icon: Settings,
      titleKey: 'smartHomeInstallation' as const,
      descKey: 'smartHomeInstallationDesc' as const,
      price: installPrice,
      slug: 'installation',
    },
    {
      icon: Wrench,
      titleKey: 'systemConfiguration' as const,
      descKey: 'systemConfigurationDesc' as const,
      price: configPrice,
      slug: 'configuration',
    },
    {
      icon: Phone,
      titleKey: 'consultation' as const,
      descKey: 'consultationDesc' as const,
      price: null,
      slug: 'consultation',
    },
  ];

  const waLink = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(isRTL ? 'مرحباً، عايز استفسر عن الخدمات' : 'Hi, I want to ask about your services')}`
    : `mailto:${email}`;

  const servicesAeo = getServicesPageAeo(isRTL);
  const canonicalUrl = `${SITE_URL}/services`;
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: t('services'), url: canonicalUrl },
  ]);
  const serviceSchema = cleanSchema({
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: isRTL
      ? 'خدمات تركيب وبرمجة المنزل الذكي في مصر | أزكاسمارت'
      : 'AzkaSmart Smart Home Installation & Configuration in Egypt',
    serviceType: 'Smart Home Installation and System Configuration',
    description: servicesAeo.summary,
    provider: {
      '@type': 'Store',
      '@id': `${SITE_URL}/#localbusiness`,
      name: AZKA_ENTITY.name,
      url: SITE_URL,
      telephone: AZKA_ENTITY.phoneE164,
      email: AZKA_ENTITY.email,
    },
    areaServed: [
      { '@type': 'Country', name: 'Egypt' },
      { '@type': 'City', name: 'Cairo' },
      { '@type': 'City', name: 'New Cairo' },
    ],
    url: canonicalUrl,
  });

  return (
    <>
      <Helmet>
        <title>{t('services')} | AzkaSmart</title>
        <meta name="description" content={servicesAeo.summary} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(serviceSchema)}</script>
      </Helmet>
      <Layout>
        <div className="container pt-24 pb-12 md:pt-28 md:pb-16">
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-display text-4xl font-bold text-foreground">{t('ourServices')}</h1>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">{t('servicesDesc')}</p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {services.map((service) => (
              <div
                key={service.titleKey}
                className="group relative overflow-hidden rounded-2xl azka-glass p-7 sm:p-8 transition-all hover:border-primary/50 hover:shadow-[0_14px_38px_-18px_rgba(45,212,191,0.35)]"
              >
                <div className="azka-gradient-ring mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <service.icon className="h-7 w-7" />
                </div>
                <h3 className="mb-3 font-display text-xl font-semibold text-foreground">{t(service.titleKey)}</h3>
                <p className="mb-6 text-muted-foreground">{t(service.descKey)}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold text-primary">
                    {service.slug === 'consultation'
                      ? (isRTL ? 'استشارة مجانية عبر واتساب' : 'Free consultation on WhatsApp')
                      : service.price !== null
                      ? `${t('from')} ${formatPrice(service.price)}`
                      : (isRTL ? 'حسب المعاينة' : 'Custom quote')}
                  </span>
                  <a href={waLink} target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm" className="min-h-[44px] lg:min-h-[36px]">{service.slug === 'consultation' ? (isRTL ? 'استشارة مجانية' : 'Free Consultation') : t('learnMore')}</Button>
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-background to-background p-8 text-center md:p-12">
            <h2 className="mb-4 font-display text-2xl font-bold text-foreground md:text-3xl">{t('needCustomSolution')}</h2>
            <p className="mx-auto mb-8 max-w-2xl text-muted-foreground">{t('customSolutionDesc')}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <a href={waLink} target="_blank" rel="noreferrer">
                <Button size="lg" className="glow-primary">
                  <MessageCircle className="mr-2 h-4 w-4" />
                  {isRTL ? 'تواصل عبر واتساب' : 'WhatsApp Us'}
                </Button>
              </a>
              <a href={`tel:${phone.replace(/\s/g, '')}`}>
                <Button size="lg" variant="outline">
                  <Phone className="mr-2 h-4 w-4" />{phone}
                </Button>
              </a>
              <a href={waLink} target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline">{isRTL ? 'استشارة مجانية عبر واتساب' : 'Free Consultation on WhatsApp'}</Button>
              </a>
            </div>
          </div>

          <AnswerFirstSummary
            heading={servicesAeo.heading}
            summary={servicesAeo.summary}
            compact
            className="mt-12 max-w-4xl mx-auto"
            links={[
              { label: isRTL ? 'باقات بتركيب مجاني في القاهرة فقط' : 'Bundles with Free Installation in Cairo only', to: '/bundles' },
              { label: isRTL ? 'الأدلة والأسئلة' : 'Smart Home Guides', to: '/guides' },
              { label: isRTL ? 'تواصل معنا' : 'Contact Us', to: '/contact' },
            ]}
          />

          <FaqSection
            title={
              isRTL
                ? 'الأسئلة الشائعة حول خدمات التركيب في مصر'
                : 'Frequently Asked Questions About AzkaSmart Installation'
            }
            items={servicesAeo.faqs}
            defaultOpenAll={false}
            className="mt-8 max-w-4xl mx-auto"
          />
        </div>
      </Layout>
    </>
  );
};

export default Services;
