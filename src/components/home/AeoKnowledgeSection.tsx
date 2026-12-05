import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { FaqSection } from '@/components/aeo/FaqSection';
import { getHomepageAnswerSummary, getHomepageFaqs } from '@/lib/aeoContent';

export function AeoKnowledgeSection() {
  const { isRTL } = useLanguage();
  const homeAnswer = getHomepageAnswerSummary(isRTL);
  const faqs = getHomepageFaqs(isRTL);

  return (
    <section
      data-testid="homepage-aeo-bottom"
      aria-labelledby="what-is-azkasmart-heading"
      dir={isRTL ? 'rtl' : 'ltr'}
      className="py-14 sm:py-16 bg-card/20 border-t border-border/50"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-5xl space-y-8">
        <div
          data-testid="homepage-what-is-azkasmart"
          className="rounded-2xl azka-glass border border-border/80 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="space-y-1.5 min-w-0">
            <h2 id="what-is-azkasmart-heading" className="font-display text-lg sm:text-xl font-bold text-foreground">
              {homeAnswer.heading}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {homeAnswer.summary}
            </p>
          </div>
          <Link
            to="/guides"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-full border border-primary/40 bg-primary/10 text-xs sm:text-sm font-semibold text-primary hover:bg-primary/20 shrink-0 transition-colors"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isRTL ? 'الأدلة والأسئلة الكاملة' : 'Smart Home Guides & FAQ'}</span>
            <ArrowRight className={cn('h-3.5 w-3.5 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
          </Link>
        </div>

        <FaqSection
          title={isRTL ? 'أسئلة سريعة' : 'Quick Answers'}
          items={faqs}
          defaultOpenAll={false}
        />
      </div>
    </section>
  );
}
