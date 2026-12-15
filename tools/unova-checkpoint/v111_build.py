"""Disambiguate overlapping winter slope render planes using adjacent flat candidate edges.
Usage: python v111_build.py /path/to/PokemonWhite.nds. Requires v110 directory.
All results are hypotheses, never graph promotions."""
from pathlib import Path
import json,sys,collections,itertools,csv
import numpy as np
from v101_rom_reader import Rom,map_container
from nitro_static_models_v6 import model
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();start=h.index('const D=')+8;D,n=json.JSONDecoder().raw_decode(h[start:]);end=start+n
assert 'winterSlopePlaneReview' not in D
src=(Q/'v101_winter_build.py').read_text();exec(src[src.index('def supports('):src.index('model_results=')]);src=(Q/'v110_build.py').read_text();exec(src[src.index('def surfaces('):src.index('slopes=[];offsets=')])
r=Rom(sys.argv[1]);maps=r.narc('/a/0/0/8');r.close();P=D['winterPermissionReview'];W=D['winterMovementReview'];S=D['winterAccessReview']['slopes'];counts=collections.Counter();rows=[];points={};edges=[];off=[(0,0),(-4,0),(4,0),(0,-4),(0,4),(-8,0),(8,0),(0,-8),(0,8),(-4,-4),(-4,4),(4,-4),(4,4)]
dirs=[(-1,0),(1,0),(0,-1),(0,1)]
def neighbor(tile,dx,dz):
 x,z=tile%32+dx,tile//32+dz
 return z*32+x if 0<=x<32 and 0<=z<32 else None
def height(plane,x,z):return plane[0]+plane[1]*x+plane[2]*z
def edge_samples(tile,dx,dz,plane):
 x,_,z=center(tile,0);return [(x+8*dx+q*dz,height(plane,8*dx+q*dz,8*dz+q*dx),z+8*dz+q*dx) for q in (-4,0,4)]
for m,v in P['models'].items():
 wm,_,_=map_container(maps[v['winterModel']]);mesh=np.concatenate([verts[:,:,:3] for _,verts in model(wm)]);group=[a for a in S if a['model']==m];xz=[(a['tile']%32*16-248+dx,a['tile']//32*16-248+dz) for a in group for dx,dz in off];sur=surfaces(mesh,xz)
 for i,a in enumerate(group):
  hs=sur[i*len(off):(i+1)*len(off)];counts['records']+=1;counts['overlapping']+=any(len(y)>1 for y in hs[:5]);counts['missing']+=any(not y for y in hs[:5]);t=a['winter'];tile=a['tile'];j=a['layer'];safe=t[2] in (3,14,15) and not t[3]&~(8|128);counts['behaviorEligible']+=safe;g=W['models'][m]['layers'][j]['points'];neighbors=[]
  for dx,dz in dirs:
   k=neighbor(tile,dx,dz)
   if k is not None and str(k) in g:neighbors.append((dx,dz,k,g[str(k)]))
  planes=[];state='movement flags or behavior excluded' if not safe else 'no adjacent supported flat tile' if not neighbors else 'no unique supported anchored inclined plane'
  if safe and neighbors:
   counts['adjacentEligible']+=1
   for c,l,u in itertools.product(hs[0],hs[1],hs[3]):
    dx=(c-l)/4;dz=(c-u)/4;plane=(c,dx,dz)
    if abs(dx)+abs(dz)<.05 or max(abs(dx),abs(dz))>2:continue
    if not all(any(abs(y-height(plane,x,z))<=.25 for y in hh) for (x,z),hh in zip(off,hs)):continue
    matching=[k for x,z,k,y in neighbors if all(abs(p[1]-y)<=.75 for p in edge_samples(tile,x,z,plane)) and supports(mesh,edge_samples(tile,x,z,plane)).all()]
    if matching and not any(max(abs(c-p[0][0]),abs(dx-p[0][1]),abs(dz-p[0][2]))<.05 for p in planes):planes.append((plane,matching))
   if len(planes)==1:
    state='unique anchored render-plane hypothesis';plane,matching=planes[0];key=(m,j,tile);points[key]=plane;edges.extend(dict(model=m,layer=j,start=tile,end=k,kind='slope-flat') for k in matching)
   elif len(planes)>1:state='multiple anchored planes; excluded'
  rows.append(dict(model=m,layer=j,tile=tile,native=t,state=state,plane=planes[0][0] if len(planes)==1 else None,anchors=planes[0][1] if len(planes)==1 else [],planeCount=len(planes),sampleMultiplicity=[len(y) for y in hs]))
 # Unique slope planes may share an edge only when all three edge heights agree and mesh supports both sides.
 for (mm,j,tile),plane in list(points.items()):
  if mm!=m:continue
  for dx,dz in [(1,0),(0,1)]:
   k=neighbor(tile,dx,dz);other=points.get((m,j,k))
   if other is None:continue
   aa=edge_samples(tile,dx,dz,plane);bb=edge_samples(k,-dx,-dz,other)[::-1]
   if all(np.linalg.norm(np.array(a)-np.array(b))<=.75 for a,b in zip(aa,bb)) and supports(mesh,aa+bb).all():edges.append(dict(model=m,layer=j,start=tile,end=k,kind='slope-slope'))
 print(m,len(group),len(points),len(edges),flush=True)
stats=dict(counts);stats.update(uniquePlanes=len(points),ambiguousPlanes=sum(x['planeCount']>1 for x in rows),flatLinks=sum(x['kind']=='slope-flat' for x in edges),slopeLinks=sum(x['kind']=='slope-slope' for x in edges));print(stats,flush=True)
D['winterSlopePlaneReview']=dict(stats=stats,rows=rows,edges=edges,policy='Independent geometry-only hypotheses. Unique inclined render plane at 13 points and shared edge supported at three points against a neighboring flat walking candidate; no gameplay slope permission or default routing changes.')
h=h[:start]+json.dumps(D,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v110','review v111',1);anchor='<option value="slopes">Inclined surfaces</option>';assert h.count(anchor)==1;h=h.replace(anchor,anchor+'<option value="planes">Anchored slope planes</option>');old="return mode==='slopes'?W10.slopes";assert h.count(old)==1;h=h.replace(old,"return mode==='planes'?D.winterSlopePlaneReview.rows.filter(t=>t.model===String(r.model)&&t.layer===j).map(t=>({tile:t.tile,good:!!t.plane,t:{...t,status:t.state,heights:t.plane}})):mode==='slopes'?W10.slopes");p.write_text(h)
for name,items in [('plane',rows),('edge',edges)]:
 with (Q/f'v111_slope_{name}_audit.csv').open('w',newline='') as f:
  if items:w=csv.DictWriter(f,fieldnames=list(items[0]));w.writeheader();w.writerows(items)
with (Q/'README.txt').open('a') as f:f.write(f'\nV111: anchored winter slope plane hypotheses. {stats}. No graph promotion.\n')
