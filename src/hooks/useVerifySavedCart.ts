import {useEffect, useState} from 'react';
import {useCart} from '@/hooks/useCart';
import {supabase} from '@/integrations/supabase/client';
import {cleanCatalogName} from '@/lib/catalogProducts';
import {isSaved} from '@/lib/savedRetail';
import type {CartItem, Product} from '@/types/store';

// Revalidate only the cart. Never download descriptions or the entire shop on retry.
export async function fetchCartProducts(items: CartItem[]): Promise<Product[]> {
  const requested = new Map(items.map(({product}) => [product.slug,product]));
  const slugs = [...requested.keys()];
  if (!slugs.length || slugs.some(s => !/^[A-Za-z0-9_-]{1,150}$/.test(s))) return [];
  const visibility = await supabase.from('site_info').select('value')
    .eq('section','products').eq('key','hidden_ids').single();
  if (visibility.error || !visibility.data?.value) return [];
  let ids: unknown;
  try { ids = JSON.parse(visibility.data.value); } catch { return []; }
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string')) return [];
  const hidden = new Set(ids.map(id => id.trim()));
  const fresh: Product[] = [];
  const seen = new Set<string>();
  for (let offset = 0; offset < slugs.length; offset += 20) {
    const batch = slugs.slice(offset,offset + 20);
    const {data,error} = await supabase.from('products')
      .select('id,slug,name,stock,price,is_published,parent_id')
      .in('slug',batch).eq('is_published',true).is('parent_id',null);
    if (error || !data || data.length !== batch.length) return [];
    for (const row of data) {
      const original = requested.get(row.slug);
      if (!original || !row.id || hidden.has(row.id) || seen.has(row.slug) ||
          row.is_published !== true || row.parent_id !== null || row.price == null ||
          !Number.isFinite(Number(row.price)) || !Number.isSafeInteger(row.stock)) return [];
      const name = cleanCatalogName(row.name);
      if (!name) return [];
      seen.add(row.slug);
      fresh.push({...original, ...row, name, price:Number(row.price), stock:Number(row.stock)});
    }
  }
  return fresh;
}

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
    fetchCartProducts(items).then(rows=>{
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
