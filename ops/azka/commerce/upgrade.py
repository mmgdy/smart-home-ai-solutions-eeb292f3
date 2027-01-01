"""Update code only. Keep all bindings and existing inventory reservations."""
from pathlib import Path
import sys,time,json,os
sys.path.insert(0,str(Path(__file__).resolve().parent))
from release import Cloud,NAME,TAG,HOST,call,check,Stop,upload,schema,admin_credentials
from archive import sql

def diagnose(cf):
    definitions=json.loads(cf.query("SELECT body FROM bundle_archive WHERE id='bundles'")[0]['body'])
    source=sql("""select json_agg(json_build_array(id,slug,is_published,parent_id is null,stock>0,price::text)) items
        from public.products""")[0]['items']
    lookup={str(r[k]):r for r in source for k in (0,1) if r[k]}
    rows=cf.query("SELECT product,slug FROM commerce_stock")
    present={r[k] for r in rows for k in ('product','slug')}
    for b in definitions:
        for item in b.get('items',[]):
            uid,slug=item.get('productId'),item.get('slug')
            if uid in present or slug in present:continue
            p=lookup.get(uid) or lookup.get(slug)
            issue=('source missing' if not p else 'unpublished' if not p[2] else 'variant' if not p[3] else
                   'not in stock' if not p[4] else 'outside verified checkout set')
            print('Upgrade component check',issue)

def read(path,headers=None):
    status,raw=call(HOST,'GET',path,headers)
    check(status==200,'Commerce verification HTTP '+str(status))
    return json.loads(raw)

def main():
    cf=Cloud()
    check(cf.inspect() and cf.db,'Catalogue not found')
    check(any(r['id']==NAME and TAG in (r.get('tags') or []) for r in cf.api('GET','/workers/scripts')),'Worker ownership')
    check(cf.query('SELECT 1 FROM order_archive LIMIT 1') and cf.query('SELECT 1 FROM bundle_archive LIMIT 1'),'Complete archives required')
    health=read('/health')
    check(health.get('backend')=='azka-d1-v1' and all(health.get(k) for k in ['admin','active','instapay','xpay']),'Expected healthy commerce Worker')
    email,key=admin_credentials(os.environ)
    auth={'Authorization':'Bearer '+email+'|'+key}
    check(read('/admin/check',auth)=={'success':True},'Recovery login unavailable')
    diagnose(cf)
    schema(cf)
    upload(cf,None)
    for t in (3,6,12,20,25):
        time.sleep(t)
        try:
            if read('/admin/ready',auth)=={'version':2,'history':True,'bundles':True} and read('/health')==health:
                inventory=[]
                for offset in range(0,4000,400):
                    rows=read('/admin/inventory?offset='+str(offset),auth)['data']
                    inventory.extend(rows)
                    if len(rows)<400:break
                check(len(inventory)==len({r['id'] for r in inventory})==3521 and sum(r['hidden'] for r in inventory)==532,
                      'Private inventory parity failed')
                print('Verified private inventory and visibility parity across 3521 records.')
                print('Verified authenticated history and bundle availability. Payment and admin settings retained.')
                data=read('/bundles')['bundles']
                print('Verified public bundles',len(data),'available',sum(bool(b['available']) for b in data))
                for b in data:
                    name=b.get('nameEn','').lower()
                    label=next((k for k in ('studio','2bed','3bed','villa-security','energy','villa-full','airbnb') if k==b['id'] or k in name),'other')
                    print('Verified bundle',label,int(b['priceEgp']) if b['available'] else 'unavailable')
                return
        except (Stop,OSError):pass
    raise Stop('Post-deploy health incomplete. Inspect the previous Worker version.')

if __name__=='__main__':
    try:main()
    except Stop as e:sys.exit('Upgrade stopped. '+str(e))
    except Exception as e:sys.exit('Upgrade stopped. '+type(e).__name__+'. All details suppressed.')
