"""Private four-region map migration; local only, no network or deletion."""
import hashlib, json, re
from pathlib import Path

REGIONS = {'IPKE','CPUE','BPEE','BPRE'}
SAFE = re.compile(r'[A-Za-z0-9_-]{1,128}\Z')
DIGEST = re.compile(r'[0-9a-f]{64}\Z')
MAX_BLOB = 32*1024*1024
MAX_ENTRIES = 50000

def encode(value):
    return json.dumps(value, ensure_ascii=True, separators=(',', ':'), allow_nan=False).encode('ascii')

def sha(data):
    return hashlib.sha256(data).hexdigest()

def segment(value):
    if not isinstance(value,str) or not SAFE.fullmatch(value):
        raise ValueError('Invalid path segment')
    return value

def read_preview(path):
    source = Path(path).read_text(encoding='utf-8')
    start = source.index('const D=')+len('const D=')
    data, length = json.JSONDecoder().raw_decode(source[start:])
    if source[start+length:start+length+1] != ';':
        raise ValueError('Unexpected preview data boundary')
    return source[:start], data, source[start+length:]

def split(data):
    """Store section layout, markers and collision separately; hash every object."""
    if set(data['regions']) != REGIONS:
        raise ValueError('Unexpected region set')
    entries, objects = {}, {}
    def put(name, value):
        if name in entries: raise ValueError('Duplicate logical path')
        raw=encode(value); digest=sha(raw)
        if len(raw)>MAX_BLOB: raise ValueError('Object too large')
        objects.setdefault(digest,raw); entries[name]={'sha256':digest,'bytes':len(raw)}
    for region, rd in data['regions'].items():
        base='regions/'+segment(region)
        put(base+'/index', {k:v for k,v in rd.items() if k!='sections'})
        for sid, section in rd['sections'].items():
            root=base+'/sections/'+segment(sid)
            put(root+'/layout',{k:v for k,v in section.items() if k not in ('markers','walkGrid','walkGridUnit')})
            if 'markers' in section: put(root+'/markers',section['markers'])
            collision={k:section[k] for k in ('walkGrid','walkGridUnit') if k in section}
            if collision: put(root+'/collision',collision)
    for key, value in data.items():
        if key=='regions': continue
        root='shared/'+segment(key)
        if key=='images':
            for image, payload in value.items(): put(root+'/'+segment(image),payload)
        elif key in ('sprites','facingSprites'):
            for region, sprites in value.items():
                for ident, payload in sprites.items(): put(root+'/'+segment(region)+'/'+segment(ident),payload)
        else: put(root,value)
    manifest={'schema':1,'entries':entries}
    validate(manifest)
    return manifest,objects

def validate(manifest):
    if set(manifest)!= {'schema','entries'} or type(manifest['schema']) is not int or manifest['schema']!=1:
        raise ValueError('Invalid manifest schema')
    entries=manifest['entries']
    if not isinstance(entries,dict) or len(entries)>MAX_ENTRIES: raise ValueError('Invalid entry count')
    sizes={}
    for path, ref in entries.items():
        for part in path.split('/'): segment(part)
        if not isinstance(ref,dict) or set(ref)!= {'sha256','bytes'} or not isinstance(ref['sha256'],str) or not DIGEST.fullmatch(ref['sha256']) or type(ref['bytes']) is not int or not 0<ref['bytes']<=MAX_BLOB:
            raise ValueError('Invalid object reference')
        if sizes.setdefault(ref['sha256'],ref['bytes'])!=ref['bytes']: raise ValueError('Conflicting sizes')
    return sizes

def restore(manifest, read):
    validate(manifest)
    data={'regions':{}}
    for path, ref in manifest['entries'].items():
        raw=read(ref['sha256'])
        if len(raw)!=ref['bytes'] or sha(raw)!=ref['sha256']: raise ValueError('Object integrity failure')
        value=json.loads(raw); parts=path.split('/')
        if parts[0]=='regions' and len(parts) in (3,5) and parts[1] in REGIONS:
            rd=data['regions'].setdefault(parts[1],{'sections':{}})
            if parts[2]=='index' and len(parts)==3: rd.update(value)
            elif parts[2]=='sections' and len(parts)==5:
                section=rd['sections'].setdefault(parts[3],{})
                if parts[4] in ('layout','collision'): section.update(value)
                elif parts[4]=='markers': section['markers']=value
                else: raise ValueError('Unexpected section part')
            else: raise ValueError('Unexpected region path')
        elif parts[0]=='shared' and len(parts)==2: data[parts[1]]=value
        elif parts[0]=='shared' and len(parts)==3 and parts[1]=='images': data.setdefault('images',{})[parts[2]]=value
        elif parts[0]=='shared' and len(parts)==4 and parts[1] in ('sprites','facingSprites'): data.setdefault(parts[1],{}).setdefault(parts[2],{})[parts[3]]=value
        else: raise ValueError('Unexpected logical path')
    return data

def plan(previous, current):
    old,new=validate(previous),validate(current)
    added=sorted(set(new)-set(old)); changed=sorted(k for k,v in current['entries'].items() if previous['entries'].get(k)!=v)
    removed=sorted(set(previous['entries'])-set(current['entries']))
    return {'newObjects':added,'newBytes':sum(new[k] for k in added),'changedPaths':changed,'removedPaths':removed,'release':sha(encode(current)),'previousRelease':sha(encode(previous))}

def release_tree(manifest, objects):
    """Build immutable, sharded indexes. Existing objects are never overwritten."""
    validate(manifest)
    store=dict(objects); tree={}
    for path,ref in manifest['entries'].items():
        node=tree; parts=path.split('/')
        for part in parts[:-1]: node=node.setdefault(part,{})
        if parts[-1] in node: raise ValueError('Path collision')
        node[parts[-1]]={'leaf':ref}
    def save(value):
        raw=encode(value); digest=sha(raw); store.setdefault(digest,raw)
        return {'sha256':digest,'bytes':len(raw),'kind':'index'}
    def index(children):
        if len(children)<=64: return save({'schema':1,'children':children})
        shards={}
        for name,ref in children.items(): shards.setdefault(sha(name.encode())[:2],{})[name]=ref
        return save({'schema':1,'shards':{k:save({'schema':1,'children':v}) for k,v in sorted(shards.items())}})
    def walk(node):
        children={}
        for k,v in sorted(node.items()):
            children[k]=dict(v['leaf'],kind='data') if set(v)=={'leaf'} else walk(v)
        return index(children)
    root=walk(tree)
    return root,store

def tree_entries(root,read):
    """Verify every index and resolve logical paths; never fetch arbitrary URLs."""
    entries={}; active=set()
    def walk(ref,prefix,depth):
        if depth>16 or ref.get('kind')!='index': raise ValueError('Invalid index')
        digest=ref['sha256']; raw=read(digest)
        if digest in active or len(raw)!=ref['bytes'] or sha(raw)!=digest: raise ValueError('Index integrity failure')
        active.add(digest)
        node=json.loads(raw)
        if node.get('schema')!=1: raise ValueError('Invalid index schema')
        if set(node)=={'schema','shards'}:
            for k,child in node['shards'].items(): segment(k); walk(child,prefix,depth+1)
        elif set(node)=={'schema','children'}:
            for name,child in node['children'].items():
                path=prefix+segment(name)
                if child.get('kind')=='data':
                    if path in entries or len(entries)>=MAX_ENTRIES: raise ValueError('Duplicate or excessive entries')
                    entries[path]={k:v for k,v in child.items() if k!='kind'}
                else: walk(child,path+'/',depth+1)
        else: raise ValueError('Invalid index shape')
        active.remove(digest)
    walk(root,'',0); result={'schema':1,'entries':entries}; validate(result); return result

def stage_release(root, store, directory):
    """Stage only missing immutable objects; never overwrite or activate a release."""
    import os, tempfile
    directory=Path(directory); objects=directory/'objects'; releases=directory/'releases'
    objects.mkdir(parents=True,exist_ok=True); releases.mkdir(parents=True,exist_ok=True)
    # Verify that the complete release can be rebuilt before writing anything.
    restore(tree_entries(root,store.__getitem__),store.__getitem__)
    written=0; written_bytes=0; reused=0
    def immutable(path,raw):
        if path.exists():
            if path.read_bytes()!=raw: raise ValueError('Existing immutable object differs')
            return False
        with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
            temp=Path(f.name);f.write(raw);f.flush();os.fsync(f.fileno())
        try:
            try: os.link(temp,path);return True
            except FileExistsError:
                if path.read_bytes()!=raw: raise ValueError('Existing immutable object differs')
                return False
        finally: temp.unlink(missing_ok=True)
    for digest,raw in store.items():
        if not DIGEST.fullmatch(digest) or sha(raw)!=digest: raise ValueError('Invalid staged object')
        folder=objects/digest[:2];folder.mkdir(exist_ok=True)
        if immutable(folder/digest,raw): written+=1;written_bytes+=len(raw)
        else: reused+=1
    # A release descriptor is committed only after its full dependency set is staged.
    release=encode(root); release_id=sha(release)
    immutable(releases/(release_id+'.json'),release)
    return {'release':release_id,'newObjects':written,'newBytes':written_bytes,'reusedObjects':reused,'activated':False}

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('preview');parser.add_argument('--stage',help='Private local staging directory; no network or activation');args=parser.parse_args()
    _,data,_=read_preview(args.preview);manifest,objects=split(data)
    if restore(manifest,objects.__getitem__)!=data: raise SystemExit('Round-trip mismatch')
    root,store=release_tree(manifest,objects)
    result={'regions':len(data['regions']),'sections':sum(len(r['sections']) for r in data['regions'].values()),'logicalFiles':len(manifest['entries']),'uniqueObjects':len(objects),'objectBytes':sum(map(len,objects.values())),'manifestBytes':len(encode(manifest)),'manifestSha256':sha(encode(manifest)),'treeRoot':root,'totalReleaseObjects':len(store),'totalReleaseBytes':sum(map(len,store.values()))}
    if args.stage: result['staging']=stage_release(root,store,args.stage)
    print(json.dumps(result,indent=2))
