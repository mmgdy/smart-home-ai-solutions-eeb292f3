import { supabase } from '@/integrations/supabase/client';

export type ManualPaymentMethod = 'instapay' | 'xpay' | 'bank_transfer' | 'cash';
export type ManualPaymentStatus = 'paid' | 'unpaid' | 'partially_paid';
export type ManualOrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface ManualLineItemInput {
  id?: string;
  productId: string | null;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface ManualOrderInput {
  customerName: string;
  customerPhone?: string;
  deliveryAddress: string;
  items: ManualLineItemInput[];
  shippingFee: number;
  discount: number;
  paymentMethod: ManualPaymentMethod;
  paymentStatus: ManualPaymentStatus;
  orderStatus: ManualOrderStatus;
  notes?: string;
}

export interface AdminOrderRecord {
  rev?: number;
  order_items?: AdminOrderItemRecord[];
  id: string;
  email: string;
  total: number;
  status: string;
  created_at: string;
  shipping_address: Record<string, any> | null;
  stripe_session_id: string | null;
  sideup_shipment_id?: string | null;
  sideup_tracking_url?: string | null;
  delivery_status?: string | null;
  sideup_shipment_code?: string | null;
  sideup_tracking_code?: string | null;
  sideup_last_poll_at?: string | null;
  delivery_status_raw?: string | null;
  delivery_status_updated_at?: string | null;
  sideup_sync_error?: string | null;
  sideup_synced_at?: string | null;
}

export interface AdminOrderItemRecord {
  id: string;
  product_id?: string | null;
  product_name: string;
  quantity: number;
  price: number;
}

export const MANUAL_PAYMENT_METHODS: Array<{ value: ManualPaymentMethod; label: string }> = [
  { value: 'instapay', label: 'InstaPay' },
  { value: 'xpay', label: 'Credit Card (XPay)' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cash', label: 'Cash' },
];

export const MANUAL_PAYMENT_STATUSES: Array<{ value: ManualPaymentStatus; label: string }> = [
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partially_paid', label: 'Partially paid' },
];

export const MANUAL_ORDER_STATUSES: Array<{ value: ManualOrderStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function roundMoney(value: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

/**
 * Formats EGP amounts consistently:
 * - Whole integer amounts format without trailing .00 (e.g. "1,150 EGP", "50 EGP", "1,200 EGP")
 * - Fractional amounts format with 2 decimals (e.g. "1,200.50 EGP")
 */
export function formatEGP(amount: number, forceDecimals = false): string {
  const rounded = roundMoney(amount);
  const hasCents = forceDecimals || Math.abs(rounded - Math.round(rounded)) > 0.001;
  return `${rounded.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })} EGP`;
}

export function isManualOrder(order?: Pick<AdminOrderRecord, 'shipping_address'> | null): boolean {
  const sa = order?.shipping_address;
  if (!sa || typeof sa !== 'object') return false;
  return Boolean(sa.isManual || sa.source === 'manual');
}

export function getOrderDisplayNumber(order: Pick<AdminOrderRecord, 'id' | 'shipping_address'>): string {
  const num = order.shipping_address?.orderNumber;
  if (typeof num === 'string' && num.trim()) {
    return num.trim();
  }
  return `#${order.id.slice(0, 8).toUpperCase()}`;
}

export function getInvoiceNumber(order: Pick<AdminOrderRecord, 'id' | 'shipping_address'>): string {
  const num = order.shipping_address?.orderNumber;
  if (typeof num === 'string' && num.trim()) {
    return num.trim();
  }
  return `AZK-${order.id.slice(0, 8).toUpperCase()}`;
}

export function getOrderCustomerName(order: AdminOrderRecord): string {
  const sa = order.shipping_address || {};
  if (typeof sa.customerName === 'string' && sa.customerName.trim()) {
    return sa.customerName.trim();
  }
  const combined = `${sa.firstName || ''} ${sa.lastName || ''}`.trim();
  if (combined) return combined;
  if (order.email) return order.email;
  return 'Walk-in Customer';
}

export function getOrderCustomerPhone(order: AdminOrderRecord): string {
  const phone = order.shipping_address?.phone;
  return typeof phone === 'string' ? phone.trim() : '';
}

export function getOrderDeliveryAddress(order: AdminOrderRecord): string {
  const sa = order.shipping_address || {};
  const parts = [sa.address, sa.city, sa.governorate]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);
  return parts.join(', ');
}

export function getPaymentMethodLabel(order: AdminOrderRecord): string {
  const pm = String(order.shipping_address?.paymentMethod || '').toLowerCase();
  if (pm === 'instapay') return 'InstaPay';
  if (pm === 'xpay') return 'Credit Card (XPay)';
  if (pm === 'card') return 'Credit Card';
  if (pm === 'bank_transfer') return 'Bank Transfer';
  if (pm === 'cash') return 'Cash';
  if (pm === 'cod') return 'Cash on Delivery';
  if (order.stripe_session_id?.startsWith('cod_')) return 'Cash on Delivery';
  if (order.stripe_session_id) return 'Online Payment';
  return isManualOrder(order) ? 'Cash' : 'Cash on Delivery';
}

export function getOrderPaymentStatus(order: AdminOrderRecord): ManualPaymentStatus {
  const explicit = String(order.shipping_address?.paymentStatus || '').toLowerCase();
  if (explicit === 'paid' || explicit === 'unpaid' || explicit === 'partially_paid') {
    return explicit;
  }
  if (order.status === 'paid' || order.shipping_address?.isPaid === true) {
    return 'paid';
  }
  if (order.shipping_address?.xpay?.paymentStatus === 'paid') {
    return 'paid';
  }
  return 'unpaid';
}

export function getPaymentStatusLabel(status: ManualPaymentStatus): string {
  if (status === 'paid') return 'Paid';
  if (status === 'partially_paid') return 'Partially Paid';
  return 'Unpaid';
}

export function getInvoicePaymentSummary(order: AdminOrderRecord): {
  paymentStatus: ManualPaymentStatus;
  paymentStatusLabel: string;
  paymentMethodLabel: string;
  combinedLabel: string;
} {
  const paymentStatus = getOrderPaymentStatus(order);
  const paymentStatusLabel = getPaymentStatusLabel(paymentStatus);
  const paymentMethodLabel = getPaymentMethodLabel(order);
  return {
    paymentStatus,
    paymentStatusLabel,
    paymentMethodLabel,
    combinedLabel: `${paymentStatusLabel} — ${paymentMethodLabel}`,
  };
}

export function getOrderFinancialBreakdown(
  order: AdminOrderRecord,
  items: AdminOrderItemRecord[],
): {
  itemsSubtotal: number;
  shippingFee: number;
  installationFee: number;
  cardFee: number;
  discount: number;
  total: number;
} {
  const sa = order.shipping_address || {};
  const computedItemsSubtotal = roundMoney(
    items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0), 0),
  );

  const rawShipping =
    typeof sa.shippingFee === 'number'
      ? sa.shippingFee
      : typeof sa.shippingCost === 'number'
      ? sa.shippingCost
      : 0;
  const shippingFee = roundMoney(Math.max(0, Number(rawShipping) || 0));

  const installationFee =
    sa.installation?.requested && typeof sa.installation?.fee === 'number'
      ? roundMoney(Math.max(0, Number(sa.installation.fee) || 0))
      : 0;

  const cardFee = typeof sa.cardFee === 'number' ? roundMoney(Math.max(0, Number(sa.cardFee) || 0)) : 0;

  const explicitDiscount =
    typeof sa.discount === 'number'
      ? sa.discount
      : (Number(sa.couponDiscount) || 0) + (Number(sa.pointsDiscount) || 0);
  const discount = roundMoney(Math.max(0, Number(explicitDiscount) || 0));

  return {
    itemsSubtotal: computedItemsSubtotal,
    shippingFee,
    installationFee,
    cardFee,
    discount,
    total: roundMoney(Number(order.total) || 0),
  };
}

export function generateNextOrderNumber(existingOrders: Array<Pick<AdminOrderRecord, 'shipping_address'>>, now = new Date()): string {
  const cairoParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const yyyy = cairoParts.find((p) => p.type === 'year')?.value || String(now.getFullYear());
  const mm = cairoParts.find((p) => p.type === 'month')?.value || String(now.getMonth() + 1).padStart(2, '0');
  const dd = cairoParts.find((p) => p.type === 'day')?.value || String(now.getDate()).padStart(2, '0');
  const prefix = `AZK-${yyyy}${mm}${dd}-`;

  let maxSeq = 0;
  for (const ord of existingOrders) {
    const num = ord.shipping_address?.orderNumber;
    if (typeof num === 'string' && num.startsWith(prefix)) {
      const seq = parseInt(num.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

function makeUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function isUnknownActionResponse(data: any, error: any): boolean {
  const msg = `${data?.error || ''} ${error?.message || ''}`.toLowerCase();
  return msg.includes('unknown action') || msg.includes('non-2xx');
}

async function resolveValidProductIds(candidateIds: string[]): Promise<Set<string>> {
  const clean = candidateIds.filter(Boolean);
  if (clean.length === 0) return new Set();
  const { data } = await supabase.from('products').select('id').in('id', clean);
  return new Set((data ?? []).map((row: any) => String(row.id)));
}

/**
 * Fetches an order and its line items for the admin invoice view or edit modal.
 * Uses `admin-write` `get-order-invoice` first, falling back to `list-orders` + `list-order-items`
 * if the edge function hasn't been redeployed yet.
 */
export async function fetchAdminOrderWithItems(
  adminToken: string,
  orderId: string,
): Promise<{ order: AdminOrderRecord; items: AdminOrderItemRecord[] }> {
  const { data, error } = await supabase.functions.invoke('admin-write', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { action: 'get-order-invoice', orderId },
  });

  if (!error && data?.success && data?.order) {
    return {
      order: data.order as AdminOrderRecord,
      items: (data.items || []) as AdminOrderItemRecord[],
    };
  }

  // Fallback against pre-redeploy admin-write
  const [ordersRes, itemsRes] = await Promise.all([
    supabase.functions.invoke('admin-write', {
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { action: 'list-orders' },
    }),
    supabase.functions.invoke('admin-write', {
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { action: 'list-order-items', orderId },
    }),
  ]);

  if (ordersRes.error || !ordersRes.data?.success) {
    throw new Error(ordersRes.data?.error || ordersRes.error?.message || 'Failed to load orders');
  }
  const found = (ordersRes.data.data || []).find((o: AdminOrderRecord) => o.id === orderId);
  if (!found) {
    throw new Error('Order not found');
  }
  if (itemsRes.error || !itemsRes.data?.success) {
    throw new Error(itemsRes.data?.error || itemsRes.error?.message || 'Failed to load order items');
  }

  return {
    order: found as AdminOrderRecord,
    items: (itemsRes.data.data || []) as AdminOrderItemRecord[],
  };
}

/**
 * Creates or updates a manual order via admin-authenticated service-role edge function.
 */
export async function saveManualOrder(
  adminToken: string,
  input: ManualOrderInput,
  existingOrder?: AdminOrderRecord | null,
): Promise<{ order: AdminOrderRecord; items: AdminOrderItemRecord[] }> {
  const action = existingOrder ? 'update-manual-order' : 'create-manual-order';
  const { data, error } = await supabase.functions.invoke('admin-write', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      action,
      ...(existingOrder ? { id: existingOrder.id } : {}),
      order: input,
    },
  });

  if (!error && data?.success && data?.order) {
    return {
      order: data.order as AdminOrderRecord,
      items: (data.items || []) as AdminOrderItemRecord[],
    };
  }

  if (!isUnknownActionResponse(data, error)) {
    throw new Error(data?.error || error?.message || 'Failed to save manual order');
  }

  // Seamless service-role fallback via admin-authenticated backup-manager (when edge deploy is pending)
  const ordersListRes = await supabase.functions.invoke('admin-write', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { action: 'list-orders' },
  });
  if (ordersListRes.error || !ordersListRes.data?.success) {
    throw new Error(ordersListRes.data?.error || ordersListRes.error?.message || 'Failed to read existing orders');
  }
  const allOrders: AdminOrderRecord[] = ordersListRes.data.data || [];

  const cleanedItems = input.items
    .map((it) => ({
      productId: it.productId && it.productId.trim() ? it.productId.trim() : null,
      productName: it.productName.trim(),
      quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
      unitPrice: roundMoney(Math.max(0, Number(it.unitPrice) || 0)),
    }))
    .filter((it) => it.productName.length > 0);

  if (cleanedItems.length === 0) {
    throw new Error('At least one line item is required');
  }

  const validProductIds = await resolveValidProductIds(
    cleanedItems.map((it) => it.productId).filter((v): v is string => Boolean(v)),
  );

  const shippingFee = roundMoney(Math.max(0, Number(input.shippingFee) || 0));
  const discount = roundMoney(Math.max(0, Number(input.discount) || 0));
  const subtotal = roundMoney(cleanedItems.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0));
  const total = roundMoney(Math.max(0, subtotal + shippingFee - discount));

  const orderId = existingOrder ? existingOrder.id : makeUUID();
  const createdAt = existingOrder ? existingOrder.created_at : new Date().toISOString();
  const nowIso = new Date().toISOString();
  const prevSa =
    existingOrder?.shipping_address && typeof existingOrder.shipping_address === 'object'
      ? existingOrder.shipping_address
      : {};
  const orderNumber =
    typeof prevSa.orderNumber === 'string' && prevSa.orderNumber.trim()
      ? prevSa.orderNumber.trim()
      : generateNextOrderNumber(allOrders);

  const shippingAddress = {
    ...prevSa,
    source: 'manual',
    isManual: true,
    orderNumber,
    customerName: input.customerName.trim(),
    firstName: input.customerName.trim(),
    lastName: '',
    phone: (input.customerPhone || '').trim(),
    address: input.deliveryAddress.trim(),
    city: '',
    governorate: '',
    shippingFee,
    shippingCost: shippingFee,
    discount,
    subtotal,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    isPaid: input.paymentStatus === 'paid',
    orderStatus: input.orderStatus,
    notes: (input.notes || '').trim(),
  };

  if (existingOrder) {
    // Delete previous manual order row so removed order_items cascade cleanly before restoring with identical ID
    const delRes = await supabase.functions.invoke('admin-write', {
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { action: 'delete-order', id: existingOrder.id },
    });
    if (delRes.error || !delRes.data?.success) {
      throw new Error(delRes.data?.error || delRes.error?.message || 'Failed to update existing manual order');
    }
  }

  const orderRow = {
    id: orderId,
    email: existingOrder?.email ?? '',
    user_id: null,
    total,
    status: input.orderStatus,
    stripe_session_id: null,
    shipping_address: shippingAddress,
    created_at: createdAt,
    updated_at: nowIso,
  };

  const itemRows = cleanedItems.map((it) => ({
    id: makeUUID(),
    order_id: orderId,
    product_id: it.productId && validProductIds.has(it.productId) ? it.productId : null,
    product_name: it.productName,
    quantity: it.quantity,
    price: it.unitPrice,
    created_at: nowIso,
  }));

  const restoreRes = await supabase.functions.invoke('backup-manager', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      action: 'restore-backup',
      mode: 'merge',
      selectedTables: ['orders', 'order_items'],
      backupData: {
        tables: {
          orders: [orderRow],
          order_items: itemRows,
        },
      },
    },
  });

  if (restoreRes.error || !restoreRes.data?.success) {
    throw new Error(restoreRes.data?.error || restoreRes.error?.message || 'Failed to persist manual order');
  }

  const ordErrors: string[] = restoreRes.data?.report?.orders?.errors || [];
  const itemErrors: string[] = restoreRes.data?.report?.order_items?.errors || [];
  if (ordErrors.length > 0 || itemErrors.length > 0) {
    throw new Error([...ordErrors, ...itemErrors].join('; '));
  }

  return {
    order: {
      id: orderRow.id,
      email: orderRow.email,
      total: orderRow.total,
      status: orderRow.status,
      created_at: orderRow.created_at,
      shipping_address: orderRow.shipping_address,
      stripe_session_id: orderRow.stripe_session_id,
    },
    items: itemRows.map((r) => ({
      id: r.id,
      product_id: r.product_id,
      product_name: r.product_name,
      quantity: r.quantity,
      price: r.price,
    })),
  };
}

/**
 * Updates only the payment status on an order (storefront or manual) without altering other fields.
 */
export async function updateAdminOrderPaymentStatus(
  adminToken: string,
  order: AdminOrderRecord,
  paymentStatus: ManualPaymentStatus,
): Promise<AdminOrderRecord> {
  const { data, error } = await supabase.functions.invoke('admin-write', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      action: 'update-order-payment-status',
      id: order.id,
      paymentStatus,
    },
  });

  if (!error && data?.success && data?.order) {
    return data.order as AdminOrderRecord;
  }

  if (!isUnknownActionResponse(data, error)) {
    throw new Error(data?.error || error?.message || 'Failed to update payment status');
  }

  const nextSa = {
    ...(order.shipping_address || {}),
    paymentStatus,
    isPaid: paymentStatus === 'paid',
  };

  const restoreRes = await supabase.functions.invoke('backup-manager', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      action: 'restore-backup',
      mode: 'merge',
      selectedTables: ['orders'],
      backupData: {
        tables: {
          orders: [
            {
              id: order.id,
              email: order.email,
              total: order.total,
              status: order.status,
              created_at: order.created_at,
              stripe_session_id: order.stripe_session_id,
              shipping_address: nextSa,
              updated_at: new Date().toISOString(),
            },
          ],
        },
      },
    },
  });

  if (restoreRes.error || !restoreRes.data?.success) {
    throw new Error(restoreRes.data?.error || restoreRes.error?.message || 'Failed to update payment status');
  }
  const ordErrors: string[] = restoreRes.data?.report?.orders?.errors || [];
  if (ordErrors.length > 0) {
    throw new Error(ordErrors.join('; '));
  }

  return {
    ...order,
    shipping_address: nextSa,
  };
}
