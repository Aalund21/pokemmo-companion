import unittest,copy,os
from incremental_map_patch import *
from incremental_map_store import split,release_tree,restore,tree_entries,read_preview
from incremental_map_overview import augment
from incremental_map_publish_test import ProbeStore
from incremental_map_uploader_test import failure

class PatchTests(unittest.TestCase):
    def setUp(self):
        self.data={'regions':{r:{'sections':{str(i):{'markers':[{'x':1,'z':2,'type':'object'}],'cells':[]} for i in range(100)},'names':{},'groups':{}} for r in REGIONS},'images':{'a':'unrelated'}}
        self.manifest,_=split(self.data);self.root,self.store=release_tree(*split(self.data));self.client=ProbeStore();self.bucket='fixture-bucket';self.raw=encode(self.root);self.release=sha(self.raw);self.client.data.update({object_key(k):v for k,v in self.store.items()});self.client.data[ACTIVE]=self.raw;self.client.data[release_key(self.release)]=self.raw
        self.args=dict(expected_release=self.release,region='IPKE',section='33',ordinal=0,expected_leaf=self.manifest['entries']['regions/IPKE/sections/33/markers']['sha256'],x=4,z=5)
    def go(self,**kw):return run(self.client,self.bucket,**(self.args|kw))
    def test_plan_no_writes(self):
        p=self.go();self.assertEqual(self.client.writes,[]);self.assertLess(p['readPathObjects'],12);self.assertGreater(p['candidateObjects'],0)
    def test_matches_full_rebuild(self):
        p=self.go(apply=True);changed=copy.deepcopy(self.data);changed['regions']['IPKE']['sections']['33']['markers'][0].update(x=4,z=5);r,s=release_tree(*split(changed));self.assertEqual(p['release'],sha(encode(r)));self.assertEqual(p['uploadedObjects'],len(set(s)-set(self.store)));self.assertEqual(self.client.data[ACTIVE],encode(r));self.assertEqual(self.client.data[release_key(self.release)],self.raw)
    def test_noop_no_writes(self):
        p=self.go(x=1,z=2,apply=True);self.assertTrue(p['activated']);self.assertFalse(p['pointerWritten']);self.assertEqual(self.client.writes,[])
    def test_invalid_targets(self):
        for kw in [{'expected_release':'0'*64},{'expected_leaf':'0'*64},{'section':'../x'},{'ordinal':2}]:
            with self.assertRaises((ValueError,IntegrityError)):self.go(**kw,apply=True)
        self.assertEqual(self.client.writes,[])
    def test_corruption(self):
        self.client.data[object_key(self.args['expected_leaf'])]=b'corrupt'
        with self.assertRaises(IntegrityError):self.go(apply=True)
        self.assertEqual(self.client.writes,[])
    def test_conflict(self):
        original=self.client.put_object
        def put(**kw):
            if kw['Key']==ACTIVE:raise failure('PreconditionFailed')
            return original(**kw)
        self.client.put_object=put
        with self.assertRaises(Exception):self.go(apply=True)
        self.assertEqual(self.client.data[ACTIVE],self.raw)
    @unittest.skipUnless(os.environ.get('MAP_TEST_PREVIEW'),'private preview not supplied')
    def test_actual_preview(self):
        data=augment(read_preview(os.environ['MAP_TEST_PREVIEW'])[1]);manifest,_=split(data);root,store=release_tree(*split(data));client=ProbeStore();raw=encode(root);release=sha(raw);client.data.update({object_key(k):v for k,v in store.items()});client.data[ACTIVE]=raw;client.data[release_key(release)]=raw
        marker=data['regions']['IPKE']['sections']['33']['markers'][0];leaf=manifest['entries']['regions/IPKE/sections/33/markers']['sha256'];r=run(client,self.bucket,expected_release=release,region='IPKE',section='33',ordinal=0,expected_leaf=leaf,x=marker['x']+1,z=marker['z'],apply=True)
        marker['x']+=1;newroot,newstore=release_tree(*split(data));self.assertEqual(r['release'],sha(encode(newroot)));self.assertEqual(r['uploadedObjects'],len(set(newstore)-set(store)));self.assertLess(r['readPathObjects'],12);print('ACTUAL PATCH',r)

if __name__=='__main__':unittest.main(verbosity=2)
