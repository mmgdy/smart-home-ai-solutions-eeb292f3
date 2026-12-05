import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { RoomExplorer } from '@/components/home/RoomExplorer';
import { SmartBundles } from '@/components/home/SmartBundles';
import { FeaturedProducts } from '@/components/home/FeaturedProducts';
import { TrustAndStats } from '@/components/home/TrustAndStats';
import { BrandShowcase } from '@/components/home/BrandShowcase';
import { AeoKnowledgeSection } from '@/components/home/AeoKnowledgeSection';
import { useLanguage } from '@/lib/i18n';
import { AZKA_ENTITY, SITE_URL } from '@/lib/aeo';

const Index = () => {
  const { isRTL } = useLanguage();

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
        <RoomExplorer />
        <SmartBundles />
        <FeaturedProducts />
        <TrustAndStats />
        <BrandShowcase />
        <AeoKnowledgeSection />
      </Layout>
    </>
  );
};

export default Index;
