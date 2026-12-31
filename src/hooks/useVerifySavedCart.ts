import {useEffect, useState} from 'react';
import {useCart} from '@/hooks/useCart';
import {fetchPublicCatalog} from '@/lib/catalogProducts';
import {isSaved} from '@/lib/savedRetail';
import type {CartItem, Product} from '@/types/store';

export function reconcileRetailCart(items:CartItem[],live:Product[]): CartItem[] | null {
  const bySlug=new Map(live.map(p=>[p.slug,p]));
  const checked=new Map<string,CartItem>();
  for (const {product,quantity} of items) {
    const fresh=bySlug.get(product.slug);
    if (!fresh || fresh.is_published===false || fresh.parent_id || isSaved(fresh) ||
      (!isSaved(product) && product.id!==fresh.id) ||
      !Number.isSafeInteger(quantity) || quantity<1 || Number(fresh.price)!==Number(product.price)) return null;
    const combined=(checked.get(fresh.id)?.quantity || 0)+quantity;
    if (!Number.isSafeInteger(fresh.stock) || combined>fresh.stock) return null;
    checked.set(fresh.id,{product:fresh,quantity:combined});
  }
  return [...checked.values()];
}

export function useVerifySavedCart(items:CartItem[]) {
  const [attempt,retry]=useState(0);
  const [busy,setBusy]=useState(false);
  const pending=items.some(item=>isSaved(item.product));
  useEffect(()=>{
    if(!pending)return;
    let active=true;
    setBusy(true);
    fetchPublicCatalog().then(rows=>{
      const state=useCart.getState();
      if(!active || state.items!==items || state.activeBundleId)return;
      const confirmed=reconcileRetailCart(items,rows);
      if(confirmed)useCart.setState({items:confirmed});
    }).catch(()=>{/* Preserve the customer's draft on network failure. */})
      .finally(()=>{if(active)setBusy(false)});
    return ()=>{active=false};
  },[items,pending,attempt]);
  return {pending,busy,recheck:()=>retry(n=>n+1)};
}
