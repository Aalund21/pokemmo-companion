"""Decode private White rail files and inspect native coordinates. No assets or game code redistributed.
Format reference: CTRMapV commit 3c2778095867f3007ad48d2c268feb0331d43d70,
RailPoint/RailLine/RailCurve/RailTilemaps, VNPC/VFurniture/VWarp, FieldRailLoader.
Independent diagnostic implementation; no live game verification or default routing changes.
"""
import sys,struct,json,csv,math,collections
from pathlib import Path
import numpy as np
from v101_rom_reader import Rom
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n
assert 'railGeometryReview' not in d
r=Rom(sys.argv[1]);a=r.narc('/a/0/7/9');headers=r.narc('/a/1/0/9');r.f.seek(0);header=r.f.read(512);off,entry,base,size=struct.unpack_from('<4I',header,32);r.f.seek(off);packed=r.f.read(size);r.close()
def unpack_arm9(raw):
 length=int.from_bytes(raw[-8:-5],'little');footer=raw[-5];extra=int.from_bytes(raw[-4:],'little');start=len(raw)-length;src=len(raw)-footer;dst=len(raw)+extra
 assert 8<=footer<=16 and 0<=start<src and 0<extra<4000000
 out=bytearray(raw)+bytearray(extra)
 while dst>start:
  src-=1;flags=out[src]
  for bit in range(7,-1,-1):
   if dst==start:break
   if flags&(1<<bit):
    src-=2;word=out[src]|out[src+1]<<8;count=(word>>12)+3;distance=(word&4095)+3
    assert dst-count>=start and dst+distance<=len(out)+1
    for _ in range(count):dst-=1;out[dst]=out[dst+distance]
   else:src-=1;dst-=1;out[dst]=out[src]
 assert src==dst==start
 return out
arm=unpack_arm9(packed);zones={x['zone'] for x in d['overlayChunkRecovery']['rail']};count=len(headers);assert count==17 and len(a)==count*2
# Identify the compact assignment table by its native invariants: every header represented,
# distinct nonzero zones, four known rail zones. Twenty entries in this White revision.
windows=[]
for pos in range(0,len(arm)-40,2):
 first=struct.unpack_from('<H',arm,pos)[0]
 if first&2047!=28:continue
 values=struct.unpack_from('<20H',arm,pos);pairs=[(v&2047,v>>11) for v in values]
 if len({z for z,i in pairs})==20 and {i for z,i in pairs}==set(range(count)) and zones<={z for z,i in pairs} and all(0<z<len(d['zoneDirectory']) for z,i in pairs):windows.append((pos,dict(pairs)))
assert len(windows)==1,windows
pos,assign=windows[0];print('assignment table',hex(base+pos),{z:assign[z] for z in sorted(zones)},flush=True)
def decode(idx):
 raw=a[idx];assert raw[:2]==b'RL' and struct.unpack_from('<H',raw,2)[0]==5
 o=struct.unpack_from('<6I',raw,4);assert o[0]==28 and o[-1]==len(raw) and list(o)==sorted(o)
 dim=struct.unpack_from('<i',raw,o[0])[0]/4096;assert dim==1
 assert (o[2]-o[1])%112==0 and (o[3]-o[2])%72==0 and (o[5]-o[4])%36==0
 pts=[np.array(struct.unpack_from('<3i',raw,p+48),float)/4096 for p in range(o[1],o[2],112)]
 curves=[(t,np.array([x,y,z],float)/4096) for t,x,y,z in (struct.unpack_from('<4i',raw,p) for p in range(o[4],o[5],36))]
 lines=list(struct.iter_unpack('<6i48s',raw[o[2]:o[3]]));tile=a[idx+count];assert struct.unpack_from('<I',tile)[0]==len(lines);p=4;out=[]
 for k,(u,v,angle,ci,cam,length,name) in enumerate(lines):
  w,hh=struct.unpack_from('<HH',tile,p);p+=4;assert hh==length and w%2==1 and 0<w<=128 and 0<hh<=512
  words=list(struct.unpack_from('<'+'I'*(w*hh),tile,p));p+=4*w*hh
  typ,c=curves[ci];assert typ in (0,1,2)
  out.append(dict(id=k,a=pts[u].tolist(),b=pts[v].tolist(),curve=typ,center=c.tolist(),width=w,length=hh,tiles=words))
 assert p==len(tile)
 return out,len(pts)
def world(l,front,side):
 a,b,c=(np.array(l[k],float) for k in ('a','b','center'));t=front/l['length'];delta=b-a;typ=l['curve'];up=np.array([0.,1.,0.])
 if typ==0:
  q=a+t*delta;normal=np.cross(delta,up)
 else:
  assert typ==1,'XYZ curve not implemented in this review'
  c[1]=a[1]+t*delta[1];u=a-c;v=b-c;u[1]=v[1]=0;ru,rv=np.linalg.norm(u),np.linalg.norm(v);assert min(ru,rv)>0
  u/=ru;v/=rv;theta=math.acos(np.clip(u@v,-1,1));assert abs(math.sin(theta))>1e-8
  radial=(math.sin((1-t)*theta)*u+math.sin(t*theta)*v)/math.sin(theta);radial/=np.linalg.norm(radial)
  q=c+radial*(ru+(rv-ru)*t);normal=radial*(-1 if np.cross(radial,u*ru-v*rv)[1]>=0 else 1)
 normal/=np.linalg.norm(normal);return np.round(q+normal*side*16,4).tolist()
def signed(v):return (v+32768)%65536-32768
out={};audit=[]
for z in sorted(zones):
 ri=assign[z];idx,camera=struct.unpack('<Hh',headers[ri]);lines,npnt=decode(idx);records=[]
 for l in lines:
  l['centerline']=[world(l,f,0) for f in np.linspace(0,l['length'],max(2,l['length']+1))]
 for a1 in d['overlayChunkRecovery']['rail']:
  if a1['zone']!=z:continue
  f=a1['fields'];kind=a1['kind']
  if kind=='actor':line,front,side=f['col'],f['row'],signed(f['rail_side'])
  elif kind=='interactable':line,front,side=f['x']&65535,f['x']>>16,signed(f['z']&65535)
  else:assert f['coordinate_type']==1;line,front,side=f['x'],f['y'],signed(f['z'])
  l=lines[line];column=side+l['width']//2;assert 0<=front<l['length'] and 0<=column<l['width']
  word=l['tiles'][front*l['width']+column];xyz=world(l,front,side)
  rec=dict(id=a1['id'],kind=kind,line=line,front=front,side=side,world=xyz,tileWord=word,status='native rail address matched; world projection candidate')
  records.append(rec);audit.append(dict(zone=z,**rec))
 out[str(z)]=dict(zone=z,name=next(x['name'] for x in d['overlayChunkRecovery']['rail'] if x['zone']==z),header=ri,file=idx,camera=camera,pointCount=npnt,lines=lines,records=records)
stats=dict(zones=len(out),lines=sum(len(x['lines']) for x in out.values()),points=sum(x['pointCount'] for x in out.values()),tiles=sum(len(l['tiles']) for x in out.values() for l in x['lines']),records=len(audit),curves=sum(l['curve']!=0 for x in out.values() for l in x['lines']))
assert stats['records']==81
d['railGeometryReview']=dict(zones=out,stats=stats,policy='Native rail table and addresses decoded from White ROM. World projection follows rail geometry model, not verified engine runtime or PokeMMO; no grid or routing changes.')
h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v118','review v119',1)
section='''<section class="panel" id="railGeometryPanel"><h2>Native rail geometry inspector</h2><p class="muted">Native rail addresses are matched to original lines and tile attributes. Projected world positions are candidates, not certified PokeMMO positions or routes. This diagram is rail geometry, not terrain artwork.</p><p id="rgSummary"></p><label>Zone <select id="rgZone"></select></label><label>Record <select id="rgRecord"></select></label><canvas id="rgCanvas" width="640" height="480" style="width:100%;max-width:640px;background:#121b26"></canvas><pre id="rgInfo" style="white-space:pre-wrap"></pre></section>''';anchor='<section class="panel" id="reviewPanel">';assert h.count(anchor)==1;h=h.replace(anchor,section+anchor)
js='''const RG=D.railGeometryReview;function rgZone(){return RG.zones[$('rgZone').value]}function rgRecord(){return rgZone().records.find(a=>a.id===$('rgRecord').value)}function rgDraw(){const z=rgZone(),r=rgRecord(),c=$('rgCanvas'),g=c.getContext('2d'),pts=z.lines.flatMap(l=>l.centerline).concat(z.records.map(a=>a.world)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[2]),minX=Math.min(...xs),minY=Math.min(...ys),scale=Math.min(580/Math.max(1,Math.max(...xs)-minX),420/Math.max(1,Math.max(...ys)-minY)),xy=p=>[30+(p[0]-minX)*scale,30+(p[2]-minY)*scale];g.fillStyle='#121b26';g.fillRect(0,0,c.width,c.height);for(const l of z.lines){g.beginPath();l.centerline.forEach((p,i)=>i?g.lineTo(...xy(p)):g.moveTo(...xy(p)));g.lineWidth=l.id===r?.line?4:2;g.strokeStyle=l.id===r?.line?'#78dfb5':'#73899c';g.stroke();g.fillStyle='#d5e2ec';g.fillText(l.id,...xy(l.centerline[Math.floor(l.centerline.length/2)]))}for(const a of z.records){g.beginPath();g.arc(...xy(a.world),a===r?6:3,0,Math.PI*2);g.fillStyle=a===r?'#f9cc56':a.kind==='warp'?'#fb8792':a.kind==='actor'?'#6ea9ff':'#bf96ff';g.fill()}$('rgInfo').textContent=JSON.stringify(r?{...r,rawTileHex:'0x'+r.tileWord.toString(16).padStart(8,'0')}:z.name,null,2)}function rgChange(){$('rgRecord').replaceChildren(...rgZone().records.map(a=>new Option(a.kind+' · '+a.id,a.id)));rgDraw()}$('rgSummary').textContent=`${RG.stats.records} native addresses · ${RG.stats.lines} lines · ${RG.stats.tiles} rail tiles · ${RG.stats.zones} zones`;$('rgZone').replaceChildren(...Object.values(RG.zones).map(z=>new Option(z.name,z.zone)));$('rgZone').onchange=rgChange;$('rgRecord').onchange=rgDraw;rgChange();''';assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');p.write_text(h)
with (Q/'v119_rail_address_audit.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
with (Q/'README.txt').open('a') as f:f.write('\nV119: White native rail assignment table, line/curve and attribute blocks decoded for four zones. 81 native rail addresses matched; world projections remain candidates, no grid or default route changes.\n')
print(stats,flush=True)
