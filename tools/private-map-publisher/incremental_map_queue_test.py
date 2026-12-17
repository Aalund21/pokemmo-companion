import io
import json
import tempfile
import unittest
from pathlib import Path
from incremental_map_queue import (
    MANIFEST, MAX_MANIFEST, PREFIX, QueueError, encode_manifest,
    parse_manifest, run_once, sha, submit
)

class Failure(Exception):
    def __init__(self, code):
        self.response = {'Error': {'Code': code}}
        super().__init__(code)

class Storage:
    def __init__(self):
        self.objects = {}
        self.writes = []
        self.reads = []
        self.active = None
        self.after_candidate_read = None
        self.force_manifest_conflict = False
    def get_object(self, *, Bucket, Key):
        self.reads.append(Key)
        if Key not in self.objects:
            raise Failure('NoSuchKey')
        raw = self.objects[Key]
        if Key.startswith(PREFIX) and self.after_candidate_read:
            self.after_candidate_read()
        return {'Body':io.BytesIO(raw),'ContentLength':len(raw),'ETag':'"'+sha(raw)+'"'}
    def put_object(self, *, Bucket, Key, Body, ContentType, Metadata, IfNoneMatch=None, IfMatch=None):
        old = self.objects.get(Key)
        if Key == MANIFEST and self.force_manifest_conflict:
            raise Failure('PreconditionFailed')
        if (IfNoneMatch == '*' and old is not None) or (IfMatch is not None and (old is None or '"'+sha(old)+'"' != IfMatch)):
            raise Failure('PreconditionFailed')
        if IfNoneMatch is None and IfMatch is None:
            raise AssertionError('Unconditional write')
        self.objects[Key] = Body
        self.writes.append(Key)

def pointer(source):
    return b'root:' + sha(source).encode()

def prepare(path, expected):
    raw = path.read_bytes()
    assert sha(raw) == expected
    return pointer(raw), {'fixture':raw}, {'release':sha(pointer(raw)), 'objects':1, 'objectBytes':len(raw)}

def active(client, bucket):
    return client.active, '"'+sha(client.active)+'"' if client.active else None

def verify(client, bucket, key, expected):
    if key not in client.objects:
        return False
    if client.objects[key] != expected:
        raise QueueError('Corrupt existing object')
    return True

def probe(client, bucket):
    return {'conditionalCreate':True}

def publish(root, store, client, bucket, expected, workers):
    if (sha(client.active) if client.active else None) != expected:
        raise QueueError('Release changed')
    client.active = root
    client.writes.append('activation')
    return {'release':sha(root),'activated':True,'pointerWritten':True}

class QueueTests(unittest.TestCase):
    def setUp(self):
        self.bucket = 'fixture-bucket'
        self.client = Storage()
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.path = Path(self.folder.name) / 'source.html'
        self.source = b'synthetic source, no game assets'
        self.path.write_bytes(self.source)
        self.target = sha(pointer(self.source))
    def submit(self, *, source=None, prior=None, apply=True):
        if source is not None:
            self.path.write_bytes(source)
        return submit(self.client,self.bucket,self.path,expected_source=sha(self.path.read_bytes()),
                      expected_release=prior,read_active=active,prepare=prepare,
                      verify_source=verify,provider_checks=probe,apply=apply)
    def run_queue(self, apply=True, **overrides):
        opts = dict(read_active=active,prepare=prepare,publish=publish,apply=apply)
        opts.update(overrides)
        return run_once(self.client,self.bucket,**opts)
    def queue_manifest(self, **overrides):
        values = dict(schema=1,sourceSha256=sha(self.source),sourceBytes=len(self.source),
                      expectedRelease=None,targetRelease=self.target)
        values.update(overrides)
        self.client.objects[MANIFEST] = json.dumps(values).encode()
        self.client.objects[PREFIX+sha(self.source)+'.html'] = self.source
    def test_idle(self):
        self.assertEqual(self.run_queue(),{'status':'idle'})
        self.assertEqual(self.client.writes,[])
    def test_offline_review(self):
        result = self.submit(apply=False)
        self.assertEqual(result['status'],'review')
        self.assertEqual(result['approval']['targetRelease'],self.target)
        self.assertEqual(self.client.reads,[])
        self.assertEqual(self.client.writes,[])
    def test_initial_submit_read_only_then_apply_idempotent(self):
        self.assertEqual(self.submit()['status'],'queued')
        self.assertEqual(self.client.writes,[PREFIX+sha(self.source)+'.html',MANIFEST])
        self.assertEqual(self.submit()['status'],'already-queued')
        self.assertEqual(self.run_queue(apply=False)['status'],'ready')
        self.assertIsNone(self.client.active)
        self.assertEqual(self.run_queue()['status'],'activated')
        self.assertEqual(sha(self.client.active),self.target)
        self.client.reads.clear()
        self.assertEqual(self.run_queue()['status'],'already-active')
        self.assertEqual(self.client.reads,[MANIFEST])
        self.assertEqual(self.client.writes.count('activation'),1)
    def test_followup_release_after_activation(self):
        self.submit();self.run_queue()
        new=b'other approved synthetic candidate'
        r=self.submit(source=new,prior=self.target)
        self.assertEqual(r['status'],'queued')
        self.assertEqual(self.run_queue()['release'],sha(pointer(new)))
        self.assertIn(PREFIX+sha(self.source)+'.html',self.client.objects)
        self.assertEqual(self.client.writes.count('activation'),2)
    def test_pending_candidate_cannot_be_overwritten(self):
        self.submit()
        before=list(self.client.writes)
        r=self.submit(source=b'competing candidate')
        self.assertEqual(r['status'],'pending-conflict')
        self.assertEqual(self.client.writes,before)
    def test_stale_expected_does_not_fetch_candidate_or_write(self):
        self.queue_manifest()
        self.client.active=b'unrelated active release'
        r=self.run_queue()
        self.assertEqual(r['status'],'conflict')
        self.assertEqual(self.client.reads,[MANIFEST])
        self.assertEqual(self.client.writes,[])
    def test_corrupt_source_rejected(self):
        self.queue_manifest()
        key=PREFIX+sha(self.source)+'.html'
        self.client.objects[key]=b'x'*len(self.source)
        with self.assertRaisesRegex(QueueError,'approved bytes'):
            self.run_queue()
        self.assertEqual(self.client.writes,[])
        self.client.objects[key]=self.source+b'X'
        with self.assertRaisesRegex(QueueError,'length mismatch'):
            self.run_queue()
    def test_wrong_target_rejected(self):
        self.queue_manifest(targetRelease='f'*64)
        with self.assertRaisesRegex(QueueError,'target digest'):
            self.run_queue()
        self.assertEqual(self.client.writes,[])
    def test_approval_replaced_during_read(self):
        self.queue_manifest()
        self.client.after_candidate_read=lambda:self.queue_manifest(targetRelease='f'*64)
        self.assertEqual(self.run_queue()['status'],'approval-changed')
        self.assertEqual(self.client.writes,[])
    def test_concurrent_manifest_cas_fails_closed(self):
        self.client.force_manifest_conflict=True
        with self.assertRaisesRegex(Failure,'PreconditionFailed'):
            self.submit()
        self.assertNotIn(MANIFEST,self.client.objects)
        self.assertIsNone(self.client.active)
    def test_unknown_and_duplicate_fields_rejected(self):
        raw=encode_manifest(sha(self.source),len(self.source),None,self.target)
        for bad in (raw[:-1]+b',"schema":1}',raw[:-1]+b',"url":"https://x"}',raw.replace(b'"schema":1',b'"schema":true'),b'[]',b' '* (MAX_MANIFEST+1)):
            with self.subTest(raw=bad[:60]),self.assertRaises(QueueError):
                parse_manifest(bad)
    def test_invalid_hash_size_expected(self):
        for overrides in ({'sourceSha256':'../private'},{'sourceBytes':0},{'expectedRelease':'not a digest'},{'sourceBytes':True}):
            self.queue_manifest(**overrides)
            with self.assertRaises(QueueError):
                self.run_queue()
        self.assertEqual(self.client.writes,[])
    def test_permissions_error_not_treated_as_idle(self):
        def forbidden(**kw):
            raise Failure('AccessDenied')
        self.client.get_object=forbidden
        with self.assertRaisesRegex(Failure,'AccessDenied'):
            self.run_queue()
    def test_rejected_activation_not_reported_success(self):
        self.queue_manifest()
        with self.assertRaisesRegex(QueueError,'not confirmed'):
            self.run_queue(publish=lambda *a:{'release':self.target,'activated':False})
        self.assertIsNone(self.client.active)
    def test_missing_candidate_does_not_activate(self):
        self.queue_manifest()
        del self.client.objects[PREFIX+sha(self.source)+'.html']
        with self.assertRaisesRegex(Failure,'NoSuchKey'):
            self.run_queue()
        self.assertEqual(self.client.writes,[])

if __name__=='__main__':
    unittest.main(verbosity=2)
