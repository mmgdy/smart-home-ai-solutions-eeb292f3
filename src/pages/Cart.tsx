import { isSaved } from '@/lib/savedRetail';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Trash2, Plus, Minus, ShoppingBag, Wrench } from 'lucide-react';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { StateCard } from '@/components/ui/state-card';
import { cn } from '@/lib/utils';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/useCart';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { calculateShippingCost } from '@/lib/shippingCost';
import { useLanguage } from '@/lib/i18n';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import { CompatibilityCheck } from '@/components/checkout/CompatibilityCheck';

const Cart = () => {
  const { items, activeBundleId, updateQuantity, removeItem, getTotal, clearCart } = useCart();
  const { t, formatPrice, isRTL } = useLanguage();

  const total = getTotal();
  const { get: getInfo } = useSiteInfo();
  const shippingCost = calculateShippingCost(total, getInfo('service_prices', 'shipping_flat', '200'), getInfo('service_prices', 'shipping_free_threshold', '50000'));
  const isBundleOrder = Boolean(activeBundleId);
  const regularInstallFee = total > 0 ? Math.max(1500, Math.round(total * 0.20)) : 0;
  const { iconRef: checkoutArrowRef, triggerProps: checkoutTrigger } = useAnimatedIconTrigger();

  if (items.length === 0) {
    return (
      <>
        <Helmet>
          <title>{`${t('cart') || 'Cart'} | AzkaSmart`}</title>
        </Helmet>
        <Layout>
          <div className="container pt-28 pb-20 max-w-2xl">
            <StateCard
              variant="empty"
              title={t('yourCartEmpty')}
              description={t('cartEmptyDesc')}
              browseTo="/products"
              browseLabel={t('browseProducts')}
            />
          </div>
        </Layout>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${t('cart') || 'Cart'} (${items.length}) | AzkaSmart`}</title>
      </Helmet>
      <Layout>
        <div className="container pt-24 pb-12 md:pt-28 md:pb-16">
          <h1 className="mb-6 md:mb-8 font-display text-2xl sm:text-3xl font-bold text-foreground md:text-4xl scroll-mt-24">
            {t('shoppingCart')}
          </h1>

          <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
            {/* Cart Items Column with AI Compatibility Check */}
            <div className="space-y-6">
              {/* AI Compatibility Advisory Box */}
              <>{items.some(i=>isSaved(i.product)) ? <p role="status" className="text-sm text-muted-foreground">
                {isRTL?'أسعار ٣٠ ديسمبر ٢٠٢٦. سنراجع السعر والتوافر قبل الدفع.':'Prices from 30 Dec 2026. We’ll check price and availability before payment.'}
              </p> : <CompatibilityCheck items={items} />}</>

              {/* Items List */}
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex gap-3 sm:gap-4 rounded-2xl azka-glass p-3.5 sm:p-4"
                  >
                    {/* Image */}
                    <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl azka-studio-surface p-2 flex items-center justify-center">
                      {item.product.image_url ? (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ShoppingBag className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex flex-1 min-w-0 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <Link to={`/products/${item.product.slug}`}>
                            <h3
                              dir={getTextDirection(item.product.name)}
                              style={{ unicodeBidi: 'isolate' }}
                              className="font-display text-sm sm:text-base font-semibold text-foreground hover:text-primary transition-colors break-words leading-snug"
                            >
                              {isolateBidiUnits(item.product.name)}
                            </h3>
                          </Link>
                          {item.product.brand && (
                            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{item.product.brand}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={isRTL ? 'حذف المنتج' : 'Remove item'}
                          className="h-11 w-11 shrink-0 rounded-xl text-foreground/75 hover:text-destructive hover:bg-destructive/10"
                          onClick={() => removeItem(item.product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="mt-3 pt-2 flex flex-wrap items-center justify-between gap-2">
                        {/* Quantity */}
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={isRTL ? 'تقليل الكمية' : 'Decrease quantity'}
                            className="h-11 w-11 lg:h-9 lg:w-9 rounded-xl"
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </Button>
                          <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={isRTL ? 'زيادة الكمية' : 'Increase quantity'}
                            className="h-11 w-11 lg:h-9 lg:w-9 rounded-xl"
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </Button>
                        </div>

                        {/* Price */}
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          style={{ unicodeBidi: 'isolate' }}
                          className="font-display text-base sm:text-lg font-semibold text-foreground tabular-nums"
                        >
                          {formatPrice(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                <Button
                  variant="outline"
                  className="min-h-[44px] px-4 text-sm font-medium text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                  onClick={clearCart}
                >
                  <Trash2 className="h-4 w-4 me-2" />
                  {t('clearCart')}
                </Button>
              </div>
            </div>

            {/* Order Summary Column */}
            <div className="h-fit rounded-2xl azka-glass p-6">
              <h2 className="mb-6 font-display text-xl font-semibold text-foreground">
                {t('orderSummary')}
              </h2>

              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('subtotal')}</span>
                  <span className="font-medium text-foreground">{formatPrice(total)}</span>
                </div>
                {isBundleOrder && (
                  <div className="flex justify-between items-center text-sm rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2">
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5" />
                      {isRTL ? 'التركيب الاحترافي المعتمد' : 'Certified Installation'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs azka-old-price">
                        {formatPrice(regularInstallFee)}
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {isRTL ? 'مجاناً في القاهرة فقط — تطبق الشروط والأحكام' : 'Free in Cairo only — terms and conditions apply'}
                      </span>
                    </div>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('shipping')}</span>
                  <span className="font-medium text-foreground">{shippingCost === 0 ? (isRTL ? 'مجاني' : 'Free') : formatPrice(shippingCost)}</span>
                </div>

                <div className="border-t border-border pt-4">
                  <div className="flex justify-between">
                    <span className="font-display text-lg font-semibold text-foreground">{t('total')}</span>
                    <span className="font-display text-xl font-bold text-foreground">
                      {formatPrice(total + shippingCost)}
                    </span>
                  </div>
                </div>
              </div>

              <Link to="/checkout" className="mt-6 block w-full" {...checkoutTrigger}>
                <Button className="w-full h-12 rounded-full gap-2 bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] hover:from-teal-300 hover:to-cyan-300 font-semibold border-0 shadow-[0_10px_30px_-10px_rgba(45,212,191,0.55)]" size="lg">
                  {t('proceedToCheckout')}
                  <ArrowNarrowRightIcon ref={checkoutArrowRef} size={16} strokeWidth={2} className={cn(isRTL && 'rotate-180')} />
                </Button>
              </Link>

              <p className="mt-4 text-center text-xs text-muted-foreground">
                {t('secureCheckout')}
              </p>
              <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <Link to="/legal/shipping" className="hover:text-primary underline-offset-4 hover:underline">
                  {isRTL ? 'الشحن' : 'Shipping'}
                </Link>
                <Link to="/legal/refund" className="hover:text-primary underline-offset-4 hover:underline">
                  {isRTL ? 'الإرجاع' : 'Returns'}
                </Link>
                <Link to="/legal/warranty" className="hover:text-primary underline-offset-4 hover:underline">
                  {isRTL ? 'الضمان' : 'Warranty'}
                </Link>
                <Link to="/contact" className="hover:text-primary underline-offset-4 hover:underline">
                  {isRTL ? 'تواصل معنا' : 'Contact'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
};

export default Cart;
