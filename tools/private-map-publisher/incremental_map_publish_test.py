import copy,io,unittest,tempfile
from pathlib import Path
from incremental_map_publish import *
from incremental_map_activate_test import CASStore
from incremental_map_uploader_test import failure
from incremental_map_store import REGIONS

class ProbeStore(CASStore):
    def __init__(self):super().__init__();self.ignore_conditions=False
    def put_object(self,*,Bucket,Key,Body,ContentType,Metadata,IfNoneMatch=None,IfMatch=None):
        if '/capability-checks/' not in Key:return super().put_object(Bucket=Bucket,Key=Key,Body=Body,ContentType=ContentType,Metadata=Metadata,IfNoneMatch=IfNoneMatch,IfMatch=IfMatch)
        with self.lock:
            current=self.data.get(Key)
            if not self.ignore_conditions and ((IfNoneMatch=='*' and current is not None) or (IfMatch is not None and (current is None or IfMatch!='"'+sha(current)+'"'))):raise failure('PreconditionFailed')
            self.data[Key]=Body;self.writes.append(Key)

class PublishTests(unittest.TestCase):
    def setUp(self):
        self.client=ProbeStore();self.bucket='fixture-bucket';self.data={'regions':{k:{'sections':{'1':{'id':1,'matrix':0,'cells':[{'x':0,'z':0,'image':'a'}],'markers':[{'x':1}]}},'names':{'1':'Example'},'groups':{}} for k in REGIONS},'images':{'a':'img'}}
        self.root,self.store=release_tree(*split(augment(self.data)))
    def test_probe(self):
        self.assertTrue(all(check_conditions(self.client,self.bucket).values()));self.assertEqual(len(self.client.writes),2);self.assertEqual(len(self.client.data),1)
    def test_unsupported_provider_no_maps_written(self):
        self.client.ignore_conditions=True
        with self.assertRaises(IntegrityError):run_publish(self.root,self.store,self.client,self.bucket,None)
        self.assertTrue(all('/capability-checks/' in k for k in self.client.writes))
    def test_initial_then_update(self):
        a=run_publish(self.root,self.store,self.client,self.bucket,None);self.assertTrue(a['activated']);self.assertTrue(a['pointerWritten'])
        b=run_publish(self.root,self.store,self.client,self.bucket,a['release']);self.assertFalse(b['pointerWritten']);self.assertEqual(b['uploadedBytes'],0)
        changed=copy.deepcopy(self.data);changed['regions']['IPKE']['sections']['1']['markers'][0]['x']=2
        root,store=release_tree(*split(augment(changed)));c=run_publish(root,store,self.client,self.bucket,a['release']);self.assertEqual(c['uploadedObjects'],len(set(store)-set(self.store)));self.assertTrue(c['pointerWritten'])
    def test_stale_expectation_no_writes(self):
        run_publish(self.root,self.store,self.client,self.bucket,None);before=len(self.client.writes)
        with self.assertRaises(IntegrityError):run_publish(self.root,self.store,self.client,self.bucket,None)
        self.assertEqual(len(self.client.writes),before)
    def test_source_digest(self):
        with tempfile.TemporaryDirectory() as temp:
            f=Path(temp)/'fixture.html';f.write_text('const D='+json.dumps(self.data)+';')
            with self.assertRaises(IntegrityError):prepare(f,'0'*64)
            r,s,p=prepare(f,sha(f.read_bytes()));self.assertEqual(p['sections'],4);self.assertEqual(r,self.root)
if __name__=='__main__':unittest.main(verbosity=2)
