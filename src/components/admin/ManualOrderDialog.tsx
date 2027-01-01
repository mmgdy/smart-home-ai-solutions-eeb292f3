import {adminEdit,adminProducts} from '@/lib/commerceRecovery';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getTextDirection } from '@/lib/bidi';
import {
  AdminOrderItemRecord,
  AdminOrderRecord,
  formatEGP,
  getOrderCustomerName,
  getOrderCustomerPhone,
  getOrderDeliveryAddress,
  getOrderDisplayNumber,
  getOrderPaymentStatus,
  MANUAL_ORDER_STATUSES,
  MANUAL_PAYMENT_METHODS,
  MANUAL_PAYMENT_STATUSES,
  ManualOrderInput,
  ManualOrderStatus,
  ManualPaymentMethod,
  ManualPaymentStatus,
  roundMoney,
  saveManualOrder,
} from '@/lib/manualOrders';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Plus, Search, Trash2, Check, X, Package } from 'lucide-react';

interface CatalogueProduct {
  id: string;
  name: string;
  sku: string | null;
  brand: string | null;
  price: number;
}

interface FormLineItem {
  key: string;
  productId: string | null;
  productName: string;
  matchedSku?: string | null;
  quantity: string;
  unitPrice: string;
}

interface ManualOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adminToken: string;
  recoveryAuth?:string;
  editingOrder?: AdminOrderRecord | null;
  editingItems?: AdminOrderItemRecord[];
  onSaved: (order: AdminOrderRecord, items: AdminOrderItemRecord[]) => void;
}

function createEmptyLineItem(): FormLineItem {
  return {
    key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: null,
    productName: '',
    matchedSku: null,
    quantity: '1',
    unitPrice: '0',
  };
}

export function ManualOrderDialog({
  open,
  onOpenChange,
  adminToken,
  recoveryAuth,
  editingOrder,
  editingItems,
  onSaved,
}: ManualOrderDialogProps) {
  const { toast } = useToast();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [items, setItems] = useState<FormLineItem[]>([createEmptyLineItem()]);
  const [shippingFee, setShippingFee] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<ManualPaymentMethod>('instapay');
  const [paymentStatus, setPaymentStatus] = useState<ManualPaymentStatus>('paid');
  const [orderStatus, setOrderStatus] = useState<ManualOrderStatus>('new');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Per-row catalogue search state
  const [activePickerRowKey, setActivePickerRowKey] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [catalogueResults, setCatalogueResults] = useState<CatalogueProduct[]>([]);
  const [searchingProducts, setSearchingProducts] = useState(false);
  const pickerContainerRef = useRef<HTMLDivElement | null>(null);

  // Hydrate form when dialog opens for create or edit
  useEffect(() => {
    if (!open) return;

    if (editingOrder) {
      const sa = editingOrder.shipping_address || {};
      setCustomerName(getOrderCustomerName(editingOrder));
      setCustomerPhone(getOrderCustomerPhone(editingOrder));
      setDeliveryAddress(
        typeof sa.address === 'string' && sa.address.trim()
          ? sa.address.trim()
          : getOrderDeliveryAddress(editingOrder),
      );
      const rawPm = String(sa.paymentMethod || 'instapay').toLowerCase();
      setPaymentMethod(
        MANUAL_PAYMENT_METHODS.some((m) => m.value === rawPm)
          ? (rawPm as ManualPaymentMethod)
          : 'instapay',
      );
      setPaymentStatus(getOrderPaymentStatus(editingOrder));

      const rawStatus = String(editingOrder.status || sa.orderStatus || 'new').toLowerCase();
      setOrderStatus(
        MANUAL_ORDER_STATUSES.some((s) => s.value === rawStatus)
          ? (rawStatus as ManualOrderStatus)
          : 'new',
      );

      const rawShip =
        typeof sa.shippingFee === 'number'
          ? sa.shippingFee
          : typeof sa.shippingCost === 'number'
          ? sa.shippingCost
          : 0;
      setShippingFee(String(roundMoney(Math.max(0, Number(rawShip) || 0))));
      setDiscount(String(roundMoney(Math.max(0, Number(sa.discount) || 0))));
      setNotes(typeof sa.notes === 'string' ? sa.notes : '');

      if (editingItems && editingItems.length > 0) {
        setItems(
          editingItems.map((it, idx) => ({
            key: it.id || `edit-${idx}-${Date.now()}`,
            productId: it.product_id ?? null,
            productName: it.product_name || '',
            matchedSku: null,
            quantity: String(Math.max(1, Number(it.quantity) || 1)),
            unitPrice: String(roundMoney(Math.max(0, Number(it.price) || 0))),
          })),
        );
      } else {
        setItems([createEmptyLineItem()]);
      }
    } else {
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setItems([createEmptyLineItem()]);
      setShippingFee('0');
      setDiscount('0');
      setPaymentMethod('instapay');
      setPaymentStatus('paid');
      setOrderStatus('new');
      setNotes('');
    }
    setActivePickerRowKey(null);
    setPickerQuery('');
  }, [open, editingOrder, editingItems]);

  const pickerCache=useRef<ReturnType<typeof adminProducts>|null>(null);
  useEffect(()=>{pickerCache.current=null},[open,recoveryAuth]);
  // Search products table by name / SKU whenever picker is open
  useEffect(() => {
    if (!open || !activePickerRowKey) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchingProducts(true);
      try {
        const q = pickerQuery.trim().replace(/[%_,()]/g, ' ').trim();
        if(recoveryAuth){
          const products=await (pickerCache.current??=adminProducts(recoveryAuth).catch(error=>{
            pickerCache.current=null;
            throw error;
          }));
          if(!cancelled)setCatalogueResults(products.filter(p=>(p.name+' '+p.slug).toLowerCase().includes(q.toLowerCase())).slice(0,20));
          return;
        }
        let query = supabase
          .from('products')
          .select('id, name, sku, brand, price')
          .order('name', { ascending: true })
          .limit(20);

        if (q.length > 0) {
          query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%,slug.ilike.%${q}%,brand.ilike.%${q}%`);
        }

        const { data, error } = await query;
        if (!cancelled && !error) {
          setCatalogueResults((data ?? []) as CatalogueProduct[]);
        }
      } catch {
        if (!cancelled) setCatalogueResults([]);
      } finally {
        if (!cancelled) setSearchingProducts(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, activePickerRowKey, pickerQuery]);

  // Close picker dropdown when clicking outside
  useEffect(() => {
    if (!activePickerRowKey) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (pickerContainerRef.current && !pickerContainerRef.current.contains(e.target as Node)) {
        setActivePickerRowKey(null);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [activePickerRowKey]);

  const updateItem = (key: string, patch: Partial<FormLineItem>) => {
    setItems((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const selectCatalogueProduct = (rowKey: string, prod: CatalogueProduct) => {
    updateItem(rowKey, {
      productId: prod.id,
      productName: prod.name,
      matchedSku: prod.sku,
      unitPrice: String(roundMoney(Number(prod.price) || 0)),
    });
    setActivePickerRowKey(null);
    setPickerQuery('');
  };

  const addLineItem = () => {
    setItems((prev) => [...prev, createEmptyLineItem()]);
  };

  const removeLineItem = (key: string) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((row) => row.key !== key)));
  };

  const itemsSubtotal = roundMoney(
    items.reduce((sum, row) => {
      const qty = Math.max(0, Number(row.quantity) || 0);
      const price = Math.max(0, Number(row.unitPrice) || 0);
      return sum + qty * price;
    }, 0),
  );
  const parsedShipping = roundMoney(Math.max(0, Number(shippingFee) || 0));
  const parsedDiscount = roundMoney(Math.max(0, Number(discount) || 0));
  const calculatedTotal = roundMoney(Math.max(0, itemsSubtotal + parsedShipping - parsedDiscount));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim()) {
      toast({
        variant: 'destructive',
        title: 'Customer name required',
        description: 'Please enter the customer name.',
      });
      return;
    }

    if (!deliveryAddress.trim()) {
      toast({
        variant: 'destructive',
        title: 'Delivery address required',
        description: 'Please enter the delivery address.',
      });
      return;
    }

    const validItems = items
      .map((row) => ({
        productId: row.productId,
        productName: row.productName.trim(),
        quantity: Math.floor(Number(row.quantity) || 0),
        unitPrice: roundMoney(Number(row.unitPrice) || 0),
      }))
      .filter((row) => row.productName.length > 0);

    if (validItems.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Line items required',
        description: 'Add at least one product or free-text item.',
      });
      return;
    }

    const badQty = validItems.find((row) => row.quantity < 1 || !Number.isFinite(row.quantity));
    if (badQty) {
      toast({
        variant: 'destructive',
        title: 'Invalid quantity',
        description: `Quantity for "${badQty.productName}" must be at least 1.`,
      });
      return;
    }

    const badPrice = validItems.find((row) => row.unitPrice < 0 || !Number.isFinite(row.unitPrice));
    if (badPrice) {
      toast({
        variant: 'destructive',
        title: 'Invalid unit price',
        description: `Unit price for "${badPrice.productName}" cannot be negative.`,
      });
      return;
    }

    const payload: ManualOrderInput = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deliveryAddress: deliveryAddress.trim(),
      items: validItems,
      shippingFee: parsedShipping,
      discount: parsedDiscount,
      paymentMethod,
      paymentStatus,
      orderStatus,
      notes: notes.trim(),
    };

    setSaving(true);
    try {
      const result = recoveryAuth
        ? await adminEdit(recoveryAuth,'manual',editingOrder??undefined,payload).then(({order})=>({order,items:order.order_items}))
        : await saveManualOrder(adminToken, payload, editingOrder);
      toast({
        title: editingOrder ? 'Manual order updated' : 'Manual order created',
        description: `${getOrderDisplayNumber(result.order)} — ${formatEGP(result.order.total)}`,
      });
      onSaved(result.order, result.items);
      onOpenChange(false);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Failed to save order',
        description: err?.message || 'An unexpected error occurred',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Package className="w-5 h-5 text-primary" />
            {editingOrder
              ? `Edit Manual Order (${getOrderDisplayNumber(editingOrder)})`
              : 'New Manual Order'}
          </DialogTitle>
          <DialogDescription>
            Record a WhatsApp, InstaPay, phone, or direct sale and generate an official AzkaSmart invoice.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="manual-customer-name">
                Customer Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="manual-customer-name"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                dir={customerName ? getTextDirection(customerName) : 'auto'}
                placeholder="أحمد صلاح / Ahmed Salah"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-customer-phone">Customer Phone (optional)</Label>
              <Input
                id="manual-customer-phone"
                type="tel"
                dir="ltr"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="01012345678"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="manual-delivery-address">
                Delivery Address <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="manual-delivery-address"
                required
                rows={2}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                dir={deliveryAddress ? getTextDirection(deliveryAddress) : 'auto'}
                placeholder="فيلا 414A كمبوند فيليت سوديك التجمع الخامس"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">
                Line Items <span className="text-destructive">*</span>
              </Label>
              <Button type="button" variant="outline" size="sm" onClick={addLineItem} className="gap-1.5">
                <Plus className="w-4 h-4" />
                Add Item
              </Button>
            </div>

            <div className="space-y-3">
              {items.map((row, index) => {
                const isPickerOpen = activePickerRowKey === row.key;
                const rowLineTotal = roundMoney(
                  Math.max(0, Number(row.quantity) || 0) * Math.max(0, Number(row.unitPrice) || 0),
                );

                return (
                  <div
                    key={row.key}
                    ref={isPickerOpen ? pickerContainerRef : undefined}
                    className="p-3.5 rounded-xl border border-border bg-muted/25 space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                      {/* Item Name + Product Picker */}
                      <div className="md:col-span-6 space-y-1.5 relative">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-muted-foreground">
                            Item #{index + 1} (Catalogue or Free-Text)
                          </Label>
                          {row.productId ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                              <Check className="w-3 h-3" />
                              Catalogue
                              <button
                                type="button"
                                onClick={() => updateItem(row.key, { productId: null, matchedSku: null })}
                                className="ml-0.5 hover:text-destructive"
                                title="Unlink from catalogue and keep as custom text"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActivePickerRowKey(isPickerOpen ? null : row.key);
                                setPickerQuery(row.productName);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                            >
                              <Search className="w-3 h-3" />
                              Pick from catalogue
                            </button>
                          )}
                        </div>

                        <div className="relative">
                          <Input
                            value={row.productName}
                            dir={row.productName ? getTextDirection(row.productName) : 'auto'}
                            onFocus={() => {
                              setActivePickerRowKey(row.key);
                              setPickerQuery(row.productName);
                            }}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateItem(row.key, {
                                productName: val,
                                // Unlink catalogue product ID if user edits to a custom item name
                                productId: null,
                                matchedSku: null,
                              });
                              setActivePickerRowKey(row.key);
                              setPickerQuery(val);
                            }}
                            placeholder="Search SKU / product name, or type any custom item..."
                            className="pr-9"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setActivePickerRowKey(isPickerOpen ? null : row.key);
                              setPickerQuery(row.productName);
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            title="Search catalogue products"
                          >
                            <Search className="w-4 h-4" />
                          </button>
                        </div>

                        {isPickerOpen && (
                          <div className="absolute z-50 left-0 right-0 mt-1 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg max-h-60 overflow-y-auto">
                            <div className="px-3 py-1.5 border-b border-border bg-muted/40 flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>
                                {searchingProducts
                                  ? 'Searching products...'
                                  : catalogueResults.length > 0
                                  ? 'Select a catalogue product or keep typing free-text'
                                  : 'No matching catalogue product — free-text item will be used'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setActivePickerRowKey(null)}
                                className="hover:text-foreground ml-2"
                              >
                                Close
                              </button>
                            </div>
                            {searchingProducts ? (
                              <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                              </div>
                            ) : (
                              catalogueResults.map((prod) => (
                                <button
                                  key={prod.id}
                                  type="button"
                                  onClick={() => selectCatalogueProduct(row.key, prod)}
                                  className="w-full text-left px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground flex items-center justify-between gap-3 border-b border-border/40 last:border-0"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p
                                      className="font-medium truncate"
                                      dir={getTextDirection(prod.name)}
                                    >
                                      {prod.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">
                                      {[prod.brand, prod.sku ? `SKU: ${prod.sku}` : null]
                                        .filter(Boolean)
                                        .join(' · ') || 'Catalogue Product'}
                                    </p>
                                  </div>
                                  <span className="text-xs font-semibold text-primary shrink-0">
                                    {formatEGP(prod.price)}
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quantity */}
                      <div className="md:col-span-2 space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Qty</Label>
                        <Input
                          type="number"
                          min={1}
                          step={1}
                          dir="ltr"
                          value={row.quantity}
                          onChange={(e) => updateItem(row.key, { quantity: e.target.value })}
                        />
                      </div>

                      {/* Unit Price */}
                      <div className="md:col-span-2 space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Unit Price (EGP)</Label>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          dir="ltr"
                          value={row.unitPrice}
                          onChange={(e) => updateItem(row.key, { unitPrice: e.target.value })}
                        />
                      </div>

                      {/* Line Total & Remove */}
                      <div className="md:col-span-2 space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Line Total</Label>
                        <div className="flex items-center justify-between gap-1 h-10">
                          <span className="text-sm font-semibold text-foreground truncate" dir="ltr">
                            {formatEGP(rowLineTotal)}
                          </span>
                          {items.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive shrink-0"
                              onClick={() => removeLineItem(row.key)}
                              title="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shipping, Discount & Live Total */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end p-4 rounded-xl border border-border bg-muted/30">
            <div className="space-y-1.5">
              <Label htmlFor="manual-shipping-fee">Shipping Fee (EGP)</Label>
              <Input
                id="manual-shipping-fee"
                type="number"
                min={0}
                step="any"
                dir="ltr"
                value={shippingFee}
                onChange={(e) => setShippingFee(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-discount">Discount (EGP, optional)</Label>
              <Input
                id="manual-discount"
                type="number"
                min={0}
                step="any"
                dir="ltr"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </div>

            <div className="p-3 rounded-lg bg-background border border-primary/30 text-right space-y-0.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Items + Shipping − Discount</span>
                <span dir="ltr">
                  {formatEGP(itemsSubtotal)} + {formatEGP(parsedShipping)}
                  {parsedDiscount > 0 ? ` − ${formatEGP(parsedDiscount)}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-semibold">Total</span>
                <span className="text-xl font-bold text-primary" dir="ltr">
                  {formatEGP(calculatedTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Method, Payment Status, Order Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <Select
                value={paymentMethod}
                onValueChange={(v) => setPaymentMethod(v as ManualPaymentMethod)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_PAYMENT_METHODS.filter(pm=>!recoveryAuth||['instapay','xpay'].includes(pm.value)).map((pm) => (
                    <SelectItem key={pm.value} value={pm.value}>
                      {pm.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Payment Status</Label>
              <Select
                value={paymentStatus}
                onValueChange={(v) => setPaymentStatus(v as ManualPaymentStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_PAYMENT_STATUSES.map((ps) => (
                    <SelectItem key={ps.value} value={ps.value}>
                      {ps.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Order Status</Label>
              <Select
                value={orderStatus}
                onValueChange={(v) => setOrderStatus(v as ManualOrderStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_ORDER_STATUSES.map((os) => (
                    <SelectItem key={os.value} value={os.value}>
                      {os.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="manual-order-notes">Notes (optional)</Label>
            <Textarea
              id="manual-order-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              dir={notes ? getTextDirection(notes) : 'auto'}
              placeholder="Optional delivery or payment notes..."
            />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {editingOrder ? 'Save Changes' : 'Create Manual Order'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
