/* Reviewed tile topology for private atlas images; unknown tiles are not traversable. */
const V5TilePath=(function(){
'use strict';
const terrain={
 grass:{label:'Tall grass',encounter:true},'long-grass':{label:'Long grass',encounter:true},'cave-floor':{label:'Encounter cave floor',encounter:true},sand:{label:'Encounter sand',encounter:true},'safe-sand':{label:'Non-encounter sand'},'sand-trap':{label:'Sand trap center (automatic drop, unresolved)',complex:true,encounter:true},'sand-rim':{label:'Sand trap rim (walk-only crossing unresolved)',complex:true,encounter:true},'shallow-water':{label:'Walkable shallow water'},surf:{label:'Surf water',requires:['Surf'],encounter:true},'cut-tree':{label:'Cut tree',requires:['Cut']},'smash-rock':{label:'Rock Smash obstacle',requires:['Rock Smash']},'waterfall':{label:'Waterfall traversal',requires:['Surf','Waterfall'],encounter:true},'rock-climb':{label:'Rock Climb traversal',requires:['Rock Climb']},'strength-boulder':{label:'Strength boulder (unresolved)',complex:true},'ice-slide':{label:'Ice slide (unresolved)',complex:true},'whirlpool':{label:'Whirlpool (unresolved)',complex:true},'deep-water':{label:'Dive transition (unresolved)',complex:true},'bike-slope':{label:'Bike slope (unresolved)',complex:true},'mud':{label:'Mud / special movement (unresolved)',complex:true},'ledge':{label:'Ledge jump (unresolved)',complex:true},'dark-cave':{label:'Dark cave access',requires:['Flash']}
};
const specialRules={"Ledge jump":[],"Ice slide":[],"Sand trap drop":[],"Strength crossing":["Strength"],"Dive":["Surf","Dive"],"Resurface":["Dive"],"Whirlpool":["Surf","Whirlpool"],"Bike slope":["Bike"],"Mud crossing":["Bike"],"Fly":["Fly"],"Teleport":["Teleport"],"Dig":["Dig"],"Other reviewed crossing":[]};
const fieldAbilities=['Cut','Fly','Surf','Strength','Flash','Rock Smash','Waterfall','Dive','Rock Climb','Defog','Whirlpool','Bike','Teleport','Dig','Sweet Scent','Headbutt'];
const types=['unknown','walk','blocked','north','east','south','west',...Object.keys(terrain)],dirs=[[0,-1,'north'],[1,0,'east'],[0,1,'south'],[-1,0,'west']];
function create(cols,rows){cols=Number(cols);rows=Number(rows);if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1||cols>200||rows>200||cols*rows>20000)throw Error('Grid must have 1–200 rows/columns and at most 20,000 tiles');return {cols,rows,cells:Array(cols*rows).fill('unknown'),start:null,end:null,portals:[]}}
function index(g,p){if(!p||!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows)throw Error('Tile outside grid');return p.row*g.cols+p.col}
function point(g,i){return {col:i%g.cols,row:Math.floor(i/g.cols)}}
function validate(g){if(!g||!Number.isInteger(g.cols)||!Number.isInteger(g.rows)||g.cols<1||g.rows<1||g.cols>200||g.rows>200||g.cols*g.rows>20000||!Array.isArray(g.cells)||g.cells.length!==g.cols*g.rows||Array.from(g.cells).some(t=>!types.includes(t))||!Array.isArray(g.portals)||g.portals.length>500)throw Error('Invalid tile grid');for(const p of [g.start,g.end])if(p!==null)index(g,p);for(const p of g.portals){index(g,p);if(typeof p.label!=='string'||!p.label.trim()||p.label.length>120||!['Entrance','Exit','Stairs','Ladder','Portal'].includes(p.kind))throw Error('Invalid portal')}if(g.trainers!==undefined){if(!Array.isArray(g.trainers)||g.trainers.length>200)throw Error('Invalid trainers');for(const t of g.trainers){if(typeof t.name!=='string'||!t.name.trim()||t.name.length>100||typeof t.defeated!=='boolean'||!Array.isArray(t.poses)||t.poses.length>100)throw Error('Invalid trainer');for(const p of t.poses){index(g,p);if(!['unknown','north','east','south','west'].includes(p.facing)||!Number.isInteger(p.range)||p.range<0||p.range>20)throw Error('Invalid trainer pose')}}}if(g.obstacles!==undefined){if(!Array.isArray(g.obstacles)||g.obstacles.length>500)throw Error('Invalid obstacle records');const seen=new Set();for(const r of g.obstacles){const i=index(g,r);if(seen.has(i)||!removable.includes(r.base)||!['timed','permanent','unknown'].includes(r.mode)||!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'].includes(r.replacement)||typeof r.note!=='string'||!r.note.trim()||r.note.length>300||!Number.isFinite(r.observed)||r.mode==='timed'&&(!Number.isFinite(r.expires)||r.expires<=r.observed)||r.mode!=='timed'&&r.expires!==null)throw Error('Invalid obstacle observation');seen.add(i)}}return g}
function cellAt(g,p){if(!p||![p.x,p.y].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('Invalid map point');return {col:Math.min(g.cols-1,Math.floor(p.x*g.cols)),row:Math.min(g.rows-1,Math.floor(p.y*g.rows))}}
function edit(g,p,mode,label=''){validate(g);const i=index(g,p),next={...g,cells:g.cells.slice(),portals:g.portals.slice()};if(types.includes(mode)){next.cells[i]=mode;if(g.cells[i]!==mode&&g.obstacles)next.obstacles=g.obstacles.filter(x=>index(g,x)!==i)}else if(mode==='start'||mode==='end')next[mode]={...p};else if(mode==='removePortal')next.portals=next.portals.filter(x=>index(g,x)!==i);else if(['Entrance','Exit','Stairs','Ladder','Portal'].includes(mode)){next.portals=next.portals.filter(x=>index(g,x)!==i);next.portals.push({...p,kind:mode,label:label.trim()})}else throw Error('Unknown tile edit');return validate(next)}
const removable=['cut-tree','smash-rock','strength-boulder','blocked'];
function obstacleEdit(g,p,{mode='timed',minutes=0,replacement='walk',note=''}={},now=Date.now()){
 validate(g);const i=index(g,p),base=g.cells[i];if(!removable.includes(base)||!['timed','permanent','unknown','reset'].includes(mode)||!Number.isFinite(now))throw Error('Choose a reviewed obstacle tile');
 const records=(g.obstacles||[]).filter(x=>index(g,x)!==i);
 if(mode!=='reset'){minutes=Number(minutes);if(!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'].includes(replacement)||typeof note!=='string'||!note.trim()||note.length>300||mode==='timed'&&(!Number.isFinite(minutes)||minutes<1||minutes>10080))throw Error('Provide confirmed replacement terrain, observation and valid duration');
 if(records.length>=500)throw Error('Obstacle record limit');records.push({...point(g,i),base,mode,replacement,note:note.trim(),observed:now,expires:mode==='timed'?now+minutes*60000:null})}
 return {...g,obstacles:records};
}
function obstacleState(g,now=Date.now()){
 const cells=g.cells.slice(),rows=[];let expires=null;
 for(const r of g.obstacles||[]){const i=index(g,r);let status='Uncertain';if(g.cells[i]!==r.base)status='Stale terrain';else if(r.observed>now)status='Future observation';else if(r.mode==='permanent'||r.mode==='timed'&&r.expires>now){status='Cleared (recorded)';cells[i]=r.replacement;if(r.mode==='timed')expires=expires===null?r.expires:Math.min(expires,r.expires)}else if(r.mode==='timed')status='Expected reset';rows.push({...r,status})}
 return {cells,rows,expires};
}
function effectiveGrid(g,now){return {...g,cells:obstacleState(g,now).cells}}
function abilitySet(unlocked){return new Set(unlocked.map(x=>String(x).trim().toLowerCase()))}
function canTraverse(type,abilities,avoidEncounters=false){if(!types.includes(type)||['unknown','blocked'].includes(type))return false;const rule=terrain[type];if(!rule)return true;return !rule.complex&&(!avoidEncounters||!rule.encounter)&&(rule.requires||[]).every(x=>abilities.has(x.toLowerCase()))}
// Use the same effective terrain for traversal and its instructions. The
// public helper still accepts raw maps; internal plans reuse their snapshots.
function summarizeTerrain(steps,gridForId){
 const counts={},actions=[];let encounters=0;
 for(let i=1;i<steps.length;i++){const p=steps[i],g=gridForId(p.mapId),type=g.cells[index(g,p)],rule=terrain[type];if(rule?.encounter)encounters++;if(rule){counts[type]=(counts[type]||0)+1;if(rule.requires?.length)actions.push({...p,terrain:type,requires:rule.requires.slice()})}}
 return {counts,encounters,actions};
}
function terrainForMaps(maps,steps,prepare){
 const used=new Set(steps.map(p=>p.mapId)),by=new Map(maps.filter(m=>used.has(m.id)).map(m=>[m.id,prepare(m)]));
 return summarizeTerrain(steps,id=>by.get(id));
}
function routeTerrain(maps,steps,now=Date.now()){return terrainForMaps(maps,steps,m=>effectiveGrid(m.tileGrid,now))}

function find(g,surf=false,avoidTrainers=false,unlocked=[],avoidEncounters=false,now=Date.now()){validate(g);g=effectiveGrid(g,now);if(!g.start||!g.end)return {status:'Choose start and destination',steps:[]};const start=index(g,g.start),end=index(g,g.end),risk=avoidTrainers?trainerRisk(g):new Set(),abilities=abilitySet([...unlocked,...(surf?['Surf']:[])]),pass=i=>!risk.has(i)&&canTraverse(g.cells[i],abilities,avoidEncounters);if(!pass(start)||!pass(end))return {status:'Start or destination is not confirmed traversable',steps:[]};const prev=new Int32Array(g.cells.length);prev.fill(-2);prev[start]=-1;const q=[start];for(let n=0;n<q.length;n++){const at=q[n];if(at===end){const steps=[];for(let i=end;i>=0;i=prev[i])steps.push(point(g,i));return {status:'Connected',steps:steps.reverse()}}let p=point(g,at),t=g.cells[at];for(const [dx,dy,d] of dirs){if(dirs.some(x=>x[2]===t)&&t!==d)continue;let col=p.col+dx,row=p.row+dy;if(col<0||row<0||col>=g.cols||row>=g.rows)continue;const i=row*g.cols+col;if(prev[i]!==-2||!pass(i))continue;prev[i]=at;q.push(i)}}return {status:'No confirmed path',steps:[]}}
function center(g,p){index(g,p);return {x:(p.col+.5)/g.cols,y:(p.row+.5)/g.rows}}
// Quarantine the exact known oblique source from reviewed tile navigation.
function sourceGridEligible(m){
 const v=m?.visualReference;
 return !(m?.region==='Unova'&&m.title==='Anville Town'&&m.width===339&&m.height===344&&v?.routeId==='unova:anville-town'&&v.file==='Anville Town - PokeMMO Wiki.pdf'&&v.page===1&&v.object===74&&v.label==='Town overview'&&v.width===339&&v.height===344&&v.confirmed===true&&v.key===JSON.stringify([v.routeId,v.file,v.page,v.object,v.label,v.width,v.height]));
}

function landmarkPortalCurrent(map,p){
 if(!sourceGridEligible(map))return false;
 try{
  const g=validate(map.tileGrid),portal=g.portals.find(x=>x.col===p.col&&x.row===p.row),e=portal?.privateLandmarkEndpoint;
  if(!portal)return false;if(e===undefined)return true;
  const source=map.privateCrop?.key||map.visualReference?.key,c=map.privateCrop||map.visualCalibration;
  if(!e||!source||e.source!==source||typeof e.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(e.sha256)||map.privateCrop&&e.sha256!==map.privateCrop.sha256||!c||c.revision!==g.revision||c.cols!==g.cols||c.rows!==g.rows||e.revision!==g.revision||typeof e.note!=='string'||!e.note.trim()||e.note.length>300||e.terrain!==g.cells[index(g,portal)]||!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'].includes(e.terrain))return false;
  const markers=(map.markers||[]).filter(m=>{const z=m.privateLandmark;return z&&z.source===e.source&&z.sha256===e.sha256&&z.index===e.index&&z.visualKind===e.visualKind&&z.x===e.x&&z.y===e.y&&z.revision===e.revision&&z.col===portal.col&&z.row===portal.row&&z.terrain===e.terrain&&m.label===portal.label&&z.label===m.label&&z.kind===m.kind&&['Entrance','Other','Transport'].includes(m.kind)&&Math.abs(m.x-(portal.col+.5)/g.cols)<1e-8&&Math.abs(m.y-(portal.row+.5)/g.rows)<1e-8});
  if(markers.length!==1||!Number.isInteger(e.x)||!Number.isInteger(e.y)||e.x<0||e.y<0||e.x>=map.width||e.y>=map.height)return false;
  const tile=cellAt(g,{x:e.x/map.width,y:e.y/map.height});return Math.abs(tile.col-portal.col)+Math.abs(tile.row-portal.row)<=1;
 }catch{return false}
}
function portalRef(map,p){
 const g=validate(map.tileGrid);index(g,p);const found=g.portals.find(x=>x.col===p.col&&x.row===p.row);if(!found)throw Error('Choose a marked transition');
 return {mapId:map.id,revision:g.revision??null,col:p.col,row:p.row,kind:found.kind,label:found.label};
}
function specialLink(from,to,kind,requires,note,encounter=false){
 if(!Object.hasOwn(specialRules,kind)||!Array.isArray(requires)||requires.length>20||requires.some(x=>typeof x!=='string'||!x.trim()||x.length>80)||typeof note!=='string'||!note.trim()||note.length>500)throw Error('Review the crossing and provide instructions');
 if(JSON.stringify([from.mapId,from.col,from.row])===JSON.stringify([to.mapId,to.col,to.row]))throw Error('Choose different departure and arrival tiles');
 return {from,to,kind,requires:[...new Set([...specialRules[kind],...requires.map(x=>x.trim())])],note:note.trim(),encounter:encounter===true};
}
function accessRule(input){
 const region=String(input.region||'').trim(),ability=String(input.ability||'').trim(),badge=String(input.badge||''),story=String(input.story||''),note=String(input.note||'').trim();
 if(!region||region.length>80||!ability||ability.length>80||badge&&!/^gym[0-7]$/.test(badge)||story&&!/^story[0-9]{1,2}$/.test(story)||note.length>500)throw Error('Invalid regional access rule');
 return {region,ability,badge,story,note,acquired:input.acquired===true,confirmed:input.confirmed===true};
}
function regionalAccess(records,checks,flyMaps=[]){
 if(!Array.isArray(records)||records.length>500||!Array.isArray(flyMaps)||flyMaps.length>1000)throw Error('Regional access record limit');
 const byRegion=Object.create(null),status=[],seen=new Set();
 for(const raw of records){const r=accessRule(raw),key=JSON.stringify([r.region,r.ability.toLowerCase()]);if(seen.has(key))throw Error('Duplicate regional access rule');seen.add(key);
 const missing=[];if(!r.acquired)missing.push('Not acquired');if(!r.confirmed)missing.push('Field use not confirmed');if(r.badge&&!checks[r.region+':'+r.badge])missing.push('Badge not recorded');if(r.story&&!checks[r.region+':'+r.story])missing.push('Story milestone not recorded');
 if(!missing.length)(byRegion[r.region]??=[]).push(r.ability);status.push({...r,available:missing.length===0,missing})}
 return {byRegion,flyMaps:flyMaps.filter(x=>typeof x==='string'),status};
}
function directions(steps,crossings=[],actions=[]){
 const byCross=new Map(crossings.map(x=>[x.step,x])),byAction=new Map();
 for(const x of actions){const k=JSON.stringify([x.mapId??null,x.col,x.row]);byAction.set(k,x)}
 const result=[];
 for(let i=1;i<steps.length;i++){
  const a=steps[i-1],b=steps[i],cross=byCross.get(i),dx=b.col-a.col,dy=b.row-a.row;
  if(cross){result.push({kind:'crossing',start:i,end:i,label:cross.kind,note:cross.note,requires:cross.requires.slice(),from:a,to:b});continue}
  if(a.mapId!==b.mapId||Math.abs(dx)+Math.abs(dy)!==1){result.push({kind:'unresolved',start:i,end:i,label:'Unresolved transition',from:a,to:b});continue}
  const dir=dx===1?'East':dx===-1?'West':dy===1?'South':'North',action=byAction.get(JSON.stringify([b.mapId??null,b.col,b.row]));
  const last=result.at(-1);
  if(!action&&last?.kind==='walk'&&last.direction===dir&&last.to.mapId===b.mapId){last.end=i;last.count++;last.to=b}
  else result.push({kind:action?'field':'walk',direction:dir,start:i,end:i,count:1,from:a,to:b,...(action?{terrain:action.terrain,requires:action.requires.slice()}: {})})
 }
 return result;
}
function routeSegments(steps,crossings=[]){
 const split=new Set(crossings.map(x=>x.step)),segments=[];
 for(let i=0;i<steps.length;i++){
  const p=steps[i];let s=segments.at(-1);
  if(!s||s.mapId!==p.mapId||split.has(i)){s={mapId:p.mapId,points:[]};segments.push(s)}
  s.points.push({col:p.col,row:p.row})
 }
 return segments;
}
function corridor(maps,links,from,to){
 if(!Array.isArray(maps)||maps.length>2000||!Array.isArray(links)||links.length>10000)throw Error('Atlas navigation supports up to 2,000 saved grids and 10,000 connections');
 maps=maps.filter(sourceGridEligible);
 const ids=new Set(),forward=new Map(),reverse=new Map();
 for(const m of maps){if(typeof m.id!=='string'||!m.id||ids.has(m.id))throw Error('Duplicate or invalid map identity');ids.add(m.id)}
 if(!ids.has(from?.mapId)||!ids.has(to?.mapId))throw Error('Choose existing start and destination tiles');
 for(const l of links){const a=l?.from?.mapId,b=l?.to?.mapId;if(!ids.has(a)||!ids.has(b))continue;if(!forward.has(a))forward.set(a,[]);if(!reverse.has(b))reverse.set(b,[]);forward.get(a).push(b);reverse.get(b).push(a)}
 function reachable(graph,start){const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++)for(const n of graph.get(q[i])||[])if(!seen.has(n)){seen.add(n);q.push(n)}return seen}
 const f=reachable(forward,from.mapId),r=reachable(reverse,to.mapId),keep=new Set([from.mapId,to.mapId]);for(const id of f)if(r.has(id))keep.add(id);
 return {maps:maps.filter(m=>keep.has(m.id)),links:links.filter(l=>keep.has(l?.from?.mapId)&&keep.has(l?.to?.mapId)),reachable:f.has(to.mapId),ids:keep};
}
function earliestExpiry(a,b){return a==null?b??null:b==null?a:Math.min(a,b)}
// A section bridge changes image coordinate systems, not physical position.
const passageTypes=['Enter building','Exit building','Enter cave','Exit cave','Stairs up','Stairs down','Ladder up','Ladder down','Other reviewed floor passage'];
function passageValid(l,a,b){
 const p=l?.passage;if(p===undefined)return true;
 if(!p||!a||!b||a.id===b.id||a.region!==b.region||l.section||l.kind||!passageTypes.includes(p.type)||p.stateIndependent!==true||typeof p.source!=='string'||!p.source.trim()||p.source.length>150||typeof p.note!=='string'||!p.note.trim()||p.note.length>500||!Number.isFinite(p.first)||!Number.isFinite(p.last)||p.first<0||p.last<=p.first||p.last>86400||p.last-p.first>300)return false;
 const floor=/^(Stairs|Ladder)|floor passage$/.test(p.type);
 if(floor&&(!physicalFloor(a)||!physicalFloor(b)||sameFloor(a,b)))return false;
 const allowed=p.type.startsWith('Stairs')?['Stairs']:p.type.startsWith('Ladder')?['Ladder']:['Entrance','Exit','Portal','Stairs','Ladder'];
 if(!allowed.includes(l.from?.kind)||!allowed.includes(l.to?.kind))return false;
 if(p.place!==undefined&&(typeof p.place!=='string'||!p.place.trim()||p.place.length>120))return false;
 if(p.recordingKey!==undefined){try{const k=JSON.parse(p.recordingKey);if(!Array.isArray(k)||k.length!==3||k[0]!==p.source||!k.every((x,i)=>typeof x==='string'&&x.trim()&&x.length<=(i===0?120:500))||JSON.stringify(k)!==p.recordingKey)return false}catch{return false}}
 return true;
}
function reviewedPassage(a,b,from,to,input){
 if(input.confirmed!==true||input.stateIndependent!==true)throw Error('Confirm exact direction and that the passage is not storyline-state dependent');
 const f=portalRef(a,from),t=portalRef(b,to),requires=input.requires;
 if(!Array.isArray(requires)||requires.length>20||requires.some(x=>typeof x!=='string'||!x.trim()||x.length>80))throw Error('Invalid passage requirements');
 const passage={type:input.type,stateIndependent:true,source:String(input.source||'').trim(),note:String(input.note||'').trim(),first:input.first,last:input.last,...(input.place?.trim()?{place:input.place.trim()}:{})},l={from:f,to:t,requires:[...new Set(requires)],passage};
 if(!landmarkPortalCurrent(a,f)||!landmarkPortalCurrent(b,t)||!passageValid(l,a,b))throw Error('Check passage type, floor labels, marked endpoints and evidence timestamps');
 for(const [m,p] of [[a,f],[b,t]]){const type=m.tileGrid.cells[index(m.tileGrid,p)];if(!canTraverse(type,abilitySet(fieldAbilities)))throw Error('Review traversable departure and arrival tiles first')}
 return l;
}
// Conservative same-grid special movement: only a manually reviewed straight trace.
// Turning ice puzzles and state-dependent movement remain evidence only.
function trajectoryValid(l,a,b){
 const t=l?.trajectory;if(t===undefined)return true;
 if(!t||!a?.tileGrid||!b?.tileGrid||a.id!==b.id||l.from?.mapId!==a.id||l.to?.mapId!==b.id||l.passage||l.section||l.routeReference||!['Ice slide','Ledge jump'].includes(l.kind)||t.stateIndependent!==true||typeof t.source!=='string'||!t.source.trim()||t.source.length>150||!Number.isFinite(t.first)||!Number.isFinite(t.last)||t.first<0||t.last<=t.first||t.last>86400||t.last-t.first>300||!Array.isArray(t.tiles)||t.tiles.length<3||t.tiles.length>202||l.kind==='Ledge jump'&&t.tiles.length!==3)return false;
 const g=a.tileGrid;
 if(t.revision!==(g.revision??null)||l.from.revision!==t.revision||l.to.revision!==t.revision)return false;
 try{
  const tiles=t.tiles,first=tiles[0],last=tiles.at(-1);
  if(first.col!==l.from.col||first.row!==l.from.row||last.col!==l.to.col||last.row!==l.to.row)return false;
  const dx=tiles[1].col-first.col,dy=tiles[1].row-first.row;
  if(Math.abs(dx)+Math.abs(dy)!==1)return false;
  for(let i=0;i<tiles.length;i++){
   const x=tiles[i],cell=g.cells[index(g,x)];
   if(x.terrain!==cell||x.col!==first.col+i*dx||x.row!==first.row+i*dy)return false;
   if(i===0||i===tiles.length-1){if(!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water'].includes(cell))return false;}
   else if(cell!==(l.kind==='Ice slide'?'ice-slide':'ledge'))return false;
  }
  // An encounter-capable endpoint must not be silently marked safe.
  if(tiles.some(x=>terrain[x.terrain]?.encounter)&&l.encounter!==true)return false;
  return true;
 }catch{return false}
}
function reviewedTrajectory(map,from,to,input){
 if(input.confirmed!==true||input.stateIndependent!==true)throw Error('Confirm the exact observed trajectory and that it is independent of puzzle/story state');
 const g=validate(map.tileGrid),f=portalRef(map,from),t=portalRef(map,to);
 if(!['Ice slide','Ledge jump'].includes(input.kind)||!Array.isArray(input.intermediate)||input.intermediate.length<1||input.intermediate.length>200)throw Error('Enter reviewed intermediate slide or ledge tiles');
 const tiles=[f,...input.intermediate,t].map(p=>({...point(g,index(g,p)),terrain:g.cells[index(g,p)]}));
 const link=specialLink(f,t,input.kind,[],input.note,tiles.some(x=>terrain[x.terrain]?.encounter));
 link.trajectory={revision:g.revision??null,stateIndependent:true,source:String(input.source||'').trim(),first:input.first,last:input.last,tiles};
 if(!trajectoryValid(link,map,map))throw Error('Review straight adjacent tiles, ice/ledge terrain, safe endpoints, timestamps and grid revision');
 return link;
}
// Explicit directed crossing between separately calibrated surfaces; never infer from image overlap.
function surfaceCrossingValid(l,a,b){
 const s=l?.surfaceCrossing;if(s===undefined)return true;
 const qa=a?.candidateEvidence,qb=b?.candidateEvidence,g=a?.tileGrid,h=b?.tileGrid;
 if(!s||!qa||!qb||!g||!h||a.id===b.id||a.region!==b.region||a.floor!==b.floor||qa.routeId!==qb.routeId||qa.surface.id===qb.surface.id||l.from?.mapId!==a.id||l.to?.mapId!==b.id||l.kind!=='Ledge jump'||l.trajectory||l.passage||l.section||l.routeReference||s.stateIndependent!==true||typeof s.source!=='string'||!s.source.trim()||s.source.length>150||!Number.isFinite(s.first)||!Number.isFinite(s.last)||s.first<0||s.last<=s.first||s.last>86400||s.last-s.first>300||!dirs.some(d=>d[2]===s.direction))return false;
 if(s.fromSurface!==qa.surface.id||s.toSurface!==qb.surface.id||s.fromRevision!==qa.revision||s.toRevision!==qb.revision||g.revision!==qa.revision||h.revision!==qb.revision||l.from.revision!==g.revision||l.to.revision!==h.revision)return false;
 try{const x=g.cells[index(g,l.from)],y=h.cells[index(h,l.to)],safe=['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water'];return x===s.fromTerrain&&y===s.toTerrain&&safe.includes(x)&&safe.includes(y)&&(!(terrain[x]?.encounter||terrain[y]?.encounter)||l.encounter===true)}catch{return false}
}
function reviewedSurfaceCrossing(a,b,from,to,input){
 if(input.confirmed!==true||input.stateIndependent!==true)throw Error('Confirm actual directed departure, landing and state-independent jump');
 const f=portalRef(a,from),t=portalRef(b,to),x=a.tileGrid.cells[index(a.tileGrid,f)],y=b.tileGrid.cells[index(b.tileGrid,t)];
 const l=specialLink(f,t,'Ledge jump',[],input.note,!!(terrain[x]?.encounter||terrain[y]?.encounter));
 l.surfaceCrossing={stateIndependent:true,source:String(input.source||'').trim(),first:input.first,last:input.last,direction:input.direction,fromSurface:a.candidateEvidence?.surface?.id,toSurface:b.candidateEvidence?.surface?.id,fromRevision:a.tileGrid.revision,toRevision:b.tileGrid.revision,fromTerrain:x,toTerrain:y};
 if(!surfaceCrossingValid(l,a,b))throw Error('Review different surfaces on the same floor, confirmed endpoint terrain, direction, revisions and recording interval');
 return l;
}
// Sand traps are automatic falling hazards, not ordinary encounter sand.
const sandFloor=f=>f==='1F'?0:/^B[1-9][0-9]?F$/.test(f)?-Number(f.slice(1,-1)):null;
function sandDropValid(l,a,b){
 const s=l?.sandDrop;if(s===undefined)return l?.kind!=='Sand trap drop';
 const g=a?.tileGrid,h=b?.tileGrid,af=sandFloor(a?.floor),bf=sandFloor(b?.floor);
 if(!s||!g||!h||a.id===b.id||a.region!==b.region||a.title!==b.title||af===null||bf!==af-1||l.from?.mapId!==a.id||l.to?.mapId!==b.id||l.kind!=='Sand trap drop'||l.trajectory||l.surfaceCrossing||l.passage||l.section||l.routeReference||s.stateIndependent!==true||!['north','east','south','west'].includes(s.direction)||typeof s.source!=='string'||!s.source.trim()||s.source.length>150||!Number.isFinite(s.first)||!Number.isFinite(s.last)||s.first<0||s.last<=s.first||s.last>86400||s.last-s.first>300||s.fromRevision!==g.revision||s.toRevision!==h.revision||l.from.revision!==g.revision||l.to.revision!==h.revision)return false;
 try{const d=dirs.find(x=>x[2]===s.direction),t=s.trap,x=g.cells[index(g,l.from)],y=h.cells[index(h,l.to)],safe=['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water'];return t.col===l.from.col+d[0]&&t.row===l.from.row+d[1]&&g.cells[index(g,t)]==='sand-trap'&&x===s.fromTerrain&&y===s.toTerrain&&safe.includes(x)&&safe.includes(y)&&l.encounter===true}catch{return false}
}
function reviewedSandDrop(a,b,from,to,input){
 if(input.confirmed!==true||input.stateIndependent!==true)throw Error('Confirm the observed trap drop and current geometry independent of storyline state');
 const f=portalRef(a,from),t=portalRef(b,to),x=a.tileGrid.cells[index(a.tileGrid,f)],y=b.tileGrid.cells[index(b.tileGrid,t)],l=specialLink(f,t,'Sand trap drop',[],input.note,true);
 l.sandDrop={stateIndependent:true,source:String(input.source||'').trim(),first:input.first,last:input.last,direction:input.direction,trap:{col:input.trap?.col,row:input.trap?.row},fromRevision:a.tileGrid.revision,toRevision:b.tileGrid.revision,fromTerrain:x,toTerrain:y};
 if(!sandDropValid(l,a,b))throw Error('Review adjacent trap, safe endpoints, lower floor, direction, recording and grid revisions');
 return l;
}
// Recording-bound links must remain tied to the exact floor labels, timestamp window and endpoint terrain.
// Exact sampled windows, not arbitrary intervals or confirmed passages. Keep in sync with reviewed recording evidence.
const recordedWindowKeys=new Set([
 ['unova:relic-castle','RC-A',0,10,'B1F','B2F'],
 ['unova:relic-castle','RC-A',10,20,'B2F','B3F'],
 ['unova:relic-castle','RC-B',300,310,'B3F','B4F'],
 ['unova:relic-castle','RC-B',485,490,'B4F','B5F']
].map(x=>JSON.stringify(x)));
function recordedWindowShape(l){
 if(l.recordedWindow===undefined)return l.recordedEndpoints===undefined;
 return typeof l.recordedWindow==='string'&&recordedWindowKeys.has(l.recordedWindow)&&
 (l.recordedEndpoints===undefined||Array.isArray(l.recordedEndpoints?.terrain)&&l.recordedEndpoints.terrain.length===2&&l.recordedEndpoints.terrain.every(x=>types.includes(x)))&&!!(l.passage||l.sandDrop);
}
function recordedWindowValid(l,a,b){
 if(!recordedWindowShape(l))return false;
 if(l.recordedWindow===undefined)return true;
 try{
  const k=JSON.parse(l.recordedWindow),e=l.recordedEndpoints,src=l.passage||l.sandDrop;
  if(!Array.isArray(k)||k.length!==6||k[0]!=='unova:relic-castle'||!['RC-A','RC-B'].includes(k[1])||!Number.isFinite(k[2])||!Number.isFinite(k[3])||k[3]<=k[2]||!a||!b||a.region!=='Unova'||b.region!=='Unova'||a.title!=='Relic Castle'||b.title!==a.title||a.floor!==k[4]||b.floor!==k[5]||!/^B[1-4]F$/.test(k[4])||k[5]!=='B'+(Number(k[4][1])+1)+'F'||!src||src.source!==k[1]||src.first<k[2]||src.last>k[3]||src.stateIndependent!==true||!e||!Array.isArray(e.terrain)||e.terrain.length!==2)return false;
  const actual=[[a,l.from],[b,l.to]].map(([m,p])=>{const g=validate(m.tileGrid),q=portalRef(m,p);if(q.revision!==p.revision||q.kind!==p.kind||q.label!==p.label)throw Error('Stale endpoint');return g.cells[index(g,p)]});
  return actual.every((x,i)=>x===e.terrain[i]&&canTraverse(x,abilitySet(fieldAbilities)));
 }catch{return false}
}
// Cropped maps are coordinate sections, not new physical floors.
function physicalFloor(m){
 const floor=m?.floor||'';
 if(!m?.privateCrop)return floor;
 if(typeof m.privateCrop.sourceFloor==='string')return m.privateCrop.sourceFloor;
 const suffix=' · cropped section',base=floor.endsWith(suffix)?floor.slice(0,-suffix.length):null;
 return base!==null&&base.length<90?base:null;
}
function sameFloor(a,b){const x=physicalFloor(a),y=physicalFloor(b);return x!==null&&y!==null&&x===y}
function sectionLinkValid(l,a,b){
 if(!l||!l.from||!l.to||!landmarkPortalCurrent(a,l.from)||!landmarkPortalCurrent(b,l.to)||!recordedWindowValid(l,a,b)||!passageValid(l,a,b)||!trajectoryValid(l,a,b)||!surfaceCrossingValid(l,a,b)||!sandDropValid(l,a,b))return false;
 if(!l?.section)return true;
 const s=l.section,g=a?.tileGrid,h=b?.tileGrid;
 if(!g||!h||a.id===b.id||a.region!==b.region||a.title!==b.title||!sameFloor(a,b)||l.kind||l.routeReference||!Array.isArray(l.requires)||l.requires.length||!Number.isInteger(s.dx)||!Number.isInteger(s.dy)||s.dx!==l.from.col-l.to.col||s.dy!==l.from.row-l.to.row||typeof s.note!=='string'||!s.note.trim()||s.note.length>500)return false;
 const type=g.cells[l.from.row*g.cols+l.from.col],other=h.cells[l.to.row*h.cols+l.to.col];
 if(type!==other||!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'].includes(type))return false;
 const left=Math.max(0,s.dx),top=Math.max(0,s.dy),right=Math.min(g.cols,s.dx+h.cols),bottom=Math.min(g.rows,s.dy+h.rows);let agree=0;
 for(let row=top;row<bottom;row++)for(let col=left;col<right;col++){const x=g.cells[row*g.cols+col],y=h.cells[(row-s.dy)*h.cols+col-s.dx];if(x==='unknown'||y==='unknown')continue;if(x!==y)return false;agree++}
 return agree>=4;
}
// Private, synchronous route-session state; never retained across plan invocations.
function routeSession(maps,links,unlocked,avoidTrainers,avoidEncounters,now,shareFrontiers=false,walkEdge=null){
 const snapshots=new Map(),pairs=new Map(),stats={searches:0,reusedPairs:0,gridPreparations:0,reusedGrids:0,terrainChecks:0,frontiersBuilt:0,frontiersReused:0,frontiersEvicted:0,peakFrontierTiles:0,expandedTiles:0,graphsBuilt:0,graphsReused:0,peakGraphTiles:0};let cachedTiles=0,cachedSteps=0,frontierTiles=0;const frontiers=new Map(),graphs=new Map();let graphTiles=0;
 function graph(key,build){if(graphs.has(key)){const x=graphs.get(key);graphs.delete(key);graphs.set(key,x);stats.graphsReused++;return x}const x=build();stats.graphsBuilt++;while(graphs.size&&(graphs.size>=8||graphTiles+x.size>200000)){const k=graphs.keys().next().value;graphTiles-=graphs.get(k).size;graphs.delete(k)}graphs.set(key,x);graphTiles+=x.size;stats.peakGraphTiles=Math.max(stats.peakGraphTiles,graphTiles);return x}
 function frontier(key,size,start){
  if(shareFrontiers&&frontiers.has(key)){const x=frontiers.get(key);frontiers.delete(key);frontiers.set(key,x);stats.frontiersReused++;return x}
  const prev=new Int32Array(size);prev.fill(-2);prev[start]=-1;const x={prev,q:[start],via:new Map(),cursor:0};stats.frontiersBuilt++;
  if(shareFrontiers&&size<=200000){while(frontiers.size&&(frontiers.size>=8||frontierTiles+size>200000)){const k=frontiers.keys().next().value;frontierTiles-=frontiers.get(k).prev.length;frontiers.delete(k);stats.frontiersEvicted++}frontiers.set(key,x);frontierTiles+=size;stats.peakFrontierTiles=Math.max(stats.peakFrontierTiles,frontierTiles)}
  return x
 }
 function prepare(m){
  if(snapshots.has(m)){stats.reusedGrids++;return snapshots.get(m)}
  const original=validate(m.tileGrid),obstacles=obstacleState(original,now),g={...original,cells:obstacles.cells},risk=avoidTrainers?trainerRisk(g):new Set(),abilities=abilitySet(Array.isArray(unlocked)?unlocked:unlocked.byRegion?.[m.region||'']||[]),flags=new Int8Array(g.cells.length);
  const result={g,risk,abilities,flags,expires:obstacles.expires};stats.gridPreparations++;
  if(cachedTiles+g.cells.length<=200000){snapshots.set(m,result);cachedTiles+=g.cells.length}return result;
 }
 function route(a,b){
  const valid=p=>p&&typeof p.mapId==='string'&&Number.isInteger(p.col)&&Number.isInteger(p.row);
  const key=valid(a)&&valid(b)?JSON.stringify([a.mapId,a.col,a.row,b.mapId,b.col,b.row]):null;
  if(key!==null&&pairs.has(key)){stats.reusedPairs++;return pairs.get(key)}
  stats.searches++;const result=multiFindInternal(maps,links,a,b,unlocked,avoidTrainers,avoidEncounters,now,{prepare,stats,frontier,graph,walkEdge});
  const weight=result.steps.length;
  if(key!==null&&pairs.size<512&&cachedSteps+weight<=100000){pairs.set(key,result);cachedSteps+=weight}
  return result;
 }
 // Only reuse snapshots that the existing bounded session retained.
 const terrain=steps=>terrainForMaps(maps,steps,m=>snapshots.get(m)?.g||effectiveGrid(m.tileGrid,now));
 return {route,stats,prepare,frontier,graph,terrain};
}
function multiFind(maps,links,from,to,unlocked=[],avoidTrainers=false,avoidEncounters=false,now=Date.now()){
 return multiFindInternal(maps,links,from,to,unlocked,avoidTrainers,avoidEncounters,now,routeSession(maps,links,unlocked,avoidTrainers,avoidEncounters,now));
}
function multiFindInternal(maps,links,from,to,unlocked,avoidTrainers,avoidEncounters,now,session){

 const relevant=corridor(maps,links,from,to);maps=relevant.maps;links=relevant.links;if(maps.length>100||links.length>1000)throw Error('This connected route exceeds 100 relevant grids or 1,000 connections; select a nearer destination');
 const graphKey=JSON.stringify(maps.map(m=>m.id));const {by,offsets,size,pass,resolve,adj,stale,gated}=session.graph(graphKey,()=>{
 const by=new Map(),offsets=[];let size=0;
 for(const m of maps){if(typeof m.id!=='string'||!m.id||by.has(m.id))throw Error('Duplicate or invalid map identity');const prepared=session.prepare(m),entry={id:m.id,region:m.region||'',...prepared,offset:size};by.set(m.id,entry);offsets.push(entry);size+=entry.g.cells.length;if(size>200000)throw Error('Navigation supports up to 200,000 total tiles')}
 const regional=!Array.isArray(unlocked);
 const pass=(m,i)=>{if(m.flags[i]===0){session.stats.terrainChecks++;m.flags[i]=!m.risk.has(i)&&canTraverse(m.g.cells[i],m.abilities,avoidEncounters)?1:-1}return m.flags[i]===1};
 const resolve=(p,portal=false)=>{const m=by.get(p?.mapId);if(!m)return null;try{const i=index(m.g,p);if(portal&&(p.revision!==(m.g.revision??null)||!m.g.portals.some(x=>x.col===p.col&&x.row===p.row&&x.kind===p.kind&&x.label===p.label)))return null;return {m,i,id:m.offset+i}}catch{return null}};
 const adj=new Map(),mapById=new Map(maps.map(m=>[m.id,m]));let stale=0,gated=0;
 for(const l of links){const a=resolve(l.from,true),b=resolve(l.to,true);if(!a||!b||a.id===b.id||!sectionLinkValid(l,mapById.get(l.from.mapId),mapById.get(l.to.mapId))){stale++;continue}
 if(!Array.isArray(l.requires)||l.requires.length>20||Array.from(l.requires).some(x=>typeof x!=='string'||!x.trim()||x.length>80))throw Error('Invalid transition requirements');
 const special=l.kind?{...specialLink(l.from,l.to,l.kind,l.requires,l.note,l.encounter),...(l.trajectory?{trajectory:l.trajectory}: {}),...(l.surfaceCrossing?{surfaceCrossing:l.surfaceCrossing}:{}),...(l.sandDrop?{sandDrop:l.sandDrop}:{}),...(l.recordedWindow?{recordedWindow:l.recordedWindow}:{})}:null;
 if((special?.requires||l.requires).some(x=>!a.m.abilities.has(x.trim().toLowerCase()))||regional&&special?.kind==='Fly'&&!unlocked.flyMaps?.includes(b.m.id)||special&&(avoidEncounters&&special.encounter||avoidTrainers)){gated++;continue}
 if(!adj.has(a.id))adj.set(a.id,[]);adj.get(a.id).push({dest:b.id,special:special||{kind:l.section?'Section continuation':l.passage?.type||'Map transition',note:l.section?l.section.note:l.passage?l.passage.note:l.from.kind+' '+l.from.label+' → '+l.to.kind+' '+l.to.label,requires:l.requires.slice(),...(l.passage?{passage:l.passage}:{}),...(l.recordedWindow?{recordedWindow:l.recordedWindow}:{})}})}
 return {by,offsets,size,pass,resolve,adj,stale,gated}});
 const s=resolve(from),t=resolve(to);if(!s||!t)throw Error('Choose existing start and destination tiles');
 if(!pass(s.m,s.i)||!pass(t.m,t.i))return {status:'Start or destination not traversable',steps:[],segments:[],stale,gated};
 const frontier=session.frontier(JSON.stringify([maps.map(m=>m.id),s.id]),size,s.id),{prev,q,via}=frontier;
 function locate(id){let lo=0,hi=offsets.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(offsets[mid].offset<=id)lo=mid;else hi=mid}const m=offsets[lo];return {m,i:id-m.offset}}
 while(prev[t.id]===-2&&frontier.cursor<q.length){
 const id=q[frontier.cursor++];session.stats.expandedTiles++;
 const {m,i}=locate(id),p=point(m.g,i),type=m.g.cells[i];const visit=(entry,j,special=null)=>{const dest=entry.offset+j;if(prev[dest]===-2&&pass(entry,j)){prev[dest]=id;if(special)via.set(dest,special);q.push(dest)}};
 // Guide portals can force an immediate transition. A landing may leave its
 // tile, but walking onto a door must never permit a shortcut through it.
 for(const [dx,dy,d] of dirs){
  if(dirs.some(x=>x[2]===type)&&type!==d)continue;
  const col=p.col+dx,row=p.row+dy;
  if(col<0||row<0||col>=m.g.cols||row>=m.g.rows)continue;
  const j=row*m.g.cols+col;
  if(!session.walkEdge||session.walkEdge(m.id,i,j,id===s.id||via.has(id)))visit(m,j);
 }
 for(const edge of adj.get(id)||[]){const a=locate(edge.dest);visit(a.m,a.i,edge.special)}
 }
 if(prev[t.id]!==-2){const steps=[];for(let i=t.id;i>=0;i=prev[i]){const a=locate(i);steps.push({mapId:a.m.id,...point(a.m.g,a.i)})}steps.reverse();const crossings=[];for(let i=1;i<steps.length;i++){const edge=via.get(resolve(steps[i]).id);if(edge)crossings.push({step:i,kind:edge.kind,note:edge.note,requires:edge.requires,from:steps[i-1],to:steps[i],...(edge.trajectory?{trajectory:edge.trajectory}: {}),...(edge.surfaceCrossing?{surfaceCrossing:edge.surfaceCrossing}:{}),...(edge.sandDrop?{sandDrop:edge.sandDrop}:{}),...(edge.passage?{passage:edge.passage}:{}),...(edge.recordedWindow?{recordedWindow:edge.recordedWindow}:{})})}const segments=routeSegments(steps,crossings);return {status:'Connected',steps,segments,stale,gated,crossings,terrain:summarizeTerrain(steps,id=>by.get(id).g),validUntil:[...new Set(segments.map(s=>s.mapId))].reduce((v,id)=>earliestExpiry(v,by.get(id).expires),null)}}
 return {status:'No confirmed cross-map path',steps:[],segments:[],stale,gated};
}
function multiFindBatch(maps,links,from,targets,unlocked=[],avoidTrainers=false,avoidEncounters=false,now=Date.now(),walkEdge=null){
 if(!Array.isArray(targets)||targets.length>100||new Set(targets.map(t=>t?.id)).size!==targets.length||targets.some(t=>typeof t?.id!=='string'||!t.id||!t.point)||!Number.isFinite(now))throw Error('Choose up to 100 distinct route targets and a valid review time');
 const session=routeSession(maps,links,unlocked,avoidTrainers,avoidEncounters,now,true,walkEdge),rows=[];let best=null;
 for(const t of targets){try{const result=session.route(from,t.point),connected=result.status==='Connected';rows.push({id:t.id,status:result.status,steps:connected?result.steps.length-1:null,validUntil:connected?result.validUntil??null:null,error:null});if(connected&&(!best||result.steps.length<best.result.steps.length))best={id:t.id,result}}catch(e){rows.push({id:t.id,status:'Route review needed',steps:null,validUntil:null,error:e.message})}}
 return {rows,best,searchStats:{...session.stats},reviewedAt:now};
}

function trainerEdit(g,name,p,facing,range,mode='append'){
 validate(g);index(g,p);name=String(name||'').trim();range=Number(range);if(!name||name.length>100||!['unknown','north','east','south','west'].includes(facing)||!Number.isInteger(range)||range<0||range>20)throw Error('Invalid trainer observation');
 const trainers=(g.trainers||[]).map(t=>({...t,poses:t.poses.slice()}));let t=trainers.find(t=>t.name===name);
 if(!t){if(trainers.length>=200)throw Error('Trainer limit');t={name,poses:[],defeated:false};trainers.push(t)}
 if(mode==='replace')t.poses=[];const pose={col:p.col,row:p.row,facing,range};if(!t.poses.some(x=>x.col===p.col&&x.row===p.row&&x.facing===facing&&x.range===range)){if(t.poses.length>=100)throw Error('Observation limit');t.poses.push(pose)}
 return {...g,trainers};
}
function trainerRisk(g){
 const result=new Set();
 for(const t of g.trainers||[]){if(t.defeated)continue;for(const p of t.poses){result.add(index(g,p));let d=dirs.find(x=>x[2]===p.facing);if(!d)continue;for(let n=1;n<=p.range;n++){const col=p.col+d[0]*n,row=p.row+d[1]*n;if(col<0||row<0||col>=g.cols||row>=g.rows)break;const i=row*g.cols+col;if(g.cells[i]==='blocked')break;result.add(i)}}}
 return result;
}
// Stale marker positions are per-stop review problems, not failed navigation sessions.
function targetPositionValid(byId,p){const g=byId.get(p?.mapId)?.tileGrid;if(!g)return false;try{index(g,p);return true}catch{return false}}
function objectivePlan(maps,links,from,to,targets,unlocked=[],avoid=false,avoidEncounters=false,now=Date.now()){
 if(!Array.isArray(targets)||targets.length>12||new Set(targets.map(t=>t.id)).size!==targets.length)throw Error('Select up to 12 distinct objectives');
 if(targets.some(t=>typeof t.id!=='string'||!t.id||typeof t.label!=='string'||!t.point))throw Error('Invalid objective');
 let current=from,pending=targets.slice(),legs=[],steps=[],omitted=[],crossings=[],validUntil=null;
 const session=routeSession(maps,links,unlocked,avoid,avoidEncounters,now,true),route=session.route;
 const finish=route(from,to);
 if(finish.status!=='Connected')return {status:'No confirmed path to final destination',legs:[],steps:[],segments:[],omitted:targets.map(t=>({id:t.id,label:t.label,reason:'Final destination unreachable'})),completed:0,total:targets.length};
 // All chosen objectives have an explicit checked interaction point; no assumption that a nearby tile is valid.
 const byId=new Map(maps.map(m=>[m.id,m])),invalid=new Set(pending.filter(t=>!targetPositionValid(byId,t.point)).map(t=>t.id));
 const canFinish=new Map(pending.map(t=>[t.id,!invalid.has(t.id)&&route(t.point,to).status==='Connected']));
 function append(r,label,id=null){validUntil=earliestExpiry(validUntil,r.validUntil);const offset=Math.max(0,steps.length-1);crossings.push(...(r.crossings||[]).map(x=>({...x,step:x.step+offset})));legs.push({id,label,steps:r.steps.length-1});steps.push(...(steps.length?r.steps.slice(1):r.steps))}
 while(pending.length){let choices=[];
  for(const t of pending){if(!canFinish.get(t.id))continue;const r=route(current,t.point);if(r.status==='Connected')choices.push({t,r})}
  if(!choices.length)break;
  choices.sort((a,b)=>Number(!!b.t.required)-Number(!!a.t.required)||a.r.steps.length-b.r.steps.length||a.t.id.localeCompare(b.t.id));
  const {t,r}=choices[0];append(r,t.label,t.id);current=t.point;pending=pending.filter(x=>x.id!==t.id)
 }
 for(const t of pending)omitted.push({id:t.id,label:t.label,required:!!t.required,reason:invalid.has(t.id)?'Interaction tile missing or outside current grid; review marker':canFinish.get(t.id)?'Not reachable from current route':'Cannot reach final destination after this stop'});
 append(route(current,to),'Final destination');
 const segments=routeSegments(steps,crossings);
 return {status:omitted.some(x=>x.required)?'Required objectives unresolved':omitted.length?'Partial objective route':'Connected',legs,steps,segments,omitted,crossings,completed:targets.length-omitted.length,total:targets.length,terrain:session.terrain(steps),validUntil,searchStats:{...session.stats}};
}
function farmSweep(maps,links,from,to,targets,unlocked=[],avoid=false,avoidEncounters=false,now=Date.now(),fixedOrder=false){
 if(!Array.isArray(targets)||!targets.length||targets.length>200||new Set(targets.map(t=>t.id)).size!==targets.length||targets.some(t=>!t.id||typeof t.label!=='string'||!t.point))throw Error('Choose 1–200 distinct farming stops');
 if(corridor(maps,links,from,to).maps.reduce((n,m)=>n+m.tileGrid.cells.length,0)*targets.length>8000000)throw Error('Large navigation graph: select fewer plots or maps for this visit');
 const session=routeSession(maps,links,unlocked,avoid,avoidEncounters,now,true),route=session.route,finish=route(from,to);
 if(finish.status!=='Connected')return {status:'No confirmed path to final destination',legs:[],steps:[],segments:[],omitted:targets.map(t=>({id:t.id,label:t.label,reason:'Final destination unreachable'})),completed:0,total:targets.length,crossings:[]};
 const byId=new Map(maps.map(m=>[m.id,m])),invalid=new Set(targets.filter(t=>!targetPositionValid(byId,t.point)).map(t=>t.id));
 const canFinish=new Map(targets.map(t=>[t.id,!invalid.has(t.id)&&route(t.point,to).status==='Connected']));
 function sweep(order){
  let current=from,steps=[],legs=[],omitted=[],crossings=[],validUntil=null;
  function append(r,label,id=null){validUntil=earliestExpiry(validUntil,r.validUntil);const offset=Math.max(0,steps.length-1);crossings.push(...(r.crossings||[]).map(x=>({...x,step:x.step+offset})));legs.push({id,label,steps:r.steps.length-1});steps.push(...(steps.length?r.steps.slice(1):r.steps))}
  for(const t of order){if(!canFinish.get(t.id)){omitted.push({id:t.id,label:t.label,reason:invalid.has(t.id)?'Interaction tile missing or outside current grid; review marker':'Cannot reach final destination after this stop'});continue}const r=route(current,t.point);if(r.status!=='Connected'){omitted.push({id:t.id,label:t.label,reason:'Unreachable in this sweep order'});continue}append(r,t.label,t.id);current=t.point}
  append(route(current,to),'Final destination');const segments=routeSegments(steps,crossings);
  return {status:omitted.length?'Partial farm route':'Connected',steps,legs,omitted,crossings,segments,completed:targets.length-omitted.length,total:targets.length,validUntil};
 }
 const a=sweep(targets);if(fixedOrder===true)return {...a,terrain:session.terrain(a.steps),strategy:'Reviewed fixed plot order',searchStats:{...session.stats}};const b=sweep(targets.slice().reverse()),best=b.completed>a.completed||b.completed===a.completed&&b.steps.length<a.steps.length?b:a;
 return {...best,terrain:session.terrain(best.steps),strategy:'Ordered bed sweep (forward/reverse comparison)',searchStats:{...session.stats}};
}
function rectangle(g,input){
 validate(g);const {left,top,right,bottom,mode}=input;index(g,{col:left,row:top});index(g,{col:right,row:bottom});
 if(left>right||top>bottom||!types.includes(mode)||input.confirmed!==true)throw Error('Confirm an ordered rectangle and terrain type');
 const cells=g.cells.slice(),changed=new Set();for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){const i=index(g,{col,row});if(input.overwrite!==true&&cells[i]!=='unknown')continue;if(cells[i]!==mode){cells[i]=mode;changed.add(i)}}
 const next={...g,cells};if(g.obstacles)next.obstacles=g.obstacles.filter(o=>!changed.has(index(g,o)));return {grid:validate(next),changed:changed.size};
}
function makePattern(g,input){validate(g);const {left,top,right,bottom}=input;index(g,{col:left,row:top});index(g,{col:right,row:bottom});const name=String(input.name||'').trim(),cols=right-left+1,rows=bottom-top+1;if(!name||name.length>80||cols<1||rows<1||cols*rows>400||input.confirmed!==true)throw Error('Confirm a named reviewed terrain pattern of up to 400 tiles');const cells=[];for(let r=top;r<=bottom;r++)for(let c=left;c<=right;c++)cells.push(g.cells[r*g.cols+c]);return {name,cols,rows,cells}}
function stampPattern(g,pattern,input){validate(g);const {col,row}=input;if(input.confirmed!==true||!pattern||!Number.isInteger(pattern.cols)||!Number.isInteger(pattern.rows)||pattern.cols<1||pattern.rows<1||pattern.cols*pattern.rows>400||!Array.isArray(pattern.cells)||pattern.cells.length!==pattern.cols*pattern.rows||Array.from(pattern.cells).some(x=>!types.includes(x)))throw Error('Confirm a valid reviewed terrain pattern');index(g,{col,row});index(g,{col:col+pattern.cols-1,row:row+pattern.rows-1});const cells=g.cells.slice(),changed=new Set();for(let r=0;r<pattern.rows;r++)for(let c=0;c<pattern.cols;c++){const v=pattern.cells[r*pattern.cols+c],i=(row+r)*g.cols+col+c;if(v==='unknown'||input.overwrite!==true&&cells[i]!=='unknown'||cells[i]===v)continue;cells[i]=v;changed.add(i)}const next={...g,cells};if(g.obstacles)next.obstacles=g.obstacles.filter(o=>!changed.has(index(g,o)));return {grid:validate(next),changed:changed.size}}

function applyReviewedTerrain(g,scan,selected,confirmed){
 validate(g);
 if(confirmed!==true||!Array.isArray(scan?.candidates)||scan.candidates.length>400||!Array.isArray(selected)||!selected.length||selected.length>400||new Set(selected).size!==selected.length)throw Error('Confirm distinct individually reviewed terrain candidates');
 const changes=new Map();
 for(const id of selected){
  if(!Number.isInteger(id)||!scan.candidates[id])throw Error('Unknown terrain candidate');
  const p=scan.candidates[id],i=index(g,p);
  if(changes.has(i)||g.cells[i]!=='unknown'||p.label==='unknown'||!types.includes(p.label))throw Error('Terrain changed or candidate invalid; rescan');
  changes.set(i,p.label);
 }
 const cells=g.cells.slice();for(const [i,label] of changes)cells[i]=label;
 const next={...g,cells};if(g.obstacles)next.obstacles=g.obstacles.filter(o=>!changes.has(index(g,o)));
 return validate(next);
}

return {sourceGridEligible,landmarkPortalCurrent,physicalFloor,sameFloor,recordedWindowShape,applyReviewedTerrain,reviewedSandDrop,sandDropValid,reviewedSurfaceCrossing,surfaceCrossingValid,reviewedTrajectory,trajectoryValid,passageTypes,passageValid,reviewedPassage,sectionLinkValid,corridor,earliestExpiry,directions,routeSegments,makePattern,stampPattern,rectangle,farmSweep,types,create,validate,cellAt,edit,find,center,portalRef,multiFind,multiFindBatch,trainerEdit,trainerRisk,objectivePlan,terrain,fieldAbilities,canTraverse,routeTerrain,specialLink,specialRules,accessRule,regionalAccess,removable,obstacleEdit,obstacleState};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5TilePath;
