import {useEffect,useState} from 'react';
import {Search,Download,RefreshCw} from 'lucide-react';
import {adminProducts,adminEdit} from '@/lib/commerceRecovery';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {useToast} from '@/hooks/use-toast';

type RecordRow={name:string;id:string;slug:string;stock:number|null;price:number;category:string;brand:string;hidden:number};
export function CommerceCatalog({auth}:{auth:string}){
  const [rows,setRows]=useState<RecordRow[]>([]);
  const [q,setQ]=useState('');
  const [count,setCount]=useState(50);
  const [filter,setFilter]=useState('all');
  const [busy,setBusy]=useState(true);
  const [editing,setEditing]=useState('');
  const [quantity,setQuantity]=useState('');
  const save=async(p:RecordRow)=>{
    if(p.stock===null||!/^\d+$/.test(quantity)||Number(quantity)>1000000)return;
    setBusy(true);
    try {
      await adminEdit(auth,'stock',{id:p.id,rev:p.stock},Number(quantity));
      setRows(rows=>rows.map(item=>item.id===p.id?{...p,stock:Number(quantity)}:item));
      setEditing('');
      toast({title:'Stock updated'});
    }catch{toast({title:'Stock not updated',description:'Refresh and check available inventory.',variant:'destructive'});}
    finally{setBusy(false);}
  };
  const {toast}=useToast();
  const load=async()=>{
    setBusy(true);setEditing('');
    try {setRows(await adminProducts(auth,true));}
    catch {toast({title:'Could not load checkout inventory',variant:'destructive'});}
    finally {setBusy(false);}
  };
  useEffect(()=>{void load()},[auth]);
  const matching=rows.filter(p=>(filter==='all'||(filter==='hidden'&&p.hidden)||(filter==='active'&&p.stock!==null)||(filter==='inactive'&&p.stock===null&&!p.hidden))
    && [p.name,p.brand,p.category,p.slug].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
  const download=()=>{
    const values=[['Name','Slug','EGP','Available stock','Checkout'],...matching.map(r=>[r.name,r.slug,r.price,r.stock??'',r.hidden?'Hidden':r.stock===null?'Unavailable':'Active'])];
    const csv=values.map(row=>row.map(v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    link.download='checkout-inventory.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">Products ({matching.length})</h2>
      <Button variant="outline" disabled={busy} onClick={load}><RefreshCw className="w-4 h-4 mr-2"/>Refresh</Button>
      <Button variant="outline" disabled={busy||!matching.length} onClick={download}><Download className="w-4 h-4 mr-2"/>Export CSV</Button>
    </div>
    <div className="relative flex-1 max-w-md">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
      <Input className="pl-9" value={q} onChange={e=>{setQ(e.target.value);setCount(50)}} placeholder="Search by name, brand, category or slug…"/>
    </div>
    <select className="h-10 px-3 rounded-md border border-input bg-background text-sm" aria-label="Product status" value={filter} onChange={e=>{setFilter(e.target.value);setCount(50)}}>
      <option value="all">All products</option><option value="active">Checkout inventory</option>
      <option value="inactive">Unavailable at checkout</option><option value="hidden">Hidden</option>
    </select>
    <div className="space-y-2">{matching.slice(0,count).map(p=><div key={p.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
      <div className="flex-1 min-w-0"><a href={p.hidden?undefined:'/products/'+encodeURIComponent(p.slug)} target="_blank" rel="noreferrer" className="text-sm font-medium hover:text-primary">{p.name}</a>
      <p className="text-xs text-muted-foreground pt-0.5">{p.brand} · {p.category} · {p.price} EGP · {p.hidden?'Hidden':p.stock===null?'Unavailable at checkout':'Stock '+p.stock}</p></div>
      {p.stock!==null && (editing===p.id?<div className="flex flex-wrap gap-2 items-center">
        <Input className="w-24" type="number" aria-label="Available stock" min={0} value={quantity} onChange={e=>setQuantity(e.target.value)}/>
        <Button size="sm" disabled={busy||!quantity} onClick={()=>save(p)}>Save</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={()=>setEditing('')}>Cancel</Button>
      </div>:<Button size="sm" variant="outline" disabled={busy} onClick={()=>{setEditing(p.id);setQuantity(String(p.stock))}}>Edit stock</Button>)}
    </div>)}</div>
    {matching.length>count&&<Button variant="outline" onClick={()=>setCount(count+50)}>Show more</Button>}
  </div>;
}
