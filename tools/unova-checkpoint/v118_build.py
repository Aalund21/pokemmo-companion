"""Review omitted Castelia grid chunks and preserve rail coordinates without guessing tiles.
Run with a privately supplied White ROM path. No default routing changes.
"""
from pathlib import Path
import sys,json,csv,copy,collections,struct
import numpy as np
from PIL import Image
from v101_rom_reader import Rom,map_container
from nitro_static_models_v6 import model,Textures
from nitro_diagnostic_models import model as diagnostic_model
from v101_palette_render import fixed_render
Q=Path(__file__).parent; p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n
assert 'overlayChunkRecovery' not in d
r=Rom(sys.argv[1]);maps=r.narc('/a/0/0/8');textures=r.narc('/a/0/1/4');headers=r.narc('/a/0/1/2')[0];matrices=r.narc('/a/0/0/9');areas=r.read('/a/0/1/3');r.close()
review=copy.deepcopy(d['overlayChunkReview']);z=review['zones']['29'];out=Q/'v118_castelia_art';out.mkdir(exist_ok=True)
def matrix(zone):
 aid,mid=struct.unpack_from('<HH',headers,zone*48+2);raw=matrices[mid];kind,w,h=struct.unpack_from('<IHH',raw);assert kind==0 and len(raw)==8+w*h*4
 ids=struct.unpack_from('<'+'I'*(w*h),raw,8);bank=struct.unpack_from('<H',areas,aid*10+2)[0];return mid,w,h,ids,bank
mid,w,hh,ids,bank=matrix(29);assert mid==56 and w==hh==2
tex=Textures(textures[bank]);parts=[]
for i,m in enumerate(ids):
 b,l,o=map_container(maps[m]);assert len(l)==1 and l[0]['width']==l[0]['height']==32 and not o
 for ma,v in model(b,angle=90):
  if not len(v):continue
  a=tex.get(ma['texture'],ma.get('palette')) if 'texture'in ma else np.array([[ma['diffuse']+[255]]],np.uint8)
  vv=v.copy();vv[:,:,0]+=512*(i%w);vv[:,:,2]+=512*(i//w);parts.append((ma,vv,a))
# Project all four native models into each target frame so geometry extending beyond its home chunk is not clipped away.
for i,m in enumerate(ids):
 x,y=i%w,i//w;k=f'{x}_{y}';local=[]
 for ma,v,a in parts:
  vv=v.copy();vv[:,:,0]-=x*512;vv[:,:,2]-=y*512;local.append((ma,vv,a))
 path=out/f'grid_{m}.webp';fixed_render(local,path);assert Image.open(path).size==(512,512)
 if k in z['cells']:z['cells'][k]['image']=str(path.relative_to(Q));z['cells'][k]['kind']='native cross-chunk terrain review'
 else:z['cells'][k]=dict(chunk=[x,y],width=32,image=str(path.relative_to(Q)),model=m,points=[],kind='native cross-chunk terrain review; standing unverified',markers=[])
rows=[];rail=[];recovered=0
entities=d['nativeEntities']['records'];warps=d['nativeWarps']['records'];zd={v['zone']:v for v in d['zoneDirectory']}
for zz in review['zones'].values():
 remain=[]
 for a in zz['unmapped']:
  key=a['id'];v=entities.get(key) or warps[key];kind=v.get('kind','warp')
  if zz['zone']==29:
   x,y,u,t=v['anchor'];c=zz['cells'][f'{x}_{y}'];assert c['model']==v['map'] and 0<=u<32 and 0<=t<32
   # The previously omitted models have native permission records, but no certified standing graph.
   label=('Native actor '+str(v['id'])+' · sprite '+str(v['sprite'])) if kind=='actor' else ('Native interactable '+str(v['script'])) if kind=='interactable' else 'Native transition → '+zd[v['target_zone']]['name']
   pts=set(c['points']);adj=[[j,k] for j,k in [(u-1,t),(u+1,t),(u,t-1),(u,t+1)] if 0<=j<32 and 0<=k<32 and k*32+j in pts]
   c['markers'].append(dict(id=key,label=label,tile=[u,t],kind='native-'+kind,note='Original grid anchor matched to raw matrix model; PokeMMO placement and movement not verified.',nativeStandingCandidate=t*32+u in pts if pts else None,adjacentCandidates=adj));recovered+=1;rows.append(dict(zone=zz['zone'],id=key,kind=kind,status='grid anchor restored',model=c['model'],coordinate=json.dumps(v['anchor'])))
  else:
   assert (kind=='actor' and v['system']==1) or (kind=='warp' and (v['system']==1 or v['coordinate_type']==1)) or (kind=='interactable' and v['rail']==1),v
   fields={k:v[k] for k in (('system','col','row','rail_side','height','sprite','script') if kind=='actor' else ('coordinate_type','system','x','z','y','width','height','target_zone','target_warp') if kind=='warp' else ('rail','x','z','y','script')) if k in v}
   rail.append(dict(zone=zz['zone'],name=zz['name'],id=key,kind=kind,fields=fields));remain.append(a);rows.append(dict(zone=zz['zone'],id=key,kind=kind,status='rail coordinates; world mapping unresolved',model='',coordinate=json.dumps(fields)))
 zz['unmapped']=remain
assert recovered==11 and len(rail)==81
# Environment-mapped models lack grid permission data. Show complete top-down terrain extents in a standalone diagnostic view, never register them on the tile grid.
mid,w,hh,ids,bank=matrix(28);assert mid==132;tex=Textures(textures[bank]);diag=[]
for m in [635,636]:
 assert m in ids;b,l,o=map_container(maps[m]);assert not l
 geom=[(ma,v) for ma,v in diagnostic_model(b,angle=90) if len(v)]
 xyz=np.concatenate([v[:,:,:3].reshape(-1,3) for ma,v in geom]);lo=xyz.min(axis=0);hi=xyz.max(axis=0);scale=480/max(hi[0]-lo[0],hi[2]-lo[2]);center=(lo+hi)/2;parts=[];env=0
 for ma,v in geom:
  if ma.get('diagnostic_envmap'):
   env+=1;a=np.array([[[255,0,190,255],[50,0,50,255]],[[50,0,50,255],[255,0,190,255]]],np.uint8);v=v.copy();v[:,:,5:8]=255
  else:a=tex.get(ma['texture'],ma.get('palette')) if 'texture' in ma else np.array([[ma['diffuse']+[255]]],np.uint8)
  vv=v.copy();vv[:,:,:3]=(vv[:,:,:3]-center)*scale;parts.append((ma,vv,a))
 path=out/f'rail_mesh_{m}.webp';fixed_render(parts,path);diag.append(dict(model=m,image=str(path.relative_to(Q)),scale=float(scale),bounds=[lo.tolist(),hi.tolist()],envMaterials=env,objectsOmitted=len(o),status='unregistered terrain-only diagnostic; not a tile map'))
review['stats'].update(chunks=sum(len(z['cells']) for z in review['zones'].values()),markers=sum(len(c['markers']) for z in review['zones'].values() for c in z['cells'].values()),kinds=dict(collections.Counter(a['kind'] for z in review['zones'].values() for c in z['cells'].values() for a in c['markers'])),unmapped=sum(len(z['unmapped']) for z in review['zones'].values()))
d['overlayChunkRecovery']=dict(review=review,rail=rail,diagnostics=diag,stats=dict(recovered=recovered,railRecords=len(rail),newGridChunks=3,diagnosticModels=len(diag),railZones=len({x['zone'] for x in rail})),policy='Original grid anchors matched to native matrix only; rail coordinates retained verbatim, not assigned to grid. Diagnostics are scaled terrain meshes with no object rendering or environment mapping.')
h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v117','review v118',1);assert h.count('const OC=D.overlayChunkReview;')==1;h=h.replace('const OC=D.overlayChunkReview;','const OC=D.overlayChunkRecovery.review;')
section='''<section class="panel" id="railRecordPanel"><h2>Castelia and rail coordinate review</h2><p class="muted">Original rail-coordinate records are not grid tiles. The scaled mesh previews do not establish rail transforms, standing locations, PokeMMO object positions or routes. Magenta marks unsupported environment materials; props are omitted.</p><p id="rrSummary"></p><label>Rail zone <select id="rrZone"></select></label><label>Native record <select id="rrRecord"></select></label><pre id="rrFields" style="white-space:pre-wrap"></pre><label>Castelia terrain diagnostic <select id="rrMesh"></select></label><p id="rrMeshInfo"></p><img id="rrImage" style="max-width:100%;width:512px;image-rendering:pixelated" alt="Unregistered native terrain mesh diagnostic"></section>'''
a='<section class="panel" id="reviewPanel">';assert h.count(a)==1;h=h.replace(a,section+a)
js='''const RR=D.overlayChunkRecovery;function rrRecord(){const r=RR.rail.find(a=>a.id===$('rrRecord').value);$('rrFields').textContent=r?JSON.stringify({kind:r.kind,fields:r.fields,status:'rail transform unresolved'},null,2):''}function rrZone(){$('rrRecord').replaceChildren(...RR.rail.filter(a=>a.zone===Number($('rrZone').value)).map(a=>new Option(a.kind+' · '+a.id,a.id)));rrRecord()}function rrMesh(){const m=RR.diagnostics.find(a=>a.model===Number($('rrMesh').value));$('rrImage').src=m.image;$('rrMeshInfo').textContent=`Model ${m.model} · ${m.envMaterials} unsupported environment materials · ${m.objectsOmitted} props omitted · ${m.status}`}$('rrSummary').textContent=`${RR.stats.recovered} restored grid anchors · ${RR.stats.railRecords} rail records across ${RR.stats.railZones} zones · ${RR.stats.diagnosticModels} diagnostic meshes`;$('rrZone').replaceChildren(...[...new Map(RR.rail.map(a=>[a.zone,a.name])).entries()].map(([id,name])=>new Option(name+' · '+id,id)));$('rrMesh').replaceChildren(...RR.diagnostics.map(a=>new Option('Model '+a.model,a.model)));$('rrZone').onchange=rrZone;$('rrRecord').onchange=rrRecord;$('rrMesh').onchange=rrMesh;rrZone();rrMesh();'''
assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');p.write_text(h)
with (Q/'v118_anchor_recovery.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
with (Q/'README.txt').open('a') as f:f.write('\nV118: three omitted Castelia grid chunks rendered with cross-chunk geometry; eleven original grid anchors restored. 81 rail-coordinate records retained with no inferred transform. Two scaled terrain diagnostics, props omitted, unsupported environment materials marked. No default routing changes.\n')
print(d['overlayChunkRecovery']['stats'],review['stats'],flush=True)
