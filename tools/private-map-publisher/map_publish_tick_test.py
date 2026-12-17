import unittest
from map_publish_tick import run_all

class TickTests(unittest.TestCase):
    def test_both_queues_checked(self):
        self.assertEqual(run_all(lambda:{'status':'already-active'},lambda:{'status':'idle'}),
                         {'fourRegions':{'status':'already-active'},'unova':{'status':'idle'}})
    def test_failure_does_not_block_other_region(self):
        def fail():raise RuntimeError('Sensitive example deliberately omitted')
        r=run_all(fail,lambda:{'status':'activated'})
        self.assertEqual(r,{'fourRegions':{'status':'error','errorType':'RuntimeError'},'unova':{'status':'activated'}})
if __name__=='__main__':unittest.main(verbosity=2)
