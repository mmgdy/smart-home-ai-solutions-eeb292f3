import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { AnswerFirstSummary } from '@/components/aeo/AnswerFirstSummary';
import { SolutionCategories } from '@/components/home/SolutionCategories';
import { AIAdvisorShowcase } from '@/components/home/AIAdvisorShowcase';
import { SmartBundles } from '@/components/home/SmartBundles';
import { TrustAndStats } from '@/components/home/TrustAndStats';
import { FeaturedProducts } from '@/components/home/FeaturedProducts';
import { BrandShowcase } from '@/components/home/BrandShowcase';
import { HomePhotoDesigner } from '@/components/home/HomePhotoDesigner';
import { AeoKnowledgeSection } from '@/components/home/AeoKnowledgeSection';
import { useLanguage } from '@/lib/i18n';
import { AZKA_ENTITY, SITE_URL } from '@/lib/aeo';
import { getHomepageAnswerSummary } from '@/lib/aeoContent';

const Index = () => {
  const { isRTL } = useLanguage();
  const homeAnswer = getHomepageAnswerSummary(isRTL);

  return (
    <>
      <Helmet>
        <title>
          {isRTL
            ? 'أزكاسمارت | متجر المنزل الذكي وخدمة التركيب المعتمدة في مصر'
            : 'AzkaSmart | Smart Home Store & Certified Installation in Egypt'}
        </title>
        <meta
          name="description"
          content={isRTL ? AZKA_ENTITY.descriptionAr : AZKA_ENTITY.descriptionEn}
        />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta property="og:url" content={`${SITE_URL}/`} />
      </Helmet>
      <Layout>
        <HeroSection />
        <div className="container px-4 sm:px-6 md:px-12 -mt-4 pb-6">
          <AnswerFirstSummary
            heading={homeAnswer.heading}
            summary={homeAnswer.summary}
            egyptNote={homeAnswer.egyptNote}
            compact
            links={[
              { label: isRTL ? 'تصفح الأجهزة' : 'Browse Devices', to: '/products' },
              { label: isRTL ? 'باقات المنزل الذكي' : 'Smart Bundles', to: '/bundles' },
              { label: isRTL ? 'خدمات التركيب' : 'Installation Services', to: '/services' },
              { label: isRTL ? 'الشحن والضمان' : 'Shipping & Warranty', to: '/legal/shipping' },
            ]}
          />
        </div>
        <SolutionCategories />
        <AIAdvisorShowcase />
        <SmartBundles />
        <HomePhotoDesigner />
        <TrustAndStats />
        <FeaturedProducts />
        <BrandShowcase />
        <AeoKnowledgeSection />
      </Layout>
    </>
  );
};

export default Index;
