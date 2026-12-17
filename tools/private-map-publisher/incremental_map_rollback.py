"""Restore an already staged release by ID, without a local map package or object uploads."""
import argparse
import json
import os
from incremental_map_store import DIGEST, MAX_BLOB, sha, tree_entries, restore
from incremental_map_uploader import object_key, release_key, IntegrityError, client_config
from incremental_map_activate import ACTIVE, active, parse_pointer


def rollback(client, bucket, *, target, expected_release, apply=False):
    if not all(isinstance(d,str) and DIGEST.fullmatch(d) for d in (target,expected_release)):
        raise ValueError('Two exact release digests required')
    previous, tag = active(client,bucket)
    if previous is None or sha(previous)!=expected_release:
        raise IntegrityError('Active release changed; no writes attempted')
    def verified(key,digest,limit):
        response=client.get_object(Bucket=bucket,Key=key)
        stream=response['Body']
        try:
            length=response.get('ContentLength')
            if type(length) is not int or not 1<=length<=limit:
                raise IntegrityError('Invalid stored object length')
            raw=stream.read(length+1)
            if len(raw)!=length or sha(raw)!=digest:
                raise IntegrityError('Stored object digest mismatch')
            return raw
        finally: stream.close()
    raw=verified(release_key(target),target,512)
    root=parse_pointer(raw)
    cache={}; total=0
    def read(digest):
        nonlocal total
        if digest not in cache:
            if len(cache)>=100000: raise IntegrityError('Too many release objects')
            data=verified(object_key(digest),digest,MAX_BLOB)
            total+=len(data)
            if total>256*1024*1024: raise IntegrityError('Release verification exceeds memory budget')
            cache[digest]=data
        return cache[digest]
    restore(tree_entries(root,read),read)
    result={'targetRelease':target,'previousRelease':expected_release,'verifiedObjects':len(cache),'verifiedBytes':total,'uploadedMapObjects':0,'pointerWritten':False,'activated':False}
    if not apply: return result
    if raw!=previous:
        client.put_object(Bucket=bucket,Key=ACTIVE,Body=raw,ContentType='application/json',Metadata={'sha256':target},IfMatch=tag)
        result['pointerWritten']=True
    if active(client,bucket)[0]!=raw: raise IntegrityError('Activation not confirmed')
    return dict(result,activated=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--target',required=True);p.add_argument('--expected-release',required=True)
    p.add_argument('--apply',action='store_true',help='Explicitly change the active pointer')
    a=p.parse_args();client,bucket=client_config(os.environ)
    print(json.dumps(rollback(client,bucket,target=a.target,expected_release=a.expected_release,apply=a.apply),indent=2))
