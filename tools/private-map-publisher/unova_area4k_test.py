import unittest
from unittest.mock import Mock, patch
from incremental_map_queue_test import Storage, probe, verify
import unova_area4k as hd
from unova_map_queue import ACTIVE, APPROVED, encode, sha, run_once, QueueError

class TestUpload(unittest.TestCase):
    def setUp(self):
        self.s=Storage()
        self.data=b'local fixture for queue import'
        self.pin=dict(hd.PIN,sha256=sha(self.data),bytes=len(self.data))
        self.s.objects[ACTIVE]=encode(dict(self.pin,sha256=hd.OLD))
        self.s.objects[APPROVED]=encode({'schema':1,**self.pin,'sha256':hd.OLD,'expectedRelease':hd.PREVIOUS})
        self.s.generate_presigned_url=Mock(return_value='fixture')
    def prepare(self):
        with patch.object(hd,'PIN',self.pin),patch.object(hd,'TARGET',hd.BASE+'archives/'+self.pin['sha256']+'.zip'):
            hd.prepare(self.s,'fixture',validate=lambda p,d:hd.verify_bytes(p.read_bytes(),d),verify=verify,probe=probe)
    def test_upload(self):
        self.prepare()
        self.prepare()
        self.assertEqual(self.s.writes,[hd.REQUEST])
        opts=self.s.generate_presigned_url.call_args.kwargs
        self.assertEqual(opts['Params']['IfNoneMatch'],'*')
        self.assertEqual(opts['Params']['ContentMD5'],hd.MD5)
        key=opts['Params']['Key']
        self.s.objects[key]=b'x'*len(self.data)
        with self.assertRaises(QueueError):self.prepare()
        self.assertEqual(self.s.writes,[hd.REQUEST])
        self.s.objects[key]=self.data
        self.prepare()
        self.assertEqual(self.s.writes,[hd.REQUEST,APPROVED])
        self.assertEqual(run_once(self.s,'fixture',validate=lambda p,d:None,probe=probe,apply=True)['status'],'activated')
        self.prepare()
        self.assertEqual(self.s.writes,[hd.REQUEST,APPROVED,ACTIVE])
    def test_guard(self):
        self.s.objects[APPROVED]=encode({'schema':1,**self.pin,'expectedRelease':hd.OLD})
        self.prepare()
        del self.s.objects[ACTIVE]
        self.prepare()
        self.assertEqual(self.s.writes,[])
