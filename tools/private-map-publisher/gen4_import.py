"""One private, checksum-bound handoff to the standard four-region queue."""
import json
import tempfile
from pathlib import Path
from incremental_map_queue import (active_id, read_approval, parse_manifest, sha,
                                   missing, submit, QueueError, PREFIX)
OLD='4bc0095d16f378fc20d2db09ca4b64719604d70c5b6838540fb8f9bba65be5bf'
SOURCE='62a1157c5805ae330b3661e22a54d3f0ad0f1f6792dc82d5cf54ede576953bfd'
TARGET='432c2e2e59933adb9dbbce188161e9a121a8516450e0389e950ffbe573fb90aa'
SIZE=49542079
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
                    ContentMD5='iBa3H9fN74+jIhaAdeyMjg==',ContentType='application/octet-stream',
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
