"""Operator-only cutover. Do not log provider replies, credential values or rows."""
from pathlib import Path
import os,sys,secrets,re,json,time,sqlite3
from decimal import Decimal
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from deploy import Cloud,Stop,check,call,compact,sha,DOMAIN,private_data,verify
NAME='azka-commerce-31dec26'
TAG='azka-commerce-v1'
HOST=NAME+'.'+DOMAIN+'.workers.dev'
PAYMENT=('xpay_enabled','xpay_mode','xpay_publishable_key','xpay_publishable_key_live',
         'xpay_card_fee_percent','xpay_card_fee_fixed','instapay_enabled','instapay_address','instapay_phone','instapay_name')

def source():
    token=os.getenv('SUPABASE_ACCESS_TOKEN','')
    check(token,'Missing existing management read access')
    # Export once through the official read-only SQL API. No customer, password or provider secret tables.
    query="""select
      (select json_agg(json_build_array(id,slug,price::text,stock)) from public.products
       where is_published is true and parent_id is null and stock>0 and price>0) as items,
      (select value from public.site_info where section='products' and key='hidden_ids') as hidden,
      (select json_object_agg(key,value) from public.site_info where section='payment' and key in ("""+','.join("'"+k+"'" for k in PAYMENT)+""")) as settings"""
    code,data=call('api.supabase.com','POST','/v1/projects/djsibxhkfvwtjzvnjmhp/database/query/read-only',
        {'Content-Type':'application/json','Authorization':'Bearer '+token},compact({'query':query}).encode())
    check(code in (200,201),'Read-only source export failed, HTTP '+str(code)+'. Checkout remains unchanged.')
    return json.loads(data)[0]

def reconcile(snapshot,package):
    records,denied,_=package
    hidden=json.loads(snapshot['hidden'])
    check(isinstance(hidden,list) and all(isinstance(x,str) for x in hidden),'Visibility is unverified')
    excluded=set(denied)|{x.strip() for x in hidden}
    allowed={r[0]:r for r in records if r[7]==1 and r[8]==0 and r[0] not in excluded}
    result=[]
    for uid,slug,price,stock in snapshot['items']:
        if uid not in allowed:continue
        row=allowed[uid]
        minor=Decimal(price)*100
        if (row[1]!=slug or not slug or slug==uid or len(slug)>180 or minor!=Decimal(row[4])*100 or
            minor!=int(minor) or minor<=0 or type(stock)!=int or stock<=0):continue
        result.append([slug,uid,row[2],int(minor),stock])
    check(result and len(set(r[0] for r in result))==len(result),'No unambiguous inventory match')
    p={k:str(snapshot['settings'].get(k) or '').strip() for k in PAYMENT}
    p['xpay_publishable_key']=p['xpay_publishable_key_live'] or p['xpay_publishable_key']
    del p['xpay_publishable_key_live']
    check(not p['xpay_publishable_key'] or p['xpay_publishable_key'].startswith('pk_'),'Invalid public key type')
    for k in ['xpay_card_fee_percent','xpay_card_fee_fixed']:
        check(0<=Decimal(p[k] or '0')<=10000,'Invalid fee configuration')
    return sorted(result),p

def schema(cf):
    buf=''
    for line in (HERE/'schema.sql').read_text().splitlines(True):
        buf+=line
        if sqlite3.complete_statement(buf):
            cf.query(buf)
            buf=''
    check(not buf.strip(),'Incomplete schema')
    if not cf.query("SELECT name FROM pragma_table_info('commerce_orders') WHERE name='receipt'"):
        cf.query("ALTER TABLE commerce_orders ADD COLUMN receipt TEXT")

def seed(cf,rows):
    # Once any order exists, never replace reservations with the source snapshot.
    check(not cf.query('SELECT 1 FROM commerce_orders LIMIT 1'),'Orders already exist. Do not reseed. Pause or resume the existing deployment.')
    for i in range(0,len(rows),60):
        cf.query("""INSERT OR IGNORE INTO commerce_stock SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),
          json_extract(value,'$[2]'),json_extract(value,'$[3]'),json_extract(value,'$[4]') FROM json_each(?)""",[compact(rows[i:i+60])])
    loaded=[]
    for i in range(0,len(rows)+200,200):
        loaded.extend([[r[k] for k in ('slug','product','label','minor','quantity')]
                       for r in cf.query('SELECT * FROM commerce_stock ORDER BY slug LIMIT 200 OFFSET '+str(i))])
    check(rows==loaded,'Inventory changed since staging. Cutover stopped for reconciliation.')

def upload(cf,bindings):
    meta={'main_module':'worker.mjs','compatibility_date':'2025-09-01','tags':[TAG],
          'bindings':[{'name':'DB','type':'d1','id':cf.db}]+[{'name':k,'type':'secret_text','text':v} for k,v in (bindings or {}).items() if v]}
    if bindings is None:meta['keep_bindings']=['secret_text']
    boundary=secrets.token_hex(20)
    def part(header,content):
        return ('--'+boundary+'\r\nContent-Disposition: form-data; '+header+'\r\n\r\n').encode()+content+b'\r\n'
    payload=part('name="metadata"\r\nContent-Type: application/json',compact(meta).encode())
    for name in ('worker.mjs','xpay.mjs','manage.mjs'):
        payload+=part('name="'+name+'"; filename="'+name+'"\r\nContent-Type: application/javascript+module',(HERE/name).read_bytes())
    payload+=('--'+boundary+'--\r\n').encode()
    cf.api('PUT','/workers/scripts/'+NAME,payload,'multipart/form-data; boundary='+boundary)
    if bindings is not None:cf.api('POST','/workers/scripts/'+NAME+'/subdomain',{'enabled':True,'previews_enabled':False})

def admin_credentials(env):
    """Use fixed errors only. Never include inputs, lengths, hashes or fragments."""
    email=env.get('AZKA_ADMIN_EMAIL','').strip().lower()
    key=env.get('AZKA_ADMIN_KEY','').strip()
    errors=[]
    if not email:
        errors.append('AZKA_ADMIN_EMAIL is missing or blank in azka-recovery.')
    elif not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',email):
        errors.append('AZKA_ADMIN_EMAIL must be one plain email address with a dotted domain and no spaces.')
    if not key:
        errors.append('AZKA_ADMIN_KEY is missing or blank in azka-recovery.')
    elif not key.startswith('azka_'):
        errors.append('AZKA_ADMIN_KEY must start with lowercase azka_ and have no leading quotes or labels.')
    elif not re.fullmatch(r'[a-zA-Z0-9_-]*',key[5:]):
        errors.append('AZKA_ADMIN_KEY contains unsupported characters. Use ASCII letters, digits, underscore or hyphen only.')
    elif not 48<=len(key[5:])<=120:
        errors.append('AZKA_ADMIN_KEY requires 48 to 120 characters after azka_.')
    elif len(set(key))<15:
        errors.append('AZKA_ADMIN_KEY needs at least 15 distinct characters across the entire key. Generate a fresh random key.')
    if errors:
        raise Stop(' '.join(errors))
    return email,key

def main():
    mode=os.getenv('AZKA_MODE')
    check(mode in ('stage-commerce','activate-commerce','pause-commerce','resume-commerce'),'Invalid operation')
    if mode in ('stage-commerce','activate-commerce'):
        email,key=admin_credentials(os.environ)
    cf=Cloud()
    check(cf.inspect() and cf.db,'The verified catalogue must be installed first')
    scripts=[s for s in cf.api('GET','/workers/scripts') if s['id']==NAME]
    check(not scripts or TAG in (scripts[0].get('tags') or []),'Worker ownership mismatch')
    active=mode in ('activate-commerce','resume-commerce')
    if mode in ('pause-commerce','resume-commerce'):
        check(scripts,'No existing commerce Worker')
        cf.api('PUT','/workers/scripts/'+NAME+'/secrets',{'name':'ACTIVE','type':'secret_text','text':'yes' if active else 'no'})
    else:
        if scripts:
            code,data=call(HOST,'GET','/health')
            check(code==200 and json.loads(data).get('active') is False,'Pause before changing a running Worker')
        verify()
        package=private_data()
        rows,payment=reconcile(source(),package)
        card=os.getenv('XPAY_SECRET_KEY_LIVE','').strip()
        hook=os.getenv('XPAY_WEBHOOK_SECRET_LIVE','').strip()
        if active:
            check(scripts,'Stage the Worker and verify admin access first')
            check(payment['instapay_enabled']=='true' and re.fullmatch(r'[^\s@]+@instapay',payment['instapay_address'],re.I),'Verify enabled InstaPay destination')
            check(payment['xpay_enabled']=='true' and payment['xpay_mode']=='live' and payment['xpay_publishable_key'].startswith('pk_live_')
                  and card.startswith('sk_live_') and hook.startswith('whsec_'),'Check existing XPay live configuration and signing credentials')
        schema(cf)
        seed(cf,rows)
        upload(cf,{'ACTIVE':'yes' if active else 'no','ARMED':'yes' if active else 'no','SALT':secrets.token_hex(32),
                   'ADMIN_HASH':sha((email+'|'+key).encode()),'CARD':card if active else '', 'HOOK':hook if active else '',
                   'PUBLIC_PAYMENT':compact(payment)})
    for delay in (2,5,10,15,20):
        time.sleep(delay)
        try:
            code,raw=call(HOST,'GET','/health')
            status=json.loads(raw)
            if code==200 and status.get('active')==active and status.get('admin') and (not active or (status.get('xpay') and status.get('instapay'))):
                print('Commerce health verified. Order acceptance '+('enabled.' if active else 'disabled.'))
                return
        except (OSError,ValueError):pass
    raise Stop('Health unconfirmed. Check the Worker and pause if needed.')
if __name__=='__main__':
    try:main()
    except Stop as exc:
        print('::error::'+str(exc));sys.exit(1)
    except Exception as exc:
        print('::error::Commerce check stopped ('+type(exc).__name__+'). Private details suppressed.');sys.exit(1)
