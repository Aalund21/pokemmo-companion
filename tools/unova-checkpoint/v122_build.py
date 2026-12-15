import sys,json,struct,numpy as np,collections,csv,math
from pathlib import Path
from v101_rom_reader import Rom,map_container
from nitro_diagnostic_models import model
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();d=json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0]
src=(Q/'v120_build.py').read_text();exec(src[src.index('def surface('):src.index('out={};audit=')]);r=Rom(sys.argv[1]);maps=r.narc('/a/0/0/8');mat=r.narc('/a/0/0/9');rails=r.narc('/a/0/7/9');r.close();z=d['railGeometryReview']['zones']['249'];t=d['railTerrainReview']['zones']['249'];raw=mat[t['matrix']];_,w,hh=struct.unpack_from('<IHH',raw);ids=struct.unpack_from('<'+'I'*(w*hh),raw,8);geo=[]
for j,i in enumerate(ids):
 b,_,_=map_container(maps[i]);geo.append((i,j%w,j//w,np.concatenate([v[:,:,:3] for a,v in model(b,angle=90) if len(v)])))
rows={int(r['tile']):r for r in csv.DictReader((Q/'v120_rail_tile_audit.csv').open()) if r['zone']=='249'};pts=np.array([[float(r[k]) for k in 'xyz'] for r in rows.values()]);clear=np.array([r['word']=='0x800000' for r in rows.values()]);err,near,who=surface(pts,geo,t['span']);off=near-pts[:,1];accepted=clear&(off>=-32.0001)&(off<=4.0001);proj=pts.copy();proj[:,1]=near;lookup={(int(r['line']),int(r['front']),int(r['side'])):i for i,r in rows.items()};pairs={}
for i,r in rows.items():
 if not accepted[i]:continue
 l,f,side=[int(r[k]) for k in ('line','front','side')]
 for key in [(l,f+1,side),(l,f,side+1)]:
  j=lookup.get(key)
  if j is not None and accepted[j]:pairs[min(i,j),max(i,j)]='local'
rl=rails[z['file']];o=struct.unpack_from('<6I',rl,4);ends=[(a,b) for a,b,*_ in struct.iter_unpack('<6i48s',rl[o[2]:o[3]])];ep=collections.defaultdict(list)
for l,(a,b) in zip(z['lines'],ends):
 for pid,f in [(a,0),(b,l['length']-1)]:
  for side in range(-(l['width']//2),l['width']//2+1):
   i=lookup[l['id'],f,side]
   if accepted[i]:ep[pid].append(i)
for group in ep.values():
 for idx,i in enumerate(group):
  for j in group[idx+1:]:
   if rows[i]['line']!=rows[j]['line']:pairs[min(i,j),max(i,j)]='seam'
cand=[(i,j,k) for (i,j),k in pairs.items() if np.linalg.norm(proj[i]-proj[j])<=24 and abs(proj[i,1]-proj[j,1])<=16];samples=np.array([proj[i]*(1-f)+proj[j]*f for i,j,k in cand for f in [.25,.5,.75]]);e,_,_=surface(samples,geo,t['span']);e=e.reshape(-1,3);g=collections.defaultdict(list);links=[]
for (i,j,k),es in zip(cand,e):
 if max(es)<=8:g[i].append(j);g[j].append(i);links.append((i,j,k,max(es)))
components={};sizes=[]
for i in np.flatnonzero(accepted):
 if i in components:continue
 c=len(sizes);todo=[i];components[i]=c
 for a in todo:
  for b in g[a]:
   if b not in components:components[b]=c;todo.append(b)
 sizes.append(len(todo))
# Keep the original coordinates and old graph untouched. The asymmetric envelope is empirical,
# not an engine transform. Native clear words only, three samples per candidate edge.
ports=d['railWarpReview']['zones']['249']['ports'];start,finish=[p['closest'][0]['tile'] for p in ports];prev={start:None};todo=[start]
for i in todo:
 if i==finish:break
 for j in sorted(g[i]):
  if j not in prev:prev[j]=i;todo.append(j)
assert finish in prev
path=[];i=finish
while i is not None:path.append(i);i=prev[i]
path.reverse();newnodes={str(int(i)):proj[i].round(4).tolist() for i in np.flatnonzero(accepted)};newedges=[[i,j,k,round(float(e),4)] for i,j,k,e in links]
# Diagnose four raw warp locations without relabeling the collision-marked source.
allrows={(r['zone'],int(r['tile'])):r for r in csv.DictReader((Q/'v120_rail_tile_audit.csv').open())};unresolved=[]
for k,zz in d['railWarpReview']['zones'].items():
 for p in zz['ports']:
  if p['residual'] is not None and p['residual']<=16:continue
  rec=next(a for a in d['railTerrainReview']['zones'][k]['records'] if a['id']==p['id']);row=allrows[k,rec['tile']];unresolved.append(dict(zone=k,id=p['id'],target=p['target'],word=row['word'],original=p['world'],meshY=float(row['meshY']) if row['meshY'] else None,residual=p['residual'],footprint=p['footprint'],nearest=p['closest'],status='collision-marked warp anchor; approach evidence only' if row['word']!='0x800000' else 'unresolved warp anchor'))
assert len(unresolved)==4
stats=dict(clearTiles=int(clear.sum()),nodes=len(newnodes),additional=len(set(newnodes)-set(t['nodes'])),local=sum(a[2]=='local' for a in newedges),seams=sum(a[2]=='seam' for a in newedges),components=len(sizes),largest=max(sizes),steps=len(path)-1,unresolved=len(unresolved))
review=dict(zone=249,nodes=newnodes,edges=newedges,components=sizes,path=path,source=ports[0]['id'],destination=ports[1]['id'],unresolved=unresolved,stats=stats,policy='Experimental Skyarrow mesh projection: native clear word 0x00800000 only; closest mesh height offset in [-32,+4] world units, edge <=24 units, elevation difference <=16 and all three interior samples within 8 units. Empirical tolerances, not decoded engine rules. Warp markers and default graph unchanged.')
s=h.index('const D=')+8;_,n=json.JSONDecoder().raw_decode(h[s:]);assert 'railBridgeReview' not in d;d['railBridgeReview']=review;h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[s+n:];h=h.replace('review v121','review v122',1)
section='''<section class="panel" id="railBridgePanel"><h2>Skyarrow Bridge · continuous approach hypothesis</h2><p class="muted">Mesh-projected route only; no warp activation, collision engine, or PokeMMO traversal confirmed. Original rail and default graph unchanged.</p><p id="rbSummary"></p><label><input type="checkbox" id="rbNetwork"> Show projected network</label><canvas id="rbCanvas" width="512" height="512" style="width:100%;max-width:512px;background:#121b26"></canvas><label>Unresolved warp <select id="rbWarp"></select></label><pre id="rbDetail" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></section>''';anchor='<section class="panel" id="reviewPanel">';assert h.count(anchor)==1;h=h.replace(anchor,section+anchor)
js='''const RB=D.railBridgeReview;let rbSeq=0;function rbDraw(){const t=RT.zones[RB.zone],c=$('rbCanvas'),g=c.getContext('2d'),seq=++rbSeq,xy=p=>[256+(p[0]-t.center[0])*t.scale,256+(p[2]-t.center[1])*t.scale];function draw(){if(seq!==rbSeq)return;if($('rbNetwork').checked){g.strokeStyle='#8ca4b2';g.lineWidth=0.8;g.beginPath();for(const [a,b] of RB.edges){g.moveTo(...xy(RB.nodes[a]));g.lineTo(...xy(RB.nodes[b]))}g.stroke()}g.strokeStyle='#57e7af';g.lineWidth=3;g.beginPath();RB.path.forEach((a,i)=>{const q=xy(RB.nodes[a]);if(i)g.lineTo(...q);else g.moveTo(...q)});g.stroke();for(const i of [RB.path[0],RB.path.at(-1)]){g.fillStyle='#ffe05f';g.beginPath();g.arc(...xy(RB.nodes[i]),5,0,Math.PI*2);g.fill()}}g.fillStyle='#121b26';g.fillRect(0,0,512,512);draw();const im=new Image();im.onload=()=>{if(seq!==rbSeq)return;g.drawImage(im,0,0,512,512);draw()};im.src=t.image;$('rbDetail').textContent=JSON.stringify(RB.unresolved[Number($('rbWarp').value)],null,2)}$('rbSummary').textContent=`${RB.stats.nodes} projected clear tiles · ${RB.stats.additional} additional candidates · ${RB.stats.steps} links between the two approach points · ${RB.stats.unresolved} original warp anchors remain unverified`;$('rbWarp').replaceChildren(...RB.unresolved.map((a,i)=>new Option(a.id+' → '+a.target,i)));$('rbWarp').onchange=rbDraw;$('rbNetwork').onchange=rbDraw;rbDraw();''';assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');(Q/'unova_overview.html').write_text(h)
with (Q/'v122_bridge_edge_audit.csv').open('w',newline='') as f:
 wr=csv.writer(f);wr.writerow(['a','b','kind','maxInteriorResidual']);wr.writerows(newedges)
with (Q/'README.txt').open('a') as f:f.write('\nV122: Skyarrow continuous mesh-projected approach hypothesis with native clear words and three interior mesh samples per edge. Four original warp anchors remain unresolved. No default graph changes.\n')
print(stats,flush=True)
