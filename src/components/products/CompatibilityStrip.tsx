import { useState } from 'react';
import { CheckCircle2, Info, Router, ShieldCheck, Zap } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import type { ProductCompatibilityInfo } from '@/lib/aeo';
import { cn } from '@/lib/utils';

interface CompatibilityStripProps {
  info: ProductCompatibilityInfo;
}

interface StripItem {
  id: string;
  label: string;
  detail: string;
  tone: 'teal' | 'amber' | 'sky';
  icon: typeof Zap;
}

export function CompatibilityStrip({ info }: CompatibilityStripProps) {
  const { isRTL } = useLanguage();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const items: StripItem[] = [];

  for (const eco of info.ecosystems) {
    items.push({
      id: `eco-${eco}`,
      label: eco,
      detail: isRTL
        ? `يدعم أو يذكر التوافق مع ${eco} حسب بيانات المنتج.`
        : `Supports or pairs with ${eco} per listed product details.`,
      tone: 'teal',
      icon: CheckCircle2,
    });
  }

  if (info.hubStatus === 'required') {
    items.push({
      id: 'hub-required',
      label: isRTL
        ? `يتطلب هاب ${info.hubProtocol || ''}`.trim()
        : `${info.hubProtocol || 'Smart'} Hub Required`.trim(),
      detail: isRTL
        ? `يعمل ببروتوكول ${info.hubProtocol || 'هاب'} ويحتاج بوابة (Bridge / Hub) متوافقة.`
        : `Uses ${info.hubProtocol || 'hub-based'} connectivity and needs a compatible bridge/hub.`,
      tone: 'amber',
      icon: Router,
    });
  } else if (info.hubStatus === 'no-hub') {
    items.push({
      id: 'no-hub',
      label: isRTL ? 'لا يحتاج هاب' : 'No Hub Required',
      detail: isRTL
        ? 'يتصل مباشرة بالشبكة أو التطبيق بدون هاب إضافي.'
        : 'Connects directly without requiring a separate hub.',
      tone: 'sky',
      icon: Zap,
    });
  }

  if (info.neutralStatus === 'no-neutral') {
    items.push({
      id: 'neutral-no',
      label: isRTL ? 'يعمل بدون نيوترال' : 'No Neutral Needed',
      detail: info.neutralDetail || (isRTL ? 'مناسب لعلب الكهرباء بدون سلك محايد.' : 'Compatible with no-neutral wall boxes.'),
      tone: 'teal',
      icon: ShieldCheck,
    });
  } else if (info.neutralStatus === 'required') {
    items.push({
      id: 'neutral-yes',
      label: isRTL ? 'يتطلب سلك نيوترال' : 'Neutral Wire Required',
      detail: info.neutralDetail || (isRTL ? 'يتطلب سلك محايد في علبة المفتاح.' : 'Requires a neutral wire in the wall box.'),
      tone: 'amber',
      icon: Info,
    });
  } else if (info.neutralStatus === 'check-box') {
    items.push({
      id: 'neutral-check',
      label: isRTL ? 'تحقق من النيوترال' : 'Verify Neutral Wire',
      detail: info.neutralDetail || (isRTL ? 'تأكد من سلك النيوترال مع فريق أزكاسمارت.' : 'Check specs or ask 01501896456 before wiring.'),
      tone: 'sky',
      icon: Info,
    });
  }

  if (items.length === 0) return null;

  const activeItem = items.find((i) => i.id === selectedId) ?? null;

  return (
    <section
      data-testid="pdp-compatibility-strip"
      aria-label={isRTL ? 'يعمل في منزلك' : 'Works in your home'}
      className="rounded-2xl azka-glass border border-border/75 p-4 mb-5"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <h2 className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.1em] text-primary">
          {isRTL ? 'يعمل في منزلك' : 'Works in your home'}
        </h2>
        <span className="text-[11px] text-muted-foreground">
          {isRTL ? 'اضغط للتفاصيل' : 'Tap any badge'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedId(isSelected ? null : item.id)}
              className={cn(
                'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected
                  ? 'bg-primary text-primary-foreground border-primary'
                  : item.tone === 'amber'
                    ? 'bg-amber-500/10 text-amber-300 border-amber-400/35 hover:border-amber-400/70'
                    : item.tone === 'sky'
                      ? 'bg-sky-500/10 text-sky-300 border-sky-400/35 hover:border-sky-400/70'
                      : 'bg-teal-400/10 text-teal-300 border-teal-400/35 hover:border-teal-400/70',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {activeItem && (
        <p
          data-testid="pdp-compatibility-detail"
          className="mt-3 pt-2.5 border-t border-border/60 text-xs sm:text-sm text-foreground/90 leading-relaxed"
        >
          {activeItem.detail}
        </p>
      )}
    </section>
  );
}
