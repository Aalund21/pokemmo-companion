"""Audit winter seams for walking/slope endpoints and cross-layer hypotheses. No graph promotion."""
from pathlib import Path
import json,sys,csv,collections,base64,struct
import numpy as np
from v101_rom_reader import Rom,map_container
from nitro_static_models_v6 import model
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n
assert 'winterBoundaryReview' not in d
src=(Q/'v101_winter_build.py').read_text();exec(src[src.index('def supports('):src.index('model_results=')]);src=(Q/'v111_build.py').read_text();exec(src[src.index('def neighbor('):src.index("for m,v in P['models'].items():")])
R={r['key']:r for r in d['seasonReview']['records']};W=d['winterJourneyReview'];S=d['winterSlopeJourneyReview'];P=d['winterPermissionReview'];planes={(a['model'],a['layer'],a['tile']):a['plane'] for a in d['winterSlopeContinuityReview']['rows'] if a['plane'] is not None};F={tuple(x) for x in W['walkNodes']};N={tuple(x) for x in S['nodes']};old={frozenset(map(tuple,e)) for e in W['walkingEdges']+S['edges']+S['flatEdges']};ice={frozenset(map(tuple,e)) for e in d['winterIceOffsetReview']['seams']};r=Rom(sys.argv[1]);maps=r.narc('/a/0/0/8');r.close();mesh={};raw={}
for m,v in P['models'].items():
 wm,layers,_=map_container(maps[v['winterModel']]);mesh[m]=np.concatenate([v[:,:,:3] for _,v in model(wm)])
 for j,l in enumerate(layers):raw[m,j]=l['tiles'];assert raw[m,j]==list(struct.iter_unpack('<4H',base64.b64decode(v['layers'][j]['raw'])))
def modelkey(u):return str(R[u[0]]['model'])
def plane(u):
 m=modelkey(u);j,t=u[1:]
 if u in N:return planes[m,j,t]
 if u in F:return (d['winterMovementReview']['models'][m]['layers'][j]['points'][str(t)],0,0)
def kind(u):return 'slope' if u in N else 'walk' if u in F else 'excluded'
def geom(u,v,dx,dz):
 a,b=plane(u),plane(v)
 if a is None or b is None:return False,None
 aa=edge_samples(u[2],dx,dz,a);bb=edge_samples(v[2],-dx,-dz,b)[::-1]; # compare sample heights at the same transverse offsets
 diff=max(abs(x[1]-y[1]) for x,y in zip(aa,bb))
 if diff>.75:return False,round(diff,3)
 for node,pl,sx,sz in [(u,a,dx,dz),(v,b,-dx,-dz)]:
  x,_,z=center(node[2],0);pts=[(x+sx*t+q*sz,height(pl,sx*t+q*sz,sz*t+q*sx),z+sz*t+q*sx) for t in (2,4,6,7.9) for q in (-4,0,4)]
  pending[modelkey(node)].append((len(rows),pts))
 return True,round(diff,3)
rows=[];seen=set();candidates=[];pending=collections.defaultdict(list)
def audit(u,v,dx,dz,scope):
 e=frozenset((u,v));assert e not in seen;seen.add(e);a,b=raw[modelkey(u),u[1]][u[2]],raw[modelkey(v),v[1]][v[2]];ok,delta=geom(u,v,dx,dz);existing=e in old;status='existing walking edge' if existing else 'existing ice seam (directional only)' if e in ice else 'endpoint excluded' if plane(u) is None or plane(v) is None else 'surface mismatch or unsupported boundary' if not ok else 'cross-layer geometry only; activation unknown' if u[1]!=v[1] else 'new same-layer geometry hypothesis'
 row=dict(start=u,end=v,scope=scope,startKind=kind(u),endKind=kind(v),startNative=a,endNative=b,geometry=ok,boundaryHeightDifference=delta,status=status);rows.append(row)

for a in R.values():
 for b in R.values():
  dx,dz=b['x']-a['x'],b['y']-a['y']
  if a['matrix']!=b['matrix'] or (dx,dz) not in ((1,0),(0,1)):continue
  for j in range(len(P['models'][str(a['model'])]['layers'])):
   for k in range(len(P['models'][str(b['model'])]['layers'])):
    for q in range(32):
     i,t=(q*32+31,q*32) if dx else (992+q,q)
     audit((a['key'],j,i),(b['key'],k,t),dx,dz,'chunk boundary')
# Only adjacent spatial tiles, never same-coordinate overlapping layers. Each layer pair is checked once.
for r in R.values():
 if len(P['models'][str(r['model'])]['layers'])<2:continue
 for t in range(1024):
  u=(r['key'],0,t)
  for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]:
   k=neighbor(t,dx,dz)
   if k is None:continue
   v=(r['key'],1,k)
   if u not in F|N or v not in F|N:continue
   audit(u,v,dx,dz,'internal layer boundary')
for m,items in pending.items():
 samples=[p for _,pts in items for p in pts];checks=supports(mesh[m],samples).reshape(-1,12).all(axis=1)
 for (i,_),ok in zip(items,checks):
  if not ok:
   rows[i]['geometry']=False
   if rows[i]['status'] in ('new same-layer geometry hypothesis','cross-layer geometry only; activation unknown'):rows[i]['status']='surface mismatch or unsupported boundary'
for row in rows:
 if row['status']=='new same-layer geometry hypothesis':candidates.append([row['start'],row['end']])
stats=dict(collections.Counter(x['status'] for x in rows));stats.update(reviewed=len(rows),sameLayerNew=len(candidates),crossLayerGeometry=sum(x['geometry'] and x['start'][1]!=x['end'][1] for x in rows),chunkBoundary=sum(x['scope']=='chunk boundary' for x in rows),internalLayer=sum(x['scope']=='internal layer boundary' for x in rows));print(stats,flush=True)
d['winterBoundaryReview']=dict(stats=stats,rows=rows,candidates=candidates,policy='Three matching transverse edge heights and twelve mesh samples on each side. Candidate only; no cross-layer activation, Surf, ice or routing changes. Matrix placements counted separately.')
h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v113','review v114',1)
a='<option value="seams">Layer crossings</option>';assert h.count(a)==1;h=h.replace(a,a+'<option value="boundaries">Expanded boundary review</option>')
a="return mode==='continuity'?";assert h.count(a)==1;h=h.replace(a,"return mode==='boundaries'?D.winterBoundaryReview.rows.flatMap(t=>[t.start,t.end].filter(u=>u[0]===r.key&&u[1]===j).map(u=>({tile:u[2],good:t.geometry,t:{...t,status:t.status+' · '+t.startKind+' / '+t.endKind+(t.boundaryHeightDifference===null?'':' · edge difference '+t.boundaryHeightDifference)}}))):mode==='continuity'?")
p.write_text(h)
with (Q/'v114_boundary_audit.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
with (Q/'README.txt').open('a') as f:f.write(f'\nV114: expanded winter boundary geometry review. {stats}. No graph promotion.\n')
