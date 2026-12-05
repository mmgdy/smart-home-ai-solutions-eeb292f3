import { Helmet } from 'react-helmet-async';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';
import { buildFaqSchema, type AeoFaqItem } from '@/lib/aeo';

interface FaqSectionProps {
  title: string;
  subtitle?: string;
  items: AeoFaqItem[];
  emitSchema?: boolean;
  defaultOpenAll?: boolean;
  className?: string;
}

export function FaqSection({
  title,
  subtitle,
  items,
  emitSchema = true,
  defaultOpenAll = false,
  className,
}: FaqSectionProps) {
  const { isRTL } = useLanguage();
  if (!items || items.length === 0) return null;

  const faqSchema = emitSchema ? buildFaqSchema(items) : null;

  return (
    <>
      {faqSchema && (
        <Helmet>
          <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        </Helmet>
      )}
      <section
        data-testid="aeo-faq-section"
        dir={isRTL ? 'rtl' : 'ltr'}
        aria-labelledby="aeo-faq-heading"
        className={cn('space-y-4', className)}
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isRTL ? 'أسئلة شائعة' : 'FAQ'}</span>
          </div>
          <h2 id="aeo-faq-heading" className="font-display text-xl sm:text-2xl font-bold text-foreground">
            {title}
          </h2>
          {subtitle && <p className="text-sm text-muted-foreground max-w-3xl">{subtitle}</p>}
        </div>

        <div className="grid gap-3">
          {items.map((item) => (
            <details
              key={item.question}
              open={defaultOpenAll}
              data-testid="aeo-faq-item"
              className="group rounded-2xl azka-glass border border-border/80 px-4 sm:px-5 py-3 transition-colors open:border-primary/40"
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 py-1 font-display text-sm sm:text-base font-semibold text-foreground select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
                <span data-testid="aeo-faq-question" className="leading-snug">
                  {item.question}
                </span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p
                data-testid="aeo-faq-answer"
                className="pt-2 pb-1 text-sm text-muted-foreground leading-relaxed border-t border-border/50 mt-2"
              >
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
