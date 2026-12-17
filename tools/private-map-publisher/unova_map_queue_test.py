import json
import os
from pathlib import Path
import tempfile
import unittest
import zipfile
from incremental_map_queue_test import Storage, Failure, verify, probe
from unova_map_queue import ACTIVE, APPROVED, QueueError, active_id, encode, key, parse, run_once, sha, submit, validate_archive

def validator(path,pin):
    if sha(path.read_bytes())!=pin['sha256']:raise QueueError('invalid archive')

class UnovaQueueTests(unittest.TestCase):
    def setUp(self):
        self.client=Storage();self.bucket='fixture-bucket';self.dir=tempfile.TemporaryDirectory();self.addCleanup(self.dir.cleanup)
        self.path=Path(self.dir.name)/'fixture.zip';self.source=b'synthetic archive bytes only, no real artwork';self.path.write_bytes(self.source)
        self.digest=sha(self.source);self.pin={'sha256':self.digest,'bytes':len(self.source),'kind':'unova-zip'}
    def submit(self,prior=None,apply=True,validator_=validator):
        return submit(self.client,self.bucket,self.path,expected_source=sha(self.path.read_bytes()),expected_release=prior,
                      validate=validator_,verify=verify,probe=probe,apply=apply)
    def run_queue(self,apply=True,validator_=validator,probe_=probe):
        return run_once(self.client,self.bucket,validate=validator_,probe=probe_,apply=apply)
    def test_full_cycle_idempotence_and_second_release(self):
        self.assertEqual(self.run_queue()['status'],'idle')
        self.assertEqual(self.submit(apply=False)['status'],'review');self.assertEqual(self.client.writes,[])
        self.assertEqual(self.submit()['status'],'queued');self.assertEqual(self.client.writes,[key(self.pin),APPROVED])
        self.assertEqual(self.submit()['status'],'already-queued')
        self.assertEqual(self.run_queue(apply=False)['status'],'ready');self.assertNotIn(ACTIVE,self.client.objects)
        self.assertEqual(self.run_queue()['status'],'activated');self.assertEqual(self.client.objects[ACTIVE],encode(self.pin))
        self.client.reads.clear();self.assertEqual(self.run_queue()['status'],'already-active');self.assertEqual(self.client.reads,[APPROVED,ACTIVE])
        self.path.write_bytes(b'new synthetic archive with amended data')
        self.assertEqual(self.submit(self.digest)['status'],'queued');self.assertEqual(self.run_queue()['status'],'activated')
        self.assertEqual(active_id(self.client,self.bucket)[0],sha(self.path.read_bytes()))
        self.assertIn(key(self.pin),self.client.objects)
    def test_competing_pending_release_not_overwritten(self):
        self.submit();writes=list(self.client.writes);self.path.write_bytes(b'competing synthetic archive source')
        self.assertEqual(self.submit()['status'],'pending-conflict');self.assertEqual(self.client.writes,writes)
    def test_wrong_previous_release_and_corrupt_source(self):
        self.submit();self.client.objects[ACTIVE]=encode({'sha256':'f'*64,'bytes':100,'kind':'unova-zip'})
        self.assertEqual(self.run_queue()['status'],'conflict');del self.client.objects[ACTIVE]
        self.client.objects[key(self.pin)]=b'x'*self.pin['bytes']
        with self.assertRaisesRegex(QueueError,'digest'):self.run_queue()
        self.assertNotIn(ACTIVE,self.client.objects)
    def test_missing_archive_and_validator_failure(self):
        self.submit();del self.client.objects[key(self.pin)]
        with self.assertRaises(Failure):self.run_queue()
        self.client.objects[key(self.pin)]=self.source
        def reject(*args):raise QueueError('reader rejects')
        with self.assertRaisesRegex(QueueError,'reader rejects'):self.run_queue(validator_=reject)
        self.assertNotIn(ACTIVE,self.client.objects)
    def test_changed_approval_during_verification(self):
        self.submit()
        def changed(path,pin):
            validator(path,pin)
            self.client.objects[APPROVED]=encode({'schema':1,**self.pin,'expectedRelease':'e'*64})
        self.assertEqual(self.run_queue(validator_=changed)['status'],'approval-changed');self.assertNotIn(ACTIVE,self.client.objects)
    def test_racing_active_pointer_not_overwritten(self):
        self.submit()
        competing=encode({'sha256':'e'*64,'bytes':100,'kind':'unova-zip'})
        def change(client,bucket):client.objects[ACTIVE]=competing
        self.assertEqual(self.run_queue(probe_=change)['status'],'conflict');self.assertEqual(self.client.objects[ACTIVE],competing)
    def test_bad_descriptor_rejects_noncanonical_duplicates_and_extra_fields(self):
        raw=encode(self.pin)
        for b in (b' '+raw,raw[:-1]+b',"kind":"unova-zip"}',raw[:-1]+b',"url":"https://example.test"}',encode({**self.pin,'bytes':True}),encode({**self.pin,'kind':'index'})):
            with self.assertRaises(QueueError):parse(b)
    def test_exact_beta_reader_on_synthetic_zip(self):
        reader=os.environ.get('UNOVA_TEST_READER_DIR')
        if not reader:self.skipTest('Trusted beta reader directory not supplied')
        data={'zoneDirectory':[{'name':'Synthetic Town','zone':1,'regional':[[0,2,3]]}],'matrices':{'0':[{'x':2,'y':3,'location':'Synthetic Town'}]},'stitchedImages':{'0_2_3':'terrain.png'}}
        with zipfile.ZipFile(self.path,'w',compression=zipfile.ZIP_DEFLATED) as z:
            z.writestr('unova_overview.html','<script>const D='+json.dumps(data,separators=(',',':'))+';const $=id=>document.getElementById(id);</script>')
            z.writestr('terrain.png',b'synthetic image record')
        def real(path,pin):return validate_archive(path,pin,reader)
        self.assertEqual(self.submit(validator_=real)['status'],'queued')
        self.assertEqual(self.run_queue(validator_=real)['status'],'activated')
        self.assertEqual(active_id(self.client,self.bucket)[0],sha(self.path.read_bytes()))

if __name__=='__main__':unittest.main(verbosity=2)
