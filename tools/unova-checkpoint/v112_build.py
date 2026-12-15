"""Slope continuity review: unique sampled planes reachable from v111 anchors.
No graph promotion. Run in an extracted v111 directory with the private White ROM path."""
from pathlib import Path
import json,sys,collections,itertools,csv
import numpy as np
from v101_rom_reader import Rom,map_container
from nitro_static_models_v6 import model
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();start=h.index('const D=')+8;D,n=json.JSONDecoder().raw_decode(h[start:]);end=start+n
assert 'winterSlopeContinuityReview' not in D
src=(Q/'v101_winter_build.py').read_text();exec(src[src.index('def supports('):src.index('model_results=')]);src=(Q/'v110_build.py').read_text();exec(src[src.index('def surfaces('):src.index('slopes=[];offsets=')]);src=(Q/'v111_build.py').read_text();exec(src[src.index('def neighbor('):src.index("for m,v in P['models'].items():")])
r=Rom(sys.argv[1]);maps=r.narc('/a/0/0/8');r.close();P=D['winterPermissionReview'];W=D['winterSlopePlaneReview'];base={(a['model'],a['layer'],a['tile']):tuple(a['plane']) for a in W['rows'] if a['plane'] is not None};rows=[];edges=[];off=[(0,0),(-4,0),(4,0),(0,-4),(0,4),(-8,0),(8,0),(0,-8),(0,8),(-4,-4),(-4,4),(4,-4),(4,4)]+[(dx*8+q*dz,dz*8+q*dx) for dx,dz in [(-1,0),(1,0),(0,-1),(0,1)] for q in [-4,4]]
def equal(a,b):return max(abs(x-y) for x,y in zip(a,b))<.05
def reach(graph,seeds,allowed):
 dist={s:0 for s in sorted(seeds) if s in allowed};queue=collections.deque(dist)
 while queue:
  u=queue.popleft()
  for v in sorted(graph[u]):
   if v in allowed and v not in dist:dist[v]=dist[u]+1;queue.append(v)
 return dist
for m,v in P['models'].items():
 wm,_,_=map_container(maps[v['winterModel']]);mesh=np.concatenate([verts[:,:,:3] for _,verts in model(wm)]);group=[a for a in W['rows'] if a['model']==m];xz=[(a['tile']%32*16-248+dx,a['tile']//32*16-248+dz) for a in group for dx,dz in off];sur=surfaces(mesh,xz);planes={};bytile={};seeds=set();graph=collections.defaultdict(set)
 for i,a in enumerate(group):
  t=a['native'];key=(m,a['layer'],a['tile']);hs=sur[i*len(off):(i+1)*len(off)];opts=[]
  if t[2] in (3,14,15) and not t[3]&~(8|128):
   for c,l,u in itertools.product(hs[0],hs[1],hs[3]):
    plane=(c,(c-l)/4,(c-u)/4)
    if abs(plane[1])+abs(plane[2])<.05 or max(abs(plane[1]),abs(plane[2]))>2:continue
    if not all(any(abs(y-height(plane,x,z))<=.25 for y in hh) for (x,z),hh in zip(off,hs)):continue
    if not any(equal(plane,p) for p in opts):opts.append(plane)
  for k,plane in enumerate(opts):
   pid=(*key,k);planes[pid]=plane
   if key in base and equal(plane,base[key]):seeds.add(pid)
  bytile[key]=[(*key,k) for k in range(len(opts))]
 for pid,plane in planes.items():
  mm,j,tile,k=pid
  for dx,dz in [(1,0),(0,1)]:
   for qid in bytile.get((m,j,neighbor(tile,dx,dz)),[]):
    aa=edge_samples(tile,dx,dz,plane);bb=edge_samples(qid[2],-dx,-dz,planes[qid])[::-1]
    if all(np.linalg.norm(np.array(a)-np.array(b))<=.75 for a,b in zip(aa,bb)):
     graph[pid].add(qid);graph[qid].add(pid)
 first=reach(graph,seeds,set(planes));unique=set()
 for ps in bytile.values():
  found=[q for q in ps if q in first]
  if len(found)==1:unique.add(found[0])
 dist=reach(graph,seeds,unique)
 for a in group:
  key=(m,a['layer'],a['tile']);ps=bytile[key];reachable=[q for q in ps if q in first];accepted=[q for q in ps if q in dist];q=accepted[0] if accepted else None
  state='original seed rechecked' if q in seeds else 'unique connected slope-plane hypothesis' if q is not None else 'multiple reachable planes; excluded' if len(reachable)>1 else 'unanchored or ambiguous path; excluded' if ps else 'no eligible full sampled plane'
  rows.append(dict(model=m,layer=key[1],tile=key[2],state=state,plane=planes[q] if q is not None else None,depth=dist[q] if q is not None else None,planeCount=len(ps),reachableCount=len(reachable),priorSeed=key in base))
 for a in sorted(dist):
  for b in sorted(graph[a]):
   if b in dist and a<b:edges.append(dict(model=m,layer=a[1],start=a[2],end=b[2],kind='slope-continuity',newEndpoint=a not in seeds or b not in seeds))
 print(m,len(group),len(planes),len(seeds),len(dist),flush=True)
stats=dict(collections.Counter(a['state'] for a in rows));stats.update(records=len(rows),priorSeeds=len(base),retainedPlanes=sum(a['plane'] is not None for a in rows),newPlanes=sum(a['plane'] is not None and not a['priorSeed'] for a in rows),edges=len(edges),newEndpointEdges=sum(a['newEndpoint'] for a in edges),maxDepth=max((a['depth'] for a in rows if a['depth'] is not None),default=0));print(stats,flush=True)
D['winterSlopeContinuityReview']=dict(stats=stats,rows=rows,edges=edges,policy='All 21 sample positions fit the plane. A plane must be the sole seed-reachable plane at its tile and connected to a rechecked v111 seed without passing through ambiguous tiles. Render-only hypotheses; no movement permission or default graph changes.')
h=h[:start]+json.dumps(D,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v111','review v112',1);anchor='<option value="planes">Anchored slope planes</option>';assert h.count(anchor)==1;h=h.replace(anchor,anchor+'<option value="continuity">Connected slope planes</option>');old="return mode==='planes'?";assert h.count(old)==1;h=h.replace(old,"return mode==='continuity'?D.winterSlopeContinuityReview.rows.filter(t=>t.model===String(r.model)&&t.layer===j).map(t=>({tile:t.tile,good:!!t.plane,t:{...t,status:t.state+(t.depth===null?'':' · seed distance '+t.depth),heights:t.plane}})):mode==='planes'?");p.write_text(h)
for name,items in [('plane',rows),('edge',edges)]:
 with (Q/f'v112_slope_{name}_audit.csv').open('w',newline='') as f:
  if items:w=csv.DictWriter(f,fieldnames=list(items[0]));w.writeheader();w.writerows(items)
with (Q/'README.txt').open('a') as f:f.write(f'\nV112: conservative winter slope continuity audit. {stats}. No graph promotion.\n')
