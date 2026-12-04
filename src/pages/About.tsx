import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Users, Zap, Heart, Facebook, Instagram, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

import { useSiteInfo } from '@/hooks/useSiteInfo';
import { AnswerFirstSummary } from '@/components/aeo/AnswerFirstSummary';
import { AZKA_ENTITY, buildBreadcrumbSchema, buildOrganizationGraph, SITE_URL } from '@/lib/aeo';
import { getHomepageAnswerSummary } from '@/lib/aeoContent';

const About = () => {
  const { isRTL } = useLanguage();
  const { get } = useSiteInfo();
  const fb = get('social', 'facebook', 'https://www.facebook.com/azkasmartcom') || 'https://www.facebook.com/azkasmartcom';
  const ig = get('social', 'instagram', 'https://www.instagram.com/azkasmart') || 'https://www.instagram.com/azkasmart';
  const tt = get('social', 'tiktok', 'https://www.tiktok.com/@azkasmart.eg') || 'https://www.tiktok.com/@azkasmart.eg';
  const yt = get('social', 'youtube', 'https://www.youtube.com/@azkasmart_eg') || 'https://www.youtube.com/@azkasmart_eg';
  const address = get('contact', isRTL ? 'address_ar' : 'address_en', isRTL ? AZKA_ENTITY.addressAr : AZKA_ENTITY.addressEn);
  const mission = get('about', isRTL ? 'mission_ar' : 'mission_en',
    isRTL ? AZKA_ENTITY.descriptionAr : AZKA_ENTITY.descriptionEn);
  const story = get('about', isRTL ? 'story_ar' : 'story_en', '');
  const aboutAnswer = getHomepageAnswerSummary(isRTL);
  const canonicalUrl = `${SITE_URL}/about`;
  const orgGraph = buildOrganizationGraph({
    address,
    sameAs: [fb, ig, tt, yt].filter(Boolean),
    description: AZKA_ENTITY.descriptionEn,
  });
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: isRTL ? 'عن أزكاسمارت' : 'About AzkaSmart', url: canonicalUrl },
  ]);

  return (
    <>
      <Helmet>
        <title>{isRTL ? 'عن أزكاسمارت | قصة العلامة' : 'About AzkaSmart | Smart Home Egypt'}</title>
        <meta name="description" content={isRTL ? AZKA_ENTITY.descriptionAr : AZKA_ENTITY.descriptionEn} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(orgGraph)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>
      <Layout>
        <div className="pt-24 pb-20">
          {/* Hero */}
          <div className="container px-6 md:px-12 max-w-4xl mx-auto text-center mb-10">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-display text-4xl md:text-5xl font-bold mb-6"
            >
              {isRTL ? 'أزكاسمارت — نحوّل كل بيت مصري لبيت ذكي' : 'AzkaSmart — Smart Home Store & Installation in Egypt'}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-lg text-muted-foreground leading-relaxed"
            >
              {mission}
            </motion.p>
            {story && (
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-base text-muted-foreground leading-relaxed mt-4 whitespace-pre-line"
              >
                {story}
              </motion.p>
            )}
          </div>

          <div className="container px-6 md:px-12 max-w-4xl mx-auto mb-12">
            <AnswerFirstSummary
              heading={aboutAnswer.heading}
              summary={aboutAnswer.summary}
              egyptNote={aboutAnswer.egyptNote}
              compact
              links={[
                { label: isRTL ? 'تصفح المنتجات' : 'Browse Products', to: '/products' },
                { label: isRTL ? 'خدمات التركيب' : 'Installation Services', to: '/services' },
                { label: isRTL ? 'تواصل معنا' : 'Contact Us', to: '/contact' },
              ]}
            />
          </div>

          {/* Values */}
          <div className="container px-6 md:px-12 max-w-4xl mx-auto mb-16">
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: Sparkles,
                  titleEn: 'AI-First Approach',
                  titleAr: 'الذكاء الاصطناعي أولاً',
                  descEn: 'We use AI to eliminate the complexity of smart home planning. No technical knowledge needed.',
                  descAr: 'نستخدم الذكاء الاصطناعي لإزالة تعقيدات تخطيط المنزل الذكي. بدون خبرة تقنية.',
                },
                {
                  icon: Users,
                  titleEn: 'Egyptian Expertise',
                  titleAr: 'خبرة مصرية',
                  descEn: 'Products tested for Egyptian homes, voltage, and climate. Local technicians who understand your needs.',
                  descAr: 'منتجات مختبرة للمنازل المصرية والجهد الكهربائي والمناخ. فنيون محليون يفهمون احتياجاتك.',
                },
                {
                  icon: Heart,
                  titleEn: 'End-to-End Service',
                  titleAr: 'خدمة متكاملة',
                  descEn: 'From planning to purchase to installation to support. We handle everything so you enjoy your smart home.',
                  descAr: 'من التخطيط للشراء للتركيب للدعم. نتعامل مع كل شيء عشان تستمتع ببيتك الذكي.',
                },
              ].map((value, index) => (
                <motion.div
                  key={value.titleEn}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="p-6 rounded-2xl azka-glass text-center"
                >
                  <div className="azka-gradient-ring w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <value.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-display text-lg font-bold mb-2">{isRTL ? value.titleAr : value.titleEn}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{isRTL ? value.descAr : value.descEn}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Vision */}
          <div className="container px-6 md:px-12 max-w-3xl mx-auto mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="p-8 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 text-center"
            >
              <Zap className="h-8 w-8 text-primary mx-auto mb-4" />
              <h2 className="font-display text-2xl font-bold mb-3">
                {isRTL ? 'رؤيتنا' : 'Our Vision'}
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                {isRTL
                  ? 'نحلم بمصر كل بيت فيها ذكي وموفر للطاقة. نعتقد إن التكنولوجيا لازم تكون سهلة ومتاحة للجميع، مش بس للمتخصصين.'
                  : 'We dream of an Egypt where every home is smart and energy-efficient. We believe technology should be accessible and simple for everyone, not just tech experts.'}
              </p>
            </motion.div>
          </div>

          {/* Social Media Links */}
          <div className="container px-6 md:px-12 max-w-3xl mx-auto mb-16 text-center">
            <h2 className="font-display text-2xl font-bold mb-3">
              {isRTL ? 'تابعنا على مواقع التواصل الاجتماعي' : 'Connect With Us'}
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              {isRTL
                ? 'تابع أحدث مشاريعنا ونصائح المنزل الذكي والعروض الحصرية.'
                : 'Follow our latest smart home installations, tips, and exclusive offers.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <a
                href={fb}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-card border border-border hover:border-primary/50 hover:text-primary transition-all text-sm font-medium"
              >
                <Facebook className="h-4 w-4 text-primary" />
                <span>Facebook</span>
              </a>
              <a
                href={ig}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-card border border-border hover:border-primary/50 hover:text-primary transition-all text-sm font-medium"
              >
                <Instagram className="h-4 w-4 text-primary" />
                <span>Instagram</span>
              </a>
              <a
                href={tt}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-card border border-border hover:border-primary/50 hover:text-primary transition-all text-sm font-medium"
              >
                <svg className="h-4 w-4 fill-current text-primary" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                </svg>
                <span>TikTok</span>
              </a>
              <a
                href={yt}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-card border border-border hover:border-primary/50 hover:text-primary transition-all text-sm font-medium"
              >
                <Youtube className="h-4 w-4 text-primary" />
                <span>YouTube</span>
              </a>
            </div>
          </div>

          {/* CTA */}
          <div className="container px-6 md:px-12 text-center">
            <Link to="/ai-consultant">
              <Button size="lg" className="rounded-full h-14 px-8 glow-primary">
                {isRTL ? 'ابدأ رحلة المنزل الذكي' : 'Start Your Smart Home Journey'}
                <ArrowRight className={cn("ml-2 h-5 w-5", isRTL && "rotate-180 mr-2 ml-0")} />
              </Button>
            </Link>
          </div>
        </div>
      </Layout>
    </>
  );
};

export default About;
