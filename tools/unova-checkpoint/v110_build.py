"""Audit geometry at ice/shore transitions and inclined terrain. No graph promotion."""
from pathlib import Path
import json,csv,collections,sys,base64,struct
import numpy as np
from v101_rom_reader import Rom,map_container
from nitro_static_models_v6 import model
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n
assert 'winterTransitionReview' not in d
source=(Q/'v101_winter_build.py').read_text();exec(source[source.index('def supports('):source.index('model_results=')]);rom=Rom(sys.argv[1]);maps=rom.narc('/a/0/0/8');rom.close()
R={r['key']:r for r in d['seasonReview']['records']}; W=d['winterAccessReview']; I=d['winterIceOffsetReview']; J=d['winterJourneyReview']; P=d['winterPermissionReview']; meshes={};raw={}
for m,v in P['models'].items():
 wm,ls,_=map_container(maps[v['winterModel']]);meshes[m]=np.concatenate([verts[:,:,:3] for _,verts in model(wm)]);
 for j,l in enumerate(ls):
  raw[m,j]=list(struct.iter_unpack('<4H',base64.b64decode(v['layers'][j]['raw'])));assert raw[m,j]==l['tiles']
def mid(u):return str(R[u[0]]['model'])
def ice(u):return I['models'][mid(u)]['layers'][u[1]]
def height(u):
 g=ice(u);k=str(u[2]);return g['offsetIce'].get(k,g['logicalIce'].get(k))
water={tuple(a['node']):a['height'] for a in W['points']};shore_lookup={(a['model'],a['layer'],a['tile']):a for a in W['water'] if a['kind']=='shore/special entry'}
traces=[t for t in J['traces']]+[t for x in J['departures'] for t in x['commands']];trace_by_end=collections.defaultdict(list)
for t in traces:trace_by_end[tuple(t['path'][-1])].append(t)
rows=[]
for a in W['shore']:
 u,q,v=map(tuple,(a['start'],a['shore'],a['end']));m=mid(u);mesh=meshes[m];y=height(u);sh=shore_lookup[m,q[1],q[2]];z=sh['referenceHeight']+sh['renderOffset'] if sh['renderOffset'] is not None else None;w=water.get(v);supported=False
 if None not in (y,z,w):
  pts=[np.asarray(center(t[2],ht)) for t,ht in [(u,y),(q,z),(v,w)]];samples=[(1-f)*a+f*b for a,b in zip(pts,pts[1:]) for f in (.25,.5,.75)];supported=bool(supports(mesh,samples).all())
 dx=q[2]%32-u[2]%32;dz=q[2]//32-u[2]//32;direction={(0,-1):'N',(1,0):'E',(0,1):'S',(-1,0):'W'}.get((dx,dz));assert direction
 incoming=[t for t in trace_by_end[u] if t['direction']==direction and len(t['path'])>1]
 rows.append(dict(start=u,shore=q,end=v,direction=direction,iceRenderHeight=y,shoreRenderHeight=z,waterRenderHeight=w,intermediateSupport=supported,matchingIceTraces=len(incoming),status='geometry-supported forced-movement / Surf transition hypothesis' if supported else 'render transition unresolved',activation='unverified; no automatic movement'))
# Slope review: sample visible mesh height at the center and four offsets. Retain a unique planar surface only, not a traversable slope.
def surfaces(mesh,xz):
 out=[[] for _ in xz];xz=np.asarray(xz,float).reshape(-1,2)
 for t in mesh:
  ax,ay,az=t[0];bx,by,bz=t[1];cx,cy,cz=t[2];den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
  if abs(den)<1e-7:continue
  ids=np.flatnonzero((xz[:,0]>=min(ax,bx,cx)-1e-5)&(xz[:,0]<=max(ax,bx,cx)+1e-5)&(xz[:,1]>=min(az,bz,cz)-1e-5)&(xz[:,1]<=max(az,bz,cz)+1e-5));x,z=xz[ids].T;aa=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den;bb=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den;cc=1-aa-bb
  for i,y in zip(ids[(aa>=-1e-5)&(bb>=-1e-5)&(cc>=-1e-5)],(aa*ay+bb*by+cc*cy)[(aa>=-1e-5)&(bb>=-1e-5)&(cc>=-1e-5)]):
   if not any(abs(y-v)<.1 for v in out[i]):out[i].append(float(y))
 return out
slopes=[];offsets=[(0,0),(-4,0),(4,0),(0,-4),(0,4)]
for m,mesh in meshes.items():
 group=[a for a in W['slopes'] if a['model']==m];xz=[(a['tile']%32*16-248+dx,a['tile']//32*16-248+dz) for a in group for dx,dz in offsets];sur=surfaces(mesh,xz)
 for i,a in enumerate(group):
  hs=sur[i*5:i*5+5];unique=all(len(q)==1 for q in hs);heights=[round(q[0],3) for q in hs] if unique else [];planar=bool(unique and abs(heights[1]+heights[2]-2*heights[0])<.25 and abs(heights[3]+heights[4]-2*heights[0])<.25);t=a['winter'];safe=t[2] in (3,14,15) and not t[3]&~(8|128);rise=round(max(heights)-min(heights),3) if heights else None
  slopes.append(dict(model=m,layer=a['layer'],tile=a['tile'],native=t,uniqueSurface=unique,planar=planar,heights=heights,rise=rise,knownWalkingBehavior=safe,status='inclined planar surface review' if planar and safe and rise>.25 else 'flat, ambiguous, or special surface; excluded'))
 print('slope review',m,len(group),flush=True)
# Reclassify original layer crossings by actual winter behavior, not as new graph edges.
seams=[];walk=set(map(tuple,J['walkNodes']));
for a in W['layerAudit']:
 u,v=map(tuple,(a['start'],a['end']));g=lambda n:raw[mid(n),n[1]][n[2]] if n[0] in R else None;t1,t2=g(u),g(v);seams.append(dict(start=u,end=v,kind=a['kind'],startNative=t1,endNative=t2,startWalk=u in walk,endWalk=v in walk,status='ice transition; separate directional evidence required' if t1 and t2 and (t1[2] in (16,24) or t2[2] in (16,24)) else 'walking endpoints supported; layer activation unresolved' if u in walk and v in walk else 'endpoint or activation unresolved'))
stats=dict(shoreReviewed=len(rows),shoreGeometry=sum(x['intermediateSupport'] for x in rows),shoreMatchingTraces=sum(x['matchingIceTraces']>0 for x in rows),shoreGeometryAndTrace=sum(x['intermediateSupport'] and x['matchingIceTraces']>0 for x in rows),inclinedReviewed=len(slopes),uniqueSlopeSurfaces=sum(x['uniqueSurface'] for x in slopes),planarWalkingSlopeCandidates=sum(x['status']=='inclined planar surface review' for x in slopes),layerReviewed=len(seams));print(stats,flush=True)
d['winterTransitionReview']=dict(stats=stats,shore=rows,slopes=slopes,seams=seams,policy='Geometry review only. Ice-to-shore transitions require verified stop, Surf action and access; slope render geometry does not determine logical movement. No graph promotion.')
h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v109','review v110',1)
anchor='<section class="panel" id="reviewPanel">';assert h.count(anchor)==1
h=h.replace(anchor,'''<section class="panel" id="winterTransitionPanel"><h2>Winter transition evidence</h2><p class="muted">Ice to shore, slope and layer evidence only. Nothing here grants Surf access or changes routing.</p><div class="controls"><label>Chunk <select id="w10Chunk"></select></label><label>Layer <select id="w10Layer"></select></label><label>Review <select id="w10Mode"><option value="shore">Ice to shore</option><option value="slopes">Inclined surfaces</option><option value="seams">Layer crossings</option></select></label></div><p id="w10Summary"></p><canvas id="w10Canvas" width="512" height="512" style="display:block;width:min(100%,512px);height:auto;touch-action:manipulation" aria-label="Winter transition evidence map"></canvas><p id="w10Tile" aria-live="polite">Tap a highlighted tile.</p></section>'''+anchor)
js=r'''
const W10=D.winterTransitionReview;let w10Img=null,w10Gen=0,w10Selected=null;function w10Rec(){return D.seasonReview.records.find(r=>r.key===$('w10Chunk').value)}function w10Rows(){const r=w10Rec(),j=+$('w10Layer').value,mode=$('w10Mode').value;return mode==='slopes'?W10.slopes.filter(t=>t.model===String(r.model)&&t.layer===j).map(t=>({tile:t.tile,good:t.status==='inclined planar surface review',t})):W10[mode].flatMap(t=>(mode==='shore'?[t.start,t.shore,t.end]:[t.start,t.end]).filter(u=>u[0]===r.key&&u[1]===j).map(u=>({tile:u[2],good:mode==='shore'&&t.intermediateSupport,t}))) }
function w10Draw(){const cv=$('w10Canvas'),ctx=cv.getContext('2d'),rows=w10Rows(),r=w10Rec();ctx.fillStyle='#29333d';ctx.fillRect(0,0,512,512);if(w10Img?.complete&&w10Img.naturalWidth)ctx.drawImage(w10Img,0,0,512,512);for(const x of rows){ctx.fillStyle=x.good?'rgba(30,200,190,.7)':'rgba(238,149,70,.65)';ctx.fillRect(x.tile%32*16,Math.floor(x.tile/32)*16,15,15)}if(w10Selected!==null){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(w10Selected%32*16+2,Math.floor(w10Selected/32)*16+2,12,12)}$('w10Summary').textContent=`${r.area} · ${new Set(rows.map(x=>x.tile)).size} highlighted tiles · ${new Set(rows.filter(x=>x.good).map(x=>x.tile)).size} geometry-supported review tiles`;const selected=rows.filter(x=>x.tile===w10Selected);$('w10Tile').textContent=selected.length?selected.map(({t})=>t.status+(t.heights?.length?' · samples '+t.heights.join(', '):t.direction?' · '+t.direction+' · '+t.matchingIceTraces+' matching ice traces':'')).join(' | '):'Tap a highlighted tile; cyan indicates geometry evidence, orange unresolved. Not gameplay verified.'}
function w10Change(){const r=w10Rec();$('w10Layer').replaceChildren(...WP.models[String(r.model)].layers.map((_,i)=>new Option(`Layer ${i}`,i)));const id=++w10Gen;w10Img=new Image();w10Img.onload=()=>{if(id===w10Gen)w10Draw()};w10Img.src=r.winter;w10Selected=null;w10Draw()}for(const r of D.seasonReview.records)$('w10Chunk').add(new Option(`${r.area} · ${r.key}`,r.key));$('w10Chunk').onchange=w10Change;$('w10Layer').onchange=$('w10Mode').onchange=()=>{w10Selected=null;w10Draw()};$('w10Canvas').onclick=e=>{const b=e.currentTarget.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)/b.width*32),y=Math.floor((e.clientY-b.top)/b.height*32);if(x>=0&&x<32&&y>=0&&y<32){w10Selected=y*32+x;w10Draw()}};w10Change();
''';assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');p.write_text(h)
for name,a in [('shore_transition',rows),('slope_geometry',slopes),('layer_transition',seams)]:
 with (Q/f'v110_{name}_audit.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(a[0]));w.writeheader();w.writerows(a)
with (Q/'README.txt').open('a') as f:f.write(f'\nV110: independent ice-shore, slope geometry and layer-transition review. {stats}. No movement/activation inference or default route changes.\n')
