import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Lightbulb,
  Lock,
  Camera,
  Blinds,
  Zap,
  LayoutGrid,
  ArrowRight,
  ShoppingCart,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { useCart } from '@/hooks/useCart';
import { useToast } from '@/hooks/use-toast';
import { useHomeCatalog } from '@/hooks/useHomeCatalog';
import { getProductImage } from '@/lib/productImage';
import { SmartProductImage } from '@/components/products/SmartProductImage';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import { cn } from '@/lib/utils';

interface StorySlot {
  id: string;
  icon: typeof Lightbulb;
  categoryLabelEn: string;
  categoryLabelAr: string;
  momentEn: string;
  momentAr: string;
  benefitEn: string;
  benefitAr: string;
  categoryHref: string;
  slugs: string[];
  categorySlugs: string[];
  namePattern: RegExp;
  glowClass: string;
}

const STORY_SLOTS: StorySlot[] = [
  {
    id: 'switches',
    icon: Lightbulb,
    categoryLabelEn: 'Smart Switches',
    categoryLabelAr: 'المفاتيح الذكية',
    momentEn: 'Midnight under the blanket, and the hallway light is still glowing outside.',
    momentAr: 'نص الليل تحت البطانية، ونور الطرقة بره لسه منوّر لوحده.',
    benefitEn: 'Tap once from bed — every forgotten light goes dark.',
    benefitAr: 'لمسة واحدة وانت في سريرك تطفي كل نور اتنسى.',
    categoryHref: '/products?category=smart-switches',
    slugs: [
      'sonoff-tx-ultimate-smart-touch-wall-switch-t5',
      'sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m',
    ],
    categorySlugs: ['smart-switches'],
    namePattern: /\b(tx ultimate|minir4m|switch)\b/i,
    glowClass: 'from-amber-400/16 via-transparent to-transparent',
  },
  {
    id: 'locks',
    icon: Lock,
    categoryLabelEn: 'Smart Locks',
    categoryLabelAr: 'الأقفال الذكية',
    momentEn: '8:15pm with grocery bags in both hands, and your keys are buried inside.',
    momentAr: 'راجع ٨ بالليل شايل الطلبات بإيديك الاتنين، والمفتاح تايه جوّه.',
    benefitEn: 'One touch unlocks the door and seals it safely behind you.',
    benefitAr: 'لمسة بصمة تفتحلك الباب وتقفله وراك بهدوء وأمان.',
    categoryHref: '/products?category=smart-locks',
    slugs: ['levana-k1i-black-fingerprint-smart-door-lock', 'lezn-k80-black-2393'],
    categorySlugs: ['smart-locks'],
    namePattern: /\b(levana|lezn|lock)\b/i,
    glowClass: 'from-emerald-400/16 via-transparent to-transparent',
  },
  {
    id: 'cameras',
    icon: Camera,
    categoryLabelEn: 'Cameras',
    categoryLabelAr: 'الكاميرات الذكية',
    momentEn: '2:30pm at your desk, wondering if the kids just walked in from school.',
    momentAr: '٢:٣٠ الضهر في الشغل، وعايز تطمّن إن الأولاد رجعوا من المدرسة.',
    benefitEn: 'Open a live room view on your phone and relax in seconds.',
    benefitAr: 'افتح موبايلك وشوف البيت صوت وصورة في ثانية وارتاح.',
    categoryHref: '/products?category=cameras',
    slugs: [
      'ezviz-c6-2k-pan-tilt-indoor-camera',
      'sonoff-cam-pan-tilt-2-smart-indoor-home-security-camera-cam-pt2',
    ],
    categorySlugs: ['cameras'],
    namePattern: /\b(ezviz|cam-pt2|cam-b1p|camera)\b/i,
    glowClass: 'from-sky-400/16 via-transparent to-transparent',
  },
  {
    id: 'curtains',
    icon: Blinds,
    categoryLabelEn: 'Smart Curtains',
    categoryLabelAr: 'الستائر الذكية',
    momentEn: '7:00am Friday morning, and warm daylight eases in right on time.',
    momentAr: '٧:٠٠ صباح الجمعة، وضوء الشمس يدخل الأوضة على مهله في ميعادك.',
    benefitEn: 'Curtains part gently at sunrise and close against midday heat.',
    benefitAr: 'ستائرك تفتح بهدوء مع الشروق وتقفل وقت حر الضهر.',
    categoryHref: '/products?category=curtains-blinds',
    slugs: ['smart-curtain-3-meters-1305'],
    categorySlugs: ['curtains-blinds'],
    namePattern: /\b(curtain|blind|shutter|roller)\b/i,
    glowClass: 'from-violet-400/16 via-transparent to-transparent',
  },
  {
    id: 'energy-presence',
    icon: Zap,
    categoryLabelEn: 'Presence & Energy',
    categoryLabelAr: 'الحضور والطاقة',
    momentEn: 'Everyone moved to the dining table an hour ago, and the room stayed running.',
    momentAr: 'الكل قام للسفرة من ساعة، والأوضة فضلت شغّالة لوحدها.',
    benefitEn: 'Notices empty rooms and trims wasted electricity before bill day.',
    benefitAr: 'يحس بخلو الغرفة ويوفر استهلاك الكهرباء قبل آخر الشهر.',
    categoryHref: '/products?category=climate-energy',
    slugs: [
      'sonoff-pow-elite-smart-power-meter-switch-powr320d',
      'sonoff-zigbee-human-presence-sensor-snzb-06p',
    ],
    categorySlugs: ['climate-energy', 'smart-plugs', 'smart-sensors'],
    namePattern: /\b(pow elite|powr320d|presence|snzb-06p|ir remote)\b/i,
    glowClass: 'from-teal-400/16 via-transparent to-transparent',
  },
  {
    id: 'panels-hubs',
    icon: LayoutGrid,
    categoryLabelEn: 'Panels & Hubs',
    categoryLabelAr: 'اللوحات والهاب',
    momentEn: '11:30pm heading to bed — one quiet command puts every room to rest.',
    momentAr: '١١:٣٠ بالليل وانت رايح تنام — أمر واحد ينيّم البيت كله في هدوء.',
    benefitEn: 'Keeps switches, sensors, and scenes responding together locally.',
    benefitAr: 'يجمع المفاتيح والحساسات والمشاهد في استجابة واحدة سريعة.',
    categoryHref: '/products?category=smart-hubs',
    slugs: [
      'sonoff-zigbee-bridge-ultra-zbbridge-u',
      'sonoff-zigbee-bridge-pro-zbbridge-p',
    ],
    categorySlugs: ['smart-panels', 'smart-hubs'],
    namePattern: /\b(nspanel|zbbridge|bridge|panel|hub)\b/i,
    glowClass: 'from-cyan-400/16 via-transparent to-transparent',
  },
];

export function FlagshipStories() {
  const { isRTL, formatPrice, t } = useLanguage();
  const { products, isLoadingProducts } = useHomeCatalog();
  const addItem = useCart((s) => s.addItem);
  const { toast } = useToast();

  const resolvedStories = useMemo(() => {
    const usedIds = new Set<string>();
    const inStock = products.filter((p) => (p.stock ?? 0) > 0);

    return STORY_SLOTS.map((slot) => {
      const pick =
        inStock.find((p) => !usedIds.has(p.id) && slot.slugs.includes(p.slug)) ||
        inStock.find((p) => !usedIds.has(p.id) && slot.categorySlugs.includes(p.category?.slug || '')) ||
        inStock.find((p) => !usedIds.has(p.id) && slot.namePattern.test(p.name)) ||
        products.find((p) => !usedIds.has(p.id) && slot.namePattern.test(p.name)) ||
        inStock.find((p) => !usedIds.has(p.id)) ||
        null;

      if (pick) usedIds.add(pick.id);
      return { slot, product: pick };
    });
  }, [products]);

  return (
    <section
      data-testid="flagship-stories-section"
      aria-labelledby="flagship-stories-heading"
      className="py-16 sm:py-20 bg-background relative overflow-hidden"
    >
      <div className="container px-4 sm:px-6 md:px-12 max-w-[1440px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold uppercase tracking-[0.14em] text-primary mb-2">
              {isRTL ? 'القطع اللي بتغيّر تفاصيل اليوم' : 'Pieces Behind Every Moment'}
            </span>
            <h2 id="flagship-stories-heading" className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-foreground leading-snug">
              {isRTL
                ? 'ترجع آخر اليوم وإيدك مشغولة… فتفتح وتنور وتبرد من غير ما تدور على حاجة'
                : 'Hands full at the end of the day — the door opens, lights warm up, and the room cools'}
            </h2>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-primary hover:underline self-start sm:self-auto shrink-0"
          >
            <span>{isRTL ? 'تصفح المتجر الكامل' : 'Browse Full Store'}</span>
            <ArrowRight className={cn('h-4 w-4 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
          </Link>
        </div>

        {isLoadingProducts ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-3xl border border-border bg-card p-5 space-y-4 animate-pulse">
                <div className="h-44 rounded-2xl bg-muted" />
                <div className="h-4 w-2/3 rounded bg-muted" />
                <div className="h-5 w-1/3 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            {resolvedStories.map(({ slot, product }) => {
              const Icon = slot.icon;
              if (!product) return null;

              const isOos = (product.stock ?? 0) <= 0;
              const titleDir = getTextDirection(product.name);

              return (
                <article
                  key={slot.id}
                  data-testid={`flagship-card-${slot.id}`}
                  className={cn(
                    'group relative overflow-hidden rounded-3xl azka-glass border border-border/80 hover:border-primary/55 bg-gradient-to-br p-5 flex flex-col justify-between gap-4 transition-all',
                    slot.glowClass,
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={slot.categoryHref}
                      className="inline-flex items-center gap-1.5 min-h-[36px] rounded-full bg-primary/12 border border-primary/30 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{isRTL ? slot.categoryLabelAr : slot.categoryLabelEn}</span>
                    </Link>

                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        isOos ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success',
                      )}
                    >
                      {isOos ? t('outOfStock') : t('inStock')}
                    </span>
                  </div>

                  {/* Prominent Live Catalog Image with Normalized Studio Stage */}
                  <Link
                    to={`/products/${product.slug}`}
                    className="block h-44 sm:h-48 rounded-2xl overflow-hidden"
                  >
                    <SmartProductImage
                      src={getProductImage(product)}
                      alt={product.name}
                      variant="feature"
                      sizes="(max-width: 768px) 92vw, (max-width: 1200px) 45vw, 380px"
                      hoverZoom
                      dimmed={isOos}
                      className="h-full w-full rounded-2xl"
                    />
                  </Link>

                  {/* Scene-First Story Pattern: 1. The Moment -> 2. One Short Benefit -> Live Product Link */}
                  <div className="space-y-1.5">
                    <h3
                      data-testid="flagship-card-moment"
                      className="font-display text-base sm:text-lg font-bold text-foreground leading-snug"
                    >
                      {isRTL ? slot.momentAr : slot.momentEn}
                    </h3>

                    <p
                      data-testid="product-card-benefit"
                      className="text-xs sm:text-sm text-muted-foreground leading-relaxed"
                    >
                      {isRTL ? slot.benefitAr : slot.benefitEn}
                    </p>

                    <Link
                      to={`/products/${product.slug}`}
                      dir={titleDir}
                      style={{ unicodeBidi: 'isolate' }}
                      className={cn(
                        'block pt-1 text-xs font-semibold text-primary/90 hover:text-primary truncate transition-colors',
                        isRTL && titleDir === 'ltr' ? 'text-right' : 'text-start',
                      )}
                    >
                      {isolateBidiUnits(product.name)}
                    </Link>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
                    <div
                      dir={isRTL ? 'rtl' : 'ltr'}
                      style={{ unicodeBidi: 'isolate' }}
                      className="font-display text-lg sm:text-xl font-bold text-foreground tabular-nums"
                    >
                      {formatPrice(product.price)}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isOos}
                        aria-label={t('addToCart')}
                        title={t('addToCart')}
                        onClick={() => {
                          addItem(product, 1);
                          toast({
                            title: t('addedToCart'),
                            description: `${product.name} ${t('hasBeenAdded')}`,
                          });
                        }}
                        className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-border/80 bg-card hover:border-primary/60 text-foreground disabled:opacity-40 transition-colors"
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </button>

                      <Link
                        to={`/products/${product.slug}`}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] text-xs sm:text-sm font-semibold whitespace-nowrap hover:from-teal-300 hover:to-cyan-300 transition-colors"
                      >
                        <span>{isRTL ? 'عرض الجهاز' : 'See Device'}</span>
                        <ArrowRight className={cn('h-3.5 w-3.5 shrink-0', isRTL && 'rotate-180')} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
