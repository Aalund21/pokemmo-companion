import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from incremental_map_queue import QueueError, sha
from incremental_map_queue_test import Storage, Failure
from map_publish_bootstrap import PINS, bootstrap, fetch_verified

ORIGINAL_PINS = dict(PINS)

class BootstrapTests(unittest.TestCase):
    def setUp(self):
        self.client = Storage()
        self.source = b'synthetic fallback, not artwork'
        self.pin = ('fallback.html', len(self.source), sha(self.source))
        self.client.objects[self.pin[0]] = self.source
        self.patch = patch.dict(PINS, {'fourRegions':self.pin})
        self.patch.start()
        self.addCleanup(self.patch.stop)
        self.active = None
        self.pending = None
        self.submitted = []
    def submit(self, path, digest, apply):
        self.assertEqual(path.read_bytes(), self.source)
        self.assertEqual(digest, sha(self.source))
        self.submitted.append((path,apply))
        return {'status':'queued' if apply else 'review'}
    def run_bootstrap(self, apply=False):
        return bootstrap(self.client,'fixture-bucket','fourRegions',
                         read_current=lambda:self.active, read_pending=lambda:self.pending,
                         submit=self.submit,apply=apply)
    def test_read_only(self):
        self.assertEqual(self.run_bootstrap()['status'],'review')
        self.assertEqual(self.client.writes,[])
        self.assertFalse(self.submitted[0][1])
        self.assertFalse(self.submitted[0][0].exists())
    def test_apply_delegates_exact_verified_source(self):
        self.assertEqual(self.run_bootstrap(True)['status'],'queued')
        self.assertEqual(len(self.submitted),1)
        self.assertTrue(self.submitted[0][1])
    def test_skip_active_and_pending_without_download(self):
        self.active = 'newer'
        self.assertEqual(self.run_bootstrap(True)['status'],'active-exists')
        self.active = None
        self.pending = b'pending'
        self.assertEqual(self.run_bootstrap(True)['status'],'pending-exists')
        self.assertEqual(self.client.reads,[])
        self.assertFalse(self.submitted)
    def test_race_after_download(self):
        states = iter([None,'newer'])
        result = bootstrap(self.client,'fixture-bucket','fourRegions',
                    read_current=lambda:next(states),read_pending=lambda:None,
                    submit=self.submit,apply=True)
        self.assertEqual(result['status'],'active-exists')
        self.assertFalse(self.submitted)
    def test_wrong_size_wrong_hash_missing(self):
        for raw in (b'wrong size',b'x'*len(self.source)):
            self.client.objects[self.pin[0]]=raw
            with self.assertRaises(QueueError):self.run_bootstrap(True)
        del self.client.objects[self.pin[0]]
        with self.assertRaises(Failure):self.run_bootstrap(True)
        self.assertEqual(self.client.writes,[])
        self.assertFalse(self.submitted)
    def test_underreported_length_and_early_eof(self):
        for raw in (self.source+b'x',self.source[:-1]):
            class BadStorage:
                def get_object(_,**kwargs):
                    return {'Body':io.BytesIO(raw),'ContentLength':len(self.source)}
            with tempfile.TemporaryDirectory() as tmp:
                with self.assertRaises(QueueError):
                    fetch_verified(BadStorage(),'fixture-bucket',self.pin,Path(tmp)/'candidate')
    def test_actual_beta_pins(self):
        # Resolve from the checked-out test, independent of the caller's cwd.
        # The isolated publisher container intentionally does not ship beta-server.
        reader = Path(__file__).resolve().parents[2]/'v5-preview/beta-server.cjs'
        if not reader.exists():self.skipTest('Beta checkout unavailable')
        source = reader.read_text()
        for key,size,digest in ORIGINAL_PINS.values():
            self.assertIn(key,source)
            self.assertIn(str(size),source)
            self.assertIn(digest,source)

if __name__=='__main__':unittest.main(verbosity=2)
