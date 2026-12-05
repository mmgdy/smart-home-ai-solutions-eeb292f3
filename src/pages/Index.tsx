import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { RoomExplorer } from '@/components/home/RoomExplorer';
import { MomentHooks } from '@/components/home/MomentHooks';
import { FlagshipStories } from '@/components/home/FlagshipStories';
import { SmartBundles } from '@/components/home/SmartBundles';
import { AIRoomPlannerStrip } from '@/components/home/AIRoomPlannerStrip';
import { EcosystemStrip } from '@/components/home/EcosystemStrip';
import { BrandShowcase } from '@/components/home/BrandShowcase';
import { TrustAndStats } from '@/components/home/TrustAndStats';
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
        <link rel="preload" as="image" href="/scenes/01-hero-morning.jpg" fetchPriority="high" />
      </Helmet>
      <Layout>
        <HeroSection />
        <RoomExplorer />
        <MomentHooks />
        <FlagshipStories />
        <SmartBundles />
        <AIRoomPlannerStrip />
        <EcosystemStrip />
        <BrandShowcase />
        <TrustAndStats />
        <AeoKnowledgeSection />
      </Layout>
    </>
  );
};

export default Index;
