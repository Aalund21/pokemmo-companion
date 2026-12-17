"""Publish a verified map root using an atomic compare-and-swap, never delete old objects."""
import json
from botocore.exceptions import ClientError
from incremental_map_uploader import stage_remote, release_key, error_code, IntegrityError, get_verified
from incremental_map_store import encode, sha, DIGEST

ACTIVE='maps/v1/active.json'
def parse_pointer(raw):
    if not isinstance(raw, bytes) or not 1 <= len(raw) <= 512: raise IntegrityError('Invalid active pointer size')
    r=json.loads(raw)
    if not isinstance(r,dict) or set(r)!={'sha256','bytes','kind'} or r['kind']!='index' or not isinstance(r['sha256'],str) or not DIGEST.fullmatch(r['sha256']) or type(r['bytes']) is not int or not 1<=r['bytes']<=1048576: raise IntegrityError('Invalid active root')
    canonical=encode({'sha256':r['sha256'],'bytes':r['bytes'],'kind':'index'})
    if canonical!=raw: raise IntegrityError('Noncanonical active pointer')
    return r

def active(client,bucket):
    try: response=client.get_object(Bucket=bucket,Key=ACTIVE)
    except ClientError as exc:
        if error_code(exc) in ('NoSuchKey','NotFound','404'): return None,None
        raise
    body=response['Body']
    try:
        raw=body.read(513)
        if response.get('ContentLength')!=len(raw): raise IntegrityError('Invalid pointer length')
        parse_pointer(raw)
        tag=response.get('ETag')
        if not isinstance(tag,str) or not tag: raise IntegrityError('Missing active pointer ETag')
        return raw,tag
    finally: body.close()

def publish(root,store,client,bucket,*,expected_release,workers=8):
    """expected_release is None for initial activation or the exact prior active digest."""
    raw=encode(root);parse_pointer(raw);target=sha(raw)
    old,tag=active(client,bucket)
    previous=sha(old) if old else None
    if previous!=expected_release: raise IntegrityError('Active release changed; no write attempted')
    staged=stage_remote(root,store,client,bucket,upload=True,workers=workers)
    if staged['release']!=target or not get_verified(client,bucket,release_key(target),raw): raise IntegrityError('Release descriptor not verified')
    if old==raw: return dict(staged,activated=True,pointerWritten=False,previousRelease=previous)
    # Only the small active pointer is mutable; immutable objects are create-only.
    condition={'IfMatch':tag} if tag else {'IfNoneMatch':'*'}
    client.put_object(Bucket=bucket,Key=ACTIVE,Body=raw,ContentType='application/json',Metadata={'sha256':target},**condition)
    actual,_=active(client,bucket)
    if actual!=raw: raise IntegrityError('Activation not confirmed; re-read active release')
    return dict(staged,activated=True,pointerWritten=True,previousRelease=previous)

if __name__=='__main__':
    import argparse,os
    from incremental_map_uploader import client_config
    from incremental_map_store import read_preview,split,release_tree
    from incremental_map_overview import augment
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('preview');g=p.add_mutually_exclusive_group(required=True);g.add_argument('--initial',action='store_true');g.add_argument('--expected-release');p.add_argument('--activate',action='store_true',required=True);a=p.parse_args()
    if a.expected_release is not None and not DIGEST.fullmatch(a.expected_release):p.error('Expected release must be a SHA-256 digest')
    root,store=release_tree(*split(augment(read_preview(a.preview)[1])))
    client,bucket=client_config(os.environ)
    print(json.dumps(publish(root,store,client,bucket,expected_release=a.expected_release),indent=2))
