'use strict';
// Build a compact player catalog only from the verified archive, not from browser input.
const {promisify}=require('node:util');
const inflate=promisify(require('node:zlib').inflateRaw);
const {buildRegionAccess}=require('./beta-region-access.cjs');
const {markerAnnotation}=require('./beta-map-content-links.cjs');
const {referenceWalks}=require('./beta-unova-mesh-walk.cjs');
async function readViewer(index){
 const raw=await inflate(index.viewer.data,{maxOutputLength:index.viewer.plainBytes});
 if(raw.length!==index.viewer.plainBytes)throw Error('Viewer length mismatch');
 const html=new TextDecoder('utf-8',{fatal:true}).decode(raw),start=html.indexOf('const D=')+8,end=html.indexOf(';const $=id=>document.getElementById(id);',start);
 if(start<8||end<start)throw Error('Unsupported viewer data');
 const d=JSON.parse(html.slice(start,end));if(!Array.isArray(d.zoneDirectory)||!d.matrices)throw Error('Missing area data');
 return d;
}
async function buildCatalog(index){
 const d=await readViewer(index);
 const areas=new Map(),idFor=n=>typeof n==='string'&&Object.hasOwn(index.manifest,n)?index.manifest[n]:null;
 const winterByChunk=new Map((d.seasonReview?.records||[]).filter(r=>r.key&&idFor(r.winter)!==null).map(r=>[r.key,idFor(r.winter)]));
 function seasonCell(c,matrix){if(!c)return c;const winterId=winterByChunk.get(matrix+'_'+c.x+'_'+c.y);if(Number.isInteger(winterId))c.winterId=winterId;return c}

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
   result.push({key,type,x:x-minX,y:y-minY,label,conditional,...(sprite!==null&&frame.width>0&&frame.height>0?{sprite,sw:frame.width,sh:frame.height}:{}),...(record?.script!=null?{script:record.script}:{}),...(kind==='native'?markerAnnotation(zoneNames.get(zone),key,type,record):{})});
  }
  if(kind==='diagnostic'){
   if(!rail)return result;
   for(const r of rail.records||[]){if(!r.clearCandidate||!Array.isArray(r.world))continue;
    const n=d.nativeEntities?.records?.[r.id],type=n?.kind==='actor'?'actor':n?'interactable':'warp';
    add(r.id,type,(256+(r.world[0]-rail.center[0])*rail.scale)/256,(256+(r.world[2]-rail.center[1])*rail.scale)/256,'Rail position candidate · '+r.id,n,null,!!n?.conditional);
   }return result;
  }
  const point=a=>Array.isArray(a)&&a.length===4&&a.every(Number.isInteger)?[(a[0]*32+a[2]+.5)/32,(a[1]*32+a[3]+.5)/32]:null;
  for(const key of d.nativeEntities?.zones?.[zone]||[]){const n=d.nativeEntities.records[key],p=point(n?.anchor);if(!p)continue;
   add(key,n.kind,...p,n.kind==='actor'?'Native NPC '+n.id+' · sprite '+n.sprite:'Native interactable · script '+n.script,n,d.nativeEntities.frames?.[n.frame],!!n.conditional);
  }
  for(const [key,w] of warpByZone.get(zone)||[]){if(matrix!=null&&w.matrix!=null&&String(w.matrix)!==String(matrix))continue;const p=point(w.anchor);if(!p)continue;const before=result.length;add(key,'warp',...p,'Native transition to '+(zoneNames.get(w.target_zone)||'zone '+w.target_zone),w,null,!!w.conditional);if(result.length>before&&Number.isInteger(w.target_zone)){const m=result.at(-1);m.to=w.target_zone;m.targetName=zoneNames.get(w.target_zone)||'Zone '+w.target_zone;if(Number.isInteger(w.target_warp)&&w.target_warp>=0)m.arrivalKey=w.target_zone+':'+w.target_warp;if(w.reciprocal===false)m.oneWay=true;if(Number.isInteger(w.width)&&Number.isInteger(w.height)&&w.width>0&&w.height>0&&w.width<=32&&w.height<=32&&(w.width>1||w.height>1))m.footprint=[w.width,w.height];}}
  for(const [key,c] of Object.entries(d.overlayChunkRecovery?.review?.zones?.[zone]?.cells||{})){
   for(const m of c.markers||[]){if(!['footage-registration','hypothesis'].includes(m.kind)||!Array.isArray(m.tile))continue;
    const [cx,cy]=c.chunk||key.split('_').map(Number);
    add(m.id,m.kind,cx+(m.tile[0]+.5)/32,cy+(m.tile[1]+.5)/32,m.label,null,null);
   }
  }
  return result.sort((a,b)=>a.y-b.y||a.x-b.x||a.key.localeCompare(b.key));
 }
 function add(a,label,kind,zone,cells,matrix){cells=cells.filter(Boolean);if(!cells.length)return;const x=Math.min(...cells.map(c=>c.x)),y=Math.min(...cells.map(c=>c.y)),w=Math.max(...cells.map(c=>c.x+c.size))-x,h=Math.max(...cells.map(c=>c.y+c.size))-y;if(w>32||h>32)return;const key=JSON.stringify([zone,matrix==null?null:String(matrix),cells.map(c=>[c.x,c.y,c.id,c.size])]);if(a.keys.has(key))return;a.keys.add(key);a.views.push({label,kind,zone,w,h,cells:cells.map(c=>({...c,x:c.x-x,y:c.y-y})),markers:overlays(zone,cells,x,y,kind,matrix),origin:[x,y],...(matrix!=null?{matrix:String(matrix)}:{})})}
 for(const z of d.zoneDirectory){if(typeof z.name!=='string'||!z.name.trim()||!Number.isInteger(z.zone))continue;let a=areas.get(z.name);if(!a){a={name:z.name,views:[],keys:new Set()};areas.set(z.name,a)}
  const rail=d.railTerrainReview?.zones?.[z.zone];
  if(rail&&idFor(rail.image)!==null){add(a,'Outdoor terrain preview','diagnostic',z.zone,[cell(0,0,rail.image,2)]);continue;}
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
  if(v.matrix==null){const walks=referenceWalks(d,v);if(walks.length)v.referenceWalks=walks;delete v.origin;continue;}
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
   for(const box of [[5,0,14,5],[11,9,18,14],[6,18,13,23],[16,18,24,23]]){
    const bounds=box.map(n=>n/32),[l,t,r,b]=bounds;
    const matches=v.markers.filter(m=>m.type==='warp'&&m.destination?.name===a.name&&m.x>=l&&m.x<=r&&m.y>=t&&m.y<=b);
    if(matches.length===1)matches[0].hitbox=bounds;
   }
  }
  const walks=referenceWalks(d,v);if(walks.length)v.referenceWalks=walks;
  delete v.origin;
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
 return {version:'v122',regional,areas:[...areas.values()].sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})).map(a=>({name:a.name,views:a.views.sort((a,b)=>priority(a)-priority(b)||a.zone-b.zone)}))};
}
function createCatalogReader(readIndex){let prior=null,pending=null;return async()=>{const index=await readIndex();if(!index)return null;if(index!==prior||!pending){prior=index;pending=buildCatalog(index).then(x=>Buffer.from(JSON.stringify(x))).catch(e=>{prior=null;pending=null;throw e})}return pending}}
module.exports={buildCatalog,createCatalogReader,readViewer};
