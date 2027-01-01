import {useEffect,useState} from 'react';
import {Search,Download,RefreshCw} from 'lucide-react';
import {adminProducts} from '@/lib/commerceRecovery';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {useToast} from '@/hooks/use-toast';

type RecordRow={name:string;id:string;slug:string;stock:number;price:number};
export function CommerceCatalog({auth}:{auth:string}){
  const [rows,setRows]=useState<RecordRow[]>([]);
  const [q,setQ]=useState('');
  const [count,setCount]=useState(50);
  const [busy,setBusy]=useState(true);
  const {toast}=useToast();
  const load=async()=>{
    setBusy(true);
    try {setRows(await adminProducts(auth));}
    catch {toast({title:'Could not load checkout inventory',variant:'destructive'});}
    finally {setBusy(false);}
  };
  useEffect(()=>{void load()},[auth]);
  const matching=rows.filter(p=>(p.name+' '+p.slug).toLowerCase().includes(q.trim().toLowerCase()));
  const download=()=>{
    const values=[['Name','Slug','EGP','Stock'],...matching.map(r=>[r.name,r.slug,r.price,r.stock])];
    const csv=values.map(row=>row.map(v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    link.download='checkout-inventory.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">Checkout inventory ({matching.length})</h2>
      <Button variant="outline" disabled={busy} onClick={load}><RefreshCw className="w-4 h-4 mr-2"/>Refresh</Button>
      <Button variant="outline" disabled={busy||!matching.length} onClick={download}><Download className="w-4 h-4 mr-2"/>Export CSV</Button>
    </div>
    <div className="relative flex-1 max-w-md">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
      <Input className="pl-9" value={q} onChange={e=>{setQ(e.target.value);setCount(50)}} placeholder="Search by name or slug…"/>
    </div>
    <div className="space-y-2">{matching.slice(0,count).map(p=><div key={p.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
      <div className="flex-1 min-w-0"><a href={'/products/'+encodeURIComponent(p.slug)} target="_blank" rel="noreferrer" className="text-sm font-medium hover:text-primary">{p.name}</a>
      <p className="text-xs text-muted-foreground pt-0.5">{p.price} EGP · Stock {p.stock}</p></div>
    </div>)}</div>
    {matching.length>count&&<Button variant="outline" onClick={()=>setCount(count+50)}>Show more</Button>}
  </div>;
}
