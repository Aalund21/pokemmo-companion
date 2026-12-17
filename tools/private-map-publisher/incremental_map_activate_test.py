import copy,io,unittest
from incremental_map_activate import *
from incremental_map_uploader_test import FakeS3,failure
from incremental_map_store import REGIONS,split,release_tree
class CASStore(FakeS3):
    def __init__(self): super().__init__();self.conflict=False
    def get_object(self,**kw):
        result=super().get_object(**kw);result['ETag']='"'+sha(result['Body'].getvalue())+'"';return result
    def put_object(self,*,Bucket,Key,Body,ContentType,Metadata,IfNoneMatch=None,IfMatch=None):
        if Key!=ACTIVE:return super().put_object(Bucket=Bucket,Key=Key,Body=Body,ContentType=ContentType,Metadata=Metadata,IfNoneMatch=IfNoneMatch)
        with self.lock:
            current=self.data.get(Key)
            if self.conflict or (IfNoneMatch=='*' and current is not None) or (IfMatch is not None and (current is None or IfMatch!='"'+sha(current)+'"')): raise failure('PreconditionFailed')
            assert Metadata['sha256']==sha(Body);self.data[Key]=Body;self.writes.append(Key)
class TestActivation(unittest.TestCase):
    def setUp(self):
        self.client=CASStore();self.bucket='fixture-bucket';self.data={'regions':{k:{'sections':{'1':{'id':1,'markers':[{'x':1}],'walkGrid':'AA'}}} for k in REGIONS},'images':{'a':'img'}};self.root,self.store=release_tree(*split(self.data))
    def pub(self,expected=None,root=None,store=None):return publish(root or self.root,store or self.store,self.client,self.bucket,expected_release=expected)
    def change(self):
        new=copy.deepcopy(self.data);new['regions']['IPKE']['sections']['1']['markers'][0]['x']=2;return release_tree(*split(new))
    def test_initial_and_repeat(self):
        x=self.pub();self.assertTrue(x['activated']);self.assertEqual(self.client.writes[-1],ACTIVE);before=len(self.client.writes);y=self.pub(x['release']);self.assertFalse(y['pointerWritten']);self.assertEqual(len(self.client.writes),before)
    def test_increment_and_rollback(self):
        x=self.pub();root,store=self.change();y=self.pub(x['release'],root,store);self.assertLess(y['uploadedObjects'],len(store));z=self.pub(y['release']);self.assertEqual(z['release'],x['release']);self.assertEqual(z['uploadedObjects'],0)
    def test_stale_release_rejected_before_writes(self):
        x=self.pub();before=len(self.client.writes);self.assertRaises(IntegrityError,self.pub);self.assertEqual(len(self.client.writes),before)
    def test_conflicting_writer_preserves_active(self):
        x=self.pub();root,store=self.change();self.client.conflict=True;self.assertRaises(ClientError,self.pub,x['release'],root,store);self.assertEqual(sha(self.client.data[ACTIVE]),x['release'])
    def test_incomplete_upload_does_not_activate(self):
        x=self.pub();root,store=self.change();from incremental_map_uploader import object_key;self.client.fail_key=object_key(next(iter(set(store)-set(self.store))));self.assertRaises(ClientError,self.pub,x['release'],root,store);self.assertEqual(sha(self.client.data[ACTIVE]),x['release'])
    def test_bad_pointer_rejected(self):
        self.client.data[ACTIVE]=b'{}';self.assertRaises(IntegrityError,self.pub);self.assertFalse(self.client.writes)
if __name__=='__main__': unittest.main(verbosity=2)
