"""Add derived overview coordinates to existing region directories, reusing all terrain objects."""
from incremental_map_store import read_preview,split,release_tree,restore,tree_entries,encode,sha,validate
import copy,json,sys

def augment(data):
    result=copy.deepcopy(data)
    for region,rd in result['regions'].items():
        if 'overview' in rd: raise ValueError('Already migrated')
        source=rd.get('components')
        if source is None:
            source=[{'name':'Regional map','cells':[dict(c,id=sid) for sid,s in rd['sections'].items() if s['matrix']==0 for c in s['cells']]}]
        components=[]
        for comp in source:
            cells=[]
            for c in comp['cells']:
                sid=str(c['id']); image=c.get('image')
                if sid not in rd['sections'] or (image and image not in result['images']): raise ValueError('Invalid overview reference')
                cells.append({**{k:c[k] for k in ('x','z','w','h','image') if k in c},'id':sid})
            if not cells: raise ValueError('Empty overview component')
            components.append({'name':comp['name'],'cells':cells,**({'review':True} if comp.get('review') else {})})
        rd['overview']={'schema':1,'unit':rd.get('unit',32),'components':components}
    return result

def audit(path):
    _,data,_=read_preview(path); prior,objects=split(data);root,old=release_tree(prior,objects)
    revised=augment(data); manifest,payload=split(revised);newroot,new=release_tree(manifest,payload)
    assert restore(tree_entries(newroot,new.__getitem__),new.__getitem__)==revised
    for rd in revised['regions'].values(): del rd['overview']
    assert revised==data
    changed=[k for k,v in manifest['entries'].items() if prior['entries'].get(k)!=v];assert len(changed)==4 and all(k.endswith('/index') for k in changed)
    added=set(new)-set(old);assert all(old[k]==new[k] for k in set(new)&set(old))
    return {'oldRoot':root,'newRoot':newroot,'changedPaths':changed,'newObjects':len(added),'newBytes':sum(len(new[k]) for k in added),'regions':{k:{'components':len(rd['overview']['components']),'cells':sum(len(c['cells']) for c in rd['overview']['components']),'images':len({c['image'] for v in rd['overview']['components'] for c in v['cells'] if c.get('image')})} for k,rd in augment(data)['regions'].items()}}
if __name__=='__main__': print(json.dumps(audit(sys.argv[1]),indent=2))
