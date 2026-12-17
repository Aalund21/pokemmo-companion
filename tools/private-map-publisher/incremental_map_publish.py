"""On-demand private Railway map publishing. Offline by default; no credential files or deletions."""
import argparse
import json
import os
import secrets
from pathlib import Path
from botocore.exceptions import ClientError
from incremental_map_store import split, release_tree, sha, encode, DIGEST
from incremental_map_overview import augment
from incremental_map_uploader import client_config, preflight, error_code, get_verified, IntegrityError
from incremental_map_activate import publish, active


def check_conditions(client, bucket):
    """Test actual provider semantics in an isolated, tiny, non-map namespace."""
    key = 'maps/v1/capability-checks/' + secrets.token_hex(16) + '.json'
    first, second = b'{"probe":1}', b'{"probe":2}'
    def put(raw, **condition):
        return client.put_object(Bucket=bucket, Key=key, Body=raw,
                                 ContentType='application/json', Metadata={'sha256':sha(raw)}, **condition)
    def read():
        response = client.get_object(Bucket=bucket, Key=key)
        body = response['Body']
        try:
            raw = body.read(65)
            tag = response.get('ETag')
            if len(raw)>64 or response.get('ContentLength')!=len(raw) or not isinstance(tag,str) or not tag:
                raise IntegrityError('Capability check returned invalid object')
            return raw, tag
        finally:
            body.close()
    def reject(raw, **condition):
        try: put(raw, **condition)
        except ClientError as exc:
            if error_code(exc) in ('PreconditionFailed','412'): return
            raise
        raise IntegrityError('Provider accepted a conflicting conditional write; no maps published')
    put(first, IfNoneMatch='*')
    raw, old = read()
    if raw!=first: raise IntegrityError('Capability check readback failed')
    reject(second, IfNoneMatch='*')
    if read()!=(first,old): raise IntegrityError('Create-only write was not preserved')
    put(second, IfMatch=old)
    raw, new = read()
    if raw!=second or new==old: raise IntegrityError('Compare-and-swap readback failed')
    reject(first, IfMatch=old)
    if read()!=(second,new): raise IntegrityError('Stale write was not rejected')
    return {'conditionalCreate':True,'conditionalReplace':True,'staleWriteRejected':True}


def prepare(path, expected_sha):
    if not DIGEST.fullmatch(expected_sha): raise ValueError('Expected source SHA-256 required')
    with Path(path).open('rb') as stream: source=stream.read(100*1024*1024+1)
    if len(source)>100*1024*1024 or sha(source)!=expected_sha: raise IntegrityError('Preview SHA-256 mismatch or size exceeded')
    text=source.decode('utf-8'); start=text.index('const D=')+len('const D=')
    data,length=json.JSONDecoder().raw_decode(text[start:])
    if text[start+length:start+length+1]!=';': raise IntegrityError('Unexpected preview data boundary')
    if not all('overview' in r for r in data['regions'].values()): data=augment(data)
    root, store=release_tree(*split(data))
    digests=preflight(root,store)
    return root,store,{'release':sha(encode(root)),'objects':len(digests),'objectBytes':sum(len(store[d]) for d in digests),'sections':sum(len(r['sections']) for r in data['regions'].values())}


def run_publish(root, store, client, bucket, expected_release, workers=8):
    # A stale expectation must not even create a compatibility-check object.
    prior,_=active(client,bucket)
    if (sha(prior) if prior else None)!=expected_release: raise IntegrityError('Active release changed; no writes attempted')
    checks=check_conditions(client,bucket)
    result=publish(root,store,client,bucket,expected_release=expected_release,workers=workers)
    return dict(result,providerChecks=checks)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('preview',type=Path);p.add_argument('--source-sha256',required=True)
    p.add_argument('--publish',action='store_true',help='Explicitly stage and activate private data')
    g=p.add_mutually_exclusive_group();g.add_argument('--initial',action='store_true');g.add_argument('--expected-release')
    p.add_argument('--workers',type=int,default=8)
    a=p.parse_args()
    if a.publish and not (a.initial or a.expected_release):p.error('Publish requires --initial or --expected-release')
    if a.expected_release and not DIGEST.fullmatch(a.expected_release):p.error('Invalid previous release digest')
    if not 1<=a.workers<=16:p.error('Workers must be 1–16')
    root,store,plan=prepare(a.preview,a.source_sha256)
    if not a.publish:
        print(json.dumps(dict(plan,mode='offline-plan',activated=False),indent=2));return
    client,bucket=client_config(os.environ)
    print(json.dumps(run_publish(root,store,client,bucket,a.expected_release,a.workers),indent=2))

if __name__=='__main__':main()
