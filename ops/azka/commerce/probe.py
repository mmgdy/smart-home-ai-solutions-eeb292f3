"""Trusted-main availability check, boolean SQL results only."""
import os,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from deploy import call,compact
def probe():
    token=os.environ.get('SUPABASE_ACCESS_TOKEN')
    if not token:return
    sql="""select
      exists(select 1 from public.products where parent_id is null and is_published is true
           and stock>0 and price=1150 and slug='sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m') as sample,
      exists(select 1 from public.site_info where section='products' and key='hidden_ids' and value is not null) as visibility,
      exists(select 1 from public.site_info where section='payment' and key='instapay_address' and trim(value) ilike '%@instapay') as destination,
      exists(select 1 from public.site_info where section='payment' and key='instapay_enabled' and value='true') as transfer_enabled,
      exists(select 1 from public.site_info where section='payment' and key='xpay_enabled' and value='true') as card_enabled,
      exists(select 1 from public.site_info where section='payment' and key='xpay_mode' and value='live') as live_mode,
      exists(select 1 from public.site_info where section='payment' and key in ('xpay_publishable_key_live','xpay_publishable_key')
          and left(trim(value),8)='pk_live_') as live_publishable"""
    code,raw=call('api.supabase.com','POST','/v1/projects/djsibxhkfvwtjzvnjmhp/database/query/read-only',
        {'Content-Type':'application/json','Authorization':'Bearer '+token},compact({'query':sql}).encode())
    print('Source check HTTP',code)
    if code not in (200,201):return
    result=json.loads(raw)[0]
    for key in ('sample','visibility','destination','transfer_enabled','card_enabled','live_mode','live_publishable'):
        print('Source check',key,'matched' if result[key] is True else 'unconfirmed')
try:probe()
except Exception:print('Source check unavailable')
