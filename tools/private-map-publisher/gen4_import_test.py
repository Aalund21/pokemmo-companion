import unittest
from unittest.mock import Mock,patch
import gen4_import as job
from incremental_map_queue import MANIFEST,encode_manifest,sha,QueueError,parse_manifest,PREFIX
from incremental_map_queue_test import Storage,active,prepare,verify,probe,pointer

class Gen4Import(unittest.TestCase):
    def test_guarded_stage(self):
        s=Storage()
        s.generate_presigned_url=Mock(return_value='fixture')
        data=b'candidate'
        previous=b'prior'
        old=sha(previous)
        source=sha(data)
        target=sha(pointer(data))
        key=PREFIX+source+'.html'
        def run():
            job.stage(s,'fixture',active,prepare,verify,probe)
        with patch.multiple(job,OLD=old,SOURCE=source,SIZE=len(data),TARGET=target):
            run()
            s.active=previous
            run()
            self.assertEqual(s.writes,[])
            s.objects[MANIFEST]=encode_manifest(sha(b'x'),1,None,old)
            run()
            run()
            self.assertEqual(s.writes,[job.REQUEST])
            self.assertEqual(s.generate_presigned_url.call_args.kwargs['Params']['Key'],key)
            s.objects[key]=b'x'*len(data)
            with self.assertRaises(QueueError):run()
            s.objects[key]=data
            with patch.object(job,'TARGET',old),self.assertRaises(QueueError):run()
            run()
            run()
            self.assertEqual(s.writes,[job.REQUEST,MANIFEST])
            self.assertEqual(parse_manifest(s.objects[MANIFEST])['targetRelease'],target)
