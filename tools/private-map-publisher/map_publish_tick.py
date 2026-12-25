"""Run both independent private map queues once. No writes without --apply."""
import argparse
import json
import os

def run_all(four_regions,unova):
    results={}
    for name,job in [('fourRegions',four_regions),('unova',unova)]:
        try:results[name]=job()
        except Exception as exc:
            # Avoid leaking storage errors, URLs, or credentials into scheduled logs.
            results[name]={'status':'error','errorType':type(exc).__name__}
    return results

def main():
    from incremental_map_activate import active
    from incremental_map_publish import prepare,run_publish,check_conditions
    from incremental_map_queue import run_once as run_four
    from incremental_map_uploader import client_config
    from unova_map_queue import run_once as run_unova,validate_archive
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--reader-dir',required=True,help='Trusted checked-out beta v5-preview directory')
    p.add_argument('--apply',action='store_true');p.add_argument('--workers',type=int,default=4,choices=range(1,17))
    args=p.parse_args();client,bucket=client_config(os.environ)
    def process_unova():
        def validate(path, pin):
            return validate_archive(path,pin,args.reader_dir)
        if args.apply:
            from unova_area4k import prepare as prepare_area4k
            from incremental_map_uploader import get_verified
            prepare_area4k(client,bucket,validate=validate,verify=get_verified,probe=check_conditions)
        return run_unova(client,bucket,validate=validate,probe=check_conditions,apply=args.apply)
    results=run_all(lambda:run_four(client,bucket,read_active=active,prepare=prepare,publish=run_publish,apply=args.apply,workers=args.workers),
                    process_unova)
    print(json.dumps(results,indent=2))
    if any(r.get('status')=='error' for r in results.values()):raise SystemExit(1)
if __name__=='__main__':main()
