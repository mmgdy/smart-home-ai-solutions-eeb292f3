/** Shared cart/checkout shipping calculation. The default policy is EGP 200, free strictly above EGP 50,000. */
export function calculateShippingCost(subtotal: number, flatValue = '200', thresholdValue = '50000'): number {
  const parsedFlat = Number(flatValue.trim());
  const parsedThreshold = Number(thresholdValue.trim());
  const flat = flatValue.trim() && Number.isFinite(parsedFlat) && parsedFlat >= 0 ? parsedFlat : 200;
  const threshold = thresholdValue.trim() && Number.isFinite(parsedThreshold) && parsedThreshold > 0 ? parsedThreshold : 50000;
  return subtotal > threshold ? 0 : flat;
}
