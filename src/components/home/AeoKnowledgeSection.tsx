import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { FaqSection } from '@/components/aeo/FaqSection';
import { getHomepageFaqs, getHomepageTopicGuides } from '@/lib/aeoContent';

export function AeoKnowledgeSection() {
  const { isRTL } = useLanguage();
  const topics = getHomepageTopicGuides(isRTL);
  const faqs = getHomepageFaqs(isRTL);

  return (
    <section
      aria-labelledby="aeo-guides-heading"
      dir={isRTL ? 'rtl' : 'ltr'}
      className="py-16 md:py-20 bg-card/20 border-t border-border/50"
    >
      <div className="container px-4 sm:px-6 md:px-12 space-y-12">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isRTL ? 'دليل المنزل الذكي في مصر' : 'Egypt Smart Home Guide'}</span>
          </div>
          <h2 id="aeo-guides-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            {isRTL
              ? 'أدلة وإجابات عملية لتجهيز منزلك الذكي في مصر'
              : 'Practical Guides & Answers for Smart Homes in Egypt'}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            {isRTL
              ? 'إجابات مختصرة ومبنية على المنتجات والخدمات المتاحة فعلياً في متجر أزكاسمارت.'
              : 'Concise answers built directly from live AzkaSmart devices, bundles, and installation services.'}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <article
              key={topic.id}
              className="rounded-2xl azka-glass border border-border/80 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-foreground leading-snug">
                  {topic.question}
                </h3>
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
              ? 'الأسئلة الشائعة حول أزكاسمارت والمنزل الذكي في مصر'
              : 'Frequently Asked Questions About AzkaSmart & Smart Homes in Egypt'
          }
          subtitle={
            isRTL
              ? 'إجابات مباشرة حول بروتوكول Matter، السلك المحايد، التركيب في القاهرة، الأقفال المصفحة، وباقة الاستوديو.'
              : 'Direct answers covering Matter, neutral wire checks, Cairo installation, armored-door locks, and the Studio Kit.'
          }
          items={faqs}
          defaultOpenAll
        />
      </div>
    </section>
  );
}
