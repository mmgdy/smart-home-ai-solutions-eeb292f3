import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';

export interface AnswerFirstLink {
  label: string;
  to: string;
}

interface AnswerFirstSummaryProps {
  heading: string;
  summary: string;
  egyptNote?: string;
  links?: AnswerFirstLink[];
  compact?: boolean;
  className?: string;
}

export function AnswerFirstSummary({
  heading,
  summary,
  egyptNote,
  links,
  compact = false,
  className,
}: AnswerFirstSummaryProps) {
  const { isRTL } = useLanguage();

  return (
    <section
      aria-label={heading}
      dir={isRTL ? 'rtl' : 'ltr'}
      className={cn(
        'rounded-2xl azka-glass border border-primary/20',
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6 md:p-7',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="font-display text-base sm:text-lg font-bold text-foreground leading-snug">
            {heading}
          </h2>
          <p className="text-sm text-foreground/90 leading-relaxed">{summary}</p>
          {egyptNote && (
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/60 pt-2">
              {egyptNote}
            </p>
          )}
          {links && links.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {links.map((item) => (
                <Link
                  key={item.to + item.label}
                  to={item.to}
                  className="inline-flex min-h-[36px] items-center rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs font-medium text-primary hover:border-primary/50 hover:bg-primary/10 transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
