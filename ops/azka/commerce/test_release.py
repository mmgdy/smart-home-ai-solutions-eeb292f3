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
