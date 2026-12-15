"""Rail warp approach and journey hypotheses, deliberately isolated from default routing."""
import json,csv,collections,itertools
from pathlib import Path
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();s=h.index('const D=')+8;d,n=json.JSONDecoder().raw_decode(h[s:]);end=s+n;assert 'railWarpReview' not in d
rows=collections.defaultdict(dict)
for r in csv.DictReader((Q/'v120_rail_tile_audit.csv').open()):rows[r['zone']][int(r['tile'])]=r
warps=d['nativeWarps']['records'];prior=d['extendedWarpReview']['ports'];offset=d['offsetWarpReview']['ports'];out={};audit=[]
for k,z in d['railTerrainReview']['zones'].items():
 graph={int(i):[] for i in z['nodes']}
 for a,b in z['edges']+z['seams']:graph[a].append(b);graph[b].append(a)
 components={};sizes=[]
 for start in graph:
  if start in components:continue
  c=len(sizes);todo=[start];components[start]=c
  for a in todo:
   for b in graph[a]:
    if b not in components:components[b]=c;todo.append(b)
  sizes.append(len(todo))
 ports=[]
 for r in d['railGeometryReview']['zones'][k]['records']:
  if r['kind']!='warp':continue
  w=warps[r['id']];target=f"{w['target_zone']}:{w['target_warp']}";raw=next(a for a in z['records'] if a['id']==r['id']);near=[]
  for i in graph:
   t=rows[k][i]
   if int(t['line'])!=r['line']:continue
   dx=int(t['front'])-r['front'];dy=int(t['side'])-r['side'];dist=abs(dx)+abs(dy)
   if dist<=2:near.append(dict(tile=i,frontDelta=dx,sideDelta=dy,distance=dist,component=components[i],size=sizes[components[i]]))
  near.sort(key=lambda a:(a['distance'],a['tile']));closest=[a for a in near if a['distance']==near[0]['distance']] if near else []
  # A two-tile gap or missing mesh support stays an approach observation, never a handoff.
  strict=raw['residual'] is not None and raw['residual']<=16 and len(closest)==1 and closest[0]['distance']<=1
  dest=prior.get(target,{});hits=dest.get('prior',[]);eligible=[a for a in hits if a.get('unique') and a.get('size',0)>1];dstoffset=offset.get(target)
  targetRecord=warps.get(target);reciprocal=bool(targetRecord and targetRecord['target_zone']==w['zone'] and targetRecord['target_warp']==w['id'])
  disposition='both endpoint approaches; footprint and activation unverified' if strict and reciprocal and len(eligible)==1 else 'local approach only; no unique destination' if strict else 'nearby geometry only; source not uniquely supported'
  if not reciprocal:disposition='nonreciprocal or special destination'
  port=dict(id=r['id'],target=target,targetName=d['nativeWarps']['names'].get(str(w['target_zone']),'Unknown'),reciprocal=reciprocal,footprint=[w['width'],w['height']],direction=w['direction'],transition=w['transition'],residual=raw['residual'],world=raw['world'],near=near,closest=closest,strict=strict,destinationApproaches=hits,destinationNear=dest.get('near',[]),destinationOffset=dstoffset,pairedHypothesis=bool(strict and reciprocal and len(eligible)==1),disposition=disposition);ports.append(port)
  audit.append(dict(zone=k,id=r['id'],target=target,reciprocal=reciprocal,residual=raw['residual'],closestDistance=closest[0]['distance'] if closest else '',closestCount=len(closest),strict=strict,destinationCount=len(eligible),pairedHypothesis=port['pairedHypothesis'],disposition=disposition))
 journeys=[]
 for a,b in itertools.combinations([p for p in ports if p['strict']],2):
  start=a['closest'][0]['tile'];endnode=b['closest'][0]['tile']
  if components[start]!=components[endnode]:continue
  prev={start:None};todo=[start]
  for i in todo:
   if i==endnode:break
   for j in sorted(graph[i]):
    if j not in prev:prev[j]=i;todo.append(j)
  path=[];i=endnode
  while i is not None:path.append(i);i=prev[i]
  path.reverse();journeys.append(dict(source=a['id'],destination=b['id'],path=path,steps=len(path)-1))
 out[k]=dict(zone=int(k),name=z['name'],ports=ports,journeys=journeys,components=len(sizes),largest=max(sizes),stats=dict(ports=len(ports),near=sum(bool(a['near']) for a in ports),strict=sum(a['strict'] for a in ports),paired=sum(a['pairedHypothesis'] for a in ports),journeys=len(journeys),unsupported=sum(a['residual'] is None or a['residual']>16 for a in ports)))
stats={key:sum(z['stats'][key] for z in out.values()) for key in next(iter(out.values()))['stats']};d['railWarpReview']=dict(zones=out,stats=stats,policy='Local rail address neighborhood only. Unique nearest candidate within one tile and source residual <=16 required for journey endpoints. Destination approaches come from prior grid audit. Reciprocal native warp record does not verify footprint, movement, activation or story requirements. No default graph mutation.')
h=h[:s]+json.dumps(d,separators=(',',':')).replace('<','\\u003c')+h[end:];h=h.replace('review v120','review v121',1)
section='''<section class="panel" id="railWarpPanel"><h2>Rail entrances, exits and experimental journeys</h2><p class="muted">Local candidate paths only. Warp footprints, landing direction, activation and story gates are not verified. No default graph changes.</p><p id="rwSummary"></p><label>Area <select id="rwZone"></select></label><label>Entrance <select id="rwPort"></select></label><label>Local journey <select id="rwJourney"></select></label><canvas id="rwCanvas" width="512" height="512" style="width:100%;max-width:512px;background:#121b26"></canvas><p id="rwInfo"></p><pre id="rwDetail" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></section>''';anchor='<section class="panel" id="reviewPanel">';assert h.count(anchor)==1;h=h.replace(anchor,section+anchor)
js='''const RW=D.railWarpReview;let rwSeq=0;function rwZone(){return RW.zones[$('rwZone').value]}function rwDraw(){const z=rwZone(),t=RT.zones[z.zone],p=z.ports.find(a=>a.id===$('rwPort').value),j=z.journeys[Number($('rwJourney').value)],c=$('rwCanvas'),g=c.getContext('2d'),seq=++rwSeq,xy=a=>[256+(a[0]-t.center[0])*t.scale,256+(a[2]-t.center[1])*t.scale];function dot(a,color,r){g.beginPath();g.arc(...xy(a),r,0,Math.PI*2);g.fillStyle=color;g.fill()}function draw(){if(seq!==rwSeq)return;if(j){g.strokeStyle='#56e1ad';g.lineWidth=3;g.beginPath();j.path.forEach((a,i)=>{const q=xy(t.nodes[a]);if(i)g.lineTo(...q);else g.moveTo(...q)});g.stroke()}for(const a of z.ports)dot(a.world,a===p?'#ffe062':a.strict?'#78d9ff':'#ef8294',a===p?5:3);if(p)for(const a of p.closest)dot(t.nodes[a.tile],'#fff',3)}g.fillStyle='#121b26';g.fillRect(0,0,512,512);draw();const im=new Image();im.onload=()=>{if(seq!==rwSeq)return;g.drawImage(im,0,0,512,512);draw()};im.src=t.image;$('rwInfo').textContent=`${z.stats.strict}/${z.stats.ports} unique local approach candidates · ${z.stats.paired} paired endpoint hypotheses · ${z.stats.journeys} connected local journeys`; $('rwDetail').textContent=JSON.stringify({entrance:p,journey:j??null},null,2)}function rwChange(){const z=rwZone();$('rwPort').replaceChildren(...z.ports.map(a=>new Option(a.id+' → '+a.targetName+' ('+a.target+')',a.id)));$('rwJourney').replaceChildren(new Option('No path selected','-1'),...z.journeys.map((a,i)=>new Option(a.source+' → '+a.destination+' ('+a.steps+' steps)',String(i))));rwDraw()}$('rwSummary').textContent=`${RW.stats.ports} rail warp records · ${RW.stats.strict} unique local candidates · ${RW.stats.paired} paired hypotheses · ${RW.stats.journeys} local journeys`;$('rwZone').replaceChildren(...Object.values(RW.zones).map(z=>new Option(z.name,z.zone)));$('rwZone').onchange=rwChange;$('rwPort').onchange=rwDraw;$('rwJourney').onchange=rwDraw;rwChange();''';assert h.count('</script></html>')==1;h=h.replace('</script></html>',js+'</script></html>');p.write_text(h)
with (Q/'v121_rail_warp_audit.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
with (Q/'README.txt').open('a') as f:f.write('\nV121: isolated rail warp approach review and local journey candidates. No warp activation or default routing changes.\n')
print(stats,flush=True);print({k:z['stats'] for k,z in out.items()},flush=True)
