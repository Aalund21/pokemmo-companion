/* Reviewed tile topology for private atlas images; unknown tiles are not traversable. */
const V5TilePath=(function(){
'use strict';
const types=['unknown','walk','blocked','surf','north','east','south','west'],dirs=[[0,-1,'north'],[1,0,'east'],[0,1,'south'],[-1,0,'west']];
function create(cols,rows){cols=Number(cols);rows=Number(rows);if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1||cols>200||rows>200||cols*rows>20000)throw Error('Grid must have 1–200 rows/columns and at most 20,000 tiles');return {cols,rows,cells:Array(cols*rows).fill('unknown'),start:null,end:null,portals:[]}}
function index(g,p){if(!p||!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows)throw Error('Tile outside grid');return p.row*g.cols+p.col}
function point(g,i){return {col:i%g.cols,row:Math.floor(i/g.cols)}}
function validate(g){if(!g||!Number.isInteger(g.cols)||!Number.isInteger(g.rows)||g.cols<1||g.rows<1||g.cols>200||g.rows>200||g.cols*g.rows>20000||!Array.isArray(g.cells)||g.cells.length!==g.cols*g.rows||g.cells.some(t=>!types.includes(t))||!Array.isArray(g.portals)||g.portals.length>500)throw Error('Invalid tile grid');for(const p of [g.start,g.end])if(p!==null)index(g,p);for(const p of g.portals){index(g,p);if(typeof p.label!=='string'||!p.label.trim()||p.label.length>120||!['Entrance','Exit','Stairs','Ladder','Portal'].includes(p.kind))throw Error('Invalid portal')}return g}
function cellAt(g,p){if(!p||![p.x,p.y].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('Invalid map point');return {col:Math.min(g.cols-1,Math.floor(p.x*g.cols)),row:Math.min(g.rows-1,Math.floor(p.y*g.rows))}}
function edit(g,p,mode,label=''){validate(g);const i=index(g,p),next={...g,cells:g.cells.slice(),portals:g.portals.slice()};if(types.includes(mode))next.cells[i]=mode;else if(mode==='start'||mode==='end')next[mode]={...p};else if(mode==='removePortal')next.portals=next.portals.filter(x=>index(g,x)!==i);else if(['Entrance','Exit','Stairs','Ladder','Portal'].includes(mode)){next.portals=next.portals.filter(x=>index(g,x)!==i);next.portals.push({...p,kind:mode,label:label.trim()})}else throw Error('Unknown tile edit');return validate(next)}
function find(g,surf=false){validate(g);if(!g.start||!g.end)return {status:'Choose start and destination',steps:[]};const start=index(g,g.start),end=index(g,g.end),pass=i=>!['unknown','blocked'].includes(g.cells[i])&&(surf||g.cells[i]!=='surf');if(!pass(start)||!pass(end))return {status:'Start or destination is not confirmed traversable',steps:[]};const prev=new Int32Array(g.cells.length);prev.fill(-2);prev[start]=-1;const q=[start];for(let n=0;n<q.length;n++){const at=q[n];if(at===end){const steps=[];for(let i=end;i>=0;i=prev[i])steps.push(point(g,i));return {status:'Connected',steps:steps.reverse()}}let p=point(g,at),t=g.cells[at];for(const [dx,dy,d] of dirs){if(dirs.some(x=>x[2]===t)&&t!==d)continue;let col=p.col+dx,row=p.row+dy;if(col<0||row<0||col>=g.cols||row>=g.rows)continue;const i=row*g.cols+col;if(prev[i]!==-2||!pass(i))continue;prev[i]=at;q.push(i)}}return {status:'No confirmed path',steps:[]}}
function center(g,p){index(g,p);return {x:(p.col+.5)/g.cols,y:(p.row+.5)/g.rows}}
function portalRef(map,p){
 const g=validate(map.tileGrid);index(g,p);const found=g.portals.find(x=>x.col===p.col&&x.row===p.row);if(!found)throw Error('Choose a marked transition');
 return {mapId:map.id,revision:g.revision??null,col:p.col,row:p.row,kind:found.kind,label:found.label};
}
function multiFind(maps,links,from,to,unlocked=[]){
 if(!Array.isArray(maps)||maps.length>100||!Array.isArray(links)||links.length>1000)throw Error('Navigation supports up to 100 grids and 1,000 connections');
 const by=new Map(),offsets=[];let size=0;
 for(const m of maps){if(typeof m.id!=='string'||!m.id||by.has(m.id))throw Error('Duplicate or invalid map identity');const g=validate(m.tileGrid);const entry={id:m.id,g,offset:size};by.set(m.id,entry);offsets.push(entry);size+=g.cells.length;if(size>200000)throw Error('Navigation supports up to 200,000 total tiles')}
 const abilities=new Set(unlocked.map(x=>String(x).trim().toLowerCase())),surf=abilities.has('surf');
 const pass=(m,i)=>!['unknown','blocked'].includes(m.g.cells[i])&&(surf||m.g.cells[i]!=='surf');
 const resolve=(p,portal=false)=>{const m=by.get(p?.mapId);if(!m)return null;try{const i=index(m.g,p);if(portal&&(p.revision!==(m.g.revision??null)||!m.g.portals.some(x=>x.col===p.col&&x.row===p.row&&x.kind===p.kind&&x.label===p.label)))return null;return {m,i,id:m.offset+i}}catch{return null}};
 const s=resolve(from),t=resolve(to);if(!s||!t)throw Error('Choose existing start and destination tiles');
 const adj=new Map();let stale=0,gated=0;
 for(const l of links){const a=resolve(l.from,true),b=resolve(l.to,true);if(!a||!b||a.id===b.id){stale++;continue}
 if(!Array.isArray(l.requires)||l.requires.length>20||l.requires.some(x=>typeof x!=='string'||!x.trim()||x.length>80))throw Error('Invalid transition requirements');
 if(l.requires.some(x=>!abilities.has(x.trim().toLowerCase()))){gated++;continue}
 if(!adj.has(a.id))adj.set(a.id,[]);adj.get(a.id).push(b.id)}
 if(!pass(s.m,s.i)||!pass(t.m,t.i))return {status:'Start or destination not traversable',steps:[],segments:[],stale,gated};
 const prev=new Int32Array(size);prev.fill(-2);prev[s.id]=-1;const q=[s.id];
 function locate(id){let lo=0,hi=offsets.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(offsets[mid].offset<=id)lo=mid;else hi=mid}const m=offsets[lo];return {m,i:id-m.offset}}
 for(let n=0;n<q.length;n++){const id=q[n];if(id===t.id){const steps=[];for(let i=id;i>=0;i=prev[i]){const a=locate(i);steps.push({mapId:a.m.id,...point(a.m.g,a.i)})}steps.reverse();const segments=[];for(const p of steps){let last=segments[segments.length-1];if(!last||last.mapId!==p.mapId){last={mapId:p.mapId,points:[]};segments.push(last)}last.points.push({col:p.col,row:p.row})}return {status:'Connected',steps,segments,stale,gated}}
 const {m,i}=locate(id),p=point(m.g,i),type=m.g.cells[i];const visit=(entry,j)=>{const dest=entry.offset+j;if(prev[dest]===-2&&pass(entry,j)){prev[dest]=id;q.push(dest)}};
 for(const [dx,dy,d] of dirs){if(dirs.some(x=>x[2]===type)&&type!==d)continue;const col=p.col+dx,row=p.row+dy;if(col>=0&&row>=0&&col<m.g.cols&&row<m.g.rows)visit(m,row*m.g.cols+col)}
 for(const dest of adj.get(id)||[]){const a=locate(dest);visit(a.m,a.i)}
 }
 return {status:'No confirmed cross-map path',steps:[],segments:[],stale,gated};
}
return {types,create,validate,cellAt,edit,find,center,portalRef,multiFind};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5TilePath;
