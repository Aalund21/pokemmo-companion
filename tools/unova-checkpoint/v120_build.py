"""Private rail terrain alignment hypotheses, never default routes. Chunk translation convention
from CTRMapV VMap.java at 3c2778095867f3007ad48d2c268feb0331d43d70; spans tested geometrically, not engine-decoded."""
import sys,json,struct,numpy as np,collections,csv,math
from pathlib import Path
from v101_rom_reader import Rom,map_container
from nitro_diagnostic_models import model
from nitro_static_models_v6 import Textures
from v101_palette_render import fixed_render
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n;assert 'railTerrainReview' not in d
src=(Q/'v119_build.py').read_text();exec(src[src.index('def world('):src.index('def signed(')])
r=Rom(sys.argv[1]);maps=r.narc('/a/0/0/8');mat=r.narc('/a/0/0/9');headers=r.narc('/a/0/1/2')[0];areas=r.read('/a/0/1/3');textures=r.narc('/a/0/1/4');rails=r.narc('/a/0/7/9');r.close()
def surface(pts,geo,span):
 best=np.full(len(pts),np.inf);near=np.full(len(pts),np.nan);who=np.full(len(pts),-1);px,py,pz=pts.T
 for i,x,y,tri in geo:
  for v in tri:
   a,b,c=v.copy();a[[0,2]]+=((x+.5)*span,(y+.5)*span);b[[0,2]]+=((x+.5)*span,(y+.5)*span);c[[0,2]]+=((x+.5)*span,(y+.5)*span)
   den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
   if abs(den)<1e-6:continue
   idx=np.where((px>=min(a[0],b[0],c[0])-1e-5)&(px<=max(a[0],b[0],c[0])+1e-5)&(pz>=min(a[2],b[2],c[2])-1e-5)&(pz<=max(a[2],b[2],c[2])+1e-5))[0]
   if not len(idx):continue
   u=((b[2]-c[2])*(px[idx]-c[0])+(c[0]-b[0])*(pz[idx]-c[2]))/den;v=((c[2]-a[2])*(px[idx]-c[0])+(a[0]-c[0])*(pz[idx]-c[2]))/den;w=1-u-v;m=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6);idx=idx[m];yy=(u*a[1]+v*b[1]+w*c[1])[m];err=abs(yy-py[idx]);take=err<best[idx];idx=idx[take];best[idx]=err[take];near[idx]=yy[take];who[idx]=i
 return best,near,who
out={};audit=[];edgeaudit=[];folder=Q/'v120_rail_art';folder.mkdir(exist_ok=True)
for k,z in d['railGeometryReview']['zones'].items():
 zid=int(k);aid,mid=struct.unpack_from('<HH',headers,zid*48+2);raw=mat[mid];_,w,hh=struct.unpack_from('<IHH',raw);ids=struct.unpack_from('<'+'I'*(w*hh),raw,8);bank=struct.unpack_from('<H',areas,aid*10+2)[0];tex=Textures(textures[bank]);geo=[];parts=[];omitted=0;env=0;missing=0
 for j,i in enumerate(ids):
  b,l,o=map_container(maps[i]);omitted+=len(o);geom=[(a,v) for a,v in model(b,angle=90) if len(v)];geo.append((i,j%w,j//w,np.concatenate([v[:,:,:3] for a,v in geom])))
  for a,v in geom:
   if a.get('diagnostic_envmap'):env+=1;t=np.array([[[255,0,190,255],[50,0,50,255]],[[50,0,50,255],[255,0,190,255]]],np.uint8);v=v.copy();v[:,:,5:8]=255
   else:
    try:t=tex.get(a['texture'],a.get('palette')) if 'texture'in a else np.array([[a['diffuse']+[255]]],np.uint8)
    except Exception:missing+=1;t=np.array([[[255,160,0,255]]],np.uint8);v=v.copy();v[:,:,5:8]=255
   parts.append((j%w,j//w,a,v,t))
 tiles=[];lookup={};pts=[]
 for l in z['lines']:
  for f in range(l['length']):
   for col in range(l['width']):
    side=col-l['width']//2;word=l['tiles'][f*l['width']+col];idx=len(tiles);lookup[l['id'],f,side]=idx;tiles.append([l['id'],f,side,word]);pts.append(world(l,f,side))
 pts=np.array(pts);clear=np.array([a[3]==0x800000 for a in tiles]);sample=np.concatenate([pts[clear],np.array([a['world'] for a in z['records']])]);scores=[]
 for span in [512,1024,1536,2048,2560,3072,4096]:
  err,_,_=surface(sample,geo,span);scores.append(dict(span=span,within4=int((err<=4).sum()),within16=int((err<=16).sum()),covered=int(np.isfinite(err).sum())))
 ranked=sorted(scores,key=lambda x:(x['within16'],x['within4']),reverse=True);assert ranked[0]['within16']>ranked[1]['within16'];span=ranked[0]['span'];err,near,who=surface(pts,geo,span);accepted=clear&(err<=16);nodes={str(i):pts[i].tolist() for i in np.flatnonzero(accepted)}
 rl=rails[z['file']];o=struct.unpack_from('<6I',rl,4);ends=[(a,b) for a,b,*_ in struct.iter_unpack('<6i48s',rl[o[2]:o[3]])];assert len(ends)==len(z['lines']);pairs={}
 for i,(line,f,side,word) in enumerate(tiles):
  if not accepted[i]:continue
  for key in [(line,f+1,side),(line,f,side+1)]:
   j=lookup.get(key)
   if j is not None and accepted[j]:pairs[min(i,j),max(i,j)]='within-line'
 endpoints=collections.defaultdict(list)
 for l,(a,b) in zip(z['lines'],ends):
  for pid,f in [(a,0),(b,l['length']-1)]:
   for side in range(-(l['width']//2),l['width']//2+1):
    i=lookup[l['id'],f,side]
    if accepted[i]:endpoints[pid].append(i)
 for group in endpoints.values():
  for j,i in enumerate(group):
   for q in group[j+1:]:
    if tiles[i][0]!=tiles[q][0] and np.linalg.norm(pts[i]-pts[q])<=24:pairs[min(i,q),max(i,q)]='shared-native-endpoint'
 edges=[];seams=[];candidate=[]
 for (i,j),kind in pairs.items():
  if np.linalg.norm(pts[i]-pts[j])<=24 and abs(pts[i,1]-pts[j,1])<=16:candidate.append((i,j,kind))
 midpoints=np.array([(pts[i]+pts[j])/2 for i,j,_ in candidate]);e2,_,_=surface(midpoints,geo,span)
 for (i,j,kind),e in zip(candidate,e2):
  if e<=16:
   (edges if kind=='within-line' else seams).append([i,j]);edgeaudit.append(dict(zone=zid,a=i,b=j,kind=kind,midpointResidual=round(float(e),3)))
 rec=[]
 for a in z['records']:
  i=lookup[a['line'],a['front'],a['side']];assert np.allclose(pts[i],a['world'],atol=.001);rec.append(dict(id=a['id'],tile=i,world=a['world'],model=int(who[i]),residual=round(float(err[i]),3) if np.isfinite(err[i]) else None,clearCandidate=bool(accepted[i])))
 for i,(line,f,side,word) in enumerate(tiles):audit.append(dict(zone=zid,tile=i,line=line,front=f,side=side,word=hex(word),x=pts[i,0],y=pts[i,1],z=pts[i,2],meshModel=int(who[i]),meshY=round(float(near[i]),4) if np.isfinite(near[i]) else '',residual=round(float(err[i]),4) if np.isfinite(err[i]) else '',candidate=bool(accepted[i])))
 low=pts[:,[0,2]].min(0);high=pts[:,[0,2]].max(0);center=(low+high)/2;scale=460/max(high-low);render=[]
 for x,y,a,v,t in parts:
  vv=v.copy();vv[:,:,0]=(vv[:,:,0]+(x+.5)*span-center[0])*scale;vv[:,:,2]=(vv[:,:,2]+(y+.5)*span-center[1])*scale;vv[:,:,1]*=scale;render.append((a,vv,t))
 path=folder/f'zone_{zid}.webp';fixed_render(render,path)
 stats=dict(tiles=len(tiles),zeroTypeNoCollisionWord=int(clear.sum()),within4=int((clear&(err<=4)).sum()),nodes=len(nodes),edges=len(edges),seams=len(seams),recordSupport=sum(a['residual'] is not None and a['residual']<=16 for a in rec))
 out[k]=dict(zone=zid,name=z['name'],matrix=mid,span=span,scores=scores,models=list(ids),center=center.tolist(),scale=float(scale),image=str(path.relative_to(Q)),envMaterials=env,missingMaterials=missing,propsOmitted=omitted,nodes=nodes,edges=edges,seams=seams,records=rec,stats=stats);print(k,span,stats,flush=True)
stats={key:sum(z['stats'][key] for z in out.values()) for key in next(iter(out.values()))['stats']};d['railTerrainReview']=dict(zones=out,stats=stats,policy='Geometry-selected span and closest terrain surfaces, not native engine configuration. 0x00800000 only as conservative candidate; 16-unit residual tolerance, props omitted, shared native endpoint candidates not gameplay-confirmed. Never modifies default graph.')
h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v119','review v120',1)
section='''<section class="panel" id="railTerrainPanel"><h2>Rail terrain alignment and candidate connections</h2><p class="muted">Orthographic terrain crop; props omitted, magenta denotes unsupported environment materials. Span selected from comparative mesh support, not decoded engine settings. Routes are experimental and never enter the default graph.</p><p id="rtSummary"></p><label>Zone <select id="rtZone"></select></label><label>Record <select id="rtRecord"></select></label><label><input type="checkbox" id="rtShow" checked> Show candidate connections</label><canvas id="rtCanvas" width="512" height="512" style="width:100%;max-width:512px;background:#121b26"></canvas><p id="rtInfo"></p><pre id="rtDetail" style="white-space:pre-wrap"></pre></section>''';anchor='<section class="panel" id="reviewPanel">';assert h.count(anchor)==1;h=h.replace(anchor,section+anchor)
js='''const RT=D.railTerrainReview;let rtSeq=0;function rtZone(){return RT.zones[$('rtZone').value]}function rtDraw(){const z=rtZone(),r=z.records.find(a=>a.id===$('rtRecord').value),c=$('rtCanvas'),g=c.getContext('2d'),seq=++rtSeq,xy=p=>[256+(p[0]-z.center[0])*z.scale,256+(p[2]-z.center[1])*z.scale];function overlay(){if(seq!==rtSeq)return;if($('rtShow').checked){for(const [edges,color] of [[z.edges,'#56daa8'],[z.seams,'#ffbf55']]){g.strokeStyle=color;g.lineWidth=1;g.beginPath();for(const [a,b] of edges){g.moveTo(...xy(z.nodes[a]));g.lineTo(...xy(z.nodes[b]))}g.stroke()}}for(const a of z.records){g.beginPath();g.arc(...xy(a.world),a===r?5:2.5,0,Math.PI*2);g.fillStyle=a===r?'#ffdf64':'#d4b7ff';g.fill()}}g.fillStyle='#121b26';g.fillRect(0,0,512,512);overlay();const im=new Image();im.onload=()=>{if(seq!==rtSeq)return;g.drawImage(im,0,0,512,512);overlay()};im.src=z.image;$('rtInfo').textContent=`${z.span}-unit candidate span · ${z.stats.nodes} candidate tiles · ${z.stats.edges} local links · ${z.stats.seams} shared-endpoint hypotheses · ${z.propsOmitted} props omitted · ${z.envMaterials+z.missingMaterials} diagnostic materials`;$('rtDetail').textContent=JSON.stringify({record:r,spanComparison:z.scores},null,2)}function rtChange(){$('rtRecord').replaceChildren(...rtZone().records.map(a=>new Option(a.id,a.id)));rtDraw()}$('rtSummary').textContent=`${RT.stats.tiles} rail tiles audited · ${RT.stats.nodes} geometry-supported candidates · ${RT.stats.recordSupport}/81 record projections within tolerance`;$('rtZone').replaceChildren(...Object.values(RT.zones).map(z=>new Option(z.name,z.zone)));$('rtZone').onchange=rtChange;$('rtRecord').onchange=rtDraw;$('rtShow').onchange=rtDraw;rtChange();''';assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');p.write_text(h)
for name,rows in [('v120_rail_tile_audit.csv',audit),('v120_rail_edge_audit.csv',edgeaudit)]:
 with (Q/name).open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
with (Q/'README.txt').open('a') as f:f.write('\nV120: terrain alignment and rail graph hypotheses for four zones, with diagnostic materials and props omitted. Comparative span selection and residual tolerance do not certify gameplay. Default graph unchanged.\n')
print(stats,flush=True)
