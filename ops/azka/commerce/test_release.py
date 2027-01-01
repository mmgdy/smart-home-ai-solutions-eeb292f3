import sys,sqlite3
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from release import reconcile,schema,seed,Stop
class Memory:
    def __init__(self):
        self.db=sqlite3.connect(':memory:')
        self.db.row_factory=sqlite3.Row
    def query(self,sql,params=()):
        return [dict(r) for r in self.db.execute(sql,params)]
package=([['a','slug','Test','','10',None,1,1,0],['b','hidden','Test','','1',None,1,1,0]],[],None)
snapshot={'hidden':'["b"]','items':[['a','slug','10.00',2],['b','hidden','1',5]],'settings':{'private':'no'}}
rows,p=reconcile(snapshot,package)
assert rows==[['slug','a','Test',1000,2]] and 'private' not in p
db=Memory()
for _ in range(2):schema(db);seed(db,rows)
try:seed(db,[['slug','a','Test',1000,3]])
except Stop:pass
else:raise AssertionError('changed inventory')
print('Matched publication, price, private-field filtering and idempotent import.')

# Synthetic fixtures exercise the same validator used before any network operation.
from release import admin_credentials
from unittest.mock import patch
import os,release

email='buyer+test@example.invalid'
key='azka_'+'Ab34Cd56Ef78Gh90'*4
for size in (48,64,120):
    candidate=(key+key[5:])[:5+size]
    assert admin_credentials({'AZKA_ADMIN_EMAIL':' '+email.upper()+' ',
                              'AZKA_ADMIN_KEY':candidate+'\n'})==(email,candidate)
assert admin_credentials({'AZKA_ADMIN_EMAIL':email,'AZKA_ADMIN_KEY':key+'-_'})==(email,key+'-_')
# Four distinct prefix characters plus eleven new characters meets the threshold.
boundary='azka_'+'0123456789A'*5
assert admin_credentials({'AZKA_ADMIN_EMAIL':email,'AZKA_ADMIN_KEY':boundary})==(email,boundary)
for address,candidate,reason in [
    (' ',key,'EMAIL is missing'),('buyer@invalid',key,'EMAIL must'),
    ('buyer name@example.invalid',key,'EMAIL must'),(email,'','KEY is missing'),
    (email,key.upper(),'start with lowercase'),(email,key+'!','unsupported characters'),
    (email,key[:52],'48 to 120'),(email,key+key[5:],'48 to 120'),
    (email,'azka_'+'0123456789'*6,'15 distinct')
]:
    try:admin_credentials({'AZKA_ADMIN_EMAIL':address,'AZKA_ADMIN_KEY':candidate})
    except Stop as exc:
        assert reason in str(exc) and email not in str(exc) and key not in str(exc)
    else:raise AssertionError('invalid fixture accepted')
for mode in ('stage-commerce','activate-commerce'):
    with patch.dict(os.environ,{'AZKA_MODE':mode},clear=True),patch.object(release,'Cloud') as cloud:
        try:release.main()
        except Stop as exc:
            assert 'AZKA_ADMIN_EMAIL' in str(exc) and 'AZKA_ADMIN_KEY' in str(exc)
        else:raise AssertionError('missing inputs accepted')
        cloud.assert_not_called()
print('Recovery credential validation and preflight ordering passed.')

import archive
sample=archive.project({'id':'fixture','shipping_address':{'paymentToken':'exclude','instapayReceiptUrl':'exclude','xpay':{'clientSecret':'exclude','paymentStatus':'paid'}},'items':[{'quantity':2}]})
assert 'exclude' not in str(sample) and sample['shipping_address']['xpay']=={'paymentStatus':'paid'}
archive.dryrun('order_archive',{'fixture':sample})
archive.copy(db.query,'order_archive',{'fixture':sample})
try:archive.copy(db.query,'order_archive',{'fixture':{'total':0}})
except Stop:pass
else:raise AssertionError('changed history accepted')
print('Immutable history and private field filtering passed.')
