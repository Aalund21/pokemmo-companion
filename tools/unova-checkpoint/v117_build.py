"""Expand private placement review to all referenced zone chunks without promoting native actors."""
from pathlib import Path
import json,csv,collections
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n
assert 'overlayChunkReview' not in d
OP=d['overlayPlacementReview'];zd={z['zone']:z for z in d['zoneDirectory']};refs=sorted({z['zone'] for f in OP['features'] for z in f['zones']});zones={};audit=[]
regional={(int(m),c['x'],c['y']):c for m,cs in d['matrices'].items() for c in cs}
actors=collections.defaultdict(list);warps=collections.defaultdict(list)
for r in d['nativeEntities']['records'].values():actors[r['zone']].append(r)
for key,r in d['nativeWarps']['records'].items():warps[r['zone']].append((key,r))
for zid in refs:
 z=zd[zid]; cells={}; m=z['matrix']; missing=[]
 def add(x,y,image,model,points,kind,width=32):
  assert image and (Q/image).is_file(),(zid,x,y,image)
  key=f'{x}_{y}';assert key not in cells
  cells[key]=dict(chunk=[x,y],width=width,image=image,model=model,points=sorted(set(map(int,points))),kind=kind,markers=[])
 if zid==418:
  a=OP['maps']['meloetta'];add(0,0,a['image'],None,a['points'],'combined-footage-reference',64);cells['0_0']['markers']=[dict(r) for r in a['markers']]
 elif z['regional']:
  for matrix,x,y in z['regional']:
   assert matrix==m; c=regional[m,x,y]; assert int(c['zone'])==zid
   image=d['stitchedImages'].get(f'{m}_{x}_{y}') or d['propImages'].get(c.get('propImage')) or d['assignedImages'].get(c.get('nativeImage'))
   model=int(c['model']); pts=d['candidateNavigation']['models'].get(str(model),{}).get('points',{})
   add(x,y,image,model,pts,'regional')
 elif str(zid) in d['interiorArtwork']['zones']:
  for key,c in d['interiorArtwork']['zones'][str(zid)].items():
   x,y=map(int,key.split('_')); model=d['interiorNavigation']['zones'].get(str(zid),{}).get('cells',{}).get(key)
   pts=d['interiorNavigation']['models'].get(str(model),{}).get('points',{})
   add(x,y,c['path'],model,pts,'interior')
 elif str(zid) in d['extraNativeMaps']['zones']:
  for key,c in d['extraNativeMaps']['zones'][str(zid)]['cells'].items():
   x,y=map(int,key.split('_'));model=c['model']; layers=d['extraNativeNavigation']['models'].get(str(model),{});pts=layers.get('0',{}).get('points',{})
   if not c["path"]:continue
   add(x,y,c['path'],model,pts,'extra-native-layer-0')
 assert cells,zid
 def marker(rid,r,kind,label,note):
  a=r.get('anchor');
  if not a or len(a)!=4:missing.append(dict(id=rid,reason='no native anchor'));return
  x,y,u,v=a
  if not(0<=u<32 and 0<=v<32):missing.append(dict(id=rid,reason='tile outside chunk'));return
  if zid==418:
   key='0_0';u+=x*32;v+=y*32
  else:key=f'{x}_{y}'
  c=cells.get(key)
  if not c or not(0<=u<c['width'] and 0<=v<c['width']):missing.append(dict(id=rid,reason='anchor outside mapped zone'));return
  if c['model'] is not None and r.get('map') is not None and int(r['map'])!=c['model']:missing.append(dict(id=rid,reason='native model mismatch'));return
  if any(a['id']==rid for a in c['markers']):return
  w=c['width'];pts=set(c['points']);adj=[[i,j] for i,j in [(u-1,v),(u+1,v),(u,v-1),(u,v+1)] if 0<=i<w and 0<=j<w and j*w+i in pts]
  c['markers'].append(dict(id=rid,label=label,tile=[u,v],kind=kind,note=note,nativeStandingCandidate=v*w+u in pts if pts else None,adjacentCandidates=adj))
 for r in actors[zid]:
  k=r['kind'];marker(r['key'],r,'native-'+k,('Native actor '+str(r['id'])+' · sprite '+str(r['sprite'])) if k=='actor' else 'Native interactable '+str(r['script']), 'Original ROM record; role and PokeMMO placement not established. '+('Conditional spawn; ' if r.get('conditional') else '')+'Script '+str(r['script']))
 for key,r in warps[zid]:marker(key,r,'native-warp','Native transition → '+(zd.get(r['target_zone'],{}).get('name') or str(r['target_zone'])),'Original ROM warp anchor, not a confirmed PokeMMO entrance or full trigger footprint.')
 for key,c in cells.items():
  for a in c['markers']:audit.append(dict(zone=zid,matrix=m,chunk=key,id=a['id'],kind=a['kind'],tile=a['tile'],label=a['label'],note=a['note']))
 zones[str(zid)]=dict(zone=zid,matrix=m,name=z['name'],cells=cells,unmapped=missing)
# Community role descriptions, not native actor identification or positional evidence.
serviceHints={
'center-tutor':{'hint':'Look for the blue-haired Unova move tutor inside the Pokémon Center. Do not assign a native actor to this role without a PokeMMO observation.','sources':['https://forums.pokemmo.com/index.php?/topic/134037-cant-teach-superpower/','https://forums.pokemmo.com/index.php?/topic/157054-pokemmo-tutor-moves-listing-and-requirements-2nd-edition/']},
'center-relearner':{'hint':'Community guide describes a pale/white-haired NPC beside the region-specific tutor, with relearning and move deletion services. Exact tiles unverified.','sources':['https://forums.pokemmo.com/index.php?/topic/133386-where-is-the-drain-punch-tutor/','https://forums.pokemmo.com/index.php?/topic/157054-pokemmo-tutor-moves-listing-and-requirements-2nd-edition/']},
'route3-breeder':{'hint':'Breeding service is associated with the Route 3 daycare. Native exits and actors are landmarks only; exact PokeMMO breeder location unverified.','sources':['https://pokemmo.fandom.com/wiki/Breeding','https://pokemmo.fandom.com/wiki/Daycare_Center']},
'bp-gear':{'hint':'Gear Station is listed as the Unova BP exchange location. The particular NPC and tile still need observation.','sources':['https://pokemmo.info/index']}}
stats=dict(zones=len(zones),chunks=sum(len(z['cells']) for z in zones.values()),featureReferences=OP['stats']['zoneReferences'],markers=len(audit),kinds=dict(collections.Counter(a['kind'] for a in audit)),unmapped=sum(len(z['unmapped']) for z in zones.values()),standingCoverage=sum(bool(c['points']) for z in zones.values() for c in z['cells'].values()),confirmedMMOTiles=0)
d['overlayChunkReview']=dict(stats=stats,zones=zones,serviceHints=serviceHints,policy='Native artwork and anchors are reference evidence only. Standing candidates use the existing regional or interior graph (extra maps: layer 0 only). No native NPC is automatically identified as a PokeMMO service or den.')
print(stats,flush=True);h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v116','review v117',1)
panel='''<section class="panel" id="overlayChunkPanel"><h2>All feature-zone placement maps</h2><p class="muted">Uses the feature and zone selected in the placement inspector. Native actor and warp anchors are reference markers, not verified PokeMMO locations. Standing candidates are not proof of accessibility.</p><p id="ocSummary"></p><p id="ocHint"></p><div class="controls"><label>Feature <select id="ocFeature"></select></label><label>Zone <select id="ocZone"></select></label><label>Chunk <select id="ocChunk"></select></label><label>Marker filter <select id="ocFilter"><option value="all">All</option><option value="native-actor">Native actors</option><option value="native-interactable">Native interactables</option><option value="native-warp">Native transitions</option><option value="other">Prior footage / landmarks</option></select></label><label><input type="checkbox" id="ocWalk"> Standing candidates</label><label><input type="checkbox" id="ocGrid" checked> Grid</label></div><p id="ocDetails"></p><label>Landmark <select id="ocMarker"></select></label><canvas id="ocCanvas" width="640" height="640" style="width:min(100%,640px);height:auto;display:block;touch-action:manipulation" aria-label="All zone placement map"></canvas><p id="ocTile" aria-live="polite"></p><p id="ocMarkerInfo"></p><label>Observation note <input id="ocNote" maxlength="300" placeholder="Describe observed PokeMMO feature"></label><button id="ocDraft" disabled>Create evidence draft</button><textarea id="ocOutput" readonly rows="5" style="width:100%" aria-label="Chunk evidence draft"></textarea></section>'''
a='<section class="panel" id="reviewPanel">';assert h.count(a)==1;h=h.replace(a,panel+a)
js='''
const OC=D.overlayChunkReview;let ocImage=null,ocSerial=0,ocSelection=null;
const ocFeature=()=>OP.features.find(f=>f.id===$('ocFeature').value),ocZone=()=>OC.zones[$('ocZone').value],ocCell=()=>ocZone().cells[$('ocChunk').value];
const ocMarks=()=>ocCell().markers.filter(a=>$('ocFilter').value==='all'||($('ocFilter').value==='other'?!['native-actor','native-interactable','native-warp'].includes(a.kind):a.kind===$('ocFilter').value));
const ocColors={'native-actor':'#5bc3ff','native-interactable':'#bc96ff','native-warp':'#f4f4f4',...opColors};
function ocDraw(){const m=ocCell(),ctx=$('ocCanvas').getContext('2d'),step=640/m.width;ctx.fillStyle='#27333e';ctx.fillRect(0,0,640,640);if(ocImage?.complete&&ocImage.naturalWidth)ctx.drawImage(ocImage,0,0,640,640);if($('ocWalk').checked){ctx.fillStyle='rgba(85,220,130,.32)';for(const t of m.points)ctx.fillRect(t%m.width*step,Math.floor(t/m.width)*step,step,step)}if($('ocGrid').checked){ctx.strokeStyle='rgba(255,255,255,.2)';ctx.lineWidth=.5;ctx.beginPath();for(let i=0;i<=m.width;i++){ctx.moveTo(i*step,0);ctx.lineTo(i*step,640);ctx.moveTo(0,i*step);ctx.lineTo(640,i*step)}ctx.stroke()}for(const a of ocMarks()){ctx.strokeStyle=ocColors[a.kind]||'#fff';ctx.lineWidth=2;ctx.strokeRect(a.tile[0]*step+1,a.tile[1]*step+1,step-2,step-2)}if(ocSelection){const[x,y]=ocSelection;ctx.strokeStyle='#ff66d8';ctx.lineWidth=3;ctx.strokeRect(x*step+1,y*step+1,step-2,step-2)}$('ocTile').textContent=ocSelection?'Selected '+ocSelection.join(', ')+' · '+(m.points.length?(m.points.includes(ocSelection[1]*m.width+ocSelection[0])?'native standing candidate':'not in standing candidate set'):'no standing coverage')+' · PokeMMO unverified':'Tap a tile or choose a reference landmark.';$('ocDraft').disabled=!ocSelection}
function ocFilter(){ocSelection=null;$('ocMarkerInfo').textContent='';$('ocOutput').value='';$('ocMarker').replaceChildren(new Option('Choose landmark',''),...ocMarks().map(a=>new Option(a.label+' · '+a.tile.join(', '),a.id)));ocDraw()}
function ocChangeChunk(){const m=ocCell(),z=ocZone(),g=++ocSerial;$('ocDetails').textContent=`Zone ${z.zone} · matrix ${z.matrix} · chunk ${m.chunk.join(', ')} · ${m.kind} · ${m.markers.length} reference markers · ${m.points.length} standing candidates · ${z.unmapped.length} zone records lack matched anchors`;$('ocNote').value='';ocImage=new Image();ocImage.onload=()=>{if(g===ocSerial)ocDraw()};ocImage.src=m.image;ocFilter()}
function ocChangeZone(){const z=ocZone();$('ocChunk').replaceChildren(...Object.entries(z.cells).map(([k,c])=>new Option(c.chunk.join(', ')+' · '+c.markers.length+' markers',k)));ocChangeChunk()}
function ocChangeFeature(){const f=ocFeature(),hint=OC.serviceHints[f.id];$('ocHint').textContent=hint?hint.hint+' Sources: '+hint.sources.join(' | '):'Area references only; exact placement not established.';$('ocZone').replaceChildren(...f.zones.map(z=>new Option(z.name+' · '+z.zone,z.zone)));ocChangeZone()}
$('ocSummary').textContent=`${OC.stats.zones} zones · ${OC.stats.chunks} mapped chunks · ${OC.stats.markers} reference marker placements · ${OC.stats.confirmedMMOTiles} confirmed PokeMMO positions`;
$('ocFeature').replaceChildren(...OP.features.map(f=>new Option(f.area+' · '+f.feature,f.id)));$('ocFeature').onchange=ocChangeFeature;$('ocZone').onchange=ocChangeZone;$('ocChunk').onchange=ocChangeChunk;$('ocFilter').onchange=ocFilter;$('ocWalk').onchange=$('ocGrid').onchange=ocDraw;
$('opFeature').addEventListener('change',()=>{$('ocFeature').value=$('opFeature').value;ocChangeFeature()});$('opZone').addEventListener('change',()=>{$('ocFeature').value=$('opFeature').value;ocChangeFeature();$('ocZone').value=$('opZone').value;ocChangeZone()});
$('ocMarker').onchange=()=>{const a=ocMarks().find(a=>a.id===$('ocMarker').value);ocSelection=a?[...a.tile]:null;$('ocMarkerInfo').textContent=a?a.kind+' · '+a.note+' · adjacent standing candidates: '+(a.adjacentCandidates.map(t=>t.join(', ')).join(' | ')||'none established'):'';ocDraw()};
$('ocCanvas').onclick=e=>{const m=ocCell(),b=e.currentTarget.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)/b.width*m.width),y=Math.floor((e.clientY-b.top)/b.height*m.width);if(x>=0&&y>=0&&x<m.width&&y<m.width){ocSelection=[x,y];$('ocMarker').value='';$('ocMarkerInfo').textContent='';ocDraw()}};
$('ocDraft').onclick=()=>{if(!ocSelection)return;const [x,y]=ocSelection,m=ocCell(),z=ocZone(),f=ocFeature();$('ocOutput').value=JSON.stringify({schema:'pokemmo-placement-observation-v1',feature:f.id,zone:z.zone,matrix:z.matrix,chunk:[m.chunk[0]+Math.floor(x/32),m.chunk[1]+Math.floor(y/32)],tile:[x%32,y%32],note:$('ocNote').value.trim(),historical:f.historical,status:'unverified observation draft'},null,2)};ocChangeFeature();
'''
assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');p.write_text(h)
with (Q/'v117_zone_landmarks.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
with (Q/'README.txt').open('a') as f:f.write(f'\nV117: complete feature-zone chunk inspector; {stats}. Native landmark references only.\n')
