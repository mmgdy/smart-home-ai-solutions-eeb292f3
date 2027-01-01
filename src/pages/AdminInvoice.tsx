import {adminRead} from '@/lib/commerceRecovery';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Download, Loader2, Printer, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminLogin } from '@/components/admin/AdminLogin';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useToast } from '@/hooks/use-toast';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import {
  AdminOrderItemRecord,
  AdminOrderRecord,
  fetchAdminOrderWithItems,
  formatEGP,
  getInvoiceNumber,
  getInvoicePaymentSummary,
  getOrderCustomerName,
  getOrderCustomerPhone,
  getOrderDeliveryAddress,
  getOrderFinancialBreakdown,
  isManualOrder,
} from '@/lib/manualOrders';
import { downloadOrderInvoicePdf, formatInvoiceDate } from '@/lib/invoicePdf';

export default function AdminInvoice({recoveryAuth,invoiceId}:{recoveryAuth?:string;invoiceId?:string}) {
  const { orderId:routeId } = useParams<{ orderId: string }>();
  const orderId=invoiceId||routeId;
  const { isLoading: authLoading, isAuthenticated, token, login } = useAdminAuth();
  const recovery=new URLSearchParams(window.location.search).get('recovery')==='1';
  const [auth,setAuth]=useState(recoveryAuth||'');
  const { toast } = useToast();

  const [order, setOrder] = useState<AdminOrderRecord | null>(null);
  const [items, setItems] = useState<AdminOrderItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!orderId || (recovery ? !auth : !isAuthenticated || !token)) return;
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    (recovery ? adminRead(auth,'order?id='+encodeURIComponent(orderId)).then(({order})=>({order,items:order.order_items}))
      : fetchAdminOrderWithItems(token!, orderId))
      .then((res) => {
        if (cancelled) return;
        setOrder(res.order);
        setItems(res.items);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setErrorMsg(err?.message || 'Could not load invoice');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, orderId, recovery, auth]);

  if (recovery && !auth) return <AdminLogin recovery onLogin={setAuth} />;
  if (!recovery && authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!recovery && (!isAuthenticated || !token)) {
    return <AdminLogin onLogin={login} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-background">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <h1 className="text-xl font-semibold">Invoice Not Found</h1>
        <p className="text-sm text-muted-foreground">{errorMsg || 'Unable to locate this order.'}</p>
        <Link to={recovery?'/admin?recovery=1':'/admin'}>
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Orders
          </Button>
        </Link>
      </div>
    );
  }

  const invoiceNumber = getInvoiceNumber(order);
  const invoiceDate = formatInvoiceDate(order.created_at);
  const customerName = getOrderCustomerName(order);
  const customerPhone = getOrderCustomerPhone(order);
  const deliveryAddress = getOrderDeliveryAddress(order);
  const notes = typeof order.shipping_address?.notes === 'string' ? order.shipping_address.notes.trim() : '';
  const paymentSummary = getInvoicePaymentSummary(order);
  const financials = getOrderFinancialBreakdown(order, items);

  const customerNameDir = getTextDirection(customerName);
  const addressDir = getTextDirection(deliveryAddress);
  const customerBlockIsRtl = customerNameDir === 'rtl' || addressDir === 'rtl';

  const paymentBadgeClasses =
    paymentSummary.paymentStatus === 'paid'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
      : paymentSummary.paymentStatus === 'partially_paid'
      ? 'bg-amber-50 text-amber-700 border-amber-300'
      : 'bg-red-50 text-red-700 border-red-300';

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const filename = await downloadOrderInvoicePdf(order, items);
      toast({
        title: 'Invoice PDF downloaded',
        description: filename,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'PDF generation failed',
        description: err?.message || 'Could not generate PDF file.',
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{`Invoice ${invoiceNumber} — AzkaSmart Admin`}</title>
      </Helmet>

      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      <div
        className="min-h-screen bg-slate-100 dark:bg-slate-950 py-8 px-4 print:bg-white print:p-0"
        style={{ fontFamily: "'Poppins', 'Noto Sans Arabic', sans-serif" }}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="max-w-3xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link to={recovery?'/admin?recovery=1':'/admin'}>
            <Button variant="outline" size="sm" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Orders
            </Button>
          </Link>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="gap-2 bg-white text-slate-900 hover:bg-slate-50 border-slate-300"
            >
              <Printer className="w-4 h-4" />
              Print
            </Button>
            <Button
              size="sm"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="gap-2"
            >
              {downloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Download PDF
            </Button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div
          id="azkasmart-invoice-sheet"
          className="max-w-3xl mx-auto bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 overflow-hidden print:shadow-none print:border-0 print:rounded-none print:max-w-none"
          dir="ltr"
        >
          {/* Header: Dark Navy #070D16, white text, azkasmart.com */}
          <header
            className="px-8 py-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              backgroundColor: '#070D16',
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
            }}
          >
            <div>
              <div className="text-2xl font-bold tracking-tight text-white">AzkaSmart</div>
              <div className="text-sm text-slate-300 mt-0.5">azkasmart.com</div>
            </div>
            <div className="sm:text-right">
              <div className="text-xl font-bold tracking-wider uppercase text-white">INVOICE</div>
              <div className="text-sm font-mono text-slate-300 mt-0.5 flex items-center sm:justify-end gap-2">
                <span>#{invoiceNumber}</span>
                {isManualOrder(order) && (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-slate-200 border border-white/15 print:hidden">
                    Manual
                  </span>
                )}
              </div>
            </div>
          </header>

          <div className="p-8 space-y-7">
            {/* Invoice Metadata Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Invoice Number
                </div>
                <div className="text-sm font-bold text-slate-900 font-mono mt-1">
                  {invoiceNumber}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Date
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">{invoiceDate}</div>
              </div>

              <div className="sm:text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Payment Status
                </div>
                <div className="mt-1">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${paymentBadgeClasses}`}
                  >
                    {paymentSummary.combinedLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Customer Name & Delivery Address (RTL Arabic supported cleanly) */}
            <div className="p-5 rounded-lg border border-slate-200 bg-white">
              <div
                className={`text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2 ${
                  customerBlockIsRtl ? 'text-right' : 'text-left'
                }`}
              >
                Bill To / Delivery Details
              </div>

              <div
                dir={customerBlockIsRtl ? 'rtl' : 'ltr'}
                className={`space-y-1.5 ${customerBlockIsRtl ? 'text-right' : 'text-left'}`}
              >
                <div dir={customerNameDir} className="text-lg font-bold text-slate-900">
                  {isolateBidiUnits(customerName)}
                </div>

                {customerPhone && (
                  <div className="text-sm text-slate-600">
                    <span className="text-slate-500">Tel: </span>
                    <span dir="ltr" className="font-medium inline-block">
                      {customerPhone}
                    </span>
                  </div>
                )}

                {deliveryAddress && (
                  <div
                    dir={addressDir}
                    className="text-sm text-slate-700 leading-relaxed whitespace-pre-line"
                  >
                    {isolateBidiUnits(deliveryAddress)}
                  </div>
                )}
              </div>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr
                    className="text-white"
                    style={{
                      backgroundColor: '#070D16',
                      WebkitPrintColorAdjust: 'exact',
                      printColorAdjust: 'exact',
                    }}
                  >
                    <th className="text-left py-3 px-4 font-semibold">Product</th>
                    <th className="text-center py-3 px-3 font-semibold w-20">Qty</th>
                    <th className="text-right py-3 px-4 font-semibold w-36">Unit Price</th>
                    <th className="text-right py-3 px-4 font-semibold w-36">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => {
                    const itemDir = getTextDirection(item.product_name);
                    return (
                      <tr key={item.id || idx} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                        <td
                          className={`py-3 px-4 font-medium text-slate-900 ${
                            itemDir === 'rtl' ? 'text-right' : 'text-left'
                          }`}
                          dir={itemDir}
                        >
                          {isolateBidiUnits(item.product_name)}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-700" dir="ltr">
                          {item.quantity}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-700" dir="ltr">
                          {formatEGP(item.price)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-900" dir="ltr">
                          {formatEGP(Number(item.quantity) * Number(item.price))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Notes + Totals Summary */}
            <div className="flex flex-col md:flex-row justify-between gap-6 pt-1">
              <div className="flex-1">
                {notes && (
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Notes
                    </div>
                    <p
                      dir={getTextDirection(notes)}
                      className={`text-sm text-slate-700 whitespace-pre-line ${
                        getTextDirection(notes) === 'rtl' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {isolateBidiUnits(notes)}
                    </p>
                  </div>
                )}
              </div>

              <div className="w-full md:w-72 space-y-2.5">
                <div className="flex items-center justify-between text-sm text-slate-600 px-2">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900" dir="ltr">
                    {formatEGP(financials.itemsSubtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm text-slate-600 px-2">
                  <span>Shipping</span>
                  <span className="font-semibold text-slate-900" dir="ltr">
                    {formatEGP(financials.shippingFee)}
                  </span>
                </div>

                {financials.installationFee > 0 && (
                  <div className="flex items-center justify-between text-sm text-slate-600 px-2">
                    <span>Installation</span>
                    <span className="font-semibold text-slate-900" dir="ltr">
                      {formatEGP(financials.installationFee)}
                    </span>
                  </div>
                )}

                {financials.cardFee > 0 && (
                  <div className="flex items-center justify-between text-sm text-slate-600 px-2">
                    <span>Payment Processing Fee</span>
                    <span className="font-semibold text-slate-900" dir="ltr">
                      {formatEGP(financials.cardFee)}
                    </span>
                  </div>
                )}

                {financials.discount > 0 && (
                  <div className="flex items-center justify-between text-sm text-emerald-700 px-2">
                    <span>Discount</span>
                    <span className="font-semibold" dir="ltr">
                      -{formatEGP(financials.discount)}
                    </span>
                  </div>
                )}

                <div
                  className="flex items-center justify-between px-4 py-3 rounded-lg text-white font-bold text-base"
                  style={{
                    backgroundColor: '#070D16',
                    WebkitPrintColorAdjust: 'exact',
                    printColorAdjust: 'exact',
                  }}
                >
                  <span>Grand Total</span>
                  <span dir="ltr">{formatEGP(financials.total)}</span>
                </div>

                <div
                  className={`text-center py-1.5 px-3 rounded-md text-xs font-bold border ${paymentBadgeClasses}`}
                >
                  {paymentSummary.combinedLabel}
                </div>
              </div>
            </div>

            {/* Footer */}
            <footer className="pt-6 mt-4 border-t border-slate-200 text-center text-xs text-slate-500">
              AzkaSmart · azkasmart.com · 01501896456
            </footer>
          </div>
        </div>
      </div>
    </>
  );
}
