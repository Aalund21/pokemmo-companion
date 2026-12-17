"""Trusted, one-shot private Unova archive publisher. No writes without --apply."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile
from incremental_map_queue import QueueError, digest, sha, unique_pairs, missing, MAX_SOURCE

BASE = 'maps/v1/unova/'
APPROVED = BASE + 'inbox/approved.json'
ACTIVE = BASE + 'active.json'

def encode(obj):
    return json.dumps(obj, separators=(',', ':')).encode('utf-8')

def parse(raw, approval=False):
    try:
        if not isinstance(raw, bytes) or not 1 <= len(raw) <= 512:
            raise QueueError('Invalid pointer length')
        obj=json.loads(raw.decode('utf-8'), object_pairs_hook=unique_pairs)
        if not isinstance(obj, dict) or not digest(obj.get('sha256')) or type(obj.get('bytes')) is not int or not 22 <= obj['bytes'] <= MAX_SOURCE:
            raise QueueError('Invalid archive descriptor')
        canonical={'sha256':obj['sha256'],'bytes':obj['bytes'],'kind':'unova-zip'}
        if approval:
            if type(obj.get('schema')) is not int or obj['schema'] != 1 or ('expectedRelease' not in obj) or (obj['expectedRelease'] is not None and not digest(obj['expectedRelease'])):
                raise QueueError('Invalid approval expectation')
            canonical={'schema':1,**canonical,'expectedRelease':obj['expectedRelease']}
        if encode(canonical)!=raw:
            raise QueueError('Noncanonical descriptor')
        return canonical
    except (ValueError, UnicodeError) as exc:
        raise QueueError('Invalid archive descriptor JSON') from exc

def key(pin): return BASE+'archives/'+pin['sha256']+'.zip'

def read_small(client,bucket,name,approval=False):
    try: r=client.get_object(Bucket=bucket,Key=name)
    except Exception as exc:
        if missing(exc): return None,None
        raise
    body=r['Body']
    try:
        length=r.get('ContentLength')
        if type(length) is not int or not 1<=length<=512: raise QueueError('Invalid descriptor length')
        raw=body.read(length+1);tag=r.get('ETag')
        if len(raw)!=length or not isinstance(tag,str) or not tag: raise QueueError('Invalid descriptor response')
        return parse(raw,approval),tag
    finally: body.close()

def active_id(client,bucket):
    pin,tag=read_small(client,bucket,ACTIVE)
    return (pin['sha256'] if pin else None),tag

def validate_archive(path,pin,reader_dir):
    """Use the exact existing server reader, not the embedded archive HTML."""
    reader=Path(reader_dir).resolve(strict=True)/'beta-unova-map-active.cjs'
    if not reader.is_file(): raise QueueError('Trusted beta reader not found')
    js="""const fs=require('node:fs');const {snapshot}=require(process.argv[1]);
const pin=JSON.parse(process.argv[3]);snapshot(fs.readFileSync(process.argv[2]),pin).then(x=>{
 if(x.release!==pin.sha256)throw Error('release mismatch');
 console.log(JSON.stringify({release:x.release,images:x.index.imageCount}));
}).catch(()=>{process.exitCode=1});"""
    run=subprocess.run(['node','-e',js,str(reader),str(path),json.dumps(pin)],capture_output=True,text=True,timeout=120)
    if run.returncode: raise QueueError('Trusted beta reader rejected archive')
    result=json.loads(run.stdout)
    if result.get('release')!=pin['sha256'] or type(result.get('images')) is not int or result['images']<1:
        raise QueueError('Unconfirmed archive validation')
    return result

def verify_bytes(source,pin):
    if len(source)!=pin['bytes'] or sha(source)!=pin['sha256']: raise QueueError('Archive digest or length mismatch')

def stage_source(client,bucket,pin,source,verify):
    if verify(client,bucket,key(pin),source):return
    try:
        client.put_object(Bucket=bucket,Key=key(pin),Body=source,ContentType='application/zip',
                          Metadata={'sha256':pin['sha256']},IfNoneMatch='*')
    except Exception as exc:
        if str(getattr(exc,'response',{}).get('Error',{}).get('Code','')) not in ('PreconditionFailed','412'):raise
    if not verify(client,bucket,key(pin),source):raise QueueError('Archive staging not confirmed')

def submit(client,bucket,path,*,expected_source,expected_release,validate,verify,probe,apply=False):
    if not digest(expected_source) or (expected_release is not None and not digest(expected_release)):raise QueueError('Invalid expected digest')
    with Path(path).open('rb') as stream:source=stream.read(MAX_SOURCE+1)
    pin={'sha256':expected_source,'bytes':len(source),'kind':'unova-zip'}
    parse(encode(pin));verify_bytes(source,pin)
    with tempfile.TemporaryDirectory(prefix='private-unova-review-') as tmp:
        candidate=Path(tmp)/'candidate.zip';candidate.write_bytes(source);validate(candidate,pin)
    approval={'schema':1,**pin,'expectedRelease':expected_release}
    if not apply:return {'status':'review','approval':approval}
    current,_=active_id(client,bucket)
    if current==pin['sha256']:return {'status':'already-active','release':current}
    if current!=expected_release:return {'status':'conflict','activeRelease':current}
    prior,tag=read_small(client,bucket,APPROVED,True)
    if prior==approval:
        if not verify(client,bucket,key(pin),source):raise QueueError('Approved archive missing')
        return {'status':'already-queued','release':pin['sha256']}
    if prior and prior['expectedRelease']==current and prior['sha256']!=current:
        return {'status':'pending-conflict','pendingRelease':prior['sha256']}
    probe(client,bucket);stage_source(client,bucket,pin,source,verify)
    if active_id(client,bucket)[0]!=current:return {'status':'conflict'}
    raw=encode(approval);condition={'IfMatch':tag} if tag else {'IfNoneMatch':'*'}
    client.put_object(Bucket=bucket,Key=APPROVED,Body=raw,ContentType='application/json',Metadata={'sha256':sha(raw)},**condition)
    if read_small(client,bucket,APPROVED,True)[0]!=approval:raise QueueError('Approval not confirmed')
    return {'status':'queued','release':pin['sha256']}

def run_once(client,bucket,*,validate,probe,apply=False):
    approval,approval_tag=read_small(client,bucket,APPROVED,True)
    if approval is None:return {'status':'idle'}
    current,active_tag=active_id(client,bucket)
    if current==approval['sha256']:return {'status':'already-active','release':current}
    if current!=approval['expectedRelease']:return {'status':'conflict','activeRelease':current}
    pin={k:approval[k] for k in ('sha256','bytes','kind')}
    r=client.get_object(Bucket=bucket,Key=key(pin));body=r['Body']
    try:
        if r.get('ContentLength')!=pin['bytes']:raise QueueError('Archive length mismatch')
        source=body.read(pin['bytes']+1);verify_bytes(source,pin)
    finally:body.close()
    with tempfile.TemporaryDirectory(prefix='private-unova-update-') as tmp:
        candidate=Path(tmp)/'candidate.zip';candidate.write_bytes(source);validate(candidate,pin)
    if read_small(client,bucket,APPROVED,True)!=(approval,approval_tag):return {'status':'approval-changed'}
    if not apply:return {'status':'ready','release':pin['sha256']}
    probe(client,bucket)
    if active_id(client,bucket)!=(current,active_tag):return {'status':'conflict'}
    if read_small(client,bucket,APPROVED,True)!=(approval,approval_tag):return {'status':'approval-changed'}
    raw=encode(pin);condition={'IfMatch':active_tag} if active_tag else {'IfNoneMatch':'*'}
    client.put_object(Bucket=bucket,Key=ACTIVE,Body=raw,ContentType='application/json',Metadata={'sha256':pin['sha256']},**condition)
    if active_id(client,bucket)[0]!=pin['sha256']:raise QueueError('Activation not confirmed')
    return {'status':'activated','release':pin['sha256']}

def main():
    from incremental_map_uploader import client_config,get_verified
    from incremental_map_publish import check_conditions
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--reader-dir',required=True,help='Trusted checked-out beta v5-preview directory')
    sub=p.add_subparsers(dest='command',required=True);run=sub.add_parser('run');run.add_argument('--apply',action='store_true')
    add=sub.add_parser('submit');add.add_argument('archive',type=Path);add.add_argument('--source-sha256',required=True);add.add_argument('--apply',action='store_true')
    group=add.add_mutually_exclusive_group(required=True);group.add_argument('--initial',action='store_true');group.add_argument('--expected-release')
    args=p.parse_args();client,bucket=client_config(os.environ) if args.command=='run' or args.apply else (None,None)
    validator=lambda path,pin:validate_archive(path,pin,args.reader_dir)
    if args.command=='run':result=run_once(client,bucket,validate=validator,probe=check_conditions,apply=args.apply)
    else:result=submit(client,bucket,args.archive,expected_source=args.source_sha256,expected_release=args.expected_release,validate=validator,verify=get_verified,probe=check_conditions,apply=args.apply)
    print(json.dumps(result,indent=2))
if __name__=='__main__':main()
