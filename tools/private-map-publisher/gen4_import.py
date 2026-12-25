"""One private, checksum-bound handoff to the standard four-region queue."""
import json
import tempfile
from pathlib import Path
from incremental_map_queue import (active_id, read_approval, parse_manifest, sha,
                                   missing, submit, QueueError, PREFIX)
OLD='8888ddf0fa19978fa28d7042b30cab66b2e0aaf418437bd158a98402dc63adda'
SOURCE='5b4070b8f082f74853e779dd18ace5b008b1531a0a6c4974ad6cfb508b5aff62'
TARGET='10eace4c90fa4237a833571b749d58ce133169e7bf064e61ca3f579ebefb289e'
SIZE=18123267
REQUEST='maps/v1/inbox/gen4-'+SOURCE[:12]+'-upload.json'

def stage(client,bucket,read_active,prepare,verify,probe):
    if active_id(client,bucket,read_active)!=OLD:
        return
    prior,_=read_approval(client,bucket)
    if not prior or parse_manifest(prior)['targetRelease']!=OLD:
        return
    key=PREFIX+SOURCE+'.html'
    try:
        obj=client.get_object(Bucket=bucket,Key=key)
    except Exception as exc:
        if not missing(exc):
            raise
        params=dict(Bucket=bucket,Key=key,ContentLength=SIZE,IfNoneMatch='*',
                    ContentMD5='bVHl2jklc3Ttbfn/6BoRLA==',ContentType='application/octet-stream',
                    Metadata={'sha256':SOURCE})
        url=client.generate_presigned_url('put_object',Params=params,ExpiresIn=3600)
        try:
            client.put_object(Bucket=bucket,Key=REQUEST,IfNoneMatch='*',ContentType='application/json',
                              Metadata={},Body=json.dumps({'put':url}).encode())
        except Exception as err:
            if str(getattr(err,'response',{}).get('Error',{}).get('Code','')) not in ('412','PreconditionFailed'):
                raise
        return
    body=obj['Body']
    try:
        if obj['ContentLength']!=SIZE:
            raise QueueError('Unexpected preview size')
        data=body.read(SIZE+1)
    finally:
        body.close()
    if len(data)!=SIZE or sha(data)!=SOURCE:
        raise QueueError('Unexpected preview digest')
    def checked(path,digest):
        result=prepare(path,digest)
        if result[2]['release']!=TARGET:
            raise QueueError('Unexpected render manifest')
        return result
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'candidate.html'
        path.write_bytes(data)
        submit(client,bucket,path,expected_source=SOURCE,expected_release=OLD,read_active=read_active,
               prepare=checked,verify_source=verify,provider_checks=probe,apply=True)
