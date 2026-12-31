import type { CartItem } from '@/types/store';

const host='https://azka-commerce-31dec26.azka-worker-cli.workers.dev';
const production=()=>['www.azkasmart.com','azkasmart.com'].includes(window.location.hostname);
async function request(path:string,init:RequestInit={}) {
  if (!production()) throw Error('Recovery is restricted to the storefront');
  const res=await fetch(host+path,{...init,redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',
    cache:'no-store',signal:AbortSignal.timeout(path==='/order'?20000:6000)});
  if(!res.ok)throw Error('Unable to verify this request. Please check availability before retrying.');
  return res.json();
}
export const recoveryCart=(items:CartItem[])=>items.map(({product,quantity})=>({
  slug:product.slug,quantity,minor:Math.round(Number(product.price)*100)
}));
export async function commerceSettings(items:CartItem[],bundle:boolean) {
  if(!production() || !items.length)return null;
  const state=await request('/health').catch(()=>null);
  if(state?.backend!=='azka-d1-v1'||!state.active)return null;
  if(bundle)throw Error('Bundle contents unavailable');
  const result=await request('/quote?cart='+encodeURIComponent(JSON.stringify(recoveryCart(items))));
  if(result?.backend!=='azka-d1-v1'||!result.payment)throw Error('Quote unavailable');
  const values=new Map<string,string>([['source','commerce']]);
  for(const [key,value] of Object.entries(result.payment)) values.set('payment.'+key,String(value));
  return values;
}
export const commercePost=(path:'/order'|'/status',body:unknown)=>request(path,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
});
export async function orderAttempt(input:unknown) {
  // Keep only an opaque retry identifier and hash, never address or card data.
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(input)));
  const slot='azka-attempt-'+Array.from(new Uint8Array(hash)).join('-');
  const saved=sessionStorage.getItem(slot);
  if(saved)return JSON.parse(saved);
  const attempt={key:crypto.randomUUID(),proof:crypto.randomUUID()};
  sessionStorage.setItem(slot,JSON.stringify(attempt));
  return attempt;
}
export function recoveryAdmin(auth:string,offset?:number) {
  return request(offset===undefined?'/admin/check':'/admin/orders?offset='+offset,{headers:{Authorization:'Bearer '+auth}});
}
