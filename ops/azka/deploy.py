"""Manual, single-account catalogue migration. Never log API responses or data."""
from pathlib import Path
from http.client import HTTPSConnection
import base64, gzip, hashlib, json, os, re, secrets, sys, time, uuid

ROOT=Path(__file__).resolve().parents[2]
NAME='azka-catalogue-31dec26'
DOMAIN='azka-worker-cli'
TAG='azka-recovery-20261230-v1'
URL=NAME+'.'+DOMAIN+'.workers.dev'
DIGEST='1df1f5f178c011f7b8232b8afc08ac2b42e5894cc822941bb388c99b6d8b731f'
MEDIA='66537d2b9cd33763de8e3cadf29fc226ebfc57d32f00b3782c85710f430fa525'
PACKAGE='b57b79d8c0e1618b29be83523abad9715a8ceab63918c914a442d6634af129c9'
COLUMNS='id,route,name,category,price_egp,original_egp,stock,published,hidden,brand,protocol,media_key'
def sha(data):return hashlib.sha256(data).hexdigest()
def compact(data):return json.dumps(data,ensure_ascii=False,separators=(',',':'))
class Stop(Exception):pass
def check(value,message):
    if not value:raise Stop(message)
def private_data():
    chunks=[os.getenv('AZKA_DATA_'+str(i),'').strip() for i in range(1,4)]
    check(all(chunks),'Missing one or more AZKA_DATA environment secrets')
    try: blob=base64.b64decode(''.join(chunks),validate=True)
    except ValueError:raise Stop('Invalid package. Copy all three parts again.') from None
    check(sha(blob)==PACKAGE,'Private package mismatch. Check all three parts and their order.')
    raw=gzip.decompress(blob)
    ids=[str(uuid.UUID(bytes=raw[n:n+16])) for n in range(0,3621*16,16)]
    public,hidden=json.loads(raw[3621*16:])
    catalog=(ROOT/'src/data/backup-catalogue.json').read_bytes()
    media=(ROOT/'src/data/retail-media.json').read_bytes()
    check(sha(catalog)==DIGEST and sha(media)==MEDIA,'Storefront files changed. Refresh the migration package before running.')
    rows=json.loads(catalog);meta=json.loads(media)
    check(len(rows)==len(public)==2989 and len(hidden)==532 and len(set(ids))==3621,'Invalid record counts')
    records=[]
    for i,((route,name,category,price),(old,qty)) in enumerate(zip(rows,public)):
        brand,protocol,photo,_=meta[route]
        key=photo.split('workers.dev/')[1] if 'workers.dev/' in photo else None
        if route.startswith('item-'):
            check(route=='item-'+sha(('catalogue:'+ids[i]).encode())[:20],'Unrecognised route')
            route=ids[i]
        records.append([ids[i],route,name,category,price,old,qty,1,0,brand,protocol,key])
    for i,(route,name,category,price,old,qty,brand,protocol,key) in enumerate(hidden,2989):
        records.append([ids[i],route or ids[i],name,category,price,old,qty,0,1,brand,protocol,key])
    return records,ids[2989:],catalog.decode()

def call(host,verb,path,headers=None,body=None):
    conn=HTTPSConnection(host,timeout=40)
    try:
        conn.request(verb,path,body=body,headers=headers or {})
        res=conn.getresponse()
        return res.status,res.read(4000000)
    finally:conn.close()

class Cloud:
    def __init__(self):
        self.token=os.getenv('AZKA_CF_TOKEN','').strip()
        self.account=os.getenv('AZKA_CF_ACCOUNT_ID','').strip()
        check(self.token and re.fullmatch('[a-fA-F0-9]{32}',self.account),'Check AZKA_CF_TOKEN and AZKA_CF_ACCOUNT_ID in the protected environment')
    def api(self,method,path,data=None,mime='application/json'):
        headers={'Authorization':'Bearer '+self.token,'Content-Type':mime}
        body=data if isinstance(data,bytes) else compact(data).encode() if data is not None else None
        status,raw=call('api.cloudflare.com',method,'/client/v4/accounts/'+self.account+path,headers,body)
        check(200<=status<300,'Cloudflare HTTP '+str(status)+' during '+method+' '+path.split('?')[0].split('/')[1]+' operation. Check permissions, free capacity and account.')
        response=json.loads(raw)
        check(response.get('success') is True,'Cloudflare declined the operation')
        return response['result']
    def query(self,sql,params=None):
        response=self.api('POST','/d1/database/'+self.db+'/query',{'sql':sql,'params':params or []})
        check(len(response)==1 and response[0].get('success') is True,'D1 operation rejected')
        return response[0].get('results',[])
    def inspect(self):
        check(self.api('GET','/workers/subdomain').get('subdomain')==DOMAIN,'The account does not own the expected workers.dev subdomain')
        scripts=self.api('GET','/workers/scripts')
        check(any(s.get('id')=='azka-media' for s in scripts),'Expected existing media Worker not found')
        mine=[s for s in scripts if s.get('id')==NAME]
        check(not mine or TAG in (mine[0].get('tags') or []),'Refusing to replace an unrelated Worker')
        dbs=self.api('GET','/d1/database?per_page=100')
        check(len(dbs)<100,'Refusing an incomplete account listing')
        found=[d for d in dbs if d.get('name')==NAME]
        check(len(found)<=1 and (found or len(dbs)<10),'No available free database slot or ambiguous name')
        self.db=found[0]['uuid'] if found else None
        if self.db:
            result=self.query("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf%' ESCAPE '\\'")
            names={r['name'] for r in result}
            check('azka_owner' in names and names<={'azka_owner','inventory','excluded','storefront','commerce_stock','commerce_orders','order_archive','bundle_archive','admin_versions'},'Refusing an unrecognised D1 database')
            check(self.query('SELECT tag FROM azka_owner')==[{'tag':TAG}],'D1 ownership check failed')
        return bool(mine)
    def create(self):
        if self.db:return
        out=self.api('POST','/d1/database',{'name':NAME})
        self.db=str(uuid.UUID(out['uuid']))
        self.query("CREATE TABLE azka_owner AS SELECT '"+TAG+"' AS tag")
    def route(self,enabled):
        self.api('POST','/workers/scripts/'+NAME+'/subdomain',{'enabled':enabled,'previews_enabled':False})
    def upload(self):
        meta={'main_module':'catalogue.mjs','compatibility_date':'2025-09-01','tags':[TAG],
              'bindings':[{'type':'d1','name':'DB','id':self.db}]}
        boundary=secrets.token_hex(20)
        def part(header,content):
            return ('--'+boundary+'\r\nContent-Disposition: form-data; '+header+'\r\n\r\n').encode()+content+b'\r\n'
        payload=part('name="metadata"\r\nContent-Type: application/json',compact(meta).encode())
        payload+=part('name="catalogue.mjs"; filename="catalogue.mjs"\r\nContent-Type: application/javascript+module',Path(__file__).with_name('worker.mjs').read_bytes())
        payload+=('--'+boundary+'--\r\n').encode()
        self.api('PUT','/workers/scripts/'+NAME,payload,'multipart/form-data; boundary='+boundary)

def import_checked(q,package):
    records,denied,public=package
    q('CREATE TABLE IF NOT EXISTS inventory(id TEXT PRIMARY KEY, route TEXT UNIQUE NOT NULL, name TEXT, category TEXT, price_egp TEXT NOT NULL, original_egp TEXT, stock INTEGER NOT NULL, published INTEGER NOT NULL, hidden INTEGER NOT NULL, brand TEXT, protocol TEXT, media_key TEXT)')
    q('CREATE TABLE IF NOT EXISTS excluded(id TEXT PRIMARY KEY)')
    q('CREATE TABLE IF NOT EXISTS storefront(revision TEXT PRIMARY KEY,body TEXT NOT NULL)')
    extract=','.join("json_extract(value,'$["+str(i)+"]')" for i in range(12))
    for i in range(0,len(records),80):
        q('INSERT OR IGNORE INTO inventory('+COLUMNS+') SELECT '+extract+' FROM json_each(?)',[compact(records[i:i+80])])
    q('INSERT OR IGNORE INTO excluded SELECT value FROM json_each(?)',[compact(denied)])
    read=[]
    for i in range(0,3522,200):
        read.extend([[row[k] for k in COLUMNS.split(',')] for row in q('SELECT '+COLUMNS+' FROM inventory ORDER BY id LIMIT 200 OFFSET '+str(i))])
    check(sorted(records)==read,'Private inventory readback mismatch. No publication.')
    check([r['id'] for r in q('SELECT id FROM excluded ORDER BY id')]==sorted(denied),'Exclusion mismatch')
    count=q('SELECT count(*) AS n FROM inventory i WHERE published=1 AND hidden=0 AND NOT EXISTS (SELECT 1 FROM excluded e WHERE e.id=i.id)')[0]['n']
    check(count==2989,'Publication flags disagree')
    # Only the already public, byte-pinned projection is available at the HTTP boundary.
    q('INSERT OR IGNORE INTO storefront(revision,body) VALUES(?,?)',[DIGEST,public])
    check(q('SELECT body FROM storefront WHERE revision=?',[DIGEST])==[{'body':public}],'Storefront checksum mismatch')
    print('D1 verified. 3,521 records, 2,989 published, 532 hidden, 632 exclusions. Full readback matched.')

def verify():
    for delay in (0,3,6,12,20,25):
        time.sleep(delay)
        try:
            status,raw=call(URL,'GET','/v1/catalogue.json')
            if status==200 and sha(raw)==DIGEST:
                print('Public catalogue checksum verified at https://'+URL+'/v1/catalogue.json')
                return
        except OSError:pass
    raise Stop('Worker verification did not pass. Check workers.dev activation and DNS propagation.')

def main():
    mode=os.environ['AZKA_MODE']
    check(mode in ('plan','deploy','disable'),'Unknown mode')
    package=private_data() if mode!='disable' else None
    cf=Cloud()
    existing=cf.inspect()
    if mode=='plan':
        print('Account, existing media Worker, D1 listing and private package checked. No writes.')
        return
    if mode=='disable':
        check(existing,'No matching Worker')
        cf.route(False)
        print('Recovery workers.dev endpoint disabled. D1 data retained.')
        return
    cf.create()
    import_checked(cf.query,package)
    cf.upload()
    cf.route(True)
    try:verify()
    except Stop:
        if not existing:cf.route(False)
        raise

if __name__=='__main__':
    try:main()
    except Stop as e:
        print('::error::'+str(e))
        sys.exit(1)
    except Exception as e:
        print('::error::Stopped safely ('+type(e).__name__+'). Raw responses and private inputs suppressed.')
        sys.exit(1)
