const statuses: Record<string, [string, string]> = {
  awaiting_pickup: ['Awaiting pickup', 'بانتظار الاستلام'],
  picked_up: ['In transit', 'قيد النقل'],
  out_for_delivery: ['Out for delivery', 'خرجت للتسليم'],
  delivered: ['Delivered', 'تم التسليم'],
  returned: ['Returned', 'تم الإرجاع'],
  cancelled: ['Cancelled', 'أُلغيت'],
};

export function ShippingTracking({ code, status, language }: {
  code?: string | null; status?: string | null; language: string;
}) {
  const deliveryStatus = status ? statuses[status] : undefined;
  if (!code && !deliveryStatus) return null;
  const arabic = language === 'ar';
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      {code && <><span>{arabic ? 'رقم التتبع' : 'Tracking code'}</span><code dir="ltr">{code}</code></>}
      {deliveryStatus && <span className="text-muted-foreground">{deliveryStatus[arabic ? 1 : 0]}</span>}
    </div>
  );
}
