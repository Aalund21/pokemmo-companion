"""Connect rechecked v112 slope geometry to an opt-in winter planner; no default graph promotion."""
from pathlib import Path
import json, collections, csv
Q=Path(__file__).parent;p=Q/'unova_overview.html';h=p.read_text();start=h.index('const D=')+8;D,n=json.JSONDecoder().raw_decode(h[start:]);end=start+n
assert 'winterSlopeJourneyReview' not in D
W=D['winterJourneyReview'];P=D['winterSlopePlaneReview'];C=D['winterSlopeContinuityReview'];walk={tuple(x) for x in W['walkNodes']};old={(r['model'],r['layer'],r['tile']):r['plane'] for r in P['rows'] if r['plane'] is not None};new={(r['model'],r['layer'],r['tile']):r['plane'] for r in C['rows'] if r['plane'] is not None};candidates=set();links=set();anchors=set();audit=[]
for rec in D['seasonReview']['records']:
 m=str(rec['model']);c=rec['key']
 for (mm,l,t),plane in new.items():
  if m==mm and (c,l,t) not in walk:candidates.add((c,l,t))
 for e in C['edges']:
  if e['model']!=m:continue
  a=(c,e['layer'],e['start']);b=(c,e['layer'],e['end'])
  if a in candidates and b in candidates:links.add(tuple(sorted((a,b))))
 for e in P['edges']:
  if e['model']!=m or e['kind']!='slope-flat':continue
  a=(c,e['layer'],e['start']);b=(c,e['layer'],e['end']);k=(m,e['layer'],e['start'])
  ok=a in candidates and b in walk and k in old and k in new and max(abs(x-y) for x,y in zip(old[k],new[k]))<.05
  audit.append(dict(chunk=c,layer=e['layer'],slope=e['start'],flat=e['end'],accepted=ok,reason='rechecked plane and walking endpoint' if ok else 'missing walking endpoint or changed/excluded slope plane'))
  if ok:anchors.add((a,b))
adj=collections.defaultdict(set)
for a,b in links:adj[a].add(b);adj[b].add(a)
reachable={a for a,b in anchors};queue=collections.deque(sorted(reachable))
while queue:
 a=queue.popleft()
 for b in adj[a]:
  if b not in reachable:reachable.add(b);queue.append(b)
links={e for e in links if all(u in reachable for u in e)}
# Count slope clusters that connect distinct flat anchors, not just dead ends.
visited=set();components=[];by=collections.defaultdict(set)
for a,b in anchors:by[a].add(b)
for a in sorted(reachable):
 if a in visited:continue
 group={a};q=[a];visited.add(a)
 for u in q:
  for v in adj[u]:
   if v in reachable and v not in visited:visited.add(v);group.add(v);q.append(v)
 ends=sorted(set().union(*(by[u] for u in group)));components.append(dict(nodes=len(group),flatEndpoints=len(ends),sampleEndpoints=ends[:2]))
stats=dict(planePlacements=len(candidates),reachableSlopePlacements=len(reachable),excludedUnanchored=len(candidates-reachable),slopeLinks=len(links),flatLinks=len(anchors),clusters=len(components),multiAnchorClusters=sum(x['flatEndpoints']>=2 for x in components));print(stats)
D['winterSlopeJourneyReview']=dict(stats=stats,nodes=sorted(reachable),edges=sorted(links),flatEdges=sorted(anchors),components=components,policy='Opt-in render-geometry hypotheses only. Retain v112 continuity edges and only v111 flat anchors whose slope plane is unchanged and whose flat endpoint exists in the winter walking graph. No cross-layer, Surf, collision-stop or default planner promotion.')
h=h[:start]+json.dumps(D,separators=(',',':')).replace('<','\\u003c')+h[end:]
def replace(a,b):
 global h
 assert h.count(a)==1,(a,h.count(a));h=h.replace(a,b)
replace('review v112','review v113')
replace('then tap two green endpoints.','then tap two green endpoints (cyan slopes in opt-in modes).')
replace('<option value="stops">Include collision-stop hypotheses</option>','<option value="stops">Include collision-stop hypotheses</option><option value="slopes">Walking + slope hypotheses</option><option value="slopes-ice">Walking + slopes + straight slides</option>')
replace('const w8Rec=k=>','const W13=D.winterSlopeJourneyReview,w8SlopeNodes=new Set(W13.nodes.map(w8Key)),w8HasSlopes=m=>m===\'slopes\'||m===\'slopes-ice\',w8Eligible=(u,m)=>w8Nodes.has(w8Key(u))||(w8HasSlopes(m)&&w8SlopeNodes.has(w8Key(u)));const w8Rec=k=>')
replace('if(mode!==\'walk\')for(const [i,t] of W8.journeys.entries())','if(w8HasSlopes(mode)){for(const u of W13.nodes)a.set(w8Key(u),[]);for(const [u,v] of [...W13.edges,...W13.flatEdges]){add(u,v,1,null);add(v,u,1,null)}}if([\'straight\',\'stops\',\'slopes-ice\'].includes(mode))for(const [i,t] of W8.journeys.entries())')
replace('!w8Nodes.has(w8Key(a))||!w8Nodes.has(w8Key(b))','!w8Eligible(a,mode)||!w8Eligible(b,mode)')
replace('slide:false}]:W8.journeys','slide:false,slope:w8SlopeNodes.has(e.from)||w8SlopeNodes.has(e.to)}]:W8.journeys')
replace('collision-stop journeys (both matrices)`','collision-stop journeys (both matrices)${w8HasSlopes(mode)?` · ${W13.stats.reachableSlopePlacements} optional slope placements`:""}`')
replace('Choose a green start tile.','Choose a green walking or enabled cyan slope start tile.')
replace('Choose a green destination tile.','Choose a green walking or enabled cyan slope destination tile.')
replace('collision-stop hypotheses · not PokeMMO-verified.`','collision-stop hypotheses · ${legs.filter(e=>w8SlopeNodes.has(e.from)||w8SlopeNodes.has(e.to)).length} slope-hypothesis steps · not PokeMMO-verified.`')
replace("for(const t of segments){ctx.strokeStyle=t.slide?'#ff9e52':'#fff257';","if(w8HasSlopes(mode)){ctx.fillStyle='rgba(30,200,190,.75)';for(const u of W13.nodes)if(u[0]===r.key&&u[1]===j)ctx.fillRect(u[2]%32*16,Math.floor(u[2]/32)*16,15,15)}for(const t of segments){ctx.strokeStyle=t.slide?'#ff9e52':t.slope?'#33eaff':'#fff257';")
replace('!w8Nodes.has(w8Key(u)))return;','!w8Eligible(u,mode))return;')
replace("$('w8Mode').onchange=w8Draw;","$('w8Mode').onchange=w8Reset;")
p.write_text(h)
with (Q/'v113_slope_anchor_audit.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
with (Q/'README.txt').open('a') as f:f.write(f'\nV113: opt-in winter slope journey planner. {stats}. No default graph changes.\n')
