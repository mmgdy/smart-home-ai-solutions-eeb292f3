import {useEffect,useState} from 'react';
import {Download,RefreshCw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {adminProducts,adminRead,commerceHealth,recoveryAdmin} from '@/lib/commerceRecovery';
import {retailIndex} from '@/lib/savedRetail';
import type {AdminOrderRecord} from '@/lib/manualOrders';

type Summary=[string,string][];
async function inspect(auth:string,section:string):Promise<Summary>{
  if(section==='payment'){
    const state=await commerceHealth();
    if(state.backend!=='azka-d1-v1')throw Error();
    return [['Checkout',state.active?'Accepting orders':'Paused'],['XPay',state.xpay?'Live configuration enabled':'Unavailable'],
      ['InstaPay',state.instapay?'Transfer instructions enabled':'Unavailable']];
  }
  const [inventory,{products}]=await Promise.all([adminProducts(auth,true),retailIndex()]);
  const visible=new Map(products.map(p=>[p.slug,p]));
  const eligible=inventory.filter(p=>p.stock!==null);
  const count=(rows:unknown[])=>String(rows.length);
  return [['Inventory records',count(inventory)],['Public catalogue',count(products)],['Hidden records',count(inventory.filter(p=>p.hidden))],
    ['Checkout records',count(eligible)],['Out of stock at checkout',count(eligible.filter(p=>!p.stock))],
    ['Checkout records missing from storefront',count(eligible.filter(p=>!visible.has(p.slug)))],
    ['Price discrepancies',count(eligible.filter(p=>visible.has(p.slug)&&Number(visible.get(p.slug)?.price)!==Number(p.price)))],
    ['Hidden records in storefront',count(inventory.filter(p=>p.hidden&&visible.has(p.slug)))]];
}
export function CommerceReview({auth,section}:{auth:string;section:'payment'|'audit'}){
  const [version,refresh]=useState(0);
  const [rows,setRows]=useState<Summary|null>(null);
  useEffect(()=>{
    let live=true;
    setRows(null);
    inspect(auth,section).then(result=>{if(live)setRows(result)}).catch(()=>{if(live)setRows([])});
    return ()=>{live=false};
  },[auth,section,version]);
  return <div className="bg-card border border-border rounded-xl p-6 space-y-4">
    <div className="flex justify-between items-center gap-2">
      <h2 className="text-xl font-semibold">{section==='payment'?'Payment settings':'Catalogue audit'}</h2>
      <Button variant="outline" disabled={!rows} onClick={()=>refresh(v=>v+1)}><RefreshCw className="w-4 h-4 mr-2"/>Refresh</Button>
    </div>
    {!rows?'Checking…':!rows.length?'Check unavailable. Please refresh.':rows.map(([name,value])=>
      <div key={name} className="flex justify-between gap-3 text-sm border-b py-2"><span>{name}</span><strong>{value}</strong></div>)}
    {section==='payment'&&<p className="text-sm text-muted-foreground">Configuration only. Confirm each InstaPay transfer with your bank before marking an order paid.</p>}
  </div>;
}

// Generated in memory on the administrator's device. No credentials, proof images or raw database tables.
async function snapshot(auth:string,kind:string){
  if(kind==='bundles')return adminRead(auth,'bundles');
  if(kind==='inventory')return adminProducts(auth,true);
  if(kind!=='orders')throw Error();
  const orders:AdminOrderRecord[]=[];
  for(let i=0;i<10000;i+=50){
    const {data}=await recoveryAdmin(auth,i);
    orders.push(...data);
    if(data.length<50){
      if(new Set(orders.map(o=>o.id)).size!==orders.length)throw Error();
      return orders;
    }
  }
  throw Error();
}
export function CommerceExport({auth}:{auth:string}){
  const [busy,setBusy]=useState('');
  const [error,setError]=useState(false);
  const run=async(kind:string)=>{
    if(busy||!window.confirm('Download private '+kind+' records to this device? Keep the file off public drives and repositories.'))return;
    setBusy(kind);setError(false);
    try{
      const records=await snapshot(auth,kind);
      const created=new Date().toISOString();
      const link=document.createElement('a');
      link.download='azka-'+kind+'-'+created.slice(0,10)+'.json';
      link.href=URL.createObjectURL(new Blob([JSON.stringify({created,kind,records})],{type:'application/json'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }catch{setError(true)}finally{setBusy('')}
  };
  return <div className="bg-card border border-border rounded-xl p-6 space-y-4">
    <h2 className="text-xl font-semibold">Export private records</h2>
    <p className="text-sm text-muted-foreground">These JSON files contain current admin records. Orders include customer details and line items. Receipt images, payment credentials and revision history are excluded.</p>
    <div className="flex flex-wrap gap-3">{['orders','inventory','bundles'].map(k=>
      <Button key={k} variant="outline" className="capitalize" disabled={!!busy} onClick={()=>run(k)}><Download className="w-4 h-4 mr-2"/>{busy===k?'Preparing…':k}</Button>)}</div>
    {error&&<p role="alert">Export incomplete. Please try again.</p>}
  </div>;
}
