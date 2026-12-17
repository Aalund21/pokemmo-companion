import copy, unittest
from incremental_map_activate_test import CASStore
from incremental_map_activate import publish, ACTIVE
from incremental_map_store import REGIONS, split, release_tree, sha
from incremental_map_rollback import rollback
from incremental_map_uploader import IntegrityError, object_key, release_key
from botocore.exceptions import ClientError

class RollbackTests(unittest.TestCase):
    def setUp(self):
        self.c=CASStore();self.b='fixture-bucket'
        data={'regions':{k:{'sections':{'1':{'id':1,'markers':[{'x':1}]}}} for k in REGIONS},'images':{'a':'img'}}
        root,self.old_store=release_tree(*split(data));self.old=publish(root,self.old_store,self.c,self.b,expected_release=None)['release']
        changed=copy.deepcopy(data);changed['regions']['IPKE']['sections']['1']['markers'][0]['x']=2
        root,store=release_tree(*split(changed));self.new=publish(root,store,self.c,self.b,expected_release=self.old)['release']
    def run_rollback(self,apply=False): return rollback(self.c,self.b,target=self.old,expected_release=self.new,apply=apply)
    def test_verify_only(self):
        n=len(self.c.writes);r=self.run_rollback();self.assertFalse(r['activated']);self.assertEqual(len(self.c.writes),n);self.assertEqual(r['verifiedObjects'],len(self.old_store))
    def test_pointer_only(self):
        n=len(self.c.writes);r=self.run_rollback(True);self.assertTrue(r['activated']);self.assertEqual(self.c.writes[n:],[ACTIVE]);self.assertEqual(sha(self.c.data[ACTIVE]),self.old)
    def test_stale_writer(self):
        self.c.conflict=True;n=len(self.c.writes);self.assertRaises(ClientError,self.run_rollback,True);self.assertEqual(len(self.c.writes),n)
    def test_missing_old_object(self):
        del self.c.data[object_key(next(iter(self.old_store)))];n=len(self.c.writes);self.assertRaises(ClientError,self.run_rollback,True);self.assertEqual(len(self.c.writes),n)
    def test_corrupt_descriptor(self):
        self.c.data[release_key(self.old)]=b'{}';n=len(self.c.writes);self.assertRaises(IntegrityError,self.run_rollback,True);self.assertEqual(len(self.c.writes),n)
    def test_corrupt_old_object(self):
        self.c.data[object_key(next(iter(self.old_store)))]=b'corrupt';n=len(self.c.writes);self.assertRaises(IntegrityError,self.run_rollback,True);self.assertEqual(len(self.c.writes),n)
if __name__=='__main__':unittest.main()
