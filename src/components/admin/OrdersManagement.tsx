import { recoveryAdmin, downloadReceipt, adminEdit } from '@/lib/commerceRecovery';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getTextDirection, isolateBidiUnits } from '@/lib/bidi';
import {
  AdminOrderItemRecord,
  AdminOrderRecord,
  formatEGP,
  getInvoicePaymentSummary,
  getOrderCustomerName,
  getOrderCustomerPhone,
  getOrderDeliveryAddress,
  getOrderDisplayNumber,
  getOrderFinancialBreakdown,
  getOrderPaymentStatus,
  isManualOrder,
  MANUAL_ORDER_STATUSES,
  MANUAL_PAYMENT_STATUSES,
  ManualPaymentStatus,
  updateAdminOrderPaymentStatus,
} from '@/lib/manualOrders';
import { ManualOrderDialog } from '@/components/admin/ManualOrderDialog';
import {
  Package,
  Eye,
  Truck,
  CheckCircle,
  Clock,
  CreditCard,
  Banknote,
  Loader2,
  X,
  RefreshCcw,
  Trash2,
  Smartphone,
  ExternalLink,
  Mail,
  Plus,
  FileText,
  Pencil,
  Building2,
  AlertCircle,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Props {
  adminToken: string;
  recoveryAuth?: string;
}

const statusColors: Record<string, string> = {
  new: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30',
  confirmed: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
  pending: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30',
  pending_payment: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  paid: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  processing: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  shipped: 'bg-purple-500/10 text-purple-600 border-purple-500/30',
  delivered: 'bg-green-500/10 text-green-600 border-green-500/30',
  returned: 'bg-orange-500/10 text-orange-600 border-orange-500/30',
  payment_failed: 'bg-red-500/10 text-red-600 border-red-500/30',
  payment_expired: 'bg-orange-500/10 text-orange-600 border-orange-500/30',
  cancelled: 'bg-red-500/10 text-red-600 border-red-500/30',
};

const statusIcons: Record<string, typeof Clock> = {
  new: Clock,
  confirmed: CheckCircle,
  pending: Clock,
  pending_payment: Clock,
  paid: CheckCircle,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  returned: RefreshCcw,
  payment_failed: X,
  payment_expired: X,
  cancelled: X,
};

const STOREFRONT_ORDER_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'pending_payment', label: 'Awaiting Payment' },
  { value: 'paid', label: 'Paid' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'returned', label: 'Returned' },
  { value: 'payment_failed', label: 'Payment Failed' },
  { value: 'payment_expired', label: 'Payment Expired' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatStatusLabel(status: string): string {
  const manualMatch = MANUAL_ORDER_STATUSES.find((s) => s.value === status);
  if (manualMatch) return manualMatch.label;
  const sfMatch = STOREFRONT_ORDER_STATUSES.find((s) => s.value === status);
  if (sfMatch) return sfMatch.label;
  return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
}

function formatDeliveryStatusBadge(deliveryStatus?: string | null, rawStatus?: string | null): {
  label: string;
  color: string;
} {
  const ds = String(deliveryStatus || '').toLowerCase();
  if (ds === 'delivered') {
    return { label: 'SideUp: Delivered', color: 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/30' };
  }
  if (ds === 'out_for_delivery') {
    return { label: 'SideUp: Out for Delivery', color: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30' };
  }
  if (ds === 'picked_up' || ds === 'in_transit') {
    return { label: 'SideUp: Picked Up', color: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/30' };
  }
  if (ds === 'awaiting_pickup') {
    return { label: 'SideUp: Awaiting Pickup', color: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30' };
  }
  if (ds === 'returned') {
    return { label: 'SideUp: Returned', color: 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/30' };
  }
  if (ds === 'cancelled') {
    return { label: 'SideUp: Cancelled', color: 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30' };
  }
  if (ds === 'missing_delivery_data') {
    return { label: 'SideUp: Missing Delivery Data', color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/40' };
  }
  if (ds === 'sync_failed') {
    return { label: 'SideUp: Sync Failed', color: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/40' };
  }
  return {
    label: rawStatus ? `SideUp: ${rawStatus}` : `SideUp: ${deliveryStatus || 'Pending'}`,
    color: 'bg-muted text-muted-foreground border-border',
  };
}

function isOrderEligibleForSideUpSend(order: AdminOrderRecord): boolean {
  const sa = order.shipping_address || {};
  const pm = String(sa.paymentMethod || '').toLowerCase();
  if (pm === 'cod') return false;
  if (order.status === 'cancelled' || order.status === 'payment_failed' || order.status === 'payment_expired') {
    return false;
  }
  return (
    order.status === 'paid' ||
    order.status === 'confirmed' ||
    order.status === 'processing' ||
    getOrderPaymentStatus(order) === 'paid'
  );
}

export const OrdersManagement = ({ adminToken, recoveryAuth }: Props) => {
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRecord | null>(null);
  const [orderItems, setOrderItems] = useState<AdminOrderItemRecord[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [updatingPaymentId, setUpdatingPaymentId] = useState<string | null>(null);
  const [syncingSideUpId, setSyncingSideUpId] = useState<string | null>(null);
  const [sideUpHistory, setSideUpHistory] = useState<any[]>([]);
  const [resendingEmailId, setResendingEmailId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<AdminOrderRecord | null>(null);

  // Manual Order Create / Edit Dialog state
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<AdminOrderRecord | null>(null);
  const [editingItems, setEditingItems] = useState<AdminOrderItemRecord[]>([]);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);

  const { toast } = useToast();

  const fetchOrders = async () => {
    setLoading(true);
    if (recoveryAuth) {
      try {
        const rows: AdminOrderRecord[]=[];
        for (;;) {
          const result=await recoveryAdmin(recoveryAuth,rows.length);
          rows.push(...result.data);
          if (result.data.length<50) break;
        }
        setOrders(rows);
      } catch { toast({variant:'destructive',title:'Unable to load recovery orders'}); }
      finally { setLoading(false); }
      return;
    }
    const { data, error } = await supabase.functions.invoke('admin-write', {
      headers: { Authorization: 'Bearer ' + adminToken },
      body: { action: 'list-orders' },
    });
    if (error || !data?.success) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch orders' });
    } else {
      setOrders(data.data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrderItemsList = async (orderId: string): Promise<AdminOrderItemRecord[]> => {
    const { data, error } = await supabase.functions.invoke('admin-write', {
      headers: { Authorization: 'Bearer ' + adminToken },
      body: { action: 'list-order-items', orderId },
    });
    if (error || !data?.success) {
      throw new Error(data?.error || error?.message || 'Failed to fetch order items');
    }
    return (data.data || []) as AdminOrderItemRecord[];
  };

  const fetchSideUpOrderHistory = async (orderId: string) => {
    try {
      const { data } = await supabase.functions.invoke('admin-write', {
        headers: { Authorization: 'Bearer ' + adminToken },
        body: { action: 'list-sideup-logs', orderId, limit: 20 },
      });
      if (data?.success) {
        setSideUpHistory(data.history || []);
      } else {
        setSideUpHistory([]);
      }
    } catch {
      setSideUpHistory([]);
    }
  };

  const [lookup, setLookup] = useState<{ id: string; message: string } | null>(null);
  const checkSideUp = async (id: string) => {
    setSyncingSideUpId(id);
    setLookup(null);
    try {
      const { data, error } = await supabase.functions.invoke('admin-write', {
        headers: { Authorization: 'Bearer ' + adminToken },
        body: { action: 'lookup-order-sideup', orderId: id },
      });
      if (error || !data?.message) throw new Error();
      setLookup({ id, message: data.message });
    } catch {
      setLookup({ id, message: 'Lookup unavailable. No shipment requested.' });
    } finally {
      setSyncingSideUpId(null);
    }
  };

  const handleSyncSideUp = async (order: AdminOrderRecord, isRetry = false) => {
    setLookup(null);
    setSyncingSideUpId(order.id);
    try {
      const { data, error } = await supabase.functions.invoke('admin-write', {
        headers: { Authorization: 'Bearer ' + adminToken },
        body: {
          action: 'sync-order-sideup',
          orderId: order.id,
          trigger: isRetry ? 'retry' : 'admin_manual',
        },
      });

      if (data?.order) {
        const refreshed = data.order as AdminOrderRecord;
        setOrders((prev) => prev.map((o) => (o.id === order.id ? refreshed : o)));
        if (selectedOrder?.id === order.id) {
          setSelectedOrder(refreshed);
          fetchSideUpOrderHistory(order.id);
        }
      }

      if (error) {
        throw new Error(error.message || 'SideUp request failed');
      }

      const res = data?.result;
      if (res?.skipped && res?.reason === 'sideup_disabled') {
        toast({
          variant: 'destructive',
          title: 'SideUp integration is OFF',
          description: 'Enable "SideUp integration" in the Site Settings tab first.',
        });
      } else if (res?.alreadySynced) {
        toast({
          title: 'Already sent to SideUp',
          description: `Shipment ${res.shipmentId} already exists (duplicate prevented).`,
        });
      } else if (res?.success) {
        toast({
          title: res.mode === 'test' ? 'Test Shipment Created' : 'Sent to SideUp',
          description: `Shipment ID: ${res.shipmentId} (COD = 0 EGP)`,
        });
      } else {
        toast({
          variant: 'destructive',
          title: res?.code === 'missing_delivery_data' ? 'Missing delivery data' : 'SideUp sync failed',
          description: res?.error || data?.error || 'Could not create SideUp shipment.',
        });
      }
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'SideUp sync error',
        description: err?.message || 'Could not reach SideUp sync function.',
      });
    } finally {
      setSyncingSideUpId(null);
    }
  };

  const fetchOrderItems = async (orderId: string) => {
    setLoadingItems(true);
    try {
      const items = await fetchOrderItemsList(orderId);
      setOrderItems(items);
    } catch {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch order items' });
    } finally {
      setLoadingItems(false);
    }
  };

  const updateOrderStatus = async (order: AdminOrderRecord, newStatus: string) => {
    const manual = isManualOrder(order);
    setUpdatingStatus(order.id);
    if(recoveryAuth){
      try {
        const {order:updated}=await adminEdit(recoveryAuth,'status',order,newStatus);
        setOrders(rows=>rows.map(row=>row.id===updated.id?updated:row));
        setSelectedOrder(prev=>prev?.id===updated.id?updated:prev);
        toast({title:'Status updated'});
      } catch {
        toast({variant:'destructive',title:'Status unchanged',description:'Refresh the order and confirm payment before fulfillment.'});
      } finally { setUpdatingStatus(null); }
      return;
    }
    const { data, error } = await supabase.functions.invoke('admin-write', {
      headers: { Authorization: 'Bearer ' + adminToken },
      body: {
        action: 'update-order-status',
        id: order.id,
        status: newStatus,
        sendNotification: !manual && Boolean(order.email),
      },
    });
    if (error || !data?.success) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: data?.error || error?.message || 'Failed to update order status',
      });
    } else {
      const emailSent = data?.notification?.emailSent || data?.notification?.customerDelivered;
      toast({
        title: 'Status Updated',
        description: `${getOrderDisplayNumber(order)} updated to ${formatStatusLabel(newStatus)}${
          emailSent ? ' (Customer notified by email)' : ''
        }`,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: newStatus,
                shipping_address: manual
                  ? { ...(o.shipping_address || {}), orderStatus: newStatus }
                  : o.shipping_address,
              }
            : o,
        ),
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                status: newStatus,
                shipping_address: manual
                  ? { ...(prev.shipping_address || {}), orderStatus: newStatus }
                  : prev.shipping_address,
              }
            : null,
        );
      }
      if (newStatus === 'paid' || newStatus === 'confirmed') {
        setTimeout(() => {
          fetchOrders();
        }, 1600);
      }
    }
    setUpdatingStatus(null);
  };

  const handleUpdatePaymentStatus = async (
    order: AdminOrderRecord,
    newPaymentStatus: ManualPaymentStatus,
  ) => {
    setUpdatingPaymentId(order.id);
    try {
      const updated = recoveryAuth
        ? (await adminEdit(recoveryAuth,'payment',order,newPaymentStatus)).order
        : await updateAdminOrderPaymentStatus(adminToken, order, newPaymentStatus);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(updated);
      }
      toast({
        title: 'Payment Status Updated',
        description: `${getOrderDisplayNumber(order)} marked as ${
          MANUAL_PAYMENT_STATUSES.find((s) => s.value === newPaymentStatus)?.label || newPaymentStatus
        }`,
      });
      if (newPaymentStatus === 'paid') {
        setTimeout(() => {
          fetchOrders();
        }, 1600);
      }
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Failed to update payment status',
        description: err?.message || 'Could not update payment status',
      });
    } finally {
      setUpdatingPaymentId(null);
    }
  };

  const resendStatusEmail = async (order: AdminOrderRecord) => {
    if (!order.email) return;
    setResendingEmailId(order.id);
    const { data, error } = await supabase.functions.invoke('send-order-notification', {
      body: {
        orderId: order.id,
        action: 'status_update',
        status: order.status,
        forceResend: true,
      },
    });
    if (error || !data?.success) {
      toast({
        variant: 'destructive',
        title: 'Email failed',
        description: data?.error || error?.message || 'Failed to send notification email',
      });
    } else {
      toast({
        title: 'Email Sent',
        description: `Status notification for "${order.status}" was sent to ${order.email}`,
      });
    }
    setResendingEmailId(null);
  };

  const confirmDeleteManualOrder = async () => {
    if (!orderToDelete) return;
    const target = orderToDelete;
    setDeletingId(target.id);
    if(recoveryAuth){
      try {
        await adminEdit(recoveryAuth,'remove',target);
        setOrders(rows=>rows.filter(row=>row.id!==target.id));
        setSelectedOrder(null);
        setOrderToDelete(null);
      } catch {toast({variant:'destructive',title:'Refresh the order and try again'});}
      finally {setDeletingId(null);}
      return;
    }
    const { data, error } = await supabase.functions.invoke('admin-write', {
      headers: { Authorization: 'Bearer ' + adminToken },
      body: { action: 'delete-order', id: target.id },
    });
    if (error || !data?.success) {
      toast({
        variant: 'destructive',
        title: 'Delete failed',
        description: data?.error || error?.message || 'Failed to delete order',
      });
    } else {
      toast({
        title: 'Manual order deleted',
        description: `${getOrderDisplayNumber(target)} has been deleted.`,
      });
      setOrders((prev) => prev.filter((o) => o.id !== target.id));
      if (selectedOrder?.id === target.id) setSelectedOrder(null);
    }
    setDeletingId(null);
    setOrderToDelete(null);
  };

  const openOrderDetails = (order: AdminOrderRecord) => {
    setSelectedOrder(order);
    setSideUpHistory([]);
    if (recoveryAuth) {
      setOrderItems((order as AdminOrderRecord & {order_items:AdminOrderItemRecord[]}).order_items);
      return;
    }
    fetchOrderItems(order.id);
    fetchSideUpOrderHistory(order.id);
  };

  const openCreateManualOrder = () => {
    setEditingOrder(null);
    setEditingItems([]);
    setManualDialogOpen(true);
  };

  const openEditManualOrder = async (order: AdminOrderRecord) => {
    setLoadingEditId(order.id);
    try {
      const items =
        selectedOrder?.id === order.id && orderItems.length > 0
          ? orderItems
          : recoveryAuth ? order.order_items||[] : await fetchOrderItemsList(order.id);
      setEditingOrder(order);
      setEditingItems(items);
      setManualDialogOpen(true);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Could not load order items',
        description: err?.message || 'Please try again.',
      });
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleManualOrderSaved = (savedOrder: AdminOrderRecord, savedItems: AdminOrderItemRecord[]) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === savedOrder.id);
      if (exists) {
        return prev.map((o) => (o.id === savedOrder.id ? savedOrder : o));
      }
      return [savedOrder, ...prev];
    });
    if (selectedOrder?.id === savedOrder.id) {
      setSelectedOrder(savedOrder);
      setOrderItems(savedItems);
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-EG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const getPaymentBadgeInfo = (order: AdminOrderRecord) => {
    const pm = String(order.shipping_address?.paymentMethod || '').toLowerCase();
    const summary = getInvoicePaymentSummary(order);

    let icon = Banknote;
    if (pm === 'instapay') icon = Smartphone;
    else if (pm === 'xpay' || pm === 'card' || order.stripe_session_id) icon = CreditCard;
    else if (pm === 'bank_transfer') icon = Building2;

    const color =
      summary.paymentStatus === 'paid'
        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
        : summary.paymentStatus === 'partially_paid'
        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
        : 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30';

    return {
      icon,
      color,
      label: summary.combinedLabel,
      methodLabel: summary.paymentMethodLabel,
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Package className="w-5 h-5 text-primary" />
          Orders ({orders.length})
        </h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchOrders}>
            <RefreshCcw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreateManualOrder} className="gap-1.5">
            <Plus className="w-4 h-4" />
            New Manual Order
          </Button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-border rounded-xl space-y-3">
          <p className="text-muted-foreground">No orders yet</p>
          <Button variant="outline" size="sm" onClick={openCreateManualOrder} className="gap-1.5">
            <Plus className="w-4 h-4" />
            New Manual Order
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const manual = isManualOrder(order);
            const StatusIcon = statusIcons[order.status] || Clock;
            const payment = getPaymentBadgeInfo(order);
            const PaymentIcon = payment.icon;
            const customerName = getOrderCustomerName(order);
            const customerPhone = getOrderCustomerPhone(order);
            const deliveryAddress = getOrderDeliveryAddress(order);
            const statusOptions = manual ? MANUAL_ORDER_STATUSES : STOREFRONT_ORDER_STATUSES;
            const currentPaymentStatus = getOrderPaymentStatus(order);

            return (
              <div
                key={order.id}
                className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        {getOrderDisplayNumber(order)}
                      </span>

                      {manual && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          Manual
                        </span>
                      )}

                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
                          statusColors[order.status] || statusColors.pending
                        }`}
                      >
                        <StatusIcon className="w-3 h-3 inline mr-1" />
                        {formatStatusLabel(order.status)}
                      </span>

                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${payment.color}`}>
                        <PaymentIcon className="w-3 h-3 inline mr-1" />
                        {payment.label}
                      </span>

                      {(order.delivery_status || order.sideup_shipment_id) && (() => {
                        const dBadge = formatDeliveryStatusBadge(order.delivery_status, order.delivery_status_raw);
                        return (
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${dBadge.color}`}>
                            <Truck className="w-3 h-3 inline mr-1" />
                            {dBadge.label}
                          </span>
                        );
                      })()}
                    </div>

                    <div className="space-y-0.5">
                      <p
                        className="font-semibold text-foreground truncate"
                        dir={getTextDirection(customerName)}
                      >
                        {isolateBidiUnits(customerName)}
                      </p>

                      {deliveryAddress && (
                        <p
                          className="text-sm text-muted-foreground truncate"
                          dir={getTextDirection(deliveryAddress)}
                        >
                          {isolateBidiUnits(deliveryAddress)}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground pt-0.5">
                        <span>{formatDate(order.created_at)}</span>
                        {customerPhone && <span dir="ltr">{customerPhone}</span>}
                        {order.email && <span>{order.email}</span>}
                        {order.sideup_shipment_id && (
                          <span className="inline-flex items-center gap-1 font-mono text-primary font-semibold" dir="ltr">
                            <Truck className="w-3 h-3" />
                            {order.sideup_tracking_url ? (
                              <a
                                href={order.sideup_tracking_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline inline-flex items-center gap-1"
                              >
                                {order.sideup_shipment_id}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              order.sideup_shipment_id
                            )}
                          </span>
                        )}
                        {order.delivery_status_updated_at && (
                          <span className="text-[11px] text-muted-foreground">
                            Updated {formatDate(order.delivery_status_updated_at)}
                          </span>
                        )}
                      </div>

                      {order.delivery_status === 'missing_sideup_area_mapping' && (
                        <a className="text-xs font-medium text-primary underline" href="/admin?tab=settings#sideup-mapping">Map delivery area</a>
                      )}
                      {order.sideup_sync_error && !order.sideup_shipment_id && (
                        <p className="text-xs text-destructive flex items-center gap-1 pt-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate" title={order.sideup_sync_error}>
                            {order.sideup_sync_error}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-2 text-left lg:text-right">
                      <p className="text-lg font-bold text-primary" dir="ltr">
                        {formatEGP(order.total)}
                      </p>
                    </div>

                    {/* Send to SideUp / Retry Button for Confirmed/Paid Orders */}
                    {!order.sideup_shipment_id && isOrderEligibleForSideUpSend(order) && (
                      <Button
                        variant={order.sideup_sync_error ? 'destructive' : 'outline'}
                        size="sm"
                        className="h-9 gap-1.5 text-xs"
                        disabled={!!recoveryAuth || syncingSideUpId === order.id}
                        onClick={() => handleSyncSideUp(order, Boolean(order.sideup_sync_error))}
                        title={
                          order.sideup_sync_error
                            ? 'Retry sending shipment to SideUp'
                            : 'Create prepaid SideUp shipment (COD = 0)'
                        }
                      >
                        {syncingSideUpId === order.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : order.sideup_sync_error ? (
                          <RefreshCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Send className="w-3.5 h-3.5 text-primary" />
                        )}
                        {order.sideup_sync_error ? 'Retry SideUp' : 'Send to SideUp'}
                      </Button>
                    )}

                    {/* Order Status Selector */}
                    <Select
                      value={order.status}
                      onValueChange={(value) => updateOrderStatus(order, value)}
                      disabled={updatingStatus === order.id}
                    >
                      <SelectTrigger className="w-[135px] h-9 text-xs" title="Order Status">
                        {updatingStatus === order.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <SelectValue />
                        )}
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value} disabled={!!recoveryAuth && ['paid','pending_payment','payment_failed','payment_expired'].includes(opt.value)}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* Payment Status Selector (for both Storefront & Manual orders) */}
                    <Select
                      value={currentPaymentStatus}
                      onValueChange={(val) =>
                        handleUpdatePaymentStatus(order, val as ManualPaymentStatus)
                      }
                      disabled={(!!recoveryAuth && !manual && order.shipping_address?.paymentMethod!=='instapay') || updatingPaymentId === order.id}
                    >
                      <SelectTrigger className="w-[125px] h-9 text-xs" title="Payment Status">
                        {updatingPaymentId === order.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <SelectValue />
                        )}
                      </SelectTrigger>
                      <SelectContent>
                        {MANUAL_PAYMENT_STATUSES.map((ps) => (
                          <SelectItem key={ps.value} value={ps.value}>
                            {ps.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* Invoice Button (all orders) */}
                    <Link to={recoveryAuth?`/admin?recovery=1&invoice=${encodeURIComponent(order.id)}`:`/admin/invoice/${order.id}`}>
                      <Button variant="outline" size="sm" className="h-9 gap-1.5">
                        <FileText className="w-4 h-4 text-primary" />
                        Invoice
                      </Button>
                    </Link>

                    {/* View Details */}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 px-2.5"
                      onClick={() => openOrderDetails(order)}
                      title="View order details"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>

                    {/* Manual Orders Only: Full Edit & Delete */}
                    {manual && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 px-2.5"
                          onClick={() => openEditManualOrder(order)}
                          disabled={loadingEditId === order.id}
                          title="Edit manual order"
                        >
                          {loadingEditId === order.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Pencil className="w-4 h-4" />
                          )}
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 px-2.5"
                          onClick={() => setOrderToDelete(order)}
                          disabled={deletingId === order.id}
                          title="Delete manual order"
                        >
                          {deletingId === order.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4 text-destructive" />
                          )}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => { setLookup(null); setSelectedOrder(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <Package className="w-5 h-5 text-primary" />
              <span>Order {selectedOrder ? getOrderDisplayNumber(selectedOrder) : ''}</span>
              {selectedOrder && isManualOrder(selectedOrder) && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  Manual
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {selectedOrder && (() => {
            const manual = isManualOrder(selectedOrder);
            const statusOptions = manual ? MANUAL_ORDER_STATUSES : STOREFRONT_ORDER_STATUSES;
            const customerName = getOrderCustomerName(selectedOrder);
            const customerPhone = getOrderCustomerPhone(selectedOrder);
            const deliveryAddress = getOrderDeliveryAddress(selectedOrder);
            const financials = getOrderFinancialBreakdown(selectedOrder, orderItems);

            return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-muted/50 rounded-lg">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Order & Payment Status
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={selectedOrder.status}
                        onValueChange={(val) => updateOrderStatus(selectedOrder, val)}
                        disabled={updatingStatus === selectedOrder.id}
                      >
                        <SelectTrigger className="w-[145px] h-9">
                          {updatingStatus === selectedOrder.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <SelectValue />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          {statusOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} disabled={!!recoveryAuth && ['paid','pending_payment','payment_failed','payment_expired'].includes(opt.value)}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Select
                        value={getOrderPaymentStatus(selectedOrder)}
                        onValueChange={(val) =>
                          handleUpdatePaymentStatus(selectedOrder, val as ManualPaymentStatus)
                        }
                        disabled={(!!recoveryAuth && !manual && selectedOrder.shipping_address?.paymentMethod!=='instapay') || updatingPaymentId === selectedOrder.id}
                      >
                        <SelectTrigger className="w-[135px] h-9">
                          {updatingPaymentId === selectedOrder.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <SelectValue />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          {MANUAL_PAYMENT_STATUSES.map((ps) => (
                            <SelectItem key={ps.value} value={ps.value}>
                              {ps.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {!manual && selectedOrder.email && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 gap-1 text-xs"
                          onClick={() => resendStatusEmail(selectedOrder)}
                          disabled={!!recoveryAuth || resendingEmailId === selectedOrder.id}
                          title="Resend status notification email to customer"
                        >
                          {resendingEmailId === selectedOrder.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Mail className="w-3.5 h-3.5 text-primary" />
                          )}
                          Resend Email
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Total
                    </p>
                    <p className="text-xl font-bold text-primary" dir="ltr">
                      {formatEGP(selectedOrder.total)}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-3">Customer Information</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Name</p>
                      <p className="font-medium" dir={getTextDirection(customerName)}>
                        {isolateBidiUnits(customerName)}
                      </p>
                    </div>

                    {customerPhone && (
                      <div>
                        <p className="text-muted-foreground">Phone</p>
                        <p className="font-medium" dir="ltr">
                          {customerPhone}
                        </p>
                      </div>
                    )}

                    {selectedOrder.email && (
                      <div>
                        <p className="text-muted-foreground">Email</p>
                        <p className="font-medium">{selectedOrder.email}</p>
                      </div>
                    )}

                    {deliveryAddress && (
                      <div className="sm:col-span-2">
                        <p className="text-muted-foreground">Delivery Address</p>
                        <p
                          className="font-medium whitespace-pre-line"
                          dir={getTextDirection(deliveryAddress)}
                        >
                          {isolateBidiUnits(deliveryAddress)}
                        </p>
                      </div>
                    )}

                    {selectedOrder.shipping_address?.notes && (
                      <div className="sm:col-span-2 p-3 bg-muted/40 rounded-lg border border-border">
                        <p className="text-muted-foreground text-xs font-semibold mb-1">Notes</p>
                        <p
                          className="font-medium text-foreground whitespace-pre-line"
                          dir={getTextDirection(selectedOrder.shipping_address.notes)}
                        >
                          {isolateBidiUnits(selectedOrder.shipping_address.notes)}
                        </p>
                      </div>
                    )}

                    <div className="sm:col-span-2 pt-2 border-t border-border">
                      <p className="text-muted-foreground text-xs font-semibold mb-1">Payment</p>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
                            getPaymentBadgeInfo(selectedOrder).color
                          }`}
                        >
                          {getPaymentBadgeInfo(selectedOrder).label}
                        </span>
                      </div>
                    </div>

                    {selectedOrder.shipping_address?.xpay && (
                      <div className="sm:col-span-2 p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-900 space-y-1 text-xs">
                        <p className="font-semibold text-blue-900 dark:text-blue-200">
                          XPay Payment Details
                        </p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                          {selectedOrder.shipping_address.xpay.mode && (
                            <span>
                              Mode:{' '}
                              <strong className="text-foreground uppercase">
                                {selectedOrder.shipping_address.xpay.mode}
                              </strong>
                            </span>
                          )}
                          {selectedOrder.shipping_address.xpay.paymentStatus && (
                            <span>
                              Status:{' '}
                              <strong className="text-foreground">
                                {selectedOrder.shipping_address.xpay.paymentStatus}
                              </strong>
                            </span>
                          )}
                          {selectedOrder.shipping_address.xpay.sessionId && (
                            <span>
                              Session:{' '}
                              <code className="font-mono text-foreground">
                                {selectedOrder.shipping_address.xpay.sessionId}
                              </code>
                            </span>
                          )}
                          {selectedOrder.shipping_address.xpay.paymentIntentId && (
                            <span>
                              Intent:{' '}
                              <code className="font-mono text-foreground">
                                {selectedOrder.shipping_address.xpay.paymentIntentId}
                              </code>
                            </span>
                          )}
                        </div>
                        {selectedOrder.shipping_address.xpay.failureReason && (
                          <p className="text-destructive">
                            Reason: {selectedOrder.shipping_address.xpay.failureReason}
                          </p>
                        )}
                      </div>
                    )}

                    {selectedOrder.shipping_address?.instapayReference && (
                      <div>
                        <p className="text-muted-foreground">InstaPay Reference</p>
                        <p className="font-mono font-bold text-foreground">
                          {selectedOrder.shipping_address.instapayReference}
                        </p>
                      </div>
                    )}

                    {recoveryAuth && selectedOrder.shipping_address?.privateReceipt && (
                      <Button variant="outline" size="sm" onClick={()=>downloadReceipt(recoveryAuth,selectedOrder.id)
                        .catch(()=>toast({variant:'destructive',title:'Unable to retrieve receipt'}))}>
                        Download InstaPay receipt
                      </Button>
                    )}
                    {selectedOrder.shipping_address?.instapayReceiptUrl && (
                      <div>
                        <p className="text-muted-foreground mb-1">InstaPay Receipt</p>
                        <a
                          href={selectedOrder.shipping_address.instapayReceiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline bg-primary/5 px-2.5 py-1.5 rounded-md border border-primary/20"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          View Receipt Image
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* SideUp Logistics Shipment & Delivery Tracking Section */}
                <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      <Truck className="w-4 h-4 text-primary" />
                      SideUp Logistics (Prepaid · COD = 0 EGP)
                    </h4>
                    {!selectedOrder.sideup_shipment_id && isOrderEligibleForSideUpSend(selectedOrder) && (
                      <Button
                        variant={selectedOrder.sideup_sync_error ? 'destructive' : 'default'}
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        disabled={!!recoveryAuth || syncingSideUpId === selectedOrder.id}
                        onClick={() =>
                          handleSyncSideUp(selectedOrder, Boolean(selectedOrder.sideup_sync_error))
                        }
                      >
                        {syncingSideUpId === selectedOrder.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : selectedOrder.sideup_sync_error ? (
                          <RefreshCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        {selectedOrder.sideup_sync_error ? 'Retry SideUp' : 'Send to SideUp'}
                      </Button>
                    )}
                  </div>

                  {!selectedOrder.sideup_shipment_id && (
                    <div className="space-y-2">
                      <Button variant="outline" size="sm" disabled={!!recoveryAuth || !!syncingSideUpId}
                        onClick={() => checkSideUp(selectedOrder.id)}>Check SideUp without creating</Button>
                      {lookup?.id === selectedOrder.id && <p role="status" className="text-sm">{lookup.message}</p>}
                    </div>
                  )}

                  {selectedOrder.sideup_shipment_id ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">SideUp shipment ID</p>
                        <div className="mt-0.5 flex items-center gap-2">
                          <code className="font-mono font-bold text-foreground" dir="ltr">
                            {selectedOrder.sideup_shipment_id}
                          </code>
                          {selectedOrder.sideup_tracking_url && (
                            <a
                              href={selectedOrder.sideup_tracking_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary font-medium hover:underline"
                            >
                              Track <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Delivery Status</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                              formatDeliveryStatusBadge(
                                selectedOrder.delivery_status,
                                selectedOrder.delivery_status_raw,
                              ).color
                            }`}
                          >
                            {
                              formatDeliveryStatusBadge(
                                selectedOrder.delivery_status,
                                selectedOrder.delivery_status_raw,
                              ).label
                            }
                          </span>
                          {selectedOrder.delivery_status_raw && (
                            <code className="text-[11px] text-muted-foreground">
                              ({selectedOrder.delivery_status_raw})
                            </code>
                          )}
                        </div>
                      </div>
                      <div>Shipment code <code>{selectedOrder.sideup_shipment_code || '—'}</code></div>
                      <div>Tracking code <code>{selectedOrder.sideup_tracking_code || '—'}</code></div>
                      <div>Last poll {selectedOrder.sideup_last_poll_at ? formatDate(selectedOrder.sideup_last_poll_at) : '—'}</div>
                      {selectedOrder.delivery_status_updated_at && (
                        <div className="sm:col-span-2 text-muted-foreground">
                          Last status update: <strong className="text-foreground">{formatDate(selectedOrder.delivery_status_updated_at)}</strong>
                        </div>
                      )}
                    </div>
                  ) : selectedOrder.sideup_sync_error ? (
                    <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          {selectedOrder.delivery_status === 'missing_delivery_data'
                            ? 'Missing Delivery Data — SideUp was not called'
                            : 'SideUp Shipment Creation Failed'}
                        </p>
                        <p className="mt-0.5">{selectedOrder.sideup_sync_error}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {isOrderEligibleForSideUpSend(selectedOrder)
                        ? 'Confirmed order not yet sent to SideUp. Click "Send to SideUp" above when ready.'
                        : 'Order must be confirmed/paid (prepaid) before sending to SideUp.'}
                    </p>
                  )}

                  {sideUpHistory.length > 0 && (
                    <div className="pt-2 border-t border-border/60 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Status History
                      </p>
                      <div className="space-y-1 max-h-36 overflow-y-auto text-xs">
                        {sideUpHistory.map((h) => (
                          <div key={h.id} className="flex items-center justify-between gap-2 text-muted-foreground">
                            <span>
                              <strong className="text-foreground">{h.mapped_status}</strong>{' '}
                              <code className="text-[11px]">({h.raw_status})</code> · via {h.source}
                            </span>
                            <span className="text-[11px] shrink-0">{formatDate(h.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-semibold mb-3">Order Items</h4>
                  {loadingItems ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orderItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 p-3 bg-muted/30 rounded-lg"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-medium" dir={getTextDirection(item.product_name)}>
                              {isolateBidiUnits(item.product_name)}
                            </p>
                            <p className="text-sm text-muted-foreground" dir="ltr">
                              Qty: {item.quantity} × {formatEGP(item.price)}
                            </p>
                          </div>
                          <p className="font-bold shrink-0" dir="ltr">
                            {formatEGP(item.quantity * item.price)}
                          </p>
                        </div>
                      ))}

                      <div className="pt-3 border-t border-border space-y-1.5 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Items Subtotal</span>
                          <span dir="ltr">{formatEGP(financials.itemsSubtotal)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Shipping</span>
                          <span dir="ltr">{formatEGP(financials.shippingFee)}</span>
                        </div>
                        {financials.discount > 0 && (
                          <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                            <span>Discount</span>
                            <span dir="ltr">-{formatEGP(financials.discount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-base pt-1 border-t border-border">
                          <span>Total</span>
                          <span className="text-primary" dir="ltr">
                            {formatEGP(selectedOrder.total)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="text-sm text-muted-foreground text-center pt-4 border-t">
                  Order recorded on {formatDate(selectedOrder.created_at)}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                  <Link to={recoveryAuth?`/admin?recovery=1&invoice=${encodeURIComponent(selectedOrder.id)}`:`/admin/invoice/${selectedOrder.id}`}>
                    <Button variant="outline" size="sm" className="gap-1.5">
                      <FileText className="w-4 h-4 text-primary" />
                      Open Printable Invoice
                    </Button>
                  </Link>

                  {manual && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const target = selectedOrder;
                          setSelectedOrder(null);
                          openEditManualOrder(target);
                        }}
                      >
                        <Pencil className="w-4 h-4 mr-1.5" />
                        Edit Order
                      </Button>

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          const target = selectedOrder;
                          setSelectedOrder(null);
                          setOrderToDelete(target);
                        }}
                        disabled={deletingId === selectedOrder.id}
                      >
                        {deletingId === selectedOrder.id ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4 mr-2" />
                        )}
                        Delete Order
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Manual Order Create / Edit Dialog */}
      <ManualOrderDialog
        open={manualDialogOpen}
        onOpenChange={setManualDialogOpen}
        adminToken={adminToken}
        recoveryAuth={recoveryAuth}
        editingOrder={editingOrder}
        editingItems={editingItems}
        onSaved={handleManualOrderSaved}
      />

      {/* Delete Manual Order Confirmation Dialog */}
      <AlertDialog open={!!orderToDelete} onOpenChange={(open) => !open && setOrderToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete manual order {orderToDelete ? getOrderDisplayNumber(orderToDelete) : ''}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the manual order for{' '}
              <strong>{orderToDelete ? getOrderCustomerName(orderToDelete) : ''}</strong> and its
              invoice line items. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDeleteManualOrder();
              }}
              disabled={!!deletingId}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingId && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
