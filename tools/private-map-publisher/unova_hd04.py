"""Single-use HD04 import. Only the private publisher can approve or activate it."""
import tempfile
from pathlib import Path
from unova_map_queue import (BASE, APPROVED, active_id, read_small, encode,
                             submit, verify_bytes, missing, QueueError)

OLD = 'd3c4a7052ca0d1180ce1e63c083f2e5697ff13f9ebf04265f22fe8bb67758db7'
PIN = {'sha256':'da6cff90bf1853813c46d17985f1bc8c8963dbed379601e4c86e4f31507ef07f',
       'bytes':70278366,'kind':'unova-zip'}
MD5 = 'kTcF8tZFSXFBS4eqx4qZVg=='
TARGET = BASE+'archives/'+PIN['sha256']+'.zip'
REQUEST = BASE+'inbox/hd04-upload.json'

def prepare(client, bucket, *, validate, verify, probe):
    if active_id(client,bucket)[0] != OLD:
        return
    previous,_ = read_small(client,bucket,APPROVED,True)
    if not previous or previous['sha256'] != OLD or previous['expectedRelease'] is not None:
        return
    try:
        response = client.get_object(Bucket=bucket, Key=TARGET)
    except Exception as exc:
        if not missing(exc):
            raise
        # One immutable, private, short-lived upload instruction. Never log it.
        params = dict(Bucket=bucket, Key=TARGET, ContentLength=PIN['bytes'],
                      ContentMD5=MD5, ContentType='application/zip', IfNoneMatch='*',
                      Metadata={'sha256':PIN['sha256']})
        url = client.generate_presigned_url('put_object', Params=params, ExpiresIn=3600)
        try:
            client.put_object(Bucket=bucket, Key=REQUEST, IfNoneMatch='*',
                              ContentType='application/json', Metadata={},
                              Body=encode({'put':url}))
        except Exception as err:
            if str(getattr(err,'response',{}).get('Error',{}).get('Code','')) not in ('412','PreconditionFailed'):
                raise
        return
    body = response['Body']
    try:
        if response['ContentLength'] != PIN['bytes']:
            raise QueueError('Unexpected HD04 length')
        data = body.read(PIN['bytes']+1)
    finally:
        body.close()
    verify_bytes(data,PIN)
    with tempfile.TemporaryDirectory() as temp:
        archive = Path(temp)/'candidate.zip'
        archive.write_bytes(data)
        submit(client,bucket,archive,expected_source=PIN['sha256'],expected_release=OLD,
               validate=validate,verify=verify,probe=probe,apply=True)
