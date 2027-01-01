import {bundleList} from '@/lib/commerceRecovery';
import {retailIndex} from '@/lib/savedRetail';
import {normalizeBundles,syncBundlesWithCatalog,type AdminBundle} from '@/lib/bundles';

export async function commerceBundles(){
  if(!['azkasmart.com','www.azkasmart.com'].includes(location.hostname))return null;
  const {bundles}=await bundleList();
  const definitions=bundles as (AdminBundle & {available:boolean})[];
  if(!definitions?.length)return null;
  const {products}=await retailIndex();
  // The public response confirms the requested quantities only. No private stock counts.
  const confirmed=new Map<string,number>();
  for(const bundle of definitions.filter(b=>b.available))for(const item of bundle.items??[]){
    if(item.slug)confirmed.set(item.slug,Math.max(confirmed.get(item.slug)??0,item.qty));
  }
  const eligible=products.filter(p=>confirmed.has(p.slug)).map(p=>({...p,stock:confirmed.get(p.slug)!}));
  const normalized=normalizeBundles(definitions);
  const synced=syncBundlesWithCatalog(normalized,eligible);
  const checked=synced.map((b,i)=>{
    const source=definitions[i];
    const exact=source.items?.every(item=>eligible.some(p=>p.slug===item.slug && p.id===item.productId));
    return {...b,liveTotalVerified:Boolean(source.available && exact && b.liveTotalVerified && b.priceEgp===source.priceEgp)};
  });
  return {products:eligible,bundles:checked};
}
