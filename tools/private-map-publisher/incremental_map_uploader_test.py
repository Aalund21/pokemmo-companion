import copy, io, os, sys, threading, unittest
from botocore.exceptions import ClientError
from incremental_map_store import REGIONS, split, release_tree, read_preview, sha, encode
from incremental_map_uploader import *

def failure(code):
    return ClientError({'Error': {'Code':code, 'Message':'fixture'}}, 'fixture')

class FakeS3:
    def __init__(self):
        self.data = {}; self.writes=[]; self.lock=threading.Lock(); self.fail_key=None; self.corrupt_after_put=False; self.forbid_get=False; self.race_key=None
    def get_object(self, *, Bucket, Key):
        with self.lock:
            if self.forbid_get: raise failure('AccessDenied')
            if Key not in self.data: raise failure('NoSuchKey')
            data=self.data[Key]
            return {'ContentLength':len(data),'Body':io.BytesIO(data)}
    def put_object(self, *, Bucket, Key, Body, ContentType, IfNoneMatch, Metadata):
        assert IfNoneMatch=='*' and Metadata['sha256']==sha(Body)
        with self.lock:
            if Key == self.fail_key: raise failure('NotImplemented')
            if Key == self.race_key:
                self.data[Key]=Body;raise failure('PreconditionFailed')
            if Key in self.data: raise failure('PreconditionFailed')
            self.writes.append(Key)
            self.data[Key]=b'X'+Body[1:] if self.corrupt_after_put else Body

class UploadTests(unittest.TestCase):
    def setUp(self):
        self.client=FakeS3();self.bucket='fixture-bucket'
        self.data={'regions':{k:{'sections':{'1':{'id':1,'markers':[{'x':1}],'walkGrid':'AA'}}} for k in REGIONS},'images':{'a':'img','b':'img'}}
        self.root,self.store=release_tree(*split(self.data))
    def run_stage(self,upload=True,root=None,store=None):
        return stage_remote(root or self.root,store or self.store,self.client,self.bucket,upload=upload,workers=4)
    def test_inspect_never_writes(self):
        result=self.run_stage(False);self.assertGreater(result['missingObjects'],0);self.assertEqual(self.client.writes,[]);self.assertFalse(result['activated'])
    def test_initial_stage_and_repeat(self):
        first=self.run_stage();self.assertEqual(first['uploadedObjects'],len(self.store));self.assertEqual(first['descriptor'],'uploaded');self.assertTrue(self.client.writes[-1].startswith(PREFIX+'releases/'))
        second=self.run_stage();self.assertEqual(second['uploadedObjects'],0);self.assertEqual(second['descriptor'],'reused');self.assertEqual(len(self.client.writes),len(self.store)+1)
    def test_single_marker_edit_and_rollback(self):
        old=self.run_stage();changed=copy.deepcopy(self.data);changed['regions']['IPKE']['sections']['1']['markers'][0]['x']=2
        root,store=release_tree(*split(changed));new=self.run_stage(root=root,store=store)
        self.assertEqual(new['uploadedObjects'],len(set(store)-set(self.store)));self.assertLess(new['uploadedObjects'],len(store));self.assertIn(release_key(old['release']),self.client.data);self.assertFalse(new['activated'])
    def test_existing_corruption_blocks_commit(self):
        digest=next(iter(self.store));self.client.data[object_key(digest)]=b'X'*len(self.store[digest])
        with self.assertRaises(IntegrityError): self.run_stage()
        self.assertNotIn(release_key(sha(encode(self.root))),self.client.data)
    def test_unsupported_condition_fails_closed(self):
        self.client.fail_key=object_key(next(iter(self.store)))
        with self.assertRaises(ClientError): self.run_stage()
        self.assertFalse(any(k.startswith(PREFIX+'releases/') for k in self.client.data))
    def test_uploaded_corruption_blocks_commit(self):
        self.client.corrupt_after_put=True
        with self.assertRaises(IntegrityError): self.run_stage()
        self.assertFalse(any(k.startswith(PREFIX+'releases/') for k in self.client.data))
    def test_access_denied_never_puts(self):
        self.client.forbid_get=True
        with self.assertRaises(ClientError): self.run_stage()
        self.assertEqual(self.client.writes,[])
    def test_concurrent_create_reverified(self):
        self.client.race_key=object_key(next(iter(self.store)));r=self.run_stage();self.assertEqual(r['reusedObjects'],1);self.assertEqual(r['descriptor'],'uploaded')
    def test_bad_local_bytes_rejected_before_io(self):
        store=dict(self.store);store[next(iter(store))]=b'bad'
        with self.assertRaises(IntegrityError):self.run_stage(store=store)
        self.assertEqual(self.client.data,{})
    def test_unreachable_objects_not_uploaded(self):
        store=dict(self.store);raw=b'"unused"';store[sha(raw)]=raw;self.run_stage(store=store);self.assertNotIn(object_key(sha(raw)),self.client.data)
    def test_retry_after_partial_write(self):
        self.client.fail_key=object_key(sorted(self.store)[-1])
        with self.assertRaises(ClientError):self.run_stage()
        self.client.fail_key=None;r=self.run_stage();self.assertGreater(r['reusedObjects'],0);self.assertEqual(r['descriptor'],'uploaded')
    def test_bad_key_rejected(self):
        with self.assertRaises(ValueError):object_key('../escape')

if __name__=='__main__' and len(sys.argv)==2 and not sys.argv[1].startswith('-'):
    os.environ.setdefault('MAP_TEST_PREVIEW',sys.argv[1])

class ActualPackageTests(unittest.TestCase):
    # unittest discovery supplies its own argv; only an explicit opt-in is a fixture.
    @unittest.skipUnless(os.environ.get('MAP_TEST_PREVIEW'),'private package not supplied')
    def test_real_incremental_stage(self):
        data=read_preview(os.environ['MAP_TEST_PREVIEW'])[1];root,store=release_tree(*split(data));client=FakeS3();first=stage_remote(root,store,client,'fixture-bucket',upload=True)
        self.assertEqual(first['uploadedObjects'],len(store));second=stage_remote(root,store,client,'fixture-bucket',upload=True);self.assertEqual(second['uploadedObjects'],0)
        data['regions']['IPKE']['sections']['33']['markers'][0]['x']+=1
        newroot,newstore=release_tree(*split(data));third=stage_remote(newroot,newstore,client,'fixture-bucket',upload=True)
        self.assertEqual(third['uploadedObjects'],len(set(newstore)-set(store)));self.assertLess(third['uploadedBytes'],50000);self.assertFalse(third['activated'])
        print('REAL PACKAGE:',first,'REPEAT:',second,'MARKER EDIT:',third)

if __name__=='__main__':
    suite=unittest.defaultTestLoader.loadTestsFromModule(sys.modules[__name__]);result=unittest.TextTestRunner(verbosity=2).run(suite);sys.exit(not result.wasSuccessful())
