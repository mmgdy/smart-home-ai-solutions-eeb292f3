"""One-time private migration. Never emit source data, identifiers, URLs or exceptions."""
import sys,os,json,sqlite3
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from deploy import Cloud,Stop,check,call,compact

def sql(query):
    token=os.environ['SUPABASE_ACCESS_TOKEN']
    check(token,'Read-only source access unavailable')
    code,data=call('api.supabase.com','POST','/v1/projects/djsibxhkfvwtjzvnjmhp/database/query/read-only',
        {'Authorization':'Bearer '+token,'Content-Type':'application/json'},compact({'query':query}).encode())
    check(code in (200,201),'Source read failed HTTP '+str(code))
    return json.loads(data)

def counts():
    return sql("""select (select count(*) from public.orders) as orders,
    (select count(*) from public.order_items) as lines""")[0]

def project(order):
    keys='id email total status created_at delivery_status delivery_status_updated_at sideup_shipment_id sideup_shipment_code sideup_tracking_code sideup_synced_at'.split()
    result={k:order.get(k) for k in keys}
    sa=order.get('shipping_address') or {}
    if isinstance(sa,str):
        try:sa=json.loads(sa)
        except ValueError:sa={'address':sa}
    check(isinstance(sa,dict),'Unsupported source address format')
    fields='address city country governorate postalCode firstName lastName customerName phone notes orderNumber paymentMethod paymentStatus isManual isPaid source instapayReference cardFee couponDiscount pointsDiscount discount shippingFee shippingCost'.split()
    addr={k:sa[k] for k in fields if k in sa and isinstance(sa[k],(int,float,str,bool))}
    for parent,fields in [('installation',['requested','fee','bundleId','freeWithBundle','deviceCount']),('xpay',['paymentStatus'])]:
        nested=sa.get(parent)
        if isinstance(nested,dict):addr[parent]={k:nested[k] for k in fields if k in nested and isinstance(nested[k],(int,float,str,bool))}
    result.update(shipping_address=addr,order_items=order['items'] or [],historical=True)
    return result

def history():
    before=counts()
    check(0<before['orders']<=5000,'Historical record count outside bounded import')
    rows={}
    for start in range(0,before['orders'],25):
        data=sql("""select o.id,o.email,o.total,o.status,o.created_at,
          to_jsonb(o)->'delivery_status' delivery_status,to_jsonb(o)->'delivery_status_updated_at' delivery_status_updated_at,
          to_jsonb(o)->'sideup_shipment_id' sideup_shipment_id,to_jsonb(o)->'sideup_shipment_code' sideup_shipment_code,
          to_jsonb(o)->'sideup_tracking_code' sideup_tracking_code,to_jsonb(o)->'sideup_synced_at' sideup_synced_at,
          case when jsonb_typeof(to_jsonb(o.shipping_address))='object' then to_jsonb(o.shipping_address)-'paymentToken'-'instapayReceiptUrl' else to_jsonb(o.shipping_address) end as shipping_address,
          (select json_agg(json_build_object('id',i.id,'product_id',i.product_id,'product_name',i.product_name,
            'price',i.price,'quantity',i.quantity) order by i.id) from public.order_items i where i.order_id=o.id) as items
          from public.orders o order by o.id limit 25 offset """+str(start))
        for order in data:
            row=project(order)
            rows[row['id']]=row
    check(before==counts() and len(rows)==before['orders'] and sum(len(o['order_items']) for o in rows.values())==before['lines'],
          'Order or item parity failed. Original source retained.')
    return rows

def bundles(cf):
    raw=sql("select value from public.site_info where section='bundles' and key='list'")
    check(len(raw)==1,'Saved bundle list unavailable')
    definitions=json.loads(raw[0]['value'])
    check(isinstance(definitions,list) and 0<len(definitions)<100,'Invalid bundle list')
    catalog=[]
    for offset in range(0,3600,400):
        page=cf.query('SELECT slug,product,minor,quantity,label FROM commerce_stock ORDER BY slug LIMIT 400 OFFSET '+str(offset))
        catalog.extend(page)
        if len(page)<400:break
    ids={r['product']:r for r in catalog}
    slugs={r['slug']:r for r in catalog}
    matched=available=unlinked=0
    for b in definitions:
        items=b.get('items') or []
        full=bool(items)
        need={}
        for item in items:
            product=ids.get(item.get('productId')) or slugs.get(item.get('slug'))
            if not product:
                full=False
                if not item.get('productId') and not item.get('slug'):unlinked+=1
                continue
            k=product['slug']
            need[k]=need.get(k,0)+int(item['qty'])
        if full:
            matched+=1
            if all(slugs[k]['quantity']>=q>0 for k,q in need.items()):available+=1
    print('Archive bundle checks. Saved',len(definitions),'mapped',matched,'available',available,'unlinked components',unlinked)
    return {'bundles':definitions}

def copy(q,table,records):
    check(table in ('order_archive','bundle_archive'),'Unexpected archive')
    q('CREATE TABLE IF NOT EXISTS '+table+'(id TEXT PRIMARY KEY,body TEXT NOT NULL)')
    pairs=sorted((k,compact(v)) for k,v in records.items())
    for i in range(0,len(pairs),20):
        data=pairs[i:i+20]
        q('INSERT OR IGNORE INTO '+table+' (id,body) SELECT json_extract(value,\'$[0]\'),json_extract(value,\'$[1]\') FROM json_each(?)',[compact(data)])
        saved=q('SELECT id,body FROM '+table+' ORDER BY id LIMIT 20 OFFSET '+str(i))
        check([(r['id'],r['body']) for r in saved]==data,'Archive readback failed. No existing records overwritten.')
    check(q('SELECT count(*) n FROM '+table)[0]['n']==len(pairs),'Archive count mismatch')

def dryrun(table,records):
    with sqlite3.connect(':memory:') as db:
        db.row_factory=sqlite3.Row
        def run(s,p=()):return list(db.execute(s,p))
        for _ in range(2):copy(run,table,records)

def main():
    cf=Cloud()
    check(cf.inspect() and cf.db,'Expected catalogue missing')
    failed=False
    for table,reader in [('order_archive',history),('bundle_archive',lambda:bundles(cf))]:
        try:
            records=reader()
            dryrun(table,records)
            print('Archive',table,'dry run passed')
            copy(cf.query,table,records)
            print('Archive',table,'full readback verified')
        except Stop as exc:
            failed=True
            print('::error::'+table+' '+str(exc))
        except Exception as exc:
            failed=True
            print('::error::'+table+' migration incomplete ('+type(exc).__name__+'). Details suppressed.')
    if failed:sys.exit(1)

if __name__=='__main__':
    try:main()
    except Exception as exc:
        sys.exit('Archive job stopped ('+type(exc).__name__+'). No private details logged.')
