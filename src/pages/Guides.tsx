import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { AnswerFirstSummary } from '@/components/aeo/AnswerFirstSummary';
import { FaqSection } from '@/components/aeo/FaqSection';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { buildBreadcrumbSchema, SITE_URL } from '@/lib/aeo';
import {
  getAllSmartHomeFaqs,
  getHomepageAnswerSummary,
  getHomepageTopicGuides,
} from '@/lib/aeoContent';

const Guides = () => {
  const { isRTL } = useLanguage();
  const homeAnswer = getHomepageAnswerSummary(isRTL);
  const topics = getHomepageTopicGuides(isRTL);
  const faqs = getAllSmartHomeFaqs(isRTL);
  const canonicalUrl = `${SITE_URL}/guides`;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: isRTL ? 'الأدلة والأسئلة الشائعة' : 'Smart Home Guides & FAQ', url: canonicalUrl },
  ]);

  return (
    <>
      <Helmet>
        <title>
          {isRTL
            ? 'دليل المنزل الذكي والأسئلة الشائعة | أزكاسمارت مصر'
            : 'Smart Home Guides & FAQ in Egypt | AzkaSmart'}
        </title>
        <meta name="description" content={homeAnswer.summary} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>

      <Layout>
        <div className="container max-w-6xl px-4 sm:px-6 md:px-12 pt-24 pb-16 md:pt-28 space-y-10" dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isRTL ? 'دليل المنزل الذكي في مصر' : 'Egypt Smart Home Guide'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground">
              {isRTL ? 'أدلة التأسيس والأسئلة الشائعة' : 'Smart Home Guides & Complete FAQ'}
            </h1>
          </div>

          <AnswerFirstSummary
            heading={homeAnswer.heading}
            summary={homeAnswer.summary}
            compact
            links={[
              { label: isRTL ? 'تصفح الأجهزة' : 'Browse Devices', to: '/products' },
              { label: isRTL ? 'باقات المنزل الذكي' : 'Smart Bundles', to: '/bundles' },
              { label: isRTL ? 'خدمات التركيب' : 'Installation Services', to: '/services' },
              { label: isRTL ? 'المستشار الذكي AI' : 'AI Smart Advisor', to: '/ai-consultant' },
            ]}
          />

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => (
              <article
                key={topic.id}
                data-testid="guide-topic-card"
                className="rounded-2xl azka-glass border border-border/80 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <h2 className="font-display text-base font-bold text-foreground leading-snug">
                    {topic.question}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{topic.answer}</p>
                </div>
                <div>
                  <Link
                    to={topic.linkTo}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-4"
                  >
                    <span>{topic.linkLabel}</span>
                    <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <FaqSection
            title={
              isRTL
                ? 'الأسئلة الشائعة الكاملة حول المنزل الذكي في مصر'
                : 'Complete Smart Home FAQ for Egypt'
            }
            items={faqs}
            defaultOpenAll={false}
          />
        </div>
      </Layout>
    </>
  );
};

export default Guides;
