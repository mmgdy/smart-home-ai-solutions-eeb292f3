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
export async function commerceSettings(items:CartItem[],bundle:string|null) {
  if(!production() || !items.length)return null;
  const state=await request('/health').catch(()=>null);
  if(state?.backend!=='azka-d1-v1'||!state.active)return null;
  const suffix=bundle?'&bundle='+encodeURIComponent(bundle):'';
  const result=await request('/quote?cart='+encodeURIComponent(JSON.stringify(recoveryCart(items)))+suffix);
  if(result?.backend!=='azka-d1-v1'||!result.payment||(bundle&&result.bundleId!==bundle))throw Error('Quote unavailable');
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

// Re-encode locally to remove EXIF, bound D1 storage and keep evidence out of public buckets.
export async function receiptImage(file: File) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>5*1024*1024) throw Error('Choose a JPG, PNG or WebP image under 5 MB.');
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1,1440/Math.max(image.width,image.height));
    canvas.width = Math.max(1,Math.round(image.width*scale));
    canvas.height = Math.max(1,Math.round(image.height*scale));
    const ctx = canvas.getContext('2d');
    if(!ctx)throw Error('Unable to read the receipt.');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    for (const quality of [0.82,0.68,0.5]) {
      const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];
      if (data?.startsWith('/9j/') && data.length<=320000) return data;
    }
    throw Error('Choose a smaller image or use your transfer reference.');
  } finally { image.close(); }
}
export async function downloadReceipt(auth:string,id:string) {
  const {image}=await request('/admin/receipt?id='+encodeURIComponent(id),{headers:{Authorization:'Bearer '+auth}});
  const link=document.createElement('a');
  link.href='data:image/jpeg;base64,'+image;
  link.download='receipt-'+id+'.jpg';
  link.click();
}

export const adminRead=(auth:string,path:string)=>request('/admin/'+path,{headers:{Authorization:'Bearer '+auth}});
export function adminEdit(auth:string,action:string,order:{id:string;rev?:number}|undefined,input?:unknown) {
  return request('/admin/edit',{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},
    body:JSON.stringify({action,id:order?.id,rev:order?.rev??0,input})});
}
export async function adminProducts(auth:string,all=false) {
  const products=[];
  for(;;){
    const page=await adminRead(auth,(all?'inventory':'catalog')+'?offset='+products.length);
    products.push(...page.data);
    if(page.data.length<400)return products;
  }
}
export const bundleList=()=>request('/bundles');
export const commerceHealth=()=>request('/health');
