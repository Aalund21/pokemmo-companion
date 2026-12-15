"""Consolidated winter movement disposition and PokeMMO placement verification queue. No route promotion."""
from pathlib import Path
import json,collections,base64,struct,csv
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n
assert 'winterReleaseReview' not in d
W=d['winterJourneyReview'];S=d['winterSlopeJourneyReview'];A=d['winterAccessReview'];I=d['winterIceOffsetReview'];P=d['winterPermissionReview'];M=d['winterMovementReview'];R=d['seasonReview']['records'];B=d['winterBoundaryReview'];walk=set(map(tuple,W['walkNodes']));slope=set(map(tuple,S['nodes']));water={tuple(x['node']) for x in A['points']};ice=set();journeyIce=set();classes={};raw={};states={};counts=collections.Counter();perModel={};audit=[]
for m,v in P['models'].items():
 for j,l in enumerate(v['layers']):
  raw[m,j]=list(struct.iter_unpack('<4H',base64.b64decode(l['raw'])));classes[m,j]=M['models'][m]['layers'][j]['classes']
for r in R:
 m=str(r['model']);k=r['key']
 for j,l in enumerate(I['models'][m]['layers']):
  ice.update((k,j,int(t)) for t in l['ice'])
  ice.update((k,j,int(t)) for t in l['offsetIce'])
for t in W['journeys']:
 # Existing complete journeys contain command paths; do not add any ice as a standing node.
 def scan(x):
  if isinstance(x,list):
   if len(x)==3 and isinstance(x[0],str) and isinstance(x[1],int) and isinstance(x[2],int):
    if tuple(x) in ice:journeyIce.add(tuple(x))
   else:
    for v in x:scan(v)
  elif isinstance(x,dict):
   for v in x.values():scan(v)
 scan(t)
labels=['Walking candidate','Opt-in slope candidate','Ice on complete journey','Ice geometry only','Water-only candidate','Collision candidate','Other unresolved / excluded']
for r in R:
 m=str(r['model']);k=r['key'];states[k]=[]
 for j,l in enumerate(P['models'][m]['layers']):
  row=[]
  for t,native in enumerate(raw[m,j]):
   u=(k,j,t);cl=classes[m,j][t];groups=[u in walk,u in slope,u in ice,u in water];assert sum(groups)<=1,(u,groups)
   code=0 if u in walk else 1 if u in slope else 2 if u in journeyIce else 3 if u in ice else 4 if u in water else 5 if cl=='collision candidate' else 6
   row.append(code);counts[code]+=1;audit.append(dict(chunk=k,area=r['area'],matrix=r['matrix'],model=m,layer=j,tile=t,nativeClass=cl,record=' '.join(map(str,native)),disposition=labels[code],gameplayVerified=False))
   if r['matrix']==0:perModel.setdefault(m,collections.Counter())[code]+=1
  states[k].append(row)
assert sum(counts.values())==12288
features=[];zones={z['zone']:z for z in d['zoneDirectory']}
for r in d['pokemmoOverlayReview']['records']:
 matches=[z for z in r['zoneCandidates'] if z in zones];assert matches
 features.append(dict(id=r['id'],area=r['area'],feature=r['feature'],kind=r['kind'],historical=r['historical'],zones=matches,viewableZones=[z for z in matches if zones[z]['map_available']],exactTile=r['tile'] is not None,modelKnown=r['model'] is not None,collisionKnown=r['collision'] is not None,activation=r['activation'],note=r['note'],sources=r['sources']))
stats=dict(placements=sum(counts.values()),uniqueRecords=sum(sum(v.values()) for v in perModel.values()),counts=[counts[i] for i in range(len(labels))],overlayRecords=len(features),historical=sum(x['historical'] for x in features),exactTiles=sum(x['exactTile'] for x in features),crossLayerUnverified=B['stats']['crossLayerGeometry'])
print(stats,flush=True)
d['winterReleaseReview']=dict(stats=stats,labels=labels,states=states,features=features,policy='All placements classified once, matrices remain separate. Geometry candidates are not live-verified. Overlay records are area-level evidence only; no placement or activation inferred.')
h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v114','review v115',1)
panel='''<section class="panel" id="winterReleasePanel"><h2>Winter coverage and PokeMMO verification queue</h2><p class="muted">Every native winter permission placement is accounted for, but no geometry hypothesis is certified as PokeMMO gameplay. Use this overview to prioritize playthrough verification.</p><p id="w15Total"></p><div class="controls"><label>Chunk <select id="w15Chunk"></select></label><label>Layer <select id="w15Layer"></select></label><label>Highlight <select id="w15Filter"><option value="all">All dispositions</option></select></label></div><canvas id="w15Canvas" width="512" height="512" style="display:block;width:min(100%,512px);height:auto;touch-action:manipulation" aria-label="Winter coverage inspector"></canvas><p id="w15Tile" aria-live="polite"></p><div id="w15Legend"></div><h3>PokeMMO-only feature placement queue</h3><p class="muted">Area references are not exact tile positions. Historical event entries must not be treated as currently available.</p><div class="controls"><label>Area <select id="w15Area"><option value="">All areas</option></select></label><label>Scope <select id="w15Scope"><option value="current">Non-historical references</option><option value="historical">Historical references</option><option value="all">All references</option></select></label></div><p id="w15FeatureSummary"></p><div id="w15Features"></div></section>'''
a='<section class="panel" id="reviewPanel">';assert h.count(a)==1;h=h.replace(a,panel+a)
js='''
const W15=D.winterReleaseReview,w15Colors=['#57c886','#28d5d0','#6aa7ff','#9a84e8','#238fd7','#d86464','#f5b54d'];let w15Image=null,w15Generation=0,w15Selected=null;
function w15Record(){return D.seasonReview.records.find(r=>r.key===$('w15Chunk').value)}
function w15Draw(){const r=w15Record(),j=+$('w15Layer').value,states=W15.states[r.key][j],f=$('w15Filter').value,ctx=$('w15Canvas').getContext('2d');ctx.fillStyle='#29333d';ctx.fillRect(0,0,512,512);if(w15Image?.complete&&w15Image.naturalWidth)ctx.drawImage(w15Image,0,0,512,512);for(let t=0;t<states.length;t++){if(f!=='all'&&+f!==states[t])continue;ctx.globalAlpha=.65;ctx.fillStyle=w15Colors[states[t]];ctx.fillRect(t%32*16,Math.floor(t/32)*16,15,15)}ctx.globalAlpha=1;if(w15Selected!==null){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(w15Selected%32*16+2,Math.floor(w15Selected/32)*16+2,12,12)}$('w15Tile').textContent=w15Selected===null?'Tap a tile for its disposition and native record.':`Tile ${w15Selected} · ${W15.labels[states[w15Selected]]} · ${D.winterMovementReview.models[String(r.model)].layers[j].classes[w15Selected]} · native words ${Array.from(new Uint16Array(Uint8Array.from(atob(D.winterPermissionReview.models[String(r.model)].layers[j].raw),c=>c.charCodeAt(0)).buffer,w15Selected*8,4)).join(' / ')} · gameplay unverified`;const count=W15.labels.map((_,i)=>states.filter(x=>x===i).length);$('w15Legend').replaceChildren(...W15.labels.map((v,i)=>{const p=document.createElement('div');p.textContent=v+' · '+count[i];p.style.color=w15Colors[i];return p}));}
function w15Change(){const r=w15Record();$('w15Layer').replaceChildren(...W15.states[r.key].map((_,i)=>new Option('Layer '+i,i)));const g=++w15Generation;w15Image=new Image();w15Image.onload=()=>{if(g===w15Generation)w15Draw()};w15Image.src=r.winter;w15Selected=null;w15Draw()}
function w15Features(){const area=$('w15Area').value,scope=$('w15Scope').value,rows=W15.features.filter(x=>(!area||x.area===area)&&(scope==='all'||x.historical===(scope==='historical')));$('w15FeatureSummary').textContent=rows.length+' area-level references · '+rows.filter(x=>x.exactTile).length+' exact placements · no automatic routing';$('w15Features').replaceChildren(...rows.map(x=>{const q=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p'),n=document.createElement('p');s.textContent=x.area+' · '+x.feature;p.textContent=x.kind+' · '+(x.historical?'Historical reference':'Non-historical reference; availability unverified')+' · candidate zones '+x.zones.join(', ');n.textContent=x.note+' Required review: exact tile, model, collision, interaction and current activation. Sources: '+x.sources.join(' | ');q.append(s,p,n);return q}))}
$('w15Total').textContent=`${W15.stats.placements.toLocaleString()} tile-layer placements (${W15.stats.uniqueRecords.toLocaleString()} native records) · ${W15.stats.crossLayerUnverified.toLocaleString()} cross-layer geometry-only pairs excluded from activation · ${W15.stats.overlayRecords} overlay references`;
for(const r of D.seasonReview.records)$('w15Chunk').add(new Option(r.area+' · '+r.key,r.key));W15.labels.forEach((x,i)=>$('w15Filter').add(new Option(x,i)));for(const a of [...new Set(W15.features.map(x=>x.area))].sort())$('w15Area').add(new Option(a,a));$('w15Chunk').onchange=w15Change;$('w15Layer').onchange=()=>{w15Selected=null;w15Draw()};$('w15Filter').onchange=w15Draw;$('w15Canvas').onclick=e=>{const b=e.currentTarget.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)/b.width*32),y=Math.floor((e.clientY-b.top)/b.height*32);if(x>=0&&x<32&&y>=0&&y<32){w15Selected=y*32+x;w15Draw()}};$('w15Area').onchange=$('w15Scope').onchange=w15Features;w15Change();w15Features();
'''
assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');p.write_text(h)
with (Q/'v115_winter_disposition.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
with (Q/'v115_overlay_queue.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(features[0]));w.writeheader();w.writerows(features)
with (Q/'README.txt').open('a') as f:f.write(f'\nV115: complete winter disposition inventory and PokeMMO area-level placement queue. {stats}. No routing promotion.\n')
