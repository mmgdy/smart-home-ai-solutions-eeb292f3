"""Local, synthetic tests. Does not require any credentials."""
import sqlite3
import unittest
from unittest.mock import patch
import deploy

class RecoveryTest(unittest.TestCase):
    def setUp(self):
        db=sqlite3.connect(':memory:')
        db.row_factory=sqlite3.Row
        self.q=lambda sql,params=():[dict(row) for row in db.execute(sql,params)]
        self.rows=[[str(i),'item'+str(i),'Example','Demo','1150',None,i-4,int(i<2989),int(i>=2989),'','',None] for i in range(3521)]
        self.package=(self.rows,[str(i) for i in range(2989,3621)],'[]')

    def test_parity(self):
        for _ in range(2):deploy.import_checked(self.q,self.package)
        self.assertEqual(self.q('SELECT COUNT(*) AS n FROM inventory')[0]['n'],3521)
        self.q('UPDATE inventory SET price_egp="old" WHERE rowid=3'.replace('"old"',"'old'"))
        with self.assertRaises(deploy.Stop):deploy.import_checked(self.q,self.package)

    def test_exclusion(self):
        self.package[1][0]='1'
        with self.assertRaises(deploy.Stop):deploy.import_checked(self.q,self.package)
        self.assertFalse(self.q('SELECT * FROM storefront'))

    def test_foreign_worker(self):
        with patch.dict('os.environ',AZKA_CF_TOKEN='dummy',AZKA_CF_ACCOUNT_ID='0'*32):
            cf=deploy.Cloud()
        cf.api=lambda method,path: {'subdomain':deploy.DOMAIN} if path.endswith('subdomain') else [{'id':'azka-media'},{'id':deploy.NAME,'tags':[]}]
        with self.assertRaises(deploy.Stop):cf.inspect()

    def test_unrelated_db(self):
        with patch.dict('os.environ',AZKA_CF_TOKEN='dummy',AZKA_CF_ACCOUNT_ID='0'*32):
            cf=deploy.Cloud()
        cf.api=lambda method,path: {'subdomain':deploy.DOMAIN} if path.endswith('subdomain') else ([{'id':'azka-media'}] if 'scripts' in path else [{'name':deploy.NAME,'uuid':'test'}])
        cf.query=self.q
        self.q("CREATE TABLE orders(id TEXT)")
        with self.assertRaises(deploy.Stop):cf.inspect()

    def test_wrong_package(self):
        with patch.dict('os.environ',AZKA_DATA_1='dGVz',AZKA_DATA_2='dGVz',AZKA_DATA_3='dGVz'):
            with self.assertRaises(deploy.Stop):deploy.private_data()

if __name__=='__main__':unittest.main()
