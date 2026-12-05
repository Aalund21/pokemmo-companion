(function(root){
'use strict';
const LIMIT=32*1024*1024, fail=s=>{throw Error(s)}, int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const str=(s,n=200)=>typeof s==='string'&&s.length>0&&s.length<=n;
function identity(p){return JSON.stringify([p.region,p.area,p.file,p.page,p.object,p.label,p.width,p.height,p.sha256])}
function grid(g,w,h){
 if(!g||!int(g.x,0,w-1)||!int(g.y,0,h-1)||!int(g.size,1,128)||!int(g.cols,1,1000)||!int(g.rows,1,1000)||g.cols*g.rows>100000||g.x+g.cols*g.size>w||g.y+g.rows*g.size>h||!Array.isArray(g.labels)||g.labels.length!==g.cols*g.rows||g.labels.some(s=>!str(s)))fail('Invalid candidate grid');
 return {x:g.x,y:g.y,size:g.size,cols:g.cols,rows:g.rows,labels:g.labels.slice()};
}
function pixel(p,x,y){
 const g=p.grid;if(!g||!Number.isFinite(x)||!Number.isFinite(y)||x<g.x||y<g.y)return null;
 const col=Math.floor((x-g.x)/g.size),row=Math.floor((y-g.y)/g.size);
 return col<g.cols&&row<g.rows?{col,row,label:g.labels[row*g.cols+col]}:null;
}
async function validate(data,digest){
 if(data?.schemaVersion!==1||data.status!=='private-visual-candidates-only'||!Array.isArray(data.panels)||!int(data.panels.length,1,500)||typeof digest!=='function')fail('Unsupported private reconstruction import');
 const seen=new Set(),panels=[];let total=0,cells=0,marks=0;
 for(const p of data.panels){
  if(!p||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(p.region)||!str(p.area)||!str(p.file,300)||!str(p.label)||!int(p.page,1,10000)||!int(p.object,1,10000000)||!int(p.width,1,4096)||!int(p.height,1,4096)||p.width*p.height>8000000||!str(p.sha256,64)||!(/^[a-f0-9]{64}$/).test(p.sha256)||!str(p.imageBase64,8*1024*1024))fail('Invalid source identity');
  const id=identity(p);if(seen.has(id))fail('Duplicate source panel');seen.add(id);
  const bytes=Uint8Array.from(atob(p.imageBase64),c=>c.charCodeAt(0));total+=bytes.length;if(total>LIMIT||bytes.length<33)fail('Image size limit');
  if([137,80,78,71,13,10,26,10].some((v,i)=>bytes[i]!==v)||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')fail('Not an original PNG');
  const dv=new DataView(bytes.buffer);if(dv.getUint32(8)!==13||dv.getUint32(16)!==p.width||dv.getUint32(20)!==p.height)fail('Source image dimensions differ');
  if(await digest(bytes)!==p.sha256)fail('Source image checksum mismatch');
  if(!Array.isArray(p.landmarks)||p.landmarks.length>10000||p.landmarks.some(l=>!l||!str(l.kind)||!int(l.x,0,p.width-1)||!int(l.y,0,p.height-1)))fail('Invalid landmark coordinates');
  const landmarks=p.landmarks.map(l=>({kind:l.kind,x:l.x,y:l.y}));marks+=landmarks.length;
  const g=p.grid===undefined?null:grid(p.grid,p.width,p.height);cells+=g?g.labels.length:0;
  if(cells>1000000||marks>100000)fail('Candidate capacity exceeded');
  if(!Array.isArray(p.sections)||p.sections.length>1000||p.sections.some(b=>!Array.isArray(b)||b.length!==4||!int(b[0],0,p.width-1)||!int(b[1],0,p.height-1)||!int(b[2],b[0]+1,p.width)||!int(b[3],b[1]+1,p.height)))fail('Invalid illustration section');
  panels.push({id,region:p.region,area:p.area,file:p.file,page:p.page,object:p.object,label:p.label,width:p.width,height:p.height,sha256:p.sha256,bytes,grid:g,landmarks,sections:p.sections.map(b=>b.slice()),navigationVerified:false});
 }
 return {panels,cells,marks,navigationVerified:false};
}
// Optional, private source-space evidence overlay. This never writes to an atlas,
// supplies terrain to the path solver, or changes the independently checked base file.
const EVIDENCE_LIMIT=2*1024*1024;
function evidence(raw,base){
 if(!['private-unova-map-evidence-v1','private-map-surface-evidence-v1'].includes(raw?.schema)||!Array.isArray(raw.panels)||!int(raw.panels.length,1,500)||!Array.isArray(base?.panels))fail('Unsupported private map evidence');
 const known=new Map(base.panels.map(p=>[identity(p),p])),out=new Map();let regions=0,blocks=0,landmarks=0;
 for(const p of raw.panels){
  const s=p?.source,k=s&&identity(s),b=known.get(k);
  if(!b||out.has(k)||raw.schema==='private-unova-map-evidence-v1'&&s.region!=='Unova'||p.tile_verified!==false||p.passages_verified!==false)fail('Evidence needs a distinct exact checksum-matched source panel');
  const point=v=>Array.isArray(v)&&v.length===2&&int(v[0],0,b.width-1)&&int(v[1],0,b.height-1);
  if(!Array.isArray(p.surfaces)||p.surfaces.length>500||!Array.isArray(p.landmarks)||p.landmarks.length>10000)fail('Invalid surface or landmark review');
  const surfaces=p.surfaces.map(x=>{
   if(!x||!str(x.appearance,160)||x.collision!=='unknown'||x.elevation!=='unverified'||!Array.isArray(x.polygon)||!int(x.polygon.length,3,500)||!x.polygon.every(point)||new Set(x.polygon.map(v=>v.join(','))).size<3)fail('Invalid unverified surface polygon');
   return {appearance:x.appearance,polygon:x.polygon.map(v=>v.slice())};
  });
  const ids=new Set(),marks=p.landmarks.map(x=>{
   if(!x||!str(x.id,120)||ids.has(x.id)||!str(x.appearance,160)||!point(x.pixel)||x.identity_verified!==false||x.destination!==null)fail('Invalid unverified landmark');
   ids.add(x.id);return {id:x.id,appearance:x.appearance,pixel:x.pixel.slice()};
  });
  let visual=null;
  if(p.visual_blocks!==undefined){
   const v=p.visual_blocks;if(!v||!int(v.block_px,1,128)||!Array.isArray(v.cells)||v.cells.length>100000)fail('Invalid source-space review blocks');
   const originX=v.origin_x??0,originY=v.origin_y??0;
   if(!int(originX,0,b.width-1)||!int(originY,0,b.height-1))fail('Invalid source-space review grid origin');
   const seen=new Set(),cells=v.cells.map(x=>{if(!Array.isArray(x)||x.length!==3||!point(x.slice(0,2))||x[0]<originX||x[1]<originY||(x[0]-originX)%v.block_px||(x[1]-originY)%v.block_px||!str(x[2],160)||seen.has(x.slice(0,2).join(',')))fail('Invalid or duplicate source-space review block');seen.add(x.slice(0,2).join(','));return x.slice()});
   visual={size:v.block_px,originX,originY,cells};blocks+=cells.length;
  }
  regions+=surfaces.length;landmarks+=marks.length;if(regions>10000||blocks>200000||landmarks>50000)fail('Private evidence capacity exceeded');
  out.set(k,{surfaces,marks,visual});
 }
 return {byPanel:out,regions,blocks,landmarks,navigationVerified:false};
}
function evidenceCoverage(base,attached){
 const counts=new Map();
 for(const p of base?.panels||[]){const k=p.region,v=counts.get(k)||{region:k,panels:0,reviewed:0,outlines:0,blocks:0,landmarks:0};v.panels++;const e=attached?.byPanel.get(identity(p));if(e){v.reviewed++;v.outlines+=e.surfaces.length;v.blocks+=e.visual?.cells.length||0;v.landmarks+=e.marks.length}counts.set(k,v)}
 return [...counts.values()];
}
// An attached copy of the original grid is not an independent observation.
function sameVisualGrid(panel,review){
 const g=panel?.grid,v=review?.visual;
 if(!g||!v||v.size!==g.size||v.cells.length!==g.labels.length)return false;
 return v.cells.every(([x,y,label])=>{
  const col=(x-g.x)/g.size,row=(y-g.y)/g.size;
  return Number.isInteger(col)&&Number.isInteger(row)&&col>=0&&col<g.cols&&row>=0&&row<g.rows&&g.labels[row*g.cols+col]===label;
 });
}
function polygonContains(poly,x,y){
 let inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((x-a)*(d-b)===(y-b)*(c-a)&&x>=Math.min(a,c)&&x<=Math.max(a,c)&&y>=Math.min(b,d)&&y<=Math.max(b,d))return true;
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
function evidenceAt(panel,review,x,y){
 if(!review||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=panel.width||y>=panel.height)return {surfaces:[],block:null,marks:[]};
 const v=review.visual,block=v?.cells.find(([a,b])=>x>=a&&y>=b&&x<a+v.size&&y<b+v.size);
 return {surfaces:[...new Set(review.surfaces.filter(s=>polygonContains(s.polygon,x,y)).map(s=>s.appearance))],block:block?block[2]:null,marks:[...new Set(review.marks.filter(m=>Math.hypot(m.pixel[0]-x,m.pixel[1]-y)<=8).map(m=>m.appearance))]};
}
// A capture worksheet is a source-image hypothesis, not a game path.
// Every cell remains unverified even when its appearance is "floor".
function calibrationWorksheet(panel){
 if(!panel?.grid)fail('No candidate grid on this source panel');
 const g=grid(panel.grid,panel.width,panel.height),source=Object.fromEntries(['region','area','file','page','object','label','width','height','sha256'].map(k=>[k,panel[k]]));
 const cells=g.labels.map((appearance,i)=>{const col=i%g.cols+1,row=Math.floor(i/g.cols)+1;return {col,row,pixel:[g.x+(col-1)*g.size,g.y+(row-1)*g.size],appearance,terrain:'unknown',verified:false}});
 return {schema:'private-map-calibration-worksheet-v1',source,grid:{x:g.x,y:g.y,size:g.size,cols:g.cols,rows:g.rows},cells,navigationVerified:false};
}
function captureWalk(panel,label,start){
 const w=calibrationWorksheet(panel),g=w.grid;
 if(typeof label!=='string'||label==='unknown'||!int(start?.col,1,g.cols)||!int(start?.row,1,g.rows))fail('Choose an appearance and a starting candidate cell');
 const id=(c,r)=>(r-1)*g.cols+c-1,begin=id(start.col,start.row),eligible=new Set(w.cells.filter(c=>c.appearance===label).map(c=>id(c.col,c.row)));
 if(!eligible.has(begin)||eligible.size>2000)fail('Choose a starting cell with this appearance on a grid with at most 2,000 matching candidates');
 const seen=new Set([begin]),steps=[begin],stack=[begin];
 const neighbor=i=>{const c=i%g.cols+1,r=Math.floor(i/g.cols)+1;return [[c,r-1],[c+1,r],[c,r+1],[c-1,r]].filter(([x,y])=>int(x,1,g.cols)&&int(y,1,g.rows)).map(([x,y])=>id(x,y)).find(x=>eligible.has(x)&&!seen.has(x))};
 while(stack.length){const next=neighbor(stack[stack.length-1]);if(next!==undefined){seen.add(next);steps.push(next);stack.push(next)}else{stack.pop();if(stack.length)steps.push(stack[stack.length-1])}}
 const cell=i=>({col:i%g.cols+1,row:Math.floor(i/g.cols)+1});
 return {...w,appearance:label,hypothesis:{start:cell(begin),matching:eligible.size,reachableCandidates:seen.size,unvisited:[...eligible].filter(i=>!seen.has(i)).map(cell),steps:steps.map(cell),moves:steps.length-1,verified:false},notice:'Source-image adjacency only. Confirm the actual room and grid scale using observed movement first. Stop on any mismatch, obstruction, warp or elevation change. No game interaction or terrain classification is performed.'};
}
// Human-reviewed observations stay separate from source appearance and the solver.
function movementReview(panel,raw){
 const w=calibrationWorksheet(panel),g=w.grid;
 const clean=x=>typeof x==='string'&&x.trim()&&x.length<=240&&!/[\x00-\x1f\x7f]/.test(x);
 if(raw?.schema!=='private-map-movement-review-v1'||!raw.source||identity(raw.source)!==identity(w.source)||!raw.grid||['x','y','size','cols','rows'].some(k=>raw.grid[k]!==g[k])||raw.alignmentConfirmed!==true||!clean(raw.alignmentEvidence)||!clean(raw.state)||!Array.isArray(raw.observations)||raw.observations.length>10000)fail('Confirm exact grid, room state and gameplay alignment evidence');
 const cell=p=>p&&int(p.col,1,g.cols)&&int(p.row,1,g.rows),key=p=>p.col+','+p.row,seen=new Set(),edges=new Map(),occupied=new Set();
 const observations=raw.observations.map(o=>{
  if(!o||!cell(o.from)||!cell(o.to)||Math.abs(o.from.col-o.to.col)+Math.abs(o.from.row-o.to.row)!==1||!['Moved','Blocked','Transition or mismatch'].includes(o.outcome)||!clean(o.reference)||!clean(o.note))fail('Record a single cardinal attempt and actual evidence');
  const from={col:o.from.col,row:o.from.row},to={col:o.to.col,row:o.to.row},id=JSON.stringify([from,to,o.outcome,o.reference.trim(),o.note.trim()]);
  if(seen.has(id))fail('Duplicate observation');seen.add(id);
  const k=key(from)+'>'+key(to),v=edges.get(k)||{from,to,outcomes:new Set()};v.outcomes.add(o.outcome);edges.set(k,v);
  occupied.add(key(from));if(o.outcome==='Moved')occupied.add(key(to));
  return {from,to,outcome:o.outcome,reference:o.reference.trim(),note:o.note.trim()};
 });
 const directions=[...edges.values()].map(e=>{const outcomes=[...e.outcomes];return {from:e.from,to:e.to,outcomes,status:outcomes.length>1?'Conflicting':outcomes[0]}});
 return {packet:{schema:raw.schema,source:w.source,grid:g,alignmentConfirmed:true,alignmentEvidence:raw.alignmentEvidence.trim(),state:raw.state.trim(),observations},directions,occupied:occupied.size,total:g.cols*g.rows,conflicts:directions.filter(e=>e.status==='Conflicting').length,unobserved:g.cols*g.rows-occupied.size,navigationVerified:false};
}
// Merge only identical source, alignment and room state. Re-import is idempotent.
function mergeMovement(panel,existing,incoming){
 const next=movementReview(panel,incoming);
 if(!existing)return next;
 const previous=movementReview(panel,existing);
 if(previous.packet.state!==next.packet.state||previous.packet.alignmentEvidence!==next.packet.alignmentEvidence)fail('Room state or alignment differs; export the existing review and keep the sessions separate');
 const observations=[...new Map([...previous.packet.observations,...next.packet.observations].map(o=>[JSON.stringify(o),o])).values()];
 return movementReview(panel,{...previous.packet,observations});
}
function movementCoverage(panel,review){
 const w=calibrationWorksheet(panel),g=w.grid,by=new Map(),key=c=>c.col+','+c.row;
 const add=(c,outcome)=>{const k=key(c),v=by.get(k)||{occupied:false,departures:[],arrivals:[]};if(outcome==='occupied')v.occupied=true;by.set(k,v);return v};
 for(const e of review?.directions||[]){
  const from=add(e.from,'occupied'),to=add(e.to,e.outcomes.includes('Moved')?'occupied':null);
  from.departures.push(e);to.arrivals.push(e);
 }
 return w.cells.map(c=>{const v=by.get(key(c)),conflict=!!v&&[...v.departures,...v.arrivals].some(e=>e.status==='Conflicting');return {...c,observedOccupancy:!!v?.occupied,conflict,observedDepartures:v?.departures.length||0,observedArrivals:v?.arrivals.length||0}});
}
function movementImport(base,raw,existing=new Map()){
 if(!Array.isArray(base?.panels))fail('Load checked source panels first');
 const packets=raw?.schema==='private-map-movement-bundle-v1'?raw.reviews:[raw];
 if(!Array.isArray(packets)||!int(packets.length,1,500))fail('Invalid movement review bundle');
 const by=new Map(base.panels.map(p=>[identity(p),p])),out=new Map(existing),seen=new Set();
 for(const p of packets){
  const id=p?.source&&identity(p.source),panel=by.get(id);
  if(!panel||seen.has(id))fail('Missing or duplicate exact source panel in movement bundle');seen.add(id);
  out.set(id,mergeMovement(panel,out.get(id)?.packet,p));
 }
 return out;
}
const api={LIMIT,EVIDENCE_LIMIT,identity,grid,pixel,validate,evidence,evidenceCoverage,sameVisualGrid,evidenceAt,calibrationWorksheet,captureWalk,movementReview,mergeMovement,movementCoverage,movementImport};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PrivateReview=api;
})(globalThis);
