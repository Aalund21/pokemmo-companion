"""Change an existing marker coordinate through its verified immutable index path.
No full source package required; read-only plan by default. Unchanged branches
are trusted from the already verified active release, not re-audited here.
"""
import argparse, json, os
from incremental_map_store import REGIONS, DIGEST, MAX_BLOB, encode, sha, segment
from incremental_map_uploader import object_key, release_key, ensure_object, get_verified, client_config, IntegrityError
from incremental_map_activate import ACTIVE, active, parse_pointer
from incremental_map_publish import check_conditions


def patch_marker(root, read, region, section, ordinal, expected_leaf, x, z):
    if region not in REGIONS or type(ordinal) is not int or ordinal < 0 or not isinstance(expected_leaf,str) or not DIGEST.fullmatch(expected_leaf):
        raise ValueError('Invalid marker target')
    segment(section)
    if any(type(v) is not int or abs(v)>100000 for v in (x,z)): raise ValueError('Invalid coordinates')
    new={}; visited=set()
    def checked(ref,kind):
        if not isinstance(ref,dict) or set(ref)!={'sha256','bytes','kind'} or ref['kind']!=kind or not isinstance(ref['sha256'],str) or not DIGEST.fullmatch(ref['sha256']) or type(ref['bytes']) is not int or not 1<=ref['bytes']<=MAX_BLOB: raise IntegrityError('Invalid index reference')
        digest=ref['sha256'];raw=read(digest,ref['bytes'])
        if len(raw)!=ref['bytes'] or sha(raw)!=digest: raise IntegrityError('Invalid object digest or length')
        visited.add(digest);return json.loads(raw)
    def save(value,old):
        raw=encode(value);digest=sha(raw)
        if len(raw)>MAX_BLOB: raise IntegrityError('Patched object too large')
        if digest==old['sha256']:return old
        new[digest]=raw;return {'sha256':digest,'bytes':len(raw),'kind':old['kind']}
    def walk(ref,parts,allow_shard=True):
        if not parts:
            markers=checked(ref,'data')
            if ref['sha256']!=expected_leaf: raise IntegrityError('Marker data changed')
            if not isinstance(markers,list) or ordinal>=len(markers) or not isinstance(markers[ordinal],dict):raise IntegrityError('Marker not found')
            marker=markers[ordinal]
            if not all(type(marker.get(k)) is int for k in ('x','z')):raise IntegrityError('Marker has no integer coordinates')
            markers[ordinal]={**marker,'x':x,'z':z}
            return save(markers,ref)
        node=checked(ref,'index');name=parts[0]
        if not isinstance(node,dict) or node.get('schema')!=1:raise IntegrityError('Invalid index schema')
        if set(node)=={'schema','shards'} and allow_shard and isinstance(node['shards'],dict):
            key=sha(name.encode())[:2]
            if key not in node['shards']:raise IntegrityError('Missing shard')
            node['shards'][key]=walk(node['shards'][key],parts,False)
        elif set(node)=={'schema','children'} and isinstance(node['children'],dict):
            if name not in node['children']:raise IntegrityError('Missing path')
            node['children'][name]=walk(node['children'][name],parts[1:])
        else:raise IntegrityError('Invalid index shape')
        return save(node,ref)
    target=walk(root,['regions',region,'sections',section,'markers'])
    return target,new,len(visited)


def run(client,bucket,*,expected_release,region,section,ordinal,expected_leaf,x,z,apply=False):
    if not isinstance(expected_release,str) or not DIGEST.fullmatch(expected_release):raise ValueError('Exact active release digest required')
    old,tag=active(client,bucket)
    if old is None or sha(old)!=expected_release:raise IntegrityError('Active release changed; no writes attempted')
    if not get_verified(client,bucket,release_key(expected_release),old):raise IntegrityError('Active release descriptor missing')
    def read(digest,size):
        response=client.get_object(Bucket=bucket,Key=object_key(digest));stream=response['Body']
        try:
            if response.get('ContentLength')!=size:raise IntegrityError('Unexpected object length')
            return stream.read(size+1)
        finally:stream.close()
    root,new,visited=patch_marker(parse_pointer(old),read,region,section,ordinal,expected_leaf,x,z)
    raw=encode(root);parse_pointer(raw);target=sha(raw)
    result={'previousRelease':expected_release,'release':target,'readPathObjects':visited,'candidateObjects':len(new),'candidateBytes':sum(map(len,new.values())),'uploadedObjects':0,'uploadedBytes':0,'pointerWritten':False,'activated':False}
    if not apply:return result
    if raw==old:
        if active(client,bucket)[0]!=old:raise IntegrityError('Active release changed')
        return dict(result,activated=True)
    check_conditions(client,bucket)
    for digest,body in new.items():
        if ensure_object(client,bucket,object_key(digest),body,True)=='uploaded':
            result['uploadedObjects']+=1;result['uploadedBytes']+=len(body)
    ensure_object(client,bucket,release_key(target),raw,True)
    client.put_object(Bucket=bucket,Key=ACTIVE,Body=raw,ContentType='application/json',Metadata={'sha256':target},IfMatch=tag)
    if active(client,bucket)[0]!=raw:raise IntegrityError('Activation not confirmed')
    return dict(result,activated=True,pointerWritten=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--expected-release',required=True);p.add_argument('--region',required=True,choices=sorted(REGIONS));p.add_argument('--section',required=True);p.add_argument('--ordinal',required=True,type=int);p.add_argument('--expected-leaf',required=True);p.add_argument('--x',required=True,type=int);p.add_argument('--z',required=True,type=int);p.add_argument('--apply',action='store_true')
    a=p.parse_args();client,bucket=client_config(os.environ);print(json.dumps(run(client,bucket,**vars(a)),indent=2))
