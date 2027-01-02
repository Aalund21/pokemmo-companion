'use strict';
// Build a compact player catalog only from the verified archive, not from browser input.
const reviewedGates=require('./v5-guide-arrival-references.js');
const {promisify}=require('node:util');
const inflate=promisify(require('node:zlib').inflateRaw);
const {buildRegionAccess}=require('./beta-region-access.cjs');
const {markerAnnotation}=require('./beta-map-content-links.cjs');
// Original mesh-supported *reference* approaches using only existing approved
// catalog metadata. No live collision, story flags, player position or asset
// processing. Never infer an edge from geometrically close points.
function referenceWalks(d,v,portalKeys=new Set(),gatePairs=[],candidateEndpoints=new Set()){
 if(v?.kind!=='native'||!Array.isArray(v.cells)||!Array.isArray(v.markers)||!Number.isInteger(v.w)||!Number.isInteger(v.h)||v.w<1||v.h<1||v.w>32||v.h>32)return [];
 const obstacles=reviewedGates.nativeObstacleFootprints(v.markers);if(!obstacles)return [];
 const markers=[...v.markers,...(v.guideBoundary?[v.guideBoundary]:[])].filter(m=>m.referenceMapOnly!==true&&(m.referenceCandidate===true&&['item','hidden','gift','interaction'].includes(m.referenceKind)||(['warp','boundary'].includes(m.type)||m.type==='adjacent'&&m.walkable===true&&m.nativeSeam===true)&&portalKeys.has(m.key))&&typeof m.key==='string'&&Number.isFinite(m.x)&&Number.isFinite(m.y));
 if(markers.length<2||markers.filter(m=>m.type!=='boundary').length>40)return [];
 const index=m=>[m.x*32-.5,m.y*32-.5],coord=(x,y)=>y*v.w*32+x,inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<v.w*32&&y<v.h*32;
 const byKey=new Map(),points=new Map(),graph=new Map(),blocked=new Set();
 const outside=v.matrix!=null,nav=outside?d.candidateNavigation:d.interiorNavigation,origin=v.origin;
 if(!nav||!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isInteger))return [];
 const indoor=outside?null:nav.zones?.[v.zone],seams=outside?nav.seams:indoor?.seams;
 for(const cell of v.cells){
  if(cell.size!==1||!Number.isInteger(cell.x)||!Number.isInteger(cell.y))continue;
  const key=outside?v.matrix+'_'+(cell.x+origin[0])+'_'+(cell.y+origin[1]):(cell.x+origin[0])+'_'+(cell.y+origin[1]);
  const r=outside?nav.cells?.[key]:null;
  if(outside&&(r?.zone!==v.zone||r.status!=='mesh-supported candidate'))continue;
  const model=nav.models?.[outside?r?.model:indoor?.cells?.[key]];
  if(!model||!model.points||!Array.isArray(model.edges))continue;
  const map=new Map();
  for(const [s,elevation] of Object.entries(model.points)){
   if(!/^(?:0|[1-9]\d{0,3})$/.test(s)||!Number.isFinite(elevation))continue;
   const i=Number(s),x=cell.x*32+i%32,y=cell.y*32+Math.floor(i/32);
   if(i>1023||!inside(x,y))continue;
   const n=coord(x,y);if(points.has(n))return [];
   points.set(n,{x,y,elevation});map.set(i,n);
  }
  byKey.set(key,{map,edges:model.edges});
 }
 for(const [x,y,w,h] of obstacles){
  if(!inside(x,y))continue;
  for(let dx=0;dx<w;dx++)for(let dy=0;dy<h;dy++)if(inside(x+dx,y+dy))blocked.add(coord(x+dx,y+dy));
 }
 function join(a,b){
  const p=points.get(a),q=points.get(b);
  if(!p||!q||blocked.has(a)||blocked.has(b)||p.elevation!==q.elevation||Math.abs(p.x-q.x)+Math.abs(p.y-q.y)!==1)return;
  if(!graph.has(a))graph.set(a,new Set());if(!graph.has(b))graph.set(b,new Set());graph.get(a).add(b);graph.get(b).add(a);
 }
 for(const {map,edges} of byKey.values())for(const edge of edges)if(Array.isArray(edge)&&edge.length===2&&edge.every(Number.isInteger))join(map.get(edge[0]),map.get(edge[1]));
 for(const seam of Array.isArray(seams)?seams:[])if(Array.isArray(seam)&&seam.length===4&&typeof seam[0]==='string'&&typeof seam[2]==='string'&&Number.isInteger(seam[1])&&Number.isInteger(seam[3]))join(byKey.get(seam[0])?.map.get(seam[1]),byKey.get(seam[2])?.map.get(seam[3]));
 function approaches(m){
  const [x,y]=index(m);
  if(!inside(x,y)||[...v.markers,...(v.guideBoundary?[v.guideBoundary]:[])].filter(o=>o.key===m.key).length!==1||markers.filter(o=>o.x===m.x&&o.y===m.y).length!==1)return [];
  if(m.type==='boundary'||m.type==='adjacent'&&m.nativeSeam===true)return graph.has(coord(x,y))?[coord(x,y)]:[];
  // Only explicitly scoped original story/door pairs may consider several
  // adjacent clear tiles; this is a reference approach, not a measured spawn.
  const footprint=candidateEndpoints.has(m.key)&&m.type==='warp'&&Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint[0]===3&&m.footprint[1]===1;
  const near=footprint?[[x-1,y],[x+3,y],...[0,1,2].flatMap(dx=>[[x+dx,y-1],[x+dx,y+1]])]:[[x-1,y],[x+1,y],[x,y-1],[x,y+1]];
  const candidates=near.filter(([a,b])=>inside(a,b)&&graph.has(coord(a,b))).map(([a,b])=>coord(a,b));
  const pickup=typeof m.itemRefId==='string'&&typeof m.nativeItemName==='string'&&((m.referenceKind==='item'&&m.type==='actor')||(m.referenceKind==='hidden'&&m.type==='interactable'));
  return pickup||candidateEndpoints.has(m.key)||candidates.length===1?candidates:[];
 }
 const endpoints=markers.map(m=>({m,starts:approaches(m)})),walks=[];
 for(let i=0;i<endpoints.length;i++){
  const {m,starts}=endpoints[i];if(!starts.length)continue;
  const targets=endpoints.slice(i+1).filter(({m:target,starts:ends})=>!((m.type==='boundary'||target.type==='boundary')&&![m,target].some(o=>['item','hidden'].includes(o.referenceKind)&&typeof o.itemRefId==='string')||m.type==='warp'&&target.type==='warp'&&!gatePairs.some(pair=>pair.includes(m.key)&&pair.includes(target.key))||!ends.length||ends.some(k=>starts.includes(k))));
  if(!targets.length)continue;
  // A first BFS hit is the same earliest queue entry as the old per-target
  // scan. Visit in identical order, and stop once every eligible target has
  // a first hit. An unreachable target still exhausts the connected graph.
  const pending=new Map(),hits=new Map();
  for(const t of targets)for(const n of t.starts){let list=pending.get(n);if(!list)pending.set(n,list=[]);list.push(t);}
  const prev=new Map(starts.map(k=>[k,k])),queue=starts.slice();
  for(let h=0;h<queue.length;h++){
   const n=queue[h];for(const t of pending.get(n)||[])if(!hits.has(t))hits.set(t,n);
   if(hits.size===targets.length)break;
   for(const q of graph.get(n)||[])if(!prev.has(q)){prev.set(q,n);queue.push(q);}
  }
  for(const t of targets){
   const end=hits.get(t);if(end===undefined)continue;
   const path=[];for(let n=end;;n=prev.get(n)){const p=points.get(n);path.push([p.x+.5,p.y+.5]);if(n===prev.get(n))break;if(path.length>512)break}
   if(path.length<2||path.length>512)continue;
   walks.push({from:m.key,to:t.m.key,points:path.reverse()});
  }
 }
 return walks;
}
// Extend reference traces only between ordinary native doors whose exact
// reciprocal room, marker key and arrival coordinates are independently
// present in the approved catalog. Multiple competing doors are ambiguous.
function ordinaryPortalReferences(areas,rawWarps={}){
 const rows=areas.flatMap(a=>a.views.filter(v=>v.kind==='native').map(v=>({a,v}))),lookup=new Map(),pairs=new Map();
 const id=(name,zone,matrix)=>JSON.stringify([name,zone,matrix??null]);
 for(const r of rows){const k=id(r.a.name,r.v.zone,r.v.matrix),xs=lookup.get(k)||[];xs.push(r);lookup.set(k,xs);}
 const valid=(r,m)=>m?.type==='warp'&&!m.conditional&&!m.oneWay&&!m.referenceMapOnly&&m.reciprocal!==false&&
  (m.requires===undefined||Array.isArray(m.requires)&&m.requires.length===0)&&
  (m.footprint===undefined||Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint.every(n=>n===1))&&
  typeof m.key==='string'&&typeof m.arrivalKey==='string'&&Array.isArray(m.destination?.arrival)&&m.destination.arrival.length===2&&
  [m.x,m.y].every(n=>Number.isFinite(n)&&n*32%1===.5)&&r.v.cells?.some(c=>m.x>=c.x&&m.x<c.x+c.size&&m.y>=c.y&&m.y<c.y+c.size)&&
  r.v.markers.filter(o=>o.key===m.key||['warp','actor','interactable'].includes(o.type)&&o.x===m.x&&o.y===m.y).length===1;
 for(const r of rows){
  if(lookup.get(id(r.a.name,r.v.zone,r.v.matrix)).length!==1)continue;
  const byTarget=new Map();
  for(const m of r.v.markers||[]){
   if(!valid(r,m))continue;
   const hits=lookup.get(id(m.destination.name,m.destination.zone,m.destination.matrix));
   if(hits?.length!==1||hits[0]===r)continue;
   const q=hits[0],back=(q.v.markers||[]).filter(n=>valid(q,n)&&n.destination.name===r.a.name&&n.destination.zone===r.v.zone&&(n.destination.matrix??null)===(r.v.matrix??null)&&
     n.key===m.arrivalKey&&n.arrivalKey===m.key&&n.x===m.destination.arrival[0]&&n.y===m.destination.arrival[1]&&n.destination.arrival[0]===m.x&&n.destination.arrival[1]===m.y);
   if(back.length!==1)continue;
   if(r.a!==q.a){
    // Never weaken an explicitly reviewed gate or special direct-cave
    // validator. Ordinary cross-area paths need explicit raw unit evidence
    // on both endpoints in the already-authorized metadata.
    if(reviewedGates.unovaHandoff(r.a.name,q.a.name)||reviewedGates.unovaGates.some(g=>[[g[0][0],g[1][0]],[g[2][0],g[3][0]]].some(p=>p.includes(r.a.name)&&p.includes(q.a.name))))continue;
    const raw=(m,p,t)=>{
     const w=rawWarps[m.key];return w?.zone===p.v.zone&&w.target_zone===t.v.zone&&w.reciprocal===true&&w.width===1&&w.height===1&&!w.conditional&&Number.isInteger(w.target_warp)&&m.arrivalKey===t.v.zone+':'+w.target_warp;
    };
    if(!raw(m,r,q)||!raw(back[0],q,r))continue;
   }
   const candidates=byTarget.get(q)||[];candidates.push(m);byTarget.set(q,candidates);
  }
  const doors=[...byTarget.values()].filter(xs=>xs.length===1).map(xs=>xs[0]);
  if(!doors.length)continue;
  // Large hubs still keep their existing catalog walks; do not explode the
  // all-pairs payload just to add generic references.
  const keys=new Set(doors.map(m=>m.key)),allowed=[];
  if(doors.length<=12)for(let i=0;i<doors.length;i++)for(const n of doors.slice(i+1))allowed.push([doors[i].key,n.key]);
  pairs.set(r.v,{keys,pairs:allowed});
 }
 return pairs;
}
// Reserve space for the pinned release ID and safety margin. New paths are
// supplemental, not a reason to drop existing catalog references or fail
// delivery. Allocate one new path per view each round, then repeat.
function appendBoundedPortalWalks(catalog,extras,limit=4*1024*1024,allowance=512*1024){
 if(!extras.some(x=>x.walks.length))return catalog;
 let budget=Math.min(allowance,limit-1024-Buffer.byteLength(JSON.stringify(catalog)));
 const queues=extras.filter(x=>x.walks.length).map(x=>({v:x.v,walks:x.walks.slice(0,32),i:0}));
 while(budget>0&&queues.length){
  for(let i=queues.length-1;i>=0;i--){
   const q=queues[i],walk=q.walks[q.i++],cost=Buffer.byteLength(JSON.stringify(walk))+32;
   if(cost<=budget){(q.v.referenceWalks??=[]).push(walk);budget-=cost;}
   if(q.i>=q.walks.length)queues.splice(i,1);
  }
 }
 return catalog;
}
// Nuvema's north marker is player-confirmed, but a reciprocal arrival may
// be added only when the approved mesh holds the exact middle boundary tile
// and its real north-neighbour edge. Spatial adjacency alone never qualifies.
function nuvemaNorthArrival(d,areas){
 const a=areas.get('Nuvema Town'),b=areas.get('Route 1'),nav=d.candidateNavigation;
 if(!a||!b||!nav||!Array.isArray(nav.seams))return null;
 const source=a.views.filter(v=>v.kind==='native'&&v.label==='Outdoor map'&&v.w===1&&v.h===1&&Array.isArray(v.origin)&&v.matrix==='0');
 if(source.length!==1)return null;
 const v=source[0],[cx,cy]=v.origin,marker=v.markers.filter(m=>m.key==='verified:nuvema-north'&&m.type==='adjacent'&&m.walkable===true&&m.x===20.5/32&&m.y===.5/32&&m.destination?.name===b.name&&m.destination.matrix===v.matrix);
 if(marker.length!==1)return null;
 const m=marker[0],target=b.views.filter(q=>q.kind==='native'&&q.zone===m.destination.zone&&q.matrix===v.matrix&&Array.isArray(q.origin)&&q.cells.some(c=>c.size===1&&c.x+q.origin[0]===cx&&c.y+q.origin[1]===cy-1));
 if(target.length!==1)return null;
 const q=target[0],left=v.matrix+'_'+cx+'_'+cy,right=q.matrix+'_'+cx+'_'+(cy-1),sourceTile=20,targetTile=31*32+20;
 const hits=nav.seams.filter(s=>Array.isArray(s)&&s.length===4&&(s[0]===left&&s[1]===sourceTile&&s[2]===right&&s[3]===targetTile||s[0]===right&&s[1]===targetTile&&s[2]===left&&s[3]===sourceTile));
 if(hits.length!==1)return null;
 const level=(key,index,zone)=>{
  const cell=nav.cells?.[key],model=nav.models?.[cell?.model],height=model?.points?.[index];
  return cell?.zone===zone&&cell.status==='mesh-supported candidate'&&Number.isFinite(height)?height:null;
 };
 const z=level(left,sourceTile,v.zone),r=level(right,targetTile,q.zone);
 if(z===null||r===null||z!==r)return null;
 const x=cx-q.origin[0]+20.5/32,y=cy-1-q.origin[1]+31.5/32;
 const occupied=(view,p)=>view.markers.some(n=>n!==p&&['actor','interactable','warp'].includes(n.type)&&n.x===p.x&&n.y===p.y);
 if(occupied(v,m)||occupied(q,{x,y})||q.markers.some(n=>n.key==='verified:route1-south'||n.walkable===true&&n.destination?.name===a.name))return null;
 const back={key:'verified:route1-south',type:'adjacent',walkable:true,nativeSeam:true,conditional:false,x,y,label:'Path to Nuvema Town',arrivalKey:m.key,destination:{name:a.name,zone:v.zone,matrix:v.matrix,arrival:[m.x,m.y]}};
 m.nativeSeam=true;m.arrivalKey=back.key;m.destination.arrival=[x,y];q.markers.push(back);
 return [{v,m},{v:q,m:back}];
}
// Approved v122 nativeZoneNavigation explicitly contains the five
// reciprocal same-level edges of this one north/south road aperture. The
// ordinary candidateNavigation seams intentionally omit inter-zone edges.
// Require the complete aperture, its exact reciprocal boundary records,
// original model elevations, unambiguous rendered cell ownership and clear
// endpoint tiles before exposing a candidate map connection.
function reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,columns,axis="vertical",matrix="0"){
 if(axis!=='vertical'&&axis!=='horizontal')return null;
 const tileAt=(i,n)=>axis==='vertical'?(i?992+n:n):n*32+(i?31:0);
 const nav=d.candidateNavigation,native=d.nativeZoneNavigation;
 const views=names.map((name,i)=>areas.get(name)?.views.filter(v=>v.kind==='native'&&v.zone===zones[i]&&v.label==='Outdoor map'&&v.matrix===matrix&&Array.isArray(v.origin)&&v.origin.join()===origins[i].join())||[]);
 if(views.some(v=>v.length!==1)||!Array.isArray(native?.seams)||!Array.isArray(native?.edges)||!nav?.cells||!nav.models)return null;
 const [r,t]=views.map(v=>v[0]);const allZones=names.map(n=>new Set((d.zoneDirectory||[]).filter(z=>z.name===n).map(z=>z.zone)));
 if(Object.values(d.nativeWarps?.records||{}).some(w=>allZones[0].has(w.zone)&&allZones[1].has(w.target_zone)||allZones[1].has(w.zone)&&allZones[0].has(w.target_zone)))return null;
 for(const [i,v] of [r,t].entries()){const [m,x,y]=cells[i].split('_'),hits=regionalViews.get([m,x,y].join(','));if(hits?.length!==1||hits[0].v!==v||v.cells.filter(c=>c.size===1&&c.x+v.origin[0]===Number(x)&&c.y+v.origin[1]===Number(y)).length!==1)return null;}
 const matches=native.seams.filter(s=>Array.isArray(s)&&((s[0]===cells[0]&&s[2]===cells[1])||(s[0]===cells[1]&&s[2]===cells[0])));
 if(matches.length!==columns.length)return null;
 const pt=(i,tile)=>{const c=nav.cells[cells[i]],m=nav.models[c?.model],level=m?.points?.[tile];return c?.zone===zones[i]&&c.status==='mesh-supported candidate'&&Number.isFinite(level)?level:null;};
 const edges=native.edges.filter(e=>e.kind==='boundary'&&((e.source===zones[0]&&e.target===zones[1])||(e.source===zones[1]&&e.target===zones[0])));
 if(edges.length!==columns.length*2)return null;
 for(const x of columns){const aTile=tileAt(0,x),bTile=tileAt(1,x),s=matches.filter(a=>a.length===4&&(a[0]===cells[0]&&a[1]===aTile&&a[2]===cells[1]&&a[3]===bTile||a[0]===cells[1]&&a[1]===bTile&&a[2]===cells[0]&&a[3]===aTile));if(s.length!==1||pt(0,aTile)===null||pt(0,aTile)!==pt(1,bTile))return null;
  for(const i of [0,1]){const tile=tileAt(i,x),targetTile=tileAt(1-i,x);if(edges.filter(e=>e.source===zones[i]&&e.target===zones[1-i]&&e.cell===cells[i]&&e.tile===tile&&e.dest_cell===cells[1-i]&&e.dest_tile===targetTile&&e.reciprocal===true).length!==1)return null;}
 }
 return [r,t];
}
function roadEndpointOccupied(v,x,y){return v.markers.some(m=>{if(!['actor','interactable','warp'].includes(m.type))return false;const [w,h]=m.type==='warp'&&Array.isArray(m.footprint)?m.footprint:[1,1];return x>=m.x-.5/32&&x<m.x+(w-.5)/32&&y>=m.y-.5/32&&y<m.y+(h-.5)/32;});}
function roadEndpointConflicts(v,name,keys){return v.markers.some(m=>keys.includes(m.key)||m.destination?.name===name&&(m.type==='warp'||m.walkable===true));}
function installRoadMarkers(v,name,zone,markers){v.markers=v.markers.filter(m=>!(m.type==='adjacent'&&m.walkable===false&&m.destination?.name===name&&m.destination.zone===zone));v.markers.push(...markers);}
function route1AccumulaBoundary(d,areas,regionalViews){
 const names=['Route 1','Accumula Town'],zones=[317,397],cells=['0_24_21','0_24_20'],origins=[[23,21],[24,20]],columns=[21,22,23,24,25];
 const views=reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,columns);if(!views)return null;
 const [r,t]=views;
 // The middle lane is a deterministic candidate within the verified five
 // tile aperture, never the player's measured walking or arrival location.
 const coordinates=[[1+23.5/32,.5/32],[23.5/32,31.5/32]],keys=['verified:route1-north','verified:accumula-south'];
 for(const [i,v] of views.entries())if(roadEndpointOccupied(v,...coordinates[i])||roadEndpointConflicts(v,names[1-i],[keys[i]]))return null;
 const markers=coordinates.map(([x,y],i)=>({key:keys[i],type:'adjacent',nativeSeam:true,sourceReference:true,conditional:false,walkable:true,x,y,label:'Original path to '+names[1-i],arrivalKey:keys[1-i],destination:{name:names[1-i],zone:zones[1-i],matrix:'0',arrival:coordinates[1-i]},hitbox:i?[21/32,31/32,26/32,1]:[1+21/32,0,1+26/32,1/32]}));
 for(const [i,v] of views.entries())installRoadMarkers(v,names[1-i],zones[1-i],[markers[i]]);
 return [{v:r,m:markers[0]},{v:t,m:markers[1]}];
}
// Striaton's northwest road is four contiguous original seam tiles. The
// middle-left lane is only a deterministic map reference, not a player tile.
function striatonRoute3Boundary(d,areas,regionalViews){
 const names=['Striaton City','Route 3'],zones=[6,321],cells=['0_23_18','0_23_17'],origins=[[23,18],[21,17]],columns=[13,14,15,16];
 const views=reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,columns);if(!views)return null;
 const coordinates=[[14.5/32,.5/32],[2+14.5/32,31.5/32]],keys=['verified:striaton-north','verified:route3-south'];
 for(const [i,v] of views.entries())if(roadEndpointConflicts(v,names[1-i],[keys[i]])||columns.some(x=>roadEndpointOccupied(v,(i?2:0)+(x+.5)/32,coordinates[i][1])))return null;
 const markers=coordinates.map(([x,y],i)=>({key:keys[i],type:'adjacent',nativeSeam:true,sourceReference:true,conditional:false,walkable:true,x,y,label:'Original path to '+names[1-i],arrivalKey:keys[1-i],destination:{name:names[1-i],zone:zones[1-i],matrix:'0',arrival:coordinates[1-i]},hitbox:i?[2+13/32,31/32,2+17/32,1]:[13/32,0,17/32,1/32]}));
 for(const [i,v] of views.entries())installRoadMarkers(v,names[1-i],zones[1-i],[markers[i]]);
 return views.map((v,i)=>({v,m:markers[i]}));
}
function striatonRoute3Reference(d,road){
 if(!road)return [];
 const {v,m}=road[0],hits=v.markers.filter(x=>x.key==='6:1'&&x.type==='warp'&&x.striatonFennelDoor===true&&x.x===53.5/32&&x.y===18.5/32&&x.arrivalKey==='9:0');if(hits.length!==1)return [];
 const key=hits[0].key,walks=referenceWalks(d,v,new Set([m.key,key]),[],new Set([key])).filter(w=>[m.key,key].includes(w.from)&&[m.key,key].includes(w.to)).map(w=>({...w,candidateApproach:true}));
 return [{v,walks}];
}
// Both original preschool twins are documented landmarks. Keep their
// group-only trainer markers unmodified; a candidate footpath to the west
// side is useful for locating the earlier Cheren scene, not its exact tile.
function route3TwinsReference(d,road){
 if(!road)return [];
 const {v,m}=road[1],entities=d.nativeEntities?.records||{},rows=[['321:actor:1',19,4,68.5],['321:actor:2',18,5,69.5]];
 const hits=rows.map(([key,script,x,px])=>{const r=entities[key],ms=v.markers.filter(m=>m.key===key),a=ms[0];return r?.kind==='actor'&&r.sprite===9&&r.script===script&&r.conditional===false&&JSON.stringify(r.anchor)===JSON.stringify([23,17,x,18])&&ms.length===1&&a.type==='actor'&&a.script===script&&a.conditional===false&&a.referenceCandidate===true&&a.referenceMapOnly===true&&a.referenceTrainer===true&&a.x===px/32&&a.y===18.5/32?a:null;});
 if(hits.some(x=>!x))return [];
 const west=hits[0];west.route3TwinsLandmark=true;
 const shadow={...v,markers:v.markers.map(a=>a===west?{...a,referenceMapOnly:false}:a)},keys=[m.key,west.key];
 const paths=referenceWalks(d,shadow,new Set([m.key]),[],new Set([west.key])).filter(w=>keys.includes(w.from)&&keys.includes(w.to)&&JSON.stringify(w.from===west.key?w.points[0]:w.points.at(-1))==='[67.5,18.5]').map(w=>({...w,candidateApproach:true}));
 return [{v,walks:paths}];
}
// Route 2's source has two isolated same-level boundary lanes, not an
// open five-tile road. Keep separate one-tile hitboxes; never join the gap.
function route2StriatonBoundary(d,areas,regionalViews){
 const names=['Route 2','Striaton City'],zones=[319,6],cells=['0_24_19','0_24_18'],origins=[[23,19],[23,18]],columns=[16,20];
 const views=reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,columns);if(!views)return null;
 const keys=columns.map(x=>['verified:route2-north:'+x,'verified:striaton-south:'+x]);
 const coordinates=columns.map(x=>[[1+(x+.5)/32,.5/32],[1+(x+.5)/32,31.5/32]]);
 for(const [i,v] of views.entries())if(roadEndpointConflicts(v,names[1-i],keys.map(k=>k[i]))||coordinates.some(c=>roadEndpointOccupied(v,...c[i])))return null;
 const result=[];
 for(const [j,column] of columns.entries())for(const [i,v] of views.entries()){
  const [x,y]=coordinates[j][i],m={key:keys[j][i],type:'adjacent',nativeSeam:true,sourceReference:true,route2StriatonLane:column,conditional:false,walkable:true,x,y,label:'Original path to '+names[1-i],arrivalKey:keys[j][1-i],destination:{name:names[1-i],zone:zones[1-i],matrix:'0',arrival:coordinates[j][1-i]},hitbox:[1+column/32,i?31/32:0,1+(column+1)/32,i?1:1/32]};
  result.push({v,m});
 }
 for(const [i,v] of views.entries())installRoadMarkers(v,names[1-i],zones[1-i],result.filter(r=>r.v===v).map(r=>r.m));
 striatonSchoolReference(d,areas);
 return result;
}
// The west road has a one-tile lane at row 10 and a distinct four-tile
// aperture at rows 12–15. The missing row 11 and south adjacency are not
// walkable source seams; keep the clickable groups distinct in Map.
function nacrenePinwheelBoundary(d,areas,regionalViews){
 const names=['Nacrene City','Pinwheel Forest'],zones=[16,154],cells=['0_19_18','0_18_18'],origins=[[19,18],[18,18]],lanes=[10,12,13,14,15],groups=[[10,10,10],[12,15,13]];
 const views=reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,lanes,'horizontal');if(!views)return null;
 const key=(i,row)=>'verified:'+(i?'pinwheel-east:':'nacrene-west:')+row,coordinate=(i,row)=>[(i?31.5:.5)/32,(row+.5)/32],result=[];
 for(const [i,v] of views.entries())if(roadEndpointConflicts(v,names[1-i],groups.map(g=>key(i,g[2])))||lanes.some(row=>roadEndpointOccupied(v,...coordinate(i,row))))return null;
 for(const [lo,hi,row] of groups)for(const [i,v] of views.entries()){
  const [x,y]=coordinate(i,row),m={key:key(i,row),type:'adjacent',nativeSeam:true,sourceReference:true,nacrenePinwheelLane:row,conditional:false,walkable:true,x,y,label:'Original path to '+names[1-i],arrivalKey:key(1-i,row),destination:{name:names[1-i],zone:zones[1-i],matrix:'0',arrival:coordinate(1-i,row)},hitbox:[i?31/32:0,lo/32,i?1:1/32,(hi+1)/32]};
  result.push({v,m});
 }
 for(const [i,v] of views.entries())installRoadMarkers(v,names[1-i],zones[1-i],result.filter(r=>r.v===v).map(r=>r.m));
 return result;
}
// A candidate from the actual selected Museum door to the main west
// aperture. This is neither a proven basement exit nor a live player tile.
function nacreneWestReference(d,road){
 if(!road)return [];
 const row=road.find(r=>r.m.key==='verified:nacrene-west:13');if(!row)return [];
 const {v,m}=row,door=v.markers.filter(n=>n.key==='16:11'&&n.type==='warp'&&n.nacreneMuseumLandmark===true&&n.x===36.5/32&&n.y===5.5/32&&n.arrivalKey==='17:0');if(door.length!==1)return [];
 const keys=[door[0].key,m.key],walks=referenceWalks(d,v,new Set(keys),[],new Set([door[0].key])).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));
 return [{v,walks}];
}
// The first original forest scene uses the Burgh sprite also reviewed
// at Castelia. The portal connects the two original forest map groups;
// no current encounter, barrier clearance or precise party state inferred.
function pinwheelStoryReference(d,areas,road){
 const entry=road?.find(r=>r.m.key==='verified:pinwheel-east:13'),a=areas.get('Pinwheel Forest'),raw=d.nativeWarps?.records||{},entities=d.nativeEntities?.records||{};
 if(!entry||!a)return [];
 const {v,m}=entry,inside=a.views.filter(q=>q.kind==='native'&&q.zone===155&&q.matrix==null);
 if(inside.length!==1)return [];
 const inner=inside[0],check=(r,zone,id,target,back,anchor,width,height)=>r?.zone===zone&&r.id===id&&r.target_zone===target&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===width&&r.height===height&&JSON.stringify(r.anchor)===JSON.stringify(anchor);
 if(!check(raw['154:0'],154,0,155,0,[18,18,8,12],1,4)||!check(raw['155:0'],155,0,154,0,[2,2,22,9],1,5))return [];
 const marker=(q,key,x,y,height)=>{const rows=q.markers.filter(n=>n.key===key||n.type==='warp'&&n.x===x/32&&n.y===y/32),n=rows[0];return rows.length===1&&n.key===key&&n.type==='warp'&&!n.conditional&&!n.oneWay&&n.x===x/32&&n.y===y/32&&JSON.stringify(n.footprint)===JSON.stringify([1,height])&&Array.from({length:height},(_,j)=>q.cells.filter(c=>c.size===1&&n.x>=c.x&&n.x<c.x+1&&n.y+j/32>=c.y&&n.y+j/32<c.y+1).length===1).every(Boolean)?n:null;};
 const door=marker(v,'154:0',8.5,12.5,4),back=marker(inner,'155:0',86.5,73.5,5);
 if(!door||!back||door.arrivalKey!==back.key||back.arrivalKey!==door.key||door.destination?.name!==a.name||door.destination.zone!==155||back.destination?.name!==a.name||back.destination.zone!==154||JSON.stringify(door.destination.arrival)!==JSON.stringify([back.x,back.y])||JSON.stringify(back.destination.arrival)!==JSON.stringify([door.x,door.y])||v.markers.filter(n=>n.type==='warp'&&n.destination?.zone===155).length!==1||inner.markers.filter(n=>n.type==='warp'&&n.destination?.zone===154).length!==1)return [];
 door.pinwheelStoryDoor=true;back.pinwheelStoryDoor=true;
 const e=entities['154:actor:1'],castelia=entities['38:actor:4'],hits=v.markers.filter(n=>n.key==='154:actor:1'),actor=hits[0];
 if(e?.kind!=='actor'||e.sprite!==87||e.script!==2000||e.spawn_flag!==548||e.frame!=='87:2'||e.conditional!==true||JSON.stringify(e.anchor)!=='[18,18,14,8]'||castelia?.kind!=='actor'||castelia.sprite!==87||castelia.script!==2000||hits.length!==1||actor.type!=='actor'||actor.script!==2000||actor.conditional!==true||actor.x!==14.5/32||actor.y!==8.5/32)return [];
 actor.pinwheelBurghScene=true;
 const shadow={...v,markers:v.markers.map(n=>n===actor?{...n,referenceCandidate:true,referenceKind:'interaction',referenceMapOnly:false}:n)},keys=[actor.key,m.key];
 const walks=referenceWalks(d,shadow,new Set([m.key]),[],new Set([actor.key])).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));
 return [{v,walks}];
}
// Original forest-to-Skyarrow gate chain. The final bridge is a
// diagnostic surface with no measured incoming coordinate, so retain the
// actual door-side reference without manufacturing a bridge landing.
function pinwheelBridgeReference(d,areas){
 const forest=areas.get('Pinwheel Forest'),gate=areas.get('Bridge Gate'),bridge=areas.get('Skyarrow Bridge'),raw=d.nativeWarps?.records||{};
 const find=(a,zone,kind)=>{const rows=a?.views.filter(v=>v.zone===zone&&v.kind===kind&&v.matrix==null)||[];return rows.length===1?rows[0]:null;};
 const f=find(forest,155,'native'),g=find(gate,250,'native'),h=find(gate,251,'native'),b=bridge?.views.filter(v=>v.zone===249&&v.kind==='diagnostic')||[];
 if(!f||!g||!h||b.length!==1)return;
 const check=(r,zone,id,target,back,anchor,width,height)=>r?.zone===zone&&r.id===id&&r.target_zone===target&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===width&&r.height===height&&(anchor===null?r.anchor==null:JSON.stringify(r.anchor)===JSON.stringify(anchor));
 if(!check(raw['155:1'],155,1,250,0,[2,0,8,23],4,1)||!check(raw['250:0'],250,0,155,1,[0,0,15,30],3,1)||!check(raw['250:1'],250,1,251,0,[0,0,20,25],1,2)||!check(raw['251:0'],251,0,250,1,[0,0,1,4],1,3)||!check(raw['251:1'],251,1,249,0,[0,0,12,0],3,1)||!check(raw['249:0'],249,0,251,1,null,1,7))return;
 const marker=(v,key,x,y,w,h)=>{
  const rows=v.markers.filter(m=>m.key===key||m.type==='warp'&&m.x===x/32&&m.y===y/32),m=rows[0];
  if(rows.length!==1||m.key!==key||m.type!=='warp'||m.conditional||m.oneWay||m.x!==x/32||m.y!==y/32||JSON.stringify(m.footprint)!==JSON.stringify([w,h]))return null;
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(v.cells.filter(c=>c.size===1&&m.x+i/32>=c.x&&m.x+i/32<c.x+1&&m.y+j/32>=c.y&&m.y+j/32<c.y+1).length!==1)return null;
  return m;
 };
 const a=marker(f,'155:1',72.5,23.5,4,1),c=marker(g,'250:0',15.5,30.5,3,1),e=marker(g,'250:1',20.5,25.5,1,2),i=marker(h,'251:0',1.5,4.5,1,3),j=marker(h,'251:1',12.5,.5,3,1);
 const linked=(m,n,name,zone)=>m&&n&&m.arrivalKey===n.key&&m.destination?.name===name&&m.destination.zone===zone&&JSON.stringify(m.destination.arrival)===JSON.stringify([n.x,n.y]);
 if(!linked(a,c,'Bridge Gate',250)||!linked(c,a,'Pinwheel Forest',155)||!linked(e,i,'Bridge Gate',251)||!linked(i,e,'Bridge Gate',250)||!j||j.destination?.name!=='Skyarrow Bridge'||j.destination.zone!==249||j.destination.arrival!=null||j.arrivalKey!=null)return;
 if(f.markers.filter(m=>m.type==='warp'&&m.destination?.zone===250).length!==1||g.markers.filter(m=>m.type==='warp'&&m.destination?.zone===155).length!==1||g.markers.filter(m=>m.type==='warp'&&m.destination?.zone===251).length!==1||h.markers.filter(m=>m.type==='warp'&&m.destination?.zone===250).length!==1||h.markers.filter(m=>m.type==='warp'&&m.destination?.zone===249).length!==1)return;
 for(const m of [a,c,e,i,j])m.pinwheelBridgeDoor=true;
}
// The city-side gate has native artwork but both adjacent 3D areas
// are diagnostic previews. Raw reciprocal records identify the two gate
// doors; neither supplies an exact bridge or city landing tile.
function skyarrowCityGateReference(d,areas){
 const gate=areas.get('Bridge Gate'),bridge=areas.get('Skyarrow Bridge'),city=areas.get('Castelia City'),raw=d.nativeWarps?.records||{},g=gate?.views.filter(v=>v.kind==='native'&&v.zone===252&&v.matrix==null)||[],b=bridge?.views.filter(v=>v.kind==='diagnostic'&&v.zone===249)||[],c=city?.views.filter(v=>v.kind==='diagnostic'&&v.zone===28)||[];
 if(g.length!==1||b.length!==1||c.length!==1)return;
 const check=(r,zone,id,target,back,anchor,width,height)=>r?.zone===zone&&r.id===id&&r.target_zone===target&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===width&&r.height===height&&(anchor===null?r.anchor==null:JSON.stringify(r.anchor)===JSON.stringify(anchor));
 if(!check(raw['249:1'],249,1,252,0,null,1,5)||!check(raw['252:0'],252,0,249,1,[0,0,8,11],3,1)||!check(raw['252:1'],252,1,28,9,[0,0,1,3],1,3)||!check(raw['28:9'],28,9,252,1,null,1,4))return;
 const v=g[0],marker=(key,x,y,w,h,name,zone)=>{const hits=v.markers.filter(m=>m.key===key||m.type==='warp'&&m.x===x/32&&m.y===y/32),m=hits[0];
  if(hits.length!==1||m.key!==key||m.type!=='warp'||m.conditional||m.oneWay||m.x!==x/32||m.y!==y/32||JSON.stringify(m.footprint)!==JSON.stringify([w,h])||m.destination?.name!==name||m.destination.zone!==zone||m.destination.arrival!=null||m.arrivalKey!=null||v.markers.filter(n=>n.type==='warp'&&n.destination?.zone===zone).length!==1)return null;
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(v.cells.filter(q=>q.size===1&&m.x+i/32>=q.x&&m.x+i/32<q.x+1&&m.y+j/32>=q.y&&m.y+j/32<q.y+1).length!==1)return null;
  return m;};
 const entry=marker('252:0',8.5,11.5,3,1,'Skyarrow Bridge',249),exit=marker('252:1',1.5,3.5,1,3,'Castelia City',28);
 if(entry&&exit){entry.skyarrowCityGateDoor=true;exit.skyarrowCityGateDoor=true;}
}
// Castelia's hideout and Gym share the original street. Verify both
// reciprocal doorway records independently of any scene or puzzle state.
function casteliaStoryDoors(d,areas){
 const a=areas.get('Castelia City'),raw=d.nativeWarps?.records||{},views=[31,56,29].map(z=>a?.views.filter(v=>v.kind==='native'&&v.zone===z&&v.matrix==null)||[]);if(views.some(x=>x.length!==1))return;
 const [street,hideout,gym]=views.map(x=>x[0]),check=(r,zone,id,target,back,anchor,w,h)=>r?.zone===zone&&r.id===id&&r.target_zone===target&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===w&&r.height===h&&JSON.stringify(r.anchor)===JSON.stringify(anchor);
 if(!check(raw['31:3'],31,3,56,0,[0,1,6,0],1,3)||!check(raw['56:0'],56,0,31,3,[0,0,6,12],3,1)||!check(raw['31:2'],31,2,29,0,[0,1,25,16],1,1)||!check(raw['29:0'],29,0,31,2,[0,1,31,16],3,1))return;
 const marker=(v,key,x,y,w,h)=>{const rows=v.markers.filter(m=>m.key===key||m.type==='warp'&&m.x===x/32&&m.y===y/32),m=rows[0];if(rows.length!==1||m.key!==key||m.type!=='warp'||m.conditional||m.oneWay||m.x!==x/32||m.y!==y/32||JSON.stringify(m.footprint??[1,1])!==JSON.stringify([w,h]))return null;
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(v.cells.filter(c=>c.size===1&&m.x+i/32>=c.x&&m.x+i/32<c.x+1&&m.y+j/32>=c.y&&m.y+j/32<c.y+1).length!==1)return null;return m;};
 const h1=marker(street,'31:3',6.5,32.5,1,3),h2=marker(hideout,'56:0',6.5,12.5,3,1),g1=marker(street,'31:2',25.5,48.5,1,1),g2=marker(gym,'29:0',31.5,48.5,3,1),pair=(v,m,q,n)=>m&&n&&m.destination?.name===a.name&&n.destination?.name===a.name&&m.destination.zone===q.zone&&n.destination.zone===v.zone&&m.arrivalKey===n.key&&n.arrivalKey===m.key&&JSON.stringify(m.destination.arrival)===JSON.stringify([n.x,n.y])&&JSON.stringify(n.destination.arrival)===JSON.stringify([m.x,m.y])&&v.markers.filter(o=>o.type==='warp'&&o.destination?.zone===q.zone).length===1&&q.markers.filter(o=>o.type==='warp'&&o.destination?.zone===v.zone).length===1;
 if(!pair(street,h1,hideout,h2)||!pair(street,g1,gym,g2))return;
 for(const m of [h1,h2,g1,g2])m.casteliaStoryDoor=true;
}
// The original Gym street leads through two north street sections to
// Castelia Gate. Two raw reciprocal destinations are not rendered at their
// original entry coordinates. Keep each outgoing doorway as reference,
// never synthesize either missing return marker or a path between them.
function casteliaNorthReference(d,areas){
 const city=areas.get('Castelia City'),gate=areas.get('Castelia Gate'),raw=d.nativeWarps?.records||{},find=(a,z)=>{const v=a?.views.filter(q=>q.zone===z&&q.kind==='native'&&q.matrix==null)||[];return v.length===1?v[0]:null;};
 const street=find(city,31),middle=find(city,30),north=find(city,32),end=find(gate,51);
 if(!street||!middle||!north||!end)return;
 const check=(r,z,id,t,back,anchor,w,h)=>r?.zone===z&&r.id===id&&r.target_zone===t&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===w&&r.height===h&&(anchor===null?r.anchor==null:JSON.stringify(r.anchor)===JSON.stringify(anchor));
 if(!check(raw['31:0'],31,0,30,1,[0,0,9,16],14,1)||!check(raw['30:1'],30,1,31,0,null,1,8)||!check(raw['30:0'],30,0,32,4,[0,0,13,0],6,1)||!check(raw['32:4'],32,4,30,0,[0,1,12,31],8,1)||!check(raw['32:0'],32,0,51,0,[0,0,13,16],6,1)||!check(raw['51:0'],51,0,32,0,[0,0,4,14],3,1))return;
 const marker=(v,key,x,y,w,h,name,zone)=>{const rows=v.markers.filter(m=>m.key===key||m.type==='warp'&&m.x===x/32&&m.y===y/32),m=rows[0];if(rows.length!==1||m.key!==key||m.type!=='warp'||m.conditional||m.oneWay||m.x!==x/32||m.y!==y/32||JSON.stringify(m.footprint??[1,1])!==JSON.stringify([w,h])||m.destination?.name!==name||m.destination.zone!==zone||v.markers.filter(n=>n.type==='warp'&&n.destination?.zone===zone).length!==1)return null;
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(v.cells.filter(c=>c.size===1&&m.x+i/32>=c.x&&m.x+i/32<c.x+1&&m.y+j/32>=c.y&&m.y+j/32<c.y+1).length!==1)return null;return m;};
 const a=marker(street,'31:0',9.5,16.5,14,1,'Castelia City',30),b=marker(middle,'30:0',13.5,.5,6,1,'Castelia City',32),c=marker(north,'32:0',13.5,16.5,6,1,'Castelia Gate',51),back=marker(end,'51:0',4.5,14.5,3,1,'Castelia City',32);
 if(!a||!b||!c||!back||[a,b].some(m=>m.destination.arrival!=null||m.arrivalKey!=null)||middle.markers.some(m=>m.key==='30:1'||m.destination?.zone===31)||north.markers.some(m=>m.key==='32:4'||m.destination?.zone===30)||c.arrivalKey!==back.key||back.arrivalKey!==c.key||JSON.stringify(c.destination.arrival)!==JSON.stringify([back.x,back.y])||JSON.stringify(back.destination.arrival)!==JSON.stringify([c.x,c.y]))return;
 for(const m of [a,b,c,back])m.casteliaNorthDoor=true;
}
// Only these original Striaton story door pairs can widen a three-tile
// exit. The source record, named actor(s), exact coordinates and reciprocal
// markers must all agree. No assertion of current puzzle or encounter state.
function striatonRoomDoor(d,areas,zone,id,outAnchor,inAnchor,outPoint,inPoint,actorRows,flag){
 const views=areas.get('Striaton City')?.views||[],out=views.filter(v=>v.kind==='native'&&v.zone===6&&v.matrix==='0'),rooms=views.filter(v=>v.kind==='native'&&v.zone===zone&&v.matrix==null);if(out.length!==1||rooms.length!==1)return null;
 const [outside]=out,[inside]=rooms,raw=d.nativeWarps?.records||{},aKey='6:'+id,bKey=zone+':0';
 const valid=(r,z,i,target,targetWarp,anchor,width)=>r?.zone===z&&r.id===i&&r.target_zone===target&&r.target_warp===targetWarp&&r.reciprocal===true&&!r.conditional&&r.width===width&&r.height===1&&JSON.stringify(r.anchor)===JSON.stringify(anchor);
 if(!valid(raw[aKey],6,id,zone,0,outAnchor,1)||!valid(raw[bKey],zone,0,6,id,inAnchor,3))return null;
 for(const [actorZone,key,script,anchor,point,conditional,spawn,kind] of actorRows){
  const hitsView=views.filter(x=>x.zone===actorZone&&x.kind==='native');if(hitsView.length!==1)return null;const v=hitsView[0];
  const src=d.nativeEntities?.records?.[key],hits=v?.markers.filter(m=>m.key===key)||[],m=hits[0];
  if(!src||src.kind!=='actor'||src.script!==script||src.conditional!==conditional||src.spawn_flag!==spawn||JSON.stringify(src.anchor)!==JSON.stringify(anchor)||hits.length!==1||m.type!=='actor'||m.script!==script||m.referenceCandidate!==true||kind&&m.referenceKind!==kind||m.x!==point[0]/32||m.y!==point[1]/32)return null;
 }
 const exact=(v,key,point,back,target,arrival,width)=>{const hits=v.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='warp'&&!m.conditional&&!m.oneWay&&!m.referenceMapOnly&&m.x===point[0]/32&&m.y===point[1]/32&&m.arrivalKey===back&&m.destination?.name==='Striaton City'&&m.destination.zone===target&&JSON.stringify(m.destination.arrival)===JSON.stringify(arrival.map(x=>x/32))&&(width===1?!m.footprint:JSON.stringify(m.footprint)==='[3,1]')&&v.markers.filter(n=>n.type==='warp'&&n.destination?.zone===target).length===1?m:null;};
 const a=exact(outside,aKey,outPoint,bKey,zone,inPoint,1),b=exact(inside,bKey,inPoint,aKey,6,outPoint,3);if(!a||!b)return null;
 a[flag]=true;b[flag]=true;return {outside,inside,door:a,exit:b};
}
function striatonSchoolReference(d,areas){
 return striatonRoomDoor(d,areas,15,4,[24,18,6,10],[0,0,7,15],[38.5,10.5],[7.5,15.5],[[15,'15:actor:5',7,[0,0,9,2],[9.5,2.5],true,542,null]],'striatonSchoolDoor');
}
function striatonStoryReferences(d,areas){
 const gym=striatonRoomDoor(d,areas,7,5,[24,18,20,10],[0,1,11,11],[52.5,10.5],[11.5,43.5],[[7,'7:actor:0',1,[0,1,15,9],[15.5,41.5],false,0,'gift'],...[[1,3,true,530],[2,4,true,530],[3,5,false,0]].map(([i,script,c,flag])=>[7,'7:actor:'+i,script,[0,0,12,3],[12.5,3.5],c,flag,'interaction'])],'striatonGymDoor');
 striatonRoomDoor(d,areas,9,1,[24,18,21,18],[0,0,6,10],[53.5,18.5],[6.5,10.5],[[10,'10:actor:0',2,[0,0,11,8],[11.5,8.5],false,0,'interaction']],'striatonFennelDoor');
 if(!gym)return [];
 // Only the short original approach to the Gym guide survives the source
 // mesh. Do not draw through quiz doors or claim the leader is reachable.
 const keys=[gym.exit.key,'7:actor:0'],walks=referenceWalks(d,gym.inside,new Set([gym.exit.key]),[],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));
 return [{v:gym.inside,walks}];
}
// Original Dreamyard entrance has four reciprocal vertical tiles. Only
// the source-approved single ground-level cell 279 can support the first
// approach to the conditional Bianca appearance, not the Cut barrier or
// the actual two Plasma battles. No cross-cell connection is invented.
function dreamyardStoryReferences(d,areas){
 const town=areas.get('Striaton City')?.views.filter(v=>v.kind==='native'&&v.zone===6&&v.matrix==='0')||[],yard=areas.get('Dreamyard')?.views.filter(v=>v.kind==='native'&&v.zone===152&&v.matrix==null)||[];if(town.length!==1||yard.length!==1)return [];
 const [t]=town,[y]=yard,raw=d.nativeWarps?.records||{},entities=d.nativeEntities?.records||{};
 const valid=(r,zone,id,target,back,anchor)=>r?.zone===zone&&r.id===id&&r.target_zone===target&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===1&&r.height===4&&JSON.stringify(r.anchor)===JSON.stringify(anchor);
 if(!valid(raw['6:6'],6,6,152,2,[25,18,5,4])||!valid(raw['152:2'],152,2,6,6,[0,0,8,26]))return [];
 const exact=(v,key,point,back,name,zone,matrix,arrival)=>{const hits=v.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='warp'&&!m.conditional&&!m.oneWay&&!m.referenceMapOnly&&m.x===point[0]/32&&m.y===point[1]/32&&m.arrivalKey===back&&m.destination?.name===name&&m.destination.zone===zone&&(m.destination.matrix??null)===matrix&&JSON.stringify(m.destination.arrival)===JSON.stringify(arrival.map(n=>n/32))&&JSON.stringify(m.footprint)==='[1,4]'&&v.markers.filter(n=>n.type==='warp'&&n.destination?.name===name).length===1?[0,1,2,3].every(i=>v.cells.some(c=>c.size===1&&m.x>=c.x&&m.x<c.x+1&&m.y+i/32>=c.y&&m.y+i/32<c.y+1))?m:null:null;};
 const a=exact(t,'6:6',[69.5,4.5],'152:2','Dreamyard',152,null,[8.5,26.5]),b=exact(y,'152:2',[8.5,26.5],'6:6','Striaton City',6,'0',[69.5,4.5]);if(!a||!b)return [];
 const actor=entities['152:actor:1'],bianca=entities['391:actor:1'],hits=y.markers.filter(m=>m.key==='152:actor:1'),g=hits[0];
 if(actor?.kind!=='actor'||actor.script!==3||actor.conditional!==true||actor.spawn_flag!==532||actor.sprite!==134||actor.frame!=='134:2'||bianca?.frame!==actor.frame||JSON.stringify(actor.anchor)!=='[0,0,15,27]'||hits.length!==1||g.type!=='actor'||g.script!==3||g.conditional!==true||g.x!==15.5/32||g.y!==27.5/32)return [];
 const grunts=[['152:actor:11',98,[0,0,21,6]],['152:actor:3',99,[0,0,22,6]]];
 if(!grunts.every(([key,sprite,anchor])=>{const r=entities[key],hits=y.markers.filter(m=>m.key===key);return r?.kind==='actor'&&r.script===2000&&r.sprite===sprite&&r.conditional===true&&r.spawn_flag===533&&JSON.stringify(r.anchor)===JSON.stringify(anchor)&&hits.length===1&&hits[0].referenceCandidate===true&&hits[0].referenceMapOnly===true&&hits[0].referenceKind==='interaction'&&hits[0].script===2000;}))return [];
 const extra=d.extraNativeMaps?.zones?.[152],model=d.extraNativeNavigation?.models?.[279]?.['0'];if(extra?.matrix!==14||extra.cells?.['0_0']?.model!==279||!model?.points||!Array.isArray(model.edges)||y.origin?.join()!=='0,0'||y.w!==2||y.h!==2||y.cells.length!==4||new Set(y.cells.map(c=>c.x+','+c.y)).size!==4||!y.cells.every(c=>c.size===1&&[0,1].includes(c.x)&&[0,1].includes(c.y)))return [];
 a.dreamyardStoryDoor=true;b.dreamyardStoryDoor=true;Object.assign(g,{dreamyardBiancaLandmark:true,referenceCandidate:true,referenceKind:'interaction',label:'Original conditional Bianca appearance near entrance',referenceEvidence:'Original scene appearance; actual location and Cut barrier unverified.'});
 const oneCell={interiorNavigation:{zones:{152:{cells:{'0_0':279},seams:[]}},models:{279:model}}},keys=[b.key,g.key];
 return [{v:y,walks:referenceWalks(oneCell,y,new Set([b.key]),[],new Set([g.key])).filter(w=>keys.includes(w.from)&&keys.includes(w.to)&&w.points.every(p=>p[0]<32&&p[1]<32)).map(w=>({...w,candidateApproach:true}))}];
}
// The approved original cave mouth is two vertical tiles on Route 3,
// one tile inside Wellspring. Do not widen the generic unit-portal proof.
function wellspringStoryDoor(d,areas){
 const specs=[['Route 3',321,'0','321:3',[21,17,7,10],[7.5,10.5],1,2,3,0],['Wellspring Cave',324,null,'324:0',[0,0,30,5],[30.5,5.5],1,1,0,3]],raw=d.nativeWarps?.records||{};
 const rows=specs.map(([name,zone,matrix,key,anchor,point,width,height,id,back],i)=>{const other=specs[1-i],area=areas.get(name),views=area?.views.filter(v=>v.kind==='native'&&v.zone===zone&&(v.matrix??null)===matrix)||[];if(views.length!==1)return null;const v=views[0],r=raw[key],hits=v.markers.filter(m=>m.key===key),m=hits[0];
  if(r?.zone!==zone||r.id!==id||r.target_zone!==other[1]||r.target_warp!==back||r.reciprocal!==true||r.conditional||r.width!==width||r.height!==height||JSON.stringify(r.anchor)!==JSON.stringify(anchor)||hits.length!==1||m.type!=='warp'||m.conditional||m.oneWay||m.referenceMapOnly||m.x!==point[0]/32||m.y!==point[1]/32||m.arrivalKey!==other[3]||m.destination?.name!==other[0]||m.destination.zone!==other[1]||(m.destination.matrix??null)!==other[2]||JSON.stringify(m.destination.arrival)!==JSON.stringify(other[5].map(n=>n/32))||JSON.stringify(m.footprint??[1,1])!==JSON.stringify([width,height])||area.views.flatMap(w=>w.markers.filter(n=>n.type==='warp'&&n.destination?.name===other[0])).length!==1)return null;
  if(!Array.from({length:height},(_,j)=>j).every(j=>v.cells.some(c=>c.size===1&&m.x>=c.x&&m.x<c.x+1&&m.y+j/32>=c.y&&m.y+j/32<c.y+1))||v.markers.some(n=>n!==m&&(n.type==='warp'||n.type==='adjacent'&&n.walkable===true)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&n.x<m.x+1/32&&n.x+(n.footprint?.[0]||1)/32>m.x&&n.y<m.y+height/32&&n.y+(n.footprint?.[1]||1)/32>m.y))return null;return m;
 });if(rows.some(m=>!m))return;for(const m of rows)m.wellspringStoryDoor=true;
}
// The original N encounter is a museum exterior landmark, not a fixed
// actor. Link the existing reciprocal Nacrene gate to that exact door-side
// approach, without claiming the player has entered the museum or won N.
function nacreneMuseumReference(d,areas){
 const gate=reviewedGates.reviewedGuideGate({version:'v122',areas:[...areas.values()]},'Route 3','Nacrene City');if(!gate)return [];
 const {v,m}=gate.destination,raw=d.nativeWarps?.records||{},outside=raw['16:11'],inside=raw['17:0'],museum=areas.get('Nacrene City')?.views.filter(v=>v.kind==='native'&&v.zone===17&&v.matrix==null)||[];
 const check=(r,zone,id,target,back,anchor,width,height)=>r?.zone===zone&&r.id===id&&r.target_zone===target&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===width&&r.height===height&&JSON.stringify(r.anchor)===JSON.stringify(anchor);
 if(museum.length!==1||!check(outside,16,11,17,0,[20,18,4,5],1,1)||!check(inside,17,0,16,11,[0,0,11,28],3,1)||!check(raw['16:10'],16,10,27,1,[20,18,31,22],1,3)||!check(raw['27:1'],27,1,16,10,[0,0,1,4],1,3))return [];
 const a=v.markers.filter(x=>x.key==='16:11'&&x.type==='warp'&&!x.conditional&&!x.oneWay&&x.x===36.5/32&&x.y===5.5/32&&x.arrivalKey==='17:0'&&x.destination?.zone===17&&x.destination.name==='Nacrene City'&&JSON.stringify(x.destination.arrival)==='[0.359375,0.890625]'),b=museum[0].markers.filter(x=>x.key==='17:0'&&x.type==='warp'&&!x.conditional&&!x.oneWay&&x.x===11.5/32&&x.y===28.5/32&&x.arrivalKey==='16:11'&&x.destination?.zone===16&&x.destination.name==='Nacrene City'&&JSON.stringify(x.destination.arrival)===JSON.stringify([36.5/32,5.5/32])&&JSON.stringify(x.footprint)==='[3,1]');
 if(a.length!==1||b.length!==1||v.markers.filter(x=>x.type==='warp'&&x.destination?.zone===17).length!==1||museum[0].markers.filter(x=>x.type==='warp'&&x.destination?.zone===16).length!==1)return [];
 a[0].nacreneMuseumLandmark=true;const keys=[m.key,a[0].key],walks=referenceWalks(d,v,new Set(keys),[keys],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));
 return [{v,walks}];
}
// Native Museum and Library doors retain their exact 3-tile footprints.
// The basement artwork is absent in the approved archive; the source
// stair is a conditional story landmark, not a clickable invented room.
function nacreneGymReference(d,areas){
 const a=areas.get('Nacrene City'),raw=d.nativeWarps?.records||{},views=[17,18].map(z=>a?.views.filter(v=>v.kind==='native'&&v.zone===z&&v.matrix==null)||[]);
 if(views.some(x=>x.length!==1))return [];
 const [museum,library]=views.map(x=>x[0]),check=(r,zone,id,target,back,anchor,width,height)=>r?.zone===zone&&r.id===id&&r.target_zone===target&&r.target_warp===back&&r.reciprocal===true&&!r.conditional&&r.width===width&&r.height===height&&JSON.stringify(r.anchor)===JSON.stringify(anchor);
 if(!check(raw['17:1'],17,1,18,0,[0,0,11,2],3,1)||!check(raw['18:0'],18,0,17,1,[0,0,8,30],3,1)||!check(raw['18:1'],18,1,19,0,[0,0,12,9],1,1)||!check(raw['19:0'],19,0,18,1,[0,0,4,19],1,1))return [];
 const marker=(v,key,x,y,footprint)=>{const rows=v.markers.filter(m=>m.key===key||m.type==='warp'&&m.x===x/32&&m.y===y/32),m=rows[0];return rows.length===1&&m.key===key&&m.type==='warp'&&!m.conditional&&!m.oneWay&&m.x===x/32&&m.y===y/32&&(!footprint?!m.footprint||JSON.stringify(m.footprint)==='[1,1]':JSON.stringify(m.footprint)===JSON.stringify(footprint))?m:null;};
 const n=marker(museum,'17:1',11.5,2.5,[3,1]),back=marker(library,'18:0',8.5,30.5,[3,1]),stair=marker(library,'18:1',12.5,9.5,null);
 if(!n||!back||!stair||n.arrivalKey!==back.key||back.arrivalKey!==n.key||n.destination?.name!==a.name||n.destination.zone!==18||back.destination?.name!==a.name||back.destination.zone!==17||JSON.stringify(n.destination.arrival)!==JSON.stringify([back.x,back.y])||JSON.stringify(back.destination.arrival)!==JSON.stringify([n.x,n.y])||museum.markers.filter(m=>m.type==='warp'&&m.destination?.zone===18).length!==1||library.markers.filter(m=>m.type==='warp'&&m.destination?.zone===17).length!==1)return [];
 if(stair.destination&&(stair.destination.name!==a.name||stair.destination.zone!==19||stair.arrivalKey!=='19:0'||JSON.stringify(stair.destination.arrival)!==JSON.stringify([4.5/32,19.5/32])))return [];
 n.nacreneLibraryDoor=true;back.nacreneLibraryDoor=true;stair.nacreneStairLandmark=true;
 const keys=[back.key,stair.key],walks=referenceWalks(d,library,new Set(keys),[keys],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));
 return [{v:library,walks}];
}
// The only additional approach options are for the exact original Route 1
// Bianca/Center scene, not a general relaxation of actor or door proof.
function accumulaStoryReferences(d,areas,boundary){
 if(!boundary)return [];
 const [{v:r,m:north},{v:t,m:south}]=boundary,center=areas.get('Accumula Town')?.views.filter(v=>v.kind==='native'&&v.zone===398&&v.matrix==null)||[];
 if(center.length!==1)return [];
 const c=center[0],raw=d.nativeWarps?.records||{},a=raw['397:0'],b=raw['398:0'];
 const nativeDoor=(w,zone,target,targetWarp,anchor,width)=>w?.zone===zone&&w.id===0&&w.target_zone===target&&w.target_warp===targetWarp&&w.reciprocal===true&&!w.conditional&&w.width===width&&w.height===1&&JSON.stringify(w.anchor)===JSON.stringify(anchor);
 if(!nativeDoor(a,397,398,0,[24,20,28,17],1)||!nativeDoor(b,398,397,0,[0,0,6,19],3))return [];
 const exact=(v,key,x,y,target,arrival,back,width)=>{const hits=v.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='warp'&&!m.conditional&&!m.oneWay&&!m.referenceMapOnly&&m.x===x/32&&m.y===y/32&&m.destination?.zone===target&&m.destination.name==='Accumula Town'&&JSON.stringify(m.destination.arrival)===JSON.stringify(arrival.map(n=>n/32))&&m.arrivalKey===back&&(width===1?!m.footprint:JSON.stringify(m.footprint)==='[3,1]')?m:null;};
 const door=exact(t,'397:0',28.5,17.5,398,[6.5,19.5],'398:0',1),entry=exact(c,'398:0',6.5,19.5,397,[28.5,17.5],'397:0',3);
 if(!door||!entry||t.markers.filter(m=>m.type==='warp'&&m.destination?.zone===398).length!==1||c.markers.filter(m=>m.type==='warp'&&m.destination?.zone===397).length!==1)return [];
 const actor=(v,key,script,anchor)=>{const raw=d.nativeEntities?.records?.[key],hits=v.markers.filter(m=>m.key===key),m=hits[0];return raw?.script===script&&raw.kind==='actor'&&JSON.stringify(raw.anchor)===JSON.stringify(anchor)&&hits.length===1&&m.type==='actor'&&m.script===script&&m.referenceCandidate===true&&m.referenceKind==='interaction'&&m.x===anchor[0]-v.origin[0]+(anchor[2]+.5)/32&&m.y===anchor[1]-v.origin[1]+(anchor[3]+.5)/32?m:null;};
 const bianca=actor(r,'317:actor:4',6,[24,21,22,4]),juniper=actor(c,'398:actor:2',9,[0,0,7,18]),n=actor(t,'397:actor:11',2000,[24,20,17,14]);
 const outsideRaw=d.nativeEntities?.records?.['397:actor:6'],insideRaw=d.nativeEntities?.records?.['398:actor:2'],outsideHits=t.markers.filter(m=>m.key==='397:actor:6'),outside=outsideHits[0];
 // In the approved original record the conditional professor-like actor is
 // immediately in front of the Center. Do not draw through that occupied
 // tile or infer that she has moved indoors. Keep the exact exterior
 // landmark distinct from the source-listed indoor introduction.
 if(outsideHits.length!==1||outside?.type!=='actor'||outside.script!==8||outside.conditional!==true||outside.x!==28.5/32||outside.y!==18.5/32||outsideRaw?.kind!=='actor'||outsideRaw.script!==8||outsideRaw.spawn_flag!==520||outsideRaw.conditional!==true||outsideRaw.frame!=='105:1'||JSON.stringify(outsideRaw.anchor)!=='[24,20,28,18]'||insideRaw?.frame!==outsideRaw.frame||!juniper)return [];
 door.accumulaStoryDoor=true;entry.accumulaStoryDoor=true;
 Object.assign(outside,{accumulaDoorLandmark:true,referenceCandidate:true,referenceKind:'interaction',label:'Original professor appearance by Center entrance',referenceEvidence:'Conditional original actor at the Center entrance; current PokeMMO position and scene unverified.'});
 // Only exact path pairs. Other actor/door approaches remain unchanged.
 const plans=[{v:r,keys:[north.key],candidate:bianca?[bianca.key]:[],pairs:bianca?[[bianca.key,north.key]]:[]},{v:t,keys:[south.key,door.key],candidate:[door.key,outside.key,...(n?[n.key]:[])],pairs:[[south.key,door.key],[south.key,outside.key],...(n?[[door.key,n.key],[outside.key,n.key]]:[])]},{v:c,keys:[entry.key],candidate:[entry.key,...(juniper?[juniper.key]:[])],pairs:juniper?[[entry.key,juniper.key]]:[]}];
 return plans.map(o=>({v:o.v,walks:referenceWalks(d,o.v,new Set(o.keys),[],new Set(o.candidate)).filter(w=>o.pairs.some(([a,b])=>w.from===a&&w.to===b||w.from===b&&w.to===a)).map(w=>({...w,candidateApproach:true}))}));
}
// Original approaches selected only for the reviewed Route 4 rival and
// Nimbasa amusement-park story doors. Missing mesh edges remain missing.
function route4NimbasaStoryWalks(d,areas){
 const catalog={version:'v122',areas:[...areas.values()]},wide=(a,z,b,w)=>reviewedGates.unovaWideGatePair(catalog,a,z,b,w);
 const rawDoor=r=>{const m=r.m,v=r.v,n=d.nativeWarps?.records?.[m.key],t=m.arrivalKey?.split(':').map(Number),f=m.footprint??[1,1];return n?.zone===v.zone&&t?.length===2&&n.target_zone===t[0]&&n.target_warp===t[1]&&n.reciprocal===true&&!n.conditional&&n.width===f[0]&&n.height===f[1]&&Array.isArray(v.origin)&&JSON.stringify(n.anchor)===JSON.stringify([Math.floor(m.x)+v.origin[0],Math.floor(m.y)+v.origin[1],Math.floor(m.x%1*32),Math.floor(m.y%1*32)]);};
 const proven=p=>p&&rawDoor(p.first)&&rawDoor(p.destination),rows=[];
 const actor=(v,key,script,x,y,sprite)=>{const raw=d.nativeEntities?.records?.[key],hits=v.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&raw?.kind==='actor'&&raw.script===script&&raw.sprite===sprite&&raw.conditional===true&&m.type==='actor'&&m.script===script&&m.conditional===true&&m.referenceCandidate===true&&m.referenceTrainer===true&&m.referenceKind==='interaction'&&!m.referenceMapOnly&&m.x===x/32&&m.y===y/32&&JSON.stringify(raw.anchor)===JSON.stringify([Math.floor(m.x)+v.origin[0],Math.floor(m.y)+v.origin[1],Math.floor(m.x%1*32),Math.floor(m.y%1*32)])?m:null;};
 const route=wide('Castelia Gate',51,'Route 4',326);
 if(proven(route)){
  const {v,m}=route.destination,g=actor(v,'326:actor:11',5,46.5,104.5,7);
  if(g){m.route4CherenGate=true;g.route4CherenLandmark=true;const keys=[m.key,g.key];rows.push({v,walks:referenceWalks(d,v,new Set(keys),[],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}))});}
 }
 const park=wide('Nimbasa City',62,'Nimbasa City',64),gym=wide('Nimbasa City',64,'Nimbasa City',63);
 if(proven(park)&&proven(gym)&&park.destination.v===gym.first.v){
  const v=park.destination.v,m=park.destination.m,exit=gym.first.m,g=actor(v,'64:actor:4',2000,26.5,13.5,103);
  if(g){m.nimbasaStoryMesh=true;exit.nimbasaStoryMesh=true;g.nimbasaStoryMesh=true;const keys=[m.key,exit.key,g.key];rows.push({v,walks:referenceWalks(d,v,new Set(keys),[[m.key,exit.key]],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}))});}
 }
 return rows;
}
// Two complete original Driftveil road apertures. The ordinary candidate
// seam table intentionally excludes inter-zone roads: use the explicit
// nativeZoneNavigation directed, reciprocal boundary records instead.
function driftveilRoadBoundaries(d,areas,regionalViews){
 const specs=[
  {names:['Cold Storage','Driftveil City'],zones:[191,96],cells:['0_5_14','0_5_13'],origins:[[5,14],[5,12]],lanes:[15,16,17,18,19],axis:'vertical',keys:['verified:cold-storage-north','verified:driftveil-south'],points:[[17.5/32,.5/32],[17.5/32,63.5/32]],boxes:[[15/32,0,20/32,1/32],[15/32,63/32,20/32,2]]},
  {names:['Driftveil City','Route 6'],zones:[96,331],cells:['0_5_12','0_4_12'],origins:[[5,12],[3,11]],lanes:[20,21],axis:'horizontal',keys:['verified:driftveil-west','verified:route6-east'],points:[[.5/32,20.5/32],[63.5/32,52.5/32]],boxes:[[0,20/32,1/32,22/32],[63/32,52/32,2,54/32]]}
 ],out=[];
 for(const o of specs){
  const {names,zones,cells,origins,lanes,axis,keys,points,boxes}=o,views=reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,lanes,axis);if(!views)continue;
  if(views.some((v,i)=>roadEndpointConflicts(v,names[1-i],[keys[i]])||lanes.some(l=>axis==='vertical'?roadEndpointOccupied(v,(l+.5)/32,points[i][1]):roadEndpointOccupied(v,points[i][0],(i?1:0)+(l+.5)/32))))continue;
  for(const [i,v] of views.entries()){const [x,y]=points[i],m={key:keys[i],type:'adjacent',nativeSeam:true,sourceReference:true,driftveilRoad:true,conditional:false,walkable:true,x,y,label:'Original path to '+names[1-i],arrivalKey:keys[1-i],destination:{name:names[1-i],zone:zones[1-i],matrix:'0',arrival:points[1-i]},hitbox:boxes[i]};installRoadMarkers(v,names[1-i],zones[1-i],[m]);out.push({v,m});}
 }
 return out;
}
function driftveilRoadWalks(d,roads,areas){
 const map=new Map(roads.map(r=>[r.m.key,r])),result=[];
 const add=(ref,key,g)=>{if(!ref||!g)return;const {v,m}=ref,keys=[m.key,key],shadow={...v,markers:v.markers.map(n=>n===g?{...n,referenceMapOnly:false}:n)},walks=referenceWalks(d,shadow,new Set(keys),[keys],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));if(walks.length)result.push({v,walks});};
 const cold=map.get('verified:cold-storage-north');if(cold){const gate=reviewedGates.unovaWideGatePair({version:'v122',areas:[...areas.values()]},'Cold Storage',191,'Cold Storage',192);if(gate?.first.v===cold.v)add(cold,'191:0',gate.first.m);}
 const city=map.get('verified:driftveil-south');if(city){const gate=reviewedGates.unovaWideGatePair({version:'v122',areas:[...areas.values()]},'Driftveil City',96,'Driftveil City',98);if(gate?.first.v===city.v)add(city,'96:9',gate.first.m);}
 return result;
}
// The two mapped B1F stair endpoints share an original candidate
// corridor. No entrance-to-exit walk on 1F or B2F is assumed.
function chargestoneStoryWalks(d,areas){
 const catalog={version:'v122',areas:[...areas.values()]},pair=key=>reviewedGates.reviewedChargestoneDoor(catalog,key);
 const a=pair('195:3'),b=pair('196:1');if(!a||!b||a.destination.v!==b.first.v)return [];
 const raw=r=>{const m=r.m,v=r.v,n=d.nativeWarps?.records?.[m.key],t=m.arrivalKey?.split(':').map(Number);return n?.zone===v.zone&&t?.length===2&&n.target_zone===t[0]&&n.target_warp===t[1]&&n.reciprocal===true&&!n.conditional&&n.width===1&&n.height===1&&JSON.stringify(n.anchor)===JSON.stringify([Math.floor(m.x)+v.origin[0],Math.floor(m.y)+v.origin[1],Math.floor(m.x%1*32),Math.floor(m.y%1*32)]);};
 if(![a.first,a.destination,b.first,b.destination].every(raw))return [];
 const v=a.destination.v,keys=[a.destination.m.key,b.first.m.key],walks=referenceWalks(d,v,new Set(keys),[keys],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));
 return walks.length===1?[{v,walks}]:[];
}
function twistStoryWalks(d,areas){
 const catalog={version:'v122',areas:[...areas.values()]},pair=key=>reviewedGates.reviewedTwistDoor(catalog,key),entry=pair('198:0'),end=pair('202:3'),last=pair('201:7'),out=[];
 const raw=r=>{const m=r.m,v=r.v,n=d.nativeWarps?.records?.[m.key],t=m.arrivalKey?.split(':').map(Number);return n?.zone===v.zone&&t?.length===2&&n.target_zone===t[0]&&n.target_warp===t[1]&&n.reciprocal===true&&!n.conditional&&n.width===1&&n.height===1&&JSON.stringify(n.anchor)===JSON.stringify([Math.floor(m.x)+v.origin[0],Math.floor(m.y)+v.origin[1],Math.floor(m.x%1*32),Math.floor(m.y%1*32)]);};
 const add=(v,a,b)=>{const keys=[a.key,b.key],walks=referenceWalks(d,v,new Set(keys),[keys],new Set(keys)).filter(w=>keys.includes(w.from)&&keys.includes(w.to)).map(w=>({...w,candidateApproach:true}));if(walks.length===1)out.push({v,walks});};
 if(entry&&raw(entry.first)&&raw(entry.destination)){
  const v=entry.destination.v,hits=v.markers.filter(m=>m.key==='200:1'),m=hits[0],record=d.nativeWarps?.records?.['200:1'],back=d.nativeWarps?.records?.['199:0'];
  if(hits.length===1&&record?.zone===200&&record.target_zone===199&&record.target_warp===0&&record.reciprocal===true&&!record.conditional&&record.width===1&&record.height===1&&JSON.stringify(record.anchor)===JSON.stringify([0,1,17,16])&&back?.zone===199&&back.target_zone===200&&back.target_warp===1&&back.reciprocal===true&&!back.conditional&&JSON.stringify(back.anchor)===JSON.stringify([0,1,13,15])&&m.x===17.5/32&&m.y===48.5/32){m.twistFirstTunnel=true;const r=reviewedGates.reviewedTwistFirstTunnel(catalog);if(r?.v===v)add(v,entry.destination.m,m);else delete m.twistFirstTunnel;}
 }
 if(end&&last&&end.first.v===last.destination.v&&[end.first,end.destination,last.first,last.destination].every(raw))add(end.first.v,last.destination.m,end.first.m);
 return out;
}
// The north Icirrus road has six original reciprocal boundary tiles
// in each seasonal source. Validate each seasonal pair independently.
function icirrusDragonspiralRoads(d,areas,regionalViews){
 const names=['Icirrus City','Dragonspiral Tower'],origins=[[5,5],[5,4]],lanes=[17,18,19,20,21,22],points=[[19.5/32,.5/32],[19.5/32,31.5/32]],boxes=[[17/32,0,23/32,1/32],[17/32,31/32,23/32,1]],out=[];
 for(const [matrix,zones,suffix] of [['0',[113,205],''],['175',[292,299],'-winter']]){
  const keys=['verified:icirrus-north'+suffix,'verified:dragonspiral-south'+suffix],cells=[matrix+'_5_5',matrix+'_5_4'],views=reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,lanes,'vertical',matrix);if(!views)continue;
  if(views.some((v,i)=>roadEndpointConflicts(v,names[1-i],[keys[i]])||lanes.some(x=>roadEndpointOccupied(v,(x+.5)/32,points[i][1]))))continue;
  for(const [i,v] of views.entries()){const [x,y]=points[i],m={key:keys[i],type:'adjacent',nativeSeam:true,sourceReference:true,icirrusRoad:true,conditional:false,walkable:true,x,y,label:'Original path to '+names[1-i],arrivalKey:keys[1-i],destination:{name:names[1-i],zone:zones[1-i],matrix,arrival:points[1-i]},hitbox:boxes[i]};installRoadMarkers(v,names[1-i],zones[1-i],[m]);out.push({v,m});}
 }
 return out;
}
// Original Route 4 western branch enters the Desert Resort approach by
// five contiguous same-level source lanes. Do not substitute the unrelated
// visually adjacent north or west map edges.
function route4DesertRoad(d,areas,regionalViews){
 const names=['Route 4','Desert Resort'],zones=[326,157],cells=['0_12_16','0_12_15'],origins=[[12,15],[11,15]],lanes=[15,16,17,18,19],points=[[17.5/32,1+.5/32],[1+17.5/32,31.5/32]],boxes=[[15/32,1,20/32,1+1/32],[1+15/32,31/32,1+20/32,1]],keys=['verified:route4-desert-north','verified:desert-route4-south'];
 const views=reviewedRoadAperture(d,areas,regionalViews,names,zones,cells,origins,lanes);if(!views||views.some((v,i)=>roadEndpointConflicts(v,names[1-i],[keys[i]])||lanes.some(x=>roadEndpointOccupied(v,(i?1:0)+(x+.5)/32,points[i][1]))))return null;
 return views.map((v,i)=>{const [x,y]=points[i],m={key:keys[i],type:'adjacent',nativeSeam:true,sourceReference:true,conditional:false,walkable:true,x,y,label:'Original path to '+names[1-i],arrivalKey:keys[1-i],destination:{name:names[1-i],zone:zones[1-i],matrix:'0',arrival:points[1-i]},hitbox:boxes[i]};installRoadMarkers(v,names[1-i],zones[1-i],[m]);return {v,m};});
}
async function readViewer(index){
 const raw=await inflate(index.viewer.data,{maxOutputLength:index.viewer.plainBytes});
 if(raw.length!==index.viewer.plainBytes)throw Error('Viewer length mismatch');
 const html=new TextDecoder('utf-8',{fatal:true}).decode(raw),start=html.indexOf('const D=')+8,end=html.indexOf(';const $=id=>document.getElementById(id);',start);
 if(start<8||end<start)throw Error('Unsupported viewer data');
 const d=JSON.parse(html.slice(start,end));if(!Array.isArray(d.zoneDirectory)||!d.matrices)throw Error('Missing area data');
 return d;
}
// The reviewed private source register describes PokeMMO-specific features.
// Area references never create a tile/actor, confer access, or assert an
// event is currently active. Historical entries are kept separately.
function areaFeatureReferences(d,area){
 const register=d.pokemmoOverlayReview;
 if(register?.schema!=='pokemmo-overlay-review-v1'||!Array.isArray(register.records)||register.records.length>300)return [];
 const ids=new Map();for(const r of register.records)if(typeof r?.id==='string')ids.set(r.id,(ids.get(r.id)||0)+1);
 const zones=new Set(area.views.map(v=>v.zone));
 const allowed=new Set(['forums.pokemmo.com','pokemmo.info','www.pikammo.fr','pokemmo.shoutwiki.com','support.pokemmo.com']);
 const safe=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n;
 const out=[];
 for(const r of register.records){
  if(!safe(r?.id,100)||ids.get(r.id)!==1||!safe(r.area,120)||!safe(r.feature,160)||!safe(r.kind,80)||!safe(r.note,1000)||typeof r.historical!=='boolean'||r.placement!=='area only'||!Array.isArray(r.zoneCandidates)||!r.zoneCandidates.some(z=>Number.isInteger(z)&&zones.has(z)))continue;
  // Regional service reports explicitly list shared center headers; other
  // features must match the exact source area name as well as a native zone.
  const shared=r.area==='Unova Pokémon Centers'&&r.kind==='Service'&&['center-tutor','center-relearner'].includes(r.id);
  if(r.area!==area.name&&!shared)continue;
  const sources=(Array.isArray(r.sources)?r.sources:[]).filter(s=>safe(s,1000)).filter(s=>{try{const u=new URL(s);return u.protocol==='https:'&&allowed.has(u.hostname)&&!u.username&&!u.password&&!u.port}catch{return false}}).slice(0,5);
  if(!sources.length)continue;
  out.push({id:r.id,name:r.feature,kind:r.kind,note:r.note,historical:r.historical,sources,scope:shared?'Regional service report; exact per-center placement unverified':'Source-listed area reference; exact current placement and activation unverified'});
 }
 return out;
}
// Identical 2D positions of the same hidden script at reviewed heights represent
// one pickup reference. Preserve distinct records whenever any metadata differs.
const reviewedHiddenHeightPairs=Object.freeze([{"primary":"387:interactable:2","alternate":"387:interactable:3","record":{"kind":"interactable","script":8120,"condition":2,"rail":0,"x":652,"z":729,"zone":387,"matrix":0,"map":26,"conditional":true,"anchor":[20,22,12,25]},"primaryY":-16,"alternateY":-20},{"primary":"120:interactable:6","alternate":"120:interactable:9","record":{"kind":"interactable","script":8083,"condition":2,"rail":0,"x":428,"z":179,"zone":120,"matrix":0,"map":77,"conditional":true,"anchor":[13,5,12,19]},"primaryY":0,"alternateY":-16},{"primary":"120:interactable:7","alternate":"120:interactable:8","record":{"kind":"interactable","script":8084,"condition":2,"rail":0,"x":419,"z":148,"zone":120,"matrix":0,"map":76,"conditional":true,"anchor":[13,4,3,20]},"primaryY":0,"alternateY":-16},{"primary":"240:interactable:1","alternate":"240:interactable:3","record":{"kind":"interactable","script":8110,"condition":2,"rail":0,"x":773,"z":299,"zone":240,"matrix":0,"map":247,"conditional":true,"anchor":[24,9,5,11]},"primaryY":-80,"alternateY":-84},{"primary":"370:interactable:3","alternate":"370:interactable:10","record":{"kind":"interactable","script":8103,"condition":2,"rail":0,"x":741,"z":263,"zone":370,"matrix":0,"map":92,"conditional":true,"anchor":[23,8,5,7]},"primaryY":-80,"alternateY":-84}]);
function hiddenHeightAlias(key,zone,records,keys){
 const g=reviewedHiddenHeightPairs.find(r=>r.alternate===key&&r.record.zone===zone);
 if(!g||!Array.isArray(keys)||keys.filter(k=>k===g.primary).length!==1||keys.filter(k=>k===key).length!==1)return false;
 const a=records?.[g.primary],b=records?.[key];
 if(!a||!b||a.key!==g.primary||b.key!==key||a.y!==g.primaryY||b.y!==g.alternateY)return false;
 return Object.entries(g.record).every(([k,v])=>Array.isArray(v)?Array.isArray(a[k])&&Array.isArray(b[k])&&JSON.stringify(a[k])===JSON.stringify(v)&&JSON.stringify(b[k])===JSON.stringify(v):a[k]===v&&b[k]===v);
}
async function buildCatalog(index){
 const d=await readViewer(index);
 const areas=new Map(),idFor=n=>typeof n==='string'&&Object.hasOwn(index.manifest,n)?index.manifest[n]:null;
 const winterByChunk=new Map((d.seasonReview?.records||[]).filter(r=>r.key&&idFor(r.winter)!==null).map(r=>[r.key,idFor(r.winter)]));
 function isHD(c,key){
  return c.size===1&&['','v2_','v3_','v4_'].some(prefix=>idFor('zz_hd_2x/'+prefix+key+'.webp')===c.id);
 }
 function seasonCell(c,matrix){
  if(!c)return c;
  const key=matrix+'_'+c.x+'_'+c.y,winterId=winterByChunk.get(key);
  if(Number.isInteger(winterId))c.winterId=winterId;
  // A 2x render still covers one 32-tile cell. Keep private filenames server-side.
  if(isHD(c,key))c.hd=true;
  return c;
 }

 function cell(x,y,source,size=1){const id=idFor(source);return id!==null&&Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<256&&y<256?{x,y,id,size}:null}
 // Restore the original native entity layer; coordinates are in 32-tile chunk units.
 const zoneNames=new Map(d.zoneDirectory.filter(z=>Number.isInteger(z.zone)&&typeof z.name==='string'&&z.name.trim()).map(z=>[z.zone,z.name]));
 const warpByZone=new Map();
 for(const [key,w] of Object.entries(d.nativeWarps?.records||{})){if(!warpByZone.has(w.zone))warpByZone.set(w.zone,[]);warpByZone.get(w.zone).push([key,w])}
 function overlays(zone,cells,minX,minY,kind,matrix){
  const result=[],seen=new Set(),rail=d.railTerrainReview?.zones?.[zone];
  function add(key,type,x,y,label,record,frame,conditional=false){
   if(seen.has(key)||!Number.isFinite(x)||!Number.isFinite(y))return;
   if(!cells.some(c=>x>=c.x&&y>=c.y&&x<c.x+c.size&&y<c.y+c.size))return;
   seen.add(key);const sprite=idFor(frame?.image);
   result.push({key,type,x:x-minX,y:y-minY,label,conditional,...(sprite!==null&&frame.width>0&&frame.height>0?{sprite,sw:frame.width,sh:frame.height}:{}),...(kind==='native'&&type==='actor'&&Number.isSafeInteger(record?.sprite)&&record.sprite>=0?{nativeSprite:record.sprite}:{}),...(record?.script!=null?{script:record.script}:{}),...(kind==='native'?markerAnnotation(zoneNames.get(zone),key,type,record):{})});
  }
  if(kind==='diagnostic'){
   if(!rail)return result;
   for(const r of rail.records||[]){if(!r.clearCandidate||!Array.isArray(r.world))continue;
    const n=d.nativeEntities?.records?.[r.id],type=n?.kind==='actor'?'actor':n?'interactable':'warp';
    add(r.id,type,(256+(r.world[0]-rail.center[0])*rail.scale)/256,(256+(r.world[2]-rail.center[1])*rail.scale)/256,'Rail position candidate · '+r.id,n,null,!!n?.conditional);
   }return result;
  }
  const point=a=>Array.isArray(a)&&a.length===4&&a.every(Number.isInteger)?[(a[0]*32+a[2]+.5)/32,(a[1]*32+a[3]+.5)/32]:null;
  const entityKeys=d.nativeEntities?.zones?.[zone]||[];
  for(const key of entityKeys){const n=d.nativeEntities.records[key],p=point(n?.anchor);if(!p||kind==='native'&&hiddenHeightAlias(key,zone,d.nativeEntities.records,entityKeys))continue;
   add(key,n.kind,...p,n.kind==='actor'?'Native NPC '+n.id+' · sprite '+n.sprite:'Native interactable · script '+n.script,n,d.nativeEntities.frames?.[n.frame],!!n.conditional);
  }
  for(const [key,w] of warpByZone.get(zone)||[]){if(matrix!=null&&w.matrix!=null&&String(w.matrix)!==String(matrix))continue;const p=point(w.anchor);if(!p)continue;const before=result.length;add(key,'warp',...p,'Native transition to '+(zoneNames.get(w.target_zone)||'zone '+w.target_zone),w,null,!!w.conditional);if(result.length>before&&Number.isInteger(w.target_zone)){const m=result.at(-1);m.to=w.target_zone;m.targetName=zoneNames.get(w.target_zone)||'Zone '+w.target_zone;if(Number.isInteger(w.target_warp)&&w.target_warp>=0)m.arrivalKey=w.target_zone+':'+w.target_warp;if(w.reciprocal===false)m.oneWay=true;if(reviewedGates.unovaDirectZonePair(zone,w.target_zone)&&w.width===1&&w.height===1&&w.reciprocal===true&&!w.conditional)m.nativeUnitPortal=true;if(Number.isInteger(w.width)&&Number.isInteger(w.height)&&w.width>0&&w.height>0&&w.width<=32&&w.height<=32&&(w.width>1||w.height>1))m.footprint=[w.width,w.height];}}
  for(const [key,c] of Object.entries(d.overlayChunkRecovery?.review?.zones?.[zone]?.cells||{})){
   for(const m of c.markers||[]){if(!['footage-registration','hypothesis'].includes(m.kind)||!Array.isArray(m.tile))continue;
    const [cx,cy]=c.chunk||key.split('_').map(Number);
    const before=result.length;
    add(m.id,m.kind,cx+(m.tile[0]+.5)/32,cy+(m.tile[1]+.5)/32,m.label,null,null);
    if(result.length>before&&zone===418&&zoneNames.get(zone)==='Anville Town'&&['anville-den-stair-bottom','anville-den-east-approach','anville-den-approach'].includes(m.id)){
     const marker=result.at(-1);marker.featureId='meloetta';
     if(typeof m.note==='string'&&m.note.length>0&&m.note.length<=1000)marker.featureNote=m.note;
    }
   }
  }
  return result.sort((a,b)=>a.y-b.y||a.x-b.x||a.key.localeCompare(b.key));
 }
 function add(a,label,kind,zone,cells,matrix){cells=cells.filter(Boolean);if(!cells.length)return;const x=Math.min(...cells.map(c=>c.x)),y=Math.min(...cells.map(c=>c.y)),w=Math.max(...cells.map(c=>c.x+c.size))-x,h=Math.max(...cells.map(c=>c.y+c.size))-y;if(w>32||h>32)return;const key=JSON.stringify([zone,matrix==null?null:String(matrix),cells.map(c=>[c.x,c.y,c.id,c.size])]);if(a.keys.has(key))return;a.keys.add(key);a.views.push({label,kind,zone,w,h,cells:cells.map(c=>({...c,x:c.x-x,y:c.y-y})),markers:overlays(zone,cells,x,y,kind,matrix),origin:[x,y],...(matrix!=null?{matrix:String(matrix)}:{})})}
 for(const z of d.zoneDirectory){if(typeof z.name!=='string'||!z.name.trim()||!Number.isInteger(z.zone))continue;let a=areas.get(z.name);if(!a){a={name:z.name,views:[],keys:new Set()};areas.set(z.name,a)}
  const rail=d.railTerrainReview?.zones?.[z.zone];
  if(rail&&idFor(rail.image)!==null){
   const c=cell(0,0,rail.image,2);
   // A larger composite does not establish any new connections.
   const matrix=z.zone===28?132:z.zone===249?133:null;
   if(matrix!==null&&matrix===rail.matrix&&rail.image==='zz_hd_2x/v4_'+matrix+'_0_0.webp')c.hd=true;
   add(a,'Outdoor terrain preview','diagnostic',z.zone,[c]);continue;
  }
  if(z.anville)add(a,'Town map','native',z.zone,[cell(0,0,d.pokemmoOverlay?.areas?.anville?.image,2)]);
  const regional=new Map();for(const [m,x,y] of z.regional||[]){const row=d.matrices[m]?.find(r=>r.x===x&&r.y===y),key=m+'_'+x+'_'+y,base=d.stitchedImages?.[key]||d.propImages?.[row?.propImage]||d.assignedImages?.[row?.nativeImage],candidate=d.candidateRegionalStitch?.images?.[key],c=seasonCell(cell(x,y,base),m);if(c&&idFor(candidate)!==null&&candidate!==base)c.previewId=idFor(candidate);if(c){if(!regional.has(m))regional.set(m,[]);regional.get(m).push(c)}}
  for(const [m,cells] of regional)add(a,'Outdoor map','native',z.zone,cells,m);
  if(!z.anville&&!regional.size){const cells=new Map();for(const [key,record] of Object.entries(d.interiorArtwork?.zones?.[z.zone]||{})){const [x,y]=key.split('_').map(Number),c=cell(x,y,record.path);if(c)cells.set(key,c)}for(const [key,record] of Object.entries(d.extraNativeMaps?.zones?.[z.zone]?.cells||{})){const [x,y]=key.split('_').map(Number),c=cell(x,y,record.path);if(c&&!cells.has(key))cells.set(key,c)}for(const [key,record] of Object.entries(d.overlayChunkRecovery?.review?.zones?.[z.zone]?.cells||{})){const [x,y]=record.chunk||key.split('_').map(Number),c=cell(x,y,record.image);if(c&&record.width===32)cells.set(key,c)}add(a,'Section '+z.zone,'native',z.zone,[...cells.values()]);}
 }
 // Link exact native destination zones only if their rendered view exists.
 const viewsByZone=new Map();for(const a of areas.values())for(const v of a.views){if(!viewsByZone.has(v.zone))viewsByZone.set(v.zone,[]);viewsByZone.get(v.zone).push({a,v})}
 // A destination must be uniquely addressable by the player's name/zone/matrix selector.
 // Prefer explicit arrival evidence, then matching matrix; never select an arbitrary floor.
 function addressable(t){return t.a.views.filter(v=>v.zone===t.v.zone&&(t.v.matrix==null||v.matrix===t.v.matrix)).length===1}
 function resolveWarp(matches,source,m){
  const arrivals=matches.filter(t=>m.arrivalKey&&t.v.markers.some(p=>p.key===m.arrivalKey&&p.type==='warp'));
  // A matching regional variant cannot be replaced by another season merely because
  // the latter contains the target warp marker. Keep the conflicted destination unresolved.
  const sameVariant=source.matrix!=null&&matches.some(t=>t.v.matrix===source.matrix);
  if(sameVariant&&arrivals.length&&!arrivals.some(t=>t.v.matrix===source.matrix))return null;
  const candidates=arrivals.length?arrivals:matches;
  const same=candidates.filter(t=>t.v.matrix===source.matrix);
  const preferred=same.length?same:candidates;
  return preferred.length===1&&addressable(preferred[0])?preferred[0]:null;
 }
 const regionalViews=new Map();
 for(const a of areas.values())for(const v of a.views){if(v.matrix==null)continue;for(const c of v.cells){const key=v.matrix+','+(v.origin[0]+c.x)+','+(v.origin[1]+c.y);if(!regionalViews.has(key))regionalViews.set(key,[]);if(!regionalViews.get(key).some(t=>t.v===v))regionalViews.get(key).push({a,v})}}
 for(const a of areas.values())for(const v of a.views){
  for(const m of v.markers){if(m.type!=='warp'||!Number.isInteger(m.to))continue;
   const matches=viewsByZone.get(m.to)||[];
   const preferred=resolveWarp(matches,v,m);
   if(preferred){const arrival=preferred.v.markers.find(p=>p.key===m.arrivalKey&&p.type==='warp');m.destination={name:preferred.a.name,zone:m.to,...(preferred.v.matrix!=null?{matrix:preferred.v.matrix}:{}),...(arrival?{arrival:[arrival.x,arrival.y]}:{})};
    // Keep the exact inverse key only when the destination contains that
    // actual warp marker. The Guide's reciprocal staircase check needs it.
    if(!arrival)delete m.arrivalKey;
    if(preferred.a===a){const outside=q=>q.label==='Outdoor map'||q.label==='Town map';m.connectionLabel=preferred.v===v?'Warp within section '+m.to:outside(v)&&!outside(preferred.v)?'Enter · section '+m.to:!outside(v)&&outside(preferred.v)?'Outside · section '+m.to:'Section '+m.to;}
    else m.connectionLabel=preferred.a.name;
   }else{m.connectionLabel=m.targetName+' · section '+m.to+(matches.length?' · destination ambiguous':'');delete m.arrivalKey;}
   delete m.to;delete m.targetName;
  }
  // Player confirmed the three-tile south doorway in Nuvema section 392.
  // The native anchor is the left tile; widen only its unique outdoor exit.
  if(a.name==='Nuvema Town'&&v.zone===392&&v.matrix==null){
   const exits=v.markers.filter(m=>m.type==='warp'&&m.destination?.name===a.name&&a.views.some(t=>t.zone===m.destination.zone&&t.label==='Outdoor map'&&t.matrix===m.destination.matrix));
   if(exits.length===1){const m=exits[0],box=[m.x-.5/32,m.y-.5/32,m.x+2.5/32,m.y+.5/32];
    if(box[0]>=0&&box[1]>=0&&box[2]<=v.w&&box[3]<=v.h)m.hitbox=box;
   }
  }
  // The Dreamyard exterior is a standalone four-cell section. Require
  // the native matrix and the exact artwork for each coordinate.
  if(v.matrix==null&&v.zone===152&&a.name==='Dreamyard'&&v.w===2&&v.h===2&&
     d.extraNativeMaps?.zones?.[152]?.matrix===14&&v.origin.every(n=>n===0)&&
     v.cells.length===4&&v.cells.every(c=>isHD(c,'14_'+c.x+'_'+c.y))){
   for(const c of v.cells)c.hd=true;
  }
  // Wellspring uses two independent interior matrices. Only enable each
  // floor when every coordinate resolves to its own full-resolution image.
  if(v.matrix==null&&a.name==='Wellspring Cave'&&(v.zone===324||v.zone===325)){
   const [matrix,height]=v.zone===324?[108,1]:[109,2];
   if(v.w===1&&v.h===height&&v.origin.every(n=>n===0)&&v.cells.length===height&&
      v.cells.every(c=>isHD(c,matrix+'_'+c.x+'_'+c.y))){
    for(const c of v.cells)c.hd=true;
   }
  }
  if(v.matrix==null)continue;
  const seen=new Set();
  // Adjacent native map chunks are spatial references, never evidence of a walkable boundary.
  for(const c of v.cells)for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
   const current=regionalViews.get(v.matrix+','+(v.origin[0]+c.x)+','+(v.origin[1]+c.y))||[];
   const next=regionalViews.get(v.matrix+','+(v.origin[0]+c.x+dx)+','+(v.origin[1]+c.y+dy))||[];
   // Conflicting cell ownership is not evidence of a unique spatial neighbor.
   if(current.length!==1||next.length!==1||next[0].v===v)continue;
   for(const t of next){if(t.a===a||!addressable(t))continue;const key=t.a.name+'|'+t.v.zone+'|'+dx+','+dy;if(seen.has(key))continue;seen.add(key);
    const x=c.x+.5+dx*.47,y=c.y+.5+dy*.47;
    v.markers.push({key:'adj:'+c.x+','+c.y+':'+key,type:'adjacent',x,y,walkable:false,label:'Adjacent map: '+t.a.name,conditional:false,destination:{name:t.a.name,zone:t.v.zone,matrix:t.v.matrix}});
   }
  }
  // Player-confirmed Nuvema Town layout (2026-12-17 screenshot). The
  // north path is at tiles 19–21, not the center of a neighboring chunk.
  // Never promote other chunk neighbors into walkable exits.
  if(a.name==='Nuvema Town'&&v.label==='Outdoor map'&&v.w===1&&v.h===1){
   const routes=(areas.get('Route 1')?.views||[]).filter(t=>t.label==='Outdoor map'&&t.matrix===v.matrix);
   if(routes.length===1&&addressable({a:areas.get('Route 1'),v:routes[0]})){
    v.markers.push({key:'verified:nuvema-north',type:'adjacent',x:20.5/32,y:.5/32,label:'Path to Route 1',conditional:false,walkable:true,hitbox:[19/32,0,22/32,4/32],destination:{name:'Route 1',zone:routes[0].zone,matrix:v.matrix}});
   }
   // The four visible building footprints are registered only to uniquely
   // matched native doorway warps; a roof never creates a new destination.
   const boxes=v.zone===389&&v.matrix==='0'&&v.cells[0]?.hd
    ?[[5,0,14,5],[12.75,6.75,17.25,13],[6.75,15.75,11.25,22],[17.75,15.75,22.25,22]]
    :[[5,0,14,5],[11,9,18,14],[6,18,13,23],[16,18,24,23]];
   for(const box of boxes){
    const bounds=box.map(n=>n/32),[l,t,r,b]=bounds;
    const matches=v.markers.filter(m=>m.type==='warp'&&m.destination?.name===a.name&&m.x>=l&&m.x<=r&&m.y>=t&&m.y<=b);
    if(matches.length===1)matches[0].hitbox=bounds;
   }
  }
  // Measured facade bounds in local tiles. Expand only a uniquely matched
  // native doorway, without changing its anchor or destination.
  function facades(offset,boxes){
   for(const [zone,left,t,right,b] of boxes){
    const l=left+offset,r=right+offset;
    const matches=v.markers.filter(m=>m.type==='warp'&&m.x>=l/32&&m.x<=r/32&&m.y>=t/32&&m.y<=b/32);
    if(matches.length===1&&matches[0].destination?.name===a.name&&matches[0].destination.zone===zone)matches[0].hitbox=[l/32,t/32,r/32,b/32];
   }
  }
  if(a.name==='Accumula Town'&&v.zone===397&&v.matrix==='0'&&v.w===1&&v.h===1&&v.cells[0]?.hd){
   facades(0,[[403,8,.25,14,7],[401,16,.25,22,7],[405,24,3.5,29,9],[399,2,12.25,8,21],[398,25.25,10.25,31.75,18]]);
  }
  if(a.name==='Striaton City'&&v.zone===6&&v.matrix==='0'&&v.w===3&&v.h===1&&
     v.origin[0]===23&&v.origin[1]===18&&v.cells.length===3&&v.cells.every(c=>c.hd)){
   facades(32,[[15,4,2.75,9,11.25],[8,10.25,4.25,16.75,12],[7,17.5,2.25,23.5,11.25],
    [13,6,19.5,11.5,24.25],[9,21,15.75,26.5,20.25],[11,21,20.75,26.5,25.25]]);
  }
  if(a.name==='Route 3'&&v.zone===321&&v.matrix==='0'&&v.w===3&&v.h===2&&
     v.origin[0]===21&&v.origin[1]===17&&v.cells.length===5&&v.cells.every(c=>c.hd)){
   facades(64,[[322,1.5,4,7.5,12],[323,11.5,5.75,15.5,12]]);
  }
  if(a.name==='Nacrene City'&&v.zone===16&&v.matrix==='0'&&v.w===2&&v.h===1&&
     v.origin[0]===19&&v.origin[1]===18&&v.cells.length===2&&v.cells.every(c=>c.hd)){
   // Three warehouse stairs have separate warp keys. Keep them clear of roofs.
   facades(0,[[26,13.25,5,17.5,9],[25,11.5,14.75,16,22],[24,16.5,14.5,20.75,22],
    [24,20.875,16.75,22.375,21],[20,26.25,14.25,32.75,22]]);
   facades(32,[[17,0,.75,9,6],[22,15.5,2.5,19.75,10],[22,20,4.75,21.25,9],
    [23,6.5,14.5,10.75,22],[23,11,16.75,12.25,21],[21,16.5,14.5,20.75,22]]);
  }
 }
 // Resolve candidate portal approaches only after both exact view destinations
 // are known. The client still requires a unique canonical prior and goal.
 wellspringStoryDoor(d,areas);
 const gateCatalog={version:'v122',areas:[...areas.values()]},gatePortals=new Map(),gatePairs=new Map();
 for(const spec of reviewedGates.unovaGates){
  const g=reviewedGates.reviewedGuideGate(gateCatalog,spec[0][0],spec[3][0]);if(!g)continue;
  for(const r of [g.first,g.entry,g.second,g.destination]){
   if(!gatePortals.has(r.v))gatePortals.set(r.v,new Set());
   gatePortals.get(r.v).add(r.m.key);
  }
  gatePairs.set(g.entry.v,[[g.entry.m.key,g.second.m.key]]);
 }
 // Nacrene/outer Pinwheel is an explicitly scoped outdoor pair. A
 // boundary reference is built only from a single exact source mesh seam.
 // Existing spatial chunk-neighbor markers remain untouched.
 function boundaryReference(){
  const specs=[['Nacrene City',16],['Pinwheel Forest',154]];
  const matches=specs.map(([name,zone])=>({a:areas.get(name),views:areas.get(name)?.views.filter(v=>v.kind==='native'&&v.zone===zone&&v.matrix==='0')||[]}));
  if(matches.some(r=>r.views.length!==1))return;
  const [a,b]=matches.map(r=>({a:r.a,v:r.views[0]}));
  const zoneSet=r=>new Set(d.zoneDirectory.filter(z=>z.name===r.a.name).map(z=>z.zone));
  const left=zoneSet(a),right=zoneSet(b);
  // Even a raw warp whose destination cannot currently render competes.
  const warps=Object.values(d.nativeWarps?.records||{}).filter(w=>left.has(w.zone)&&right.has(w.target_zone)||right.has(w.zone)&&left.has(w.target_zone));
  if(warps.length){
   if(warps.length!==2)for(const r of [a,b])for(const v of r.a.views)for(const m of v.markers)if(m.destination?.name===(r===a?b:a).a.name)delete m.nativeUnitPortal;
   return;
  }
  const nav=d.candidateNavigation;
  if(!Array.isArray(nav?.seams)||!nav.cells||!nav.models)return;
  function owns(r,key){
   if(typeof key!=='string'||!/^0_\d+_\d+$/.test(key))return false;
   const [,x,y]=key.split('_').map(Number),hits=regionalViews.get('0,'+x+','+y);
   return hits?.length===1&&hits[0].v===r.v&&r.v.cells.filter(c=>c.size===1&&c.x+r.v.origin[0]===x&&c.y+r.v.origin[1]===y).length===1;
  }
  const side=key=>{const cell=nav.cells[key];return owns(a,key)||cell?.zone===a.v.zone?'a':owns(b,key)||cell?.zone===b.v.zone?'b':null;};
  const pairs=nav.seams.filter(s=>Array.isArray(s)&&side(s[0])&&side(s[2])&&side(s[0])!==side(s[2]));
  if(pairs.length!==1)return;
  const row=pairs[0];if(row.length!==4)return;
  const ordered=side(row[0])==='a'?row:[row[2],row[3],row[0],row[1]];
  if(!owns(a,ordered[0])||!owns(b,ordered[2]))return;
  function endpoint(r,key,i){
   const cell=nav.cells[key],model=nav.models[cell?.model];
   if(cell?.zone!==r.v.zone||cell.status!=='mesh-supported candidate'||!Number.isInteger(i)||i<0||i>1023||!Object.hasOwn(model?.points||{},i)||!Number.isFinite(model.points[i]))return null;
   const [,cx,cy]=key.split('_').map(Number),worldTile=[cx*32+i%32,cy*32+Math.floor(i/32)];
   const [x,y]=worldTile.map((n,j)=>(n-r.v.origin[j]*32+.5)/32);
   return {type:'boundary',key:'guide-boundary:'+r.v.zone,x,y,worldTile,origin:r.v.origin.slice(),elevation:model.points[i],conditional:false};
  }
  const p=endpoint(a,ordered[0],ordered[1]),q=endpoint(b,ordered[2],ordered[3]);
  if(!p||!q)return;
  for(const [m,target,r] of [[p,q,b],[q,p,a]]){
   m.arrivalKey=target.key;m.destination={name:r.a.name,zone:r.v.zone,matrix:r.v.matrix,arrival:[target.x,target.y]};
  }
  a.v.guideBoundary=p;b.v.guideBoundary=q;
  if(!reviewedGates.reviewedGuideBoundary(gateCatalog,a.a.name,b.a.name)){delete a.v.guideBoundary;delete b.v.guideBoundary;}
 }
 const nacreneRoad=nacrenePinwheelBoundary(d,areas,regionalViews);
 if(!nacreneRoad)boundaryReference();
 for(const [from,to] of reviewedGates.unovaDirectPairs){
  const direct=reviewedGates.reviewedGuideDirect(gateCatalog,from,to);
  if(direct)for(const r of [direct.first,direct.destination]){
   if(!gatePortals.has(r.v))gatePortals.set(r.v,new Set());
   gatePortals.get(r.v).add(r.m.key);
  }
 }
 const route1Boundary=route1AccumulaBoundary(d,areas,regionalViews),storyWalks=[...accumulaStoryReferences(d,areas,route1Boundary),...striatonStoryReferences(d,areas),...dreamyardStoryReferences(d,areas),...nacreneMuseumReference(d,areas),...nacreneGymReference(d,areas)];
 for(const row of nacreneWestReference(d,nacreneRoad)){const earlier=storyWalks.find(x=>x.v===row.v);if(earlier)earlier.walks.push(...row.walks);else storyWalks.push(row);}
 storyWalks.push(...pinwheelStoryReference(d,areas,nacreneRoad));pinwheelBridgeReference(d,areas);skyarrowCityGateReference(d,areas);casteliaStoryDoors(d,areas);casteliaNorthReference(d,areas);storyWalks.push(...route4NimbasaStoryWalks(d,areas));
 const route3Boundary=striatonRoute3Boundary(d,areas,regionalViews);storyWalks.push(...striatonRoute3Reference(d,route3Boundary),...route3TwinsReference(d,route3Boundary));
 const icirrusRoads=icirrusDragonspiralRoads(d,areas,regionalViews),driftveilRoads=driftveilRoadBoundaries(d,areas,regionalViews);route4DesertRoad(d,areas,regionalViews);storyWalks.push(...driftveilRoadWalks(d,driftveilRoads,areas),...chargestoneStoryWalks(d,areas),...twistStoryWalks(d,areas));
 const ordinary=ordinaryPortalReferences([...areas.values()],d.nativeWarps?.records||{}),extraWalks=[];
 for(const {v,m} of [...(nuvemaNorthArrival(d,areas)||[]),...(route2StriatonBoundary(d,areas,regionalViews)||[]),...(route3Boundary||[]),...(nacreneRoad||[]),...driftveilRoads,...icirrusRoads]){
  const row=ordinary.get(v)||{keys:new Set(),pairs:[]};row.keys.add(m.key);ordinary.set(v,row);
 }
 for(const a of areas.values()){
  const views=a.views.filter(v=>v.kind==='native'),portals=new Map(views.map(v=>[v,new Set()]));
  const eligible=m=>m.type==='warp'&&!m.conditional&&!m.oneWay&&m.destination?.name===a.name&&typeof m.arrivalKey==='string'&&(!m.footprint||m.footprint[0]===1&&m.footprint[1]===1)&&Array.isArray(m.destination.arrival);
  for(let i=0;i<views.length;i++)for(const to of views.slice(i+1)){
   const from=views[i];if(from.zone===to.zone)continue;
   const pairs=[];
   for(const door of from.markers.filter(m=>eligible(m)&&m.destination.zone===to.zone&&(m.destination.matrix??null)===(to.matrix??null))){
    const inverse=to.markers.filter(m=>eligible(m)&&m.destination.zone===from.zone&&(m.destination.matrix??null)===(from.matrix??null)&&m.key===door.arrivalKey&&m.arrivalKey===door.key&&m.x===door.destination.arrival[0]&&m.y===door.destination.arrival[1]&&m.destination.arrival[0]===door.x&&m.destination.arrival[1]===door.y);
    if(inverse.length===1)pairs.push([door,inverse[0]]);
   }
   if(pairs.length===1){const [door,back]=pairs[0];portals.get(from).add(door.key);portals.get(to).add(back.key);}
  }
  for(const v of a.views){
   const keys=new Set([...(portals.get(v)||[]),...(gatePortals.get(v)||[])]),oldPairs=gatePairs.get(v)||[],more=ordinary.get(v);
   const walks=referenceWalks(d,v,keys,oldPairs);
   if(walks.length)v.referenceWalks=walks;
   if(more&&(more.pairs.length||[...more.keys].some(k=>!keys.has(k)))){
    const all=referenceWalks(d,v,new Set([...keys,...more.keys]),[...oldPairs,...more.pairs]),existing=new Set(walks.map(w=>JSON.stringify([w.from,w.to])));
    const supplemental=all.filter(w=>!existing.has(JSON.stringify([w.from,w.to])));
    if(supplemental.length)extraWalks.push({v,walks:supplemental});
   }
   const story=storyWalks.find(x=>x.v===v);if(story?.walks.length){const existing=new Set((v.referenceWalks||[]).flatMap(w=>[JSON.stringify([w.from,w.to]),JSON.stringify([w.to,w.from])]));const row=extraWalks.find(x=>x.v===v);const newWalks=story.walks.filter(w=>!existing.has(JSON.stringify([w.from,w.to]))&&!row?.walks.some(o=>o.from===w.from&&o.to===w.to||o.from===w.to&&o.to===w.from));if(newWalks.length){if(row)row.walks.unshift(...newWalks);else extraWalks.push({v,walks:newWalks});}}
   delete v.origin;
  }
 }
 const priority=v=>v.label==='Town map'||v.label==='Outdoor map'?0:v.kind==='diagnostic'?1:2;
 // World navigation uses original regional chunk coordinates, not fabricated area positions.
 const regional=Object.entries(d.matrices).map(([matrix,rows])=>{
  const cells=[],groups=new Map();
  for(const row of rows){const {x,y,location}=row;if(!Number.isInteger(x)||!Number.isInteger(y)||typeof location!=='string')continue;
   const c=cell(x,y,d.stitchedImages?.[matrix+'_'+x+'_'+y]||d.propImages?.[row.propImage]||d.assignedImages?.[row.nativeImage]);if(!c)continue;
   cells.push({...seasonCell(c,matrix),name:location});if(!groups.has(location))groups.set(location,[]);groups.get(location).push(c);
  }
  const labels=[...groups].map(([name,g])=>{let x=g.reduce((s,c)=>s+c.x+.5,0)/g.length,y=g.reduce((s,c)=>s+c.y+.5,0)/g.length;
   // A disconnected area can have its centroid in empty terrain or another area.
   if(!g.some(c=>x>=c.x&&x<c.x+c.size&&y>=c.y&&y<c.y+c.size)){const nearest=[...g].sort((a,b)=>((a.x+.5-x)**2+(a.y+.5-y)**2)-((b.x+.5-x)**2+(b.y+.5-y)**2)||a.y-b.y||a.x-b.x)[0];x=nearest.x+.5;y=nearest.y+.5}
   return {name,x,y};});
  return {matrix,season:matrix==='175'?'Winter variant':'Standard',cells,labels,access:buildRegionAccess(d,matrix)};
 });
 const catalog={version:'v122',regional,areas:[...areas.values()].sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})).map(a=>({name:a.name,views:a.views.sort((a,b)=>priority(a)-priority(b)||a.zone-b.zone),features:areaFeatureReferences(d,a)}))};
 return appendBoundedPortalWalks(catalog,extraWalks);
}
function createCatalogReader(readIndex){let prior=null,pending=null;return async()=>{const index=await readIndex();if(!index)return null;if(index!==prior||!pending){prior=index;pending=buildCatalog(index).then(x=>Buffer.from(JSON.stringify(x))).catch(e=>{prior=null;pending=null;throw e})}return pending}}
module.exports={route4DesertRoad,icirrusDragonspiralRoads,driftveilRoadBoundaries,driftveilRoadWalks,route4NimbasaStoryWalks,buildCatalog,createCatalogReader,readViewer,referenceWalks,ordinaryPortalReferences,appendBoundedPortalWalks,nuvemaNorthArrival,route1AccumulaBoundary,route2StriatonBoundary,striatonRoute3Boundary,striatonRoute3Reference,route3TwinsReference,wellspringStoryDoor,nacreneMuseumReference,nacreneGymReference,nacrenePinwheelBoundary,nacreneWestReference,pinwheelStoryReference,pinwheelBridgeReference,skyarrowCityGateReference,casteliaStoryDoors,casteliaNorthReference,striatonStoryReferences,dreamyardStoryReferences,accumulaStoryReferences,areaFeatureReferences,hiddenHeightAlias};
