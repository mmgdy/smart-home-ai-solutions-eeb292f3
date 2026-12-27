import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle, AlertCircle, Clock, Package, Truck, MapPin, Mail, Phone, ArrowRight, ArrowLeft, Copy, Check, Smartphone, MessageCircle, Download, FileText, Loader2, RefreshCw, ExternalLink } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { useCart } from '@/hooks/useCart';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useSiteInfo } from '@/hooks/useSiteInfo';

interface OrderDetails {
  id: string;
  email: string;
  total: number;
  status: string;
  created_at: string;
  sideup_shipment_id?: string | null;
  sideup_tracking_url?: string | null;
  delivery_status?: string | null;
  shipping_address: {
    firstName: string;
    lastName: string;
    phone: string;
    address: string;
    city: string;
    governorate: string;
    paymentMethod?: string;
    isPaid?: boolean;
    instapayReference?: string;
    instapayReceiptUrl?: string;
    xpay?: {
      sessionId?: string | null;
      mode?: string | null;
      paymentStatus?: string | null;
      paidAt?: string | null;
      failureReason?: string | null;
    };
    notes?: string;
  };
  items: {
    id: string;
    product_name: string;
    quantity: number;
    price: number;
  }[];
}

const OrderConfirmation = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const urlSessionId = searchParams.get('session_id');
  const { formatPrice, isRTL, language } = useLanguage();
  const { clearCart } = useCart();
  const { toast } = useToast();
  
  const [order, setOrder] = useState<OrderDetails | null>(null);
  // true once we've confirmed the order exists (even if full guest details aren't readable via RLS)
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [guestStatus, setGuestStatus] = useState<string | null>(null);
  const [guestTotal, setGuestTotal] = useState<number | null>(null);
  const [guestFailureReason, setGuestFailureReason] = useState<string | null>(null);
  const [guestTrackingUrl, setGuestTrackingUrl] = useState<string | null>(null);
  const [guestShipmentId, setGuestShipmentId] = useState<string | null>(null);
  const [isPollingStatus, setIsPollingStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { get: getInfo } = useSiteInfo();
  const rawWaNum = (getInfo('contact', 'whatsapp', '201501896456') || '201501896456').replace(/[^0-9]/g, '');
  const cleanWaNumber = rawWaNum.startsWith('0') ? '2' + rawWaNum : (rawWaNum || '201501896456');

  const NextArrow = isRTL ? ArrowLeft : ArrowRight;

  const queryAuthoritativeStatus = async (
    targetOrderId: string,
    sessionId?: string | null,
    paymentToken?: string | null
  ) => {
    const { data } = await supabase.functions.invoke('xpay-checkout', {
      body: {
        action: 'order-status',
        orderId: targetOrderId,
        ...(sessionId ? { sessionId } : {}),
        ...(paymentToken ? { paymentToken } : {}),
      },
    });
    return data?.success ? data.order : null;
  };

  useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    const applyStatusUpdate = (authOrder: any) => {
      if (!authOrder || cancelled) return;
      setOrderConfirmed(true);
      setGuestStatus(authOrder.status);
      if (typeof authOrder.total === 'number') setGuestTotal(authOrder.total);
      setGuestFailureReason(authOrder.xpay?.failureReason || null);
      if (authOrder.sideup_shipment_id) setGuestShipmentId(authOrder.sideup_shipment_id);
      if (authOrder.sideup_tracking_url) setGuestTrackingUrl(authOrder.sideup_tracking_url);

      setOrder((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: authOrder.status,
          sideup_shipment_id: authOrder.sideup_shipment_id ?? prev.sideup_shipment_id,
          sideup_tracking_url: authOrder.sideup_tracking_url ?? prev.sideup_tracking_url,
          delivery_status: authOrder.delivery_status ?? prev.delivery_status,
          shipping_address: {
            ...prev.shipping_address,
            isPaid: Boolean(authOrder.isPaid),
            xpay: authOrder.xpay || prev.shipping_address.xpay,
          },
        };
      });

      if (authOrder.isPaid || authOrder.status === 'paid') {
        clearCart();
        try {
          const cachedRaw = sessionStorage.getItem('last_order_receipt');
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw);
            if (parsed?.id === authOrder.id) {
              parsed.status = authOrder.status;
              if (parsed.shipping_address) {
                parsed.shipping_address.isPaid = true;
                parsed.shipping_address.xpay = authOrder.xpay || parsed.shipping_address.xpay;
              }
              sessionStorage.setItem('last_order_receipt', JSON.stringify(parsed));
            }
          }
        } catch {}
      }
    };

    const scheduleStatusPolling = (
      targetOrderId: string,
      sessionId?: string | null,
      paymentToken?: string | null,
      attempt = 0
    ) => {
      if (cancelled || attempt >= 10) {
        if (!cancelled) setIsPollingStatus(false);
        return;
      }
      setIsPollingStatus(true);
      pollTimer = setTimeout(async () => {
        try {
          const authOrder = await queryAuthoritativeStatus(targetOrderId, sessionId, paymentToken);
          if (cancelled) return;
          if (authOrder) {
            applyStatusUpdate(authOrder);
            if (authOrder.status !== 'pending_payment') {
              setIsPollingStatus(false);
              return;
            }
          }
        } catch {}
        scheduleStatusPolling(targetOrderId, sessionId, paymentToken, attempt + 1);
      }, 2000);
    };

    const fetchOrder = async () => {
      if (!orderId) {
        setLoading(false);
        return;
      }

      let cachedParsed: any = null;
      try {
        const cachedRaw = sessionStorage.getItem('last_order_receipt');
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed && (parsed.id === orderId || parsed.id?.slice(0, 8) === orderId?.slice(0, 8))) {
            cachedParsed = parsed;
          }
        }
      } catch {}

      const cachedPaymentMethod: string | undefined = cachedParsed?.shipping_address?.paymentMethod;
      const cachedPaymentToken: string | undefined = cachedParsed?.shipping_address?.paymentToken;
      const effectiveSessionId =
        (urlSessionId && urlSessionId !== '{CHECKOUT_SESSION_ID}' ? urlSessionId : null) ||
        cachedParsed?.shipping_address?.xpay?.sessionId ||
        null;
      const isXPayOrder = Boolean(effectiveSessionId) || cachedPaymentMethod === 'xpay';

      // Non-XPay orders (COD / InstaPay) still use send-order-notification fallback
      if (!isXPayOrder) {
        setOrderConfirmed(true);
        supabase.functions
          .invoke('send-order-notification', {
            body: {
              orderId,
              paymentMethod: cachedPaymentMethod,
              isOrderConfirmationPage: true,
            },
          })
          .catch((err) => console.warn('Order confirmation notification check:', err));
      }

      try {
        const { data: orderData } = await supabase
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .maybeSingle();

        if (orderData) {
          const { data: itemsData } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', orderId);

          const sa = (orderData.shipping_address || {}) as OrderDetails['shipping_address'];
          const dbSessionId = orderData.stripe_session_id || effectiveSessionId;
          const dbIsXPay = isXPayOrder || sa?.paymentMethod === 'xpay';

          setOrderConfirmed(true);
          setOrder({
            ...orderData,
            shipping_address: sa,
            items: itemsData || [],
          });

          if (orderData.status === 'paid' || sa?.isPaid) {
            clearCart();
          } else if (dbIsXPay && orderData.status === 'pending_payment') {
            scheduleStatusPolling(orderId, dbSessionId, sa?.paymentToken || cachedPaymentToken);
          }
          setLoading(false);
          return;
        }

        // Guest order: if cached receipt exists, show receipt shell AND sync authoritative DB status via edge function
        if (cachedParsed) {
          setOrderConfirmed(true);
          setOrder(cachedParsed);
        }

        if (isXPayOrder && (effectiveSessionId || cachedPaymentToken)) {
          const authOrder = await queryAuthoritativeStatus(orderId, effectiveSessionId, cachedPaymentToken);
          if (authOrder && !cancelled) {
            applyStatusUpdate(authOrder);
            if (authOrder.status === 'pending_payment') {
              scheduleStatusPolling(orderId, effectiveSessionId, cachedPaymentToken);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching order:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchOrder();

    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [orderId, urlSessionId]);

  const handleDownloadPDF = () => {
    if (!order) return;
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 40;

      // Header Bar
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, pageWidth, 85, 'F');
      doc.setTextColor(0, 210, 180); // brand primary teal
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text('AzkaSmart', margin, 42);

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text('Smart Home Solutions - Official Receipt', margin, 62);
      doc.setFontSize(9);
      doc.text(`Date: ${new Date(order.created_at).toLocaleDateString()}`, pageWidth - margin, 62, { align: 'right' });

      // Order & Customer Details
      let y = 115;
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(`Order Reference: #${order.id.slice(0, 8).toUpperCase()}`, margin, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Status: ${order.status.toUpperCase()}`, pageWidth - margin, y, { align: 'right' });

      y += 24;
      doc.text(`Customer: ${order.shipping_address?.firstName || ''} ${order.shipping_address?.lastName || ''}`, margin, y);
      doc.text(`Phone: ${order.shipping_address?.phone || ''}`, margin, y + 16);
      doc.text(`Address: ${order.shipping_address?.address || ''}, ${order.shipping_address?.city || ''}, ${order.shipping_address?.governorate || ''}`, margin, y + 32);
      doc.text(`Email: ${order.email || ''}`, margin, y + 48);

      y += 70;

      // Items Table
      const rows = (order.items || []).map((item) => [
        item.product_name,
        String(item.quantity),
        `${item.price.toLocaleString()} EGP`,
        `${(item.price * item.quantity).toLocaleString()} EGP`,
      ]);

      autoTable(doc, {
        startY: y,
        head: [['Item Description', 'Qty', 'Unit Price', 'Total']],
        body: rows,
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42], textColor: [0, 210, 180], fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 8 },
        margin: { left: margin, right: margin },
      });

      const finalY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 25 : y + 100;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text(`Grand Total: ${order.total.toLocaleString()} EGP`, pageWidth - margin, finalY, { align: 'right' });

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      const supportWhatsapp = getInfo('contact', 'whatsapp', '01501896456');
      doc.text(`Thank you for choosing AzkaSmart! For support, contact info@azkasmart.com or WhatsApp: ${supportWhatsapp}`, margin, finalY + 40);

      doc.save(`AzkaSmart-Receipt-${order.id.slice(0, 8).toUpperCase()}.pdf`);
      toast({
        title: language === 'ar' ? 'تم تنزيل الإيصال' : 'Receipt Downloaded',
        description: language === 'ar' ? 'تم حفظ ملف الإيصال (PDF) بنجاح' : 'PDF receipt downloaded successfully',
      });
    } catch (pdfErr) {
      console.error('PDF generation error:', pdfErr);
      toast({
        variant: 'destructive',
        title: language === 'ar' ? 'خطأ في التنزيل' : 'Download Error',
        description: language === 'ar' ? 'تعذر إنشاء ملف PDF' : 'Could not generate PDF receipt',
      });
    }
  };

  const copyOrderId = () => {
    if (orderId) {
      navigator.clipboard.writeText(orderId);
      setCopied(true);
      toast({
        title: language === 'ar' ? 'تم النسخ' : 'Copied',
        description: language === 'ar' ? 'تم نسخ رقم الطلب' : 'Order ID copied to clipboard',
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const labels = {
    orderConfirmed: language === 'ar' ? 'تم تأكيد الطلب!' : 'Order Confirmed!',
    paymentConfirmed: language === 'ar' ? 'تم تأكيد الدفع بنجاح!' : 'Payment Confirmed!',
    awaitingPayment: language === 'ar' ? 'في انتظار تأكيد الدفع' : 'Awaiting Payment Confirmation',
    paymentFailed: language === 'ar' ? 'لم تكتمل عملية الدفع' : 'Payment Not Completed',
    thankYou: language === 'ar' ? 'شكراً لطلبك' : 'Thank you for your order',
    orderNumber: language === 'ar' ? 'رقم الطلب' : 'Order Number',
    orderDate: language === 'ar' ? 'تاريخ الطلب' : 'Order Date',
    orderStatus: language === 'ar' ? 'حالة الطلب' : 'Order Status',
    pending: language === 'ar' ? 'قيد الانتظار' : 'Pending',
    pending_payment: language === 'ar' ? 'بانتظار الدفع' : 'Awaiting Payment',
    paid: language === 'ar' ? 'مدفوع ✓' : 'Paid ✓',
    processing: language === 'ar' ? 'قيد المعالجة' : 'Processing',
    shipped: language === 'ar' ? 'تم الشحن' : 'Shipped',
    delivered: language === 'ar' ? 'تم التسليم' : 'Delivered',
    returned: language === 'ar' ? 'مرتجع' : 'Returned',
    payment_failed: language === 'ar' ? 'فشل الدفع' : 'Payment Failed',
    payment_expired: language === 'ar' ? 'انتهت مهلة الدفع' : 'Payment Expired',
    cancelled: language === 'ar' ? 'ملغي' : 'Cancelled',
    orderDetails: language === 'ar' ? 'تفاصيل الطلب' : 'Order Details',
    shippingAddress: language === 'ar' ? 'عنوان الشحن' : 'Shipping Address',
    orderSummary: language === 'ar' ? 'ملخص الطلب' : 'Order Summary',
    total: language === 'ar' ? 'الإجمالي' : 'Total',
    whatHappensNext: language === 'ar' ? 'ماذا بعد؟' : 'What happens next?',
    step1Title: language === 'ar' ? 'تأكيد الدفع' : 'Payment Confirmation',
    step1Desc: language === 'ar' ? 'سيتم التواصل معك عبر الهاتف لإتمام الدفع' : 'We will contact you by phone to complete the payment',
    step2Title: language === 'ar' ? 'تجهيز الطلب' : 'Order Processing',
    step2Desc: language === 'ar' ? 'سنقوم بتجهيز طلبك للشحن' : 'We will prepare your order for shipping',
    step3Title: language === 'ar' ? 'الشحن والتوصيل' : 'Shipping & Delivery',
    step3Desc: language === 'ar' ? 'سيصلك طلبك خلال 3-5 أيام عمل' : 'Your order will arrive within 3-5 business days',
    continueShopping: language === 'ar' ? 'متابعة التسوق' : 'Continue Shopping',
    orderNotFound: language === 'ar' ? 'الطلب غير موجود' : 'Order Not Found',
    orderNotFoundDesc: language === 'ar' ? 'لم نتمكن من العثور على تفاصيل هذا الطلب' : 'We could not find the details for this order',
    backToHome: language === 'ar' ? 'العودة للرئيسية' : 'Back to Home',
    contactInfo: language === 'ar' ? 'معلومات التواصل' : 'Contact Information',
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return labels.pending;
      case 'pending_payment': return labels.pending_payment;
      case 'paid': return labels.paid;
      case 'processing': return labels.processing;
      case 'shipped': return labels.shipped;
      case 'delivered': return labels.delivered;
      case 'returned': return labels.returned;
      case 'payment_failed': return labels.payment_failed;
      case 'payment_expired': return labels.payment_expired;
      case 'cancelled': return labels.cancelled;
      default: return status;
    }
  };

  const getStatusBadgeClasses = (status: string) => {
    if (status === 'paid' || status === 'delivered') {
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300';
    }
    if (status === 'payment_failed' || status === 'payment_expired' || status === 'cancelled') {
      return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
    }
    if (status === 'processing' || status === 'shipped') {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300';
    }
    return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
  };

  if (loading) {
    return (
      <Layout>
        <div className="container py-20 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </Layout>
    );
  }

  if (!order) {
    // Either guest order (RLS blocked client read) or invalid orderId.
    // When orderId is present we know the order was placed (set above).
    if (!orderId || !orderConfirmed) {
      return (
        <>
          <Helmet>
            <title>{labels.orderNotFound} | AzkaSmart</title>
          </Helmet>
          <Layout>
            <div className="container py-20 text-center">
              <div className="mx-auto max-w-md">
                <Package className="mx-auto mb-6 h-16 w-16 text-muted-foreground" />
                <h1 className="mb-4 font-display text-2xl font-bold text-foreground">
                  {labels.orderNotFound}
                </h1>
                <p className="mb-8 text-muted-foreground">
                  {labels.orderNotFoundDesc}
                </p>
                <Link to="/">
                  <Button className="gap-2">
                    {labels.backToHome}
                    <NextArrow className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Layout>
        </>
      );
    }

    const handleManualRefresh = async () => {
      if (!orderId) return;
      const effectiveSession =
        urlSessionId && urlSessionId !== '{CHECKOUT_SESSION_ID}' ? urlSessionId : undefined;
      const authOrder = await queryAuthoritativeStatus(orderId, effectiveSession);
      if (authOrder) {
        setGuestStatus(authOrder.status);
        if (typeof authOrder.total === 'number') setGuestTotal(authOrder.total);
        setGuestFailureReason(authOrder.xpay?.failureReason || null);
      }
    };

    const gStatus = guestStatus || 'pending';
    const gFailed = gStatus === 'payment_failed' || gStatus === 'payment_expired' || gStatus === 'cancelled';
    const gWaiting = gStatus === 'pending_payment';
    const gPaid = gStatus === 'paid';

    const guestTitle = gPaid
      ? labels.paymentConfirmed
      : gWaiting
      ? labels.awaitingPayment
      : gFailed
      ? labels.paymentFailed
      : labels.orderConfirmed;

    // Guest order view — status always comes from the database, never URL parameters.
    return (
      <>
        <Helmet>
          <title>{guestTitle} | AzkaSmart</title>
        </Helmet>
        <Layout>
          <div className="container py-12 text-center">
            <div className="mx-auto max-w-md">
              <div
                className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full ${
                  gFailed
                    ? 'bg-red-100 dark:bg-red-900/30'
                    : gWaiting
                    ? 'bg-amber-100 dark:bg-amber-900/30'
                    : 'bg-green-100 dark:bg-green-900/30'
                }`}
              >
                {gFailed ? (
                  <AlertCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
                ) : gWaiting ? (
                  isPollingStatus ? (
                    <Loader2 className="h-10 w-10 animate-spin text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Clock className="h-10 w-10 text-amber-600 dark:text-amber-400" />
                  )
                ) : (
                  <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
                )}
              </div>
              <h1 className="mb-2 font-display text-3xl font-bold text-foreground">
                {guestTitle}
              </h1>
              <p className="mb-6 text-muted-foreground">
                {gFailed
                  ? guestFailureReason ||
                    (language === 'ar'
                      ? 'لم يكتمل الدفع بالبطاقة. لم يتم خصم أي مبلغ، ويمكنك المحاولة مرة أخرى.'
                      : 'Your card payment could not be completed. You can retry or pick another payment method.')
                  : gWaiting
                  ? language === 'ar'
                    ? 'ننتظر تأكيد البنك/بوابة XPay. يتم تحديث الحالة تلقائياً.'
                    : 'Waiting for payment confirmation from XPay. Status updates automatically.'
                  : labels.thankYou}
              </p>
              <div className="mb-6 rounded-xl border border-border bg-card p-4 space-y-2">
                <p className="text-sm text-muted-foreground">{labels.orderNumber}</p>
                <div className="flex items-center justify-center gap-2">
                  <code className="text-sm font-mono font-semibold">{orderId}</code>
                  <button onClick={copyOrderId} className="text-muted-foreground hover:text-foreground">
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
                {guestStatus && (
                  <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClasses(guestStatus)}`}>
                      {getStatusLabel(guestStatus)}
                    </span>
                    {guestTotal !== null && (
                      <span className="text-sm font-semibold text-foreground">{formatPrice(guestTotal)}</span>
                    )}
                  </div>
                )}
                {guestShipmentId && guestTrackingUrl && (
                  <div className="pt-2">
                    <a
                      href={guestTrackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary/15 transition-colors"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>تتبع الشحنة / Track shipment</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
              {gWaiting && (
                <div className="mb-6">
                  <Button variant="outline" size="sm" onClick={handleManualRefresh} className="gap-2">
                    <RefreshCw className="h-3.5 w-3.5" />
                    {language === 'ar' ? 'تحديث حالة الدفع' : 'Refresh Payment Status'}
                  </Button>
                </div>
              )}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                {gFailed && (
                  <Link to="/checkout" className="w-full sm:w-auto">
                    <Button className="gap-2 w-full">
                      {language === 'ar' ? 'العودة للدفع والمحاولة مجدداً' : 'Return to Checkout'}
                      <NextArrow className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
                <a
                  href={`https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(
                    language === 'ar'
                      ? `مرحباً أزكاسمارت، بخصوص الطلب رقم: #${orderId}`
                      : `Hello AzkaSmart, regarding my order #${orderId}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto"
                >
                  <Button variant="outline" className="gap-2 w-full border-emerald-500/40 hover:border-emerald-600 text-emerald-700 dark:text-emerald-400">
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    {language === 'ar' ? 'تواصل عبر واتساب' : 'Contact via WhatsApp'}
                  </Button>
                </a>
                <Link to="/" className="w-full sm:w-auto">
                  <Button variant={gFailed ? 'outline' : 'default'} className="gap-2 w-full">
                    {labels.continueShopping}
                    <NextArrow className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </Layout>
      </>
    );
  }

  const orderIsFailed =
    order.status === 'payment_failed' ||
    order.status === 'payment_expired' ||
    order.status === 'cancelled';
  const orderIsWaiting = order.status === 'pending_payment';
  const orderIsPaid =
    order.status === 'paid' || Boolean(order.shipping_address?.isPaid);
  const pageTitle = orderIsFailed
    ? labels.paymentFailed
    : orderIsWaiting
    ? labels.awaitingPayment
    : orderIsPaid
    ? labels.paymentConfirmed
    : labels.orderConfirmed;

  return (
    <>
      <Helmet>
        <title>{pageTitle} | AzkaSmart</title>
      </Helmet>
      <Layout>
        <div className="container py-8 md:py-12">
          {/* Authoritative Status Header */}
          <div className="mb-10 text-center">
            <div
              className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full ${
                orderIsFailed
                  ? 'bg-red-100 dark:bg-red-900/30'
                  : orderIsWaiting
                  ? 'bg-amber-100 dark:bg-amber-900/30'
                  : 'bg-green-100 dark:bg-green-900/30'
              }`}
            >
              {orderIsFailed ? (
                <AlertCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
              ) : orderIsWaiting ? (
                isPollingStatus ? (
                  <Loader2 className="h-10 w-10 animate-spin text-amber-600 dark:text-amber-400" />
                ) : (
                  <Clock className="h-10 w-10 text-amber-600 dark:text-amber-400" />
                )
              ) : (
                <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
              )}
            </div>
            <h1 className="mb-2 font-display text-3xl font-bold text-foreground md:text-4xl">
              {pageTitle}
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {orderIsFailed
                ? order.shipping_address?.xpay?.failureReason ||
                  (language === 'ar'
                    ? 'لم يتم إتمام الدفع الإلكتروني. طلبك غير مدفوع ويمكنك المحاولة مرة أخرى.'
                    : 'Online card payment was not completed. Your order remains unpaid and you can try again.')
                : orderIsWaiting
                ? language === 'ar'
                  ? 'تم إنشاء الطلب وننتظر تأكيد الدفع من XPay. تتحدث هذه الصفحة تلقائياً.'
                  : 'Your order is awaiting payment confirmation from XPay. This page updates automatically.'
                : labels.thankYou}
            </p>
            {orderIsFailed && (
              <div className="mt-5 flex justify-center">
                <Link to="/checkout">
                  <Button size="lg" className="gap-2">
                    {language === 'ar' ? 'العودة للدفع والمحاولة مجدداً' : 'Return to Checkout'}
                    <NextArrow className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}
          </div>

          <div className="mx-auto max-w-4xl">
            {/* Order Info Card */}
            <div className="mb-8 rounded-xl border border-border bg-card p-6">
              <div className="grid gap-6 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-muted-foreground">{labels.orderNumber}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="font-mono text-sm font-medium text-foreground">
                      {order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <button
                      onClick={copyOrderId}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{labels.orderDate}</p>
                  <p className="mt-1 font-medium text-foreground">
                    {new Date(order.created_at).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-EG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{labels.orderStatus}</p>
                  <span className={`mt-1 inline-block rounded-full px-3 py-1 text-sm font-medium ${getStatusBadgeClasses(order.status)}`}>
                    {getStatusLabel(order.status)}
                  </span>
                </div>
              </div>
              {order.sideup_shipment_id && order.sideup_tracking_url && (
                <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Truck className="h-4 w-4 text-primary shrink-0" />
                    <span>{language === 'ar' ? 'رقم الشحنة:' : 'Tracking ID:'}</span>
                    <code className="font-mono font-semibold text-foreground" dir="ltr">
                      {order.sideup_shipment_id}
                    </code>
                  </div>
                  <a
                    href={order.sideup_tracking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/15 transition-colors"
                  >
                    <Truck className="h-4 w-4" />
                    <span>تتبع الشحنة / Track shipment</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="grid gap-8 lg:grid-cols-2">
              {/* Order Items */}
              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="mb-4 font-display text-lg font-semibold text-foreground flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" />
                  {labels.orderSummary}
                </h2>
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div>
                        <p className="font-medium text-foreground">{item.product_name}</p>
                        <p className="text-sm text-muted-foreground">x{item.quantity}</p>
                      </div>
                      <span className="font-medium text-foreground">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-between border-t border-border pt-4">
                  <span className="font-display text-lg font-semibold text-foreground">{labels.total}</span>
                  <span className="font-display text-xl font-bold text-primary">{formatPrice(order.total)}</span>
                </div>
              </div>

              {/* Shipping & Contact Info */}
              <div className="space-y-6">
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-4 font-display text-lg font-semibold text-foreground flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    {labels.shippingAddress}
                  </h2>
                  <div className="space-y-2 text-foreground">
                    <p className="font-medium">
                      {order.shipping_address.firstName} {order.shipping_address.lastName}
                    </p>
                    <p>{order.shipping_address.address}</p>
                    <p>{order.shipping_address.city}, {order.shipping_address.governorate}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-4 font-display text-lg font-semibold text-foreground flex items-center gap-2">
                    <Mail className="h-5 w-5 text-primary" />
                    {labels.contactInfo}
                  </h2>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-foreground">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{order.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span dir="ltr">{order.shipping_address.phone}</span>
                    </div>
                  </div>
                </div>

                {/* InstaPay Verification Card */}
                {order.shipping_address?.paymentMethod === 'instapay' && (
                  <div className="rounded-xl border border-purple-300 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/30 p-6 space-y-3">
                    <div className="flex items-center gap-2 text-purple-900 dark:text-purple-200 font-semibold">
                      <Smartphone className="h-5 w-5 text-purple-600" />
                      <h3>{language === 'ar' ? 'تأكيد الدفع عبر إنستاباي' : 'InstaPay Payment Verification'}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {language === 'ar'
                        ? 'إذا لم تكن قد قمت بالتحويل بعد، يرجى تحويل إجمالي الطلب إلى عنوان إنستاباي التالي:'
                        : 'If you have not yet completed the transfer, please transfer the order total to the following InstaPay address:'}
                    </p>
                    <div className="bg-white dark:bg-card p-3 rounded-lg border border-purple-200 dark:border-purple-900 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-muted-foreground block">{language === 'ar' ? 'عنوان إنستاباي (IPA):' : 'InstaPay Address (IPA):'}</span>
                        <span className="font-mono font-bold text-sm text-foreground">
                          {getInfo('payment', 'instapay_address', 'azkasmart@instapay')}
                        </span>
                      </div>
                      <code className="text-xs bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 px-2 py-1 rounded font-bold">
                        {formatPrice(order.total)}
                      </code>
                    </div>
                    {order.shipping_address?.instapayReference && (
                      <p className="text-xs text-muted-foreground">
                        <span>{language === 'ar' ? 'الرقم المرجعي للتحويل:' : 'Transfer Reference:'} </span>
                        <strong className="text-foreground font-mono">{order.shipping_address.instapayReference}</strong>
                      </p>
                    )}
                    <a
                      href={`https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(
                        language === 'ar'
                          ? `مرحباً أزكاسمارت، أود تأكيد الدفع عبر إنستاباي للطلب رقم: ${order.id.slice(0, 8).toUpperCase()} بمبلغ ${order.total} ج.م`
                          : `Hello AzkaSmart, I would like to confirm my InstaPay payment for Order #${order.id.slice(0, 8).toUpperCase()} (${order.total} EGP)`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm transition shadow-sm"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {language === 'ar' ? 'إرسال صورة الإيصال عبر واتساب لتأكيد الشحن فوراً' : 'Send Transfer Screenshot via WhatsApp'}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* What Happens Next */}
            <div className="mt-8 rounded-xl border border-border bg-card p-6">
              <h2 className="mb-6 font-display text-lg font-semibold text-foreground">
                {labels.whatHappensNext}
              </h2>
              <div className="grid gap-6 sm:grid-cols-3">
                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                    1
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">{labels.step1Title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {orderIsPaid
                        ? language === 'ar'
                          ? 'تم تأكيد الدفع بالبطاقة بنجاح عبر XPay'
                          : 'Online card payment verified via XPay'
                        : labels.step1Desc}
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                    2
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">{labels.step2Title}</h3>
                    <p className="text-sm text-muted-foreground">{labels.step2Desc}</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                    3
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">{labels.step3Title}</h3>
                    <p className="text-sm text-muted-foreground">{labels.step3Desc}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center">
              {!orderIsFailed && !orderIsWaiting && (
                <Button variant="outline" size="lg" onClick={handleDownloadPDF} className="gap-2">
                  <Download className="h-4 w-4" />
                  {language === 'ar' ? 'تحميل الفاتورة (PDF)' : 'Download Receipt (PDF)'}
                </Button>
              )}
              <Link to="/products">
                <Button size="lg" className="gap-2 glow-primary">
                  {labels.continueShopping}
                  <NextArrow className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
};

export default OrderConfirmation;