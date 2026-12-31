/* Bounded, directed alternative routes; never assumes unknown terrain is traversable. */
(function(root){
'use strict';
const norm=s=>String(s).trim().toLowerCase();
function access(region,requirement,ctx){
 const r=String(requirement),lower=norm(r),checks=ctx.checks||{},strict=ctx.strict===true,manual=ctx.unlocked||[];
 const gate=/^(badge|story):(gym[0-7]|story[0-9]{1,2})$/i.exec(r);
 if(gate&&((norm(gate[1])==='badge'&&gate[2].startsWith('gym'))||(norm(gate[1])==='story'&&gate[2].startsWith('story')))){
  const key=gate[2].toLowerCase(),available=checks[region+':'+key]===true;
  return {region,requirement:r,available,reason:available?'Progress recorded':'Required milestone not recorded: '+key,kind:'progress',guidance:null};
 }
 const reference=(ctx.references||[]).find(x=>x.region===region&&norm(x.ability)===lower);
 const rule=(ctx.status||[]).find(x=>x.region===region&&norm(x.ability)===lower);
 const field=(ctx.fieldAbilities||[]).some(x=>norm(x)===lower)||!!reference;
 let available=false,reason;
 if(strict&&field){available=rule?.available===true;reason=available?'Confirmed regional field access':rule?.missing?.join('; ')||'Regional field-use rule not recorded'}
 else if(/^zone:/i.test(r)){available=(ctx.zones||[]).includes(JSON.stringify([region,r]));reason=available?'Zone access confirmed':'Zone access not confirmed'}
 else{available=manual.some(x=>norm(x)===lower);reason=available?'Manually marked available':'Access not recorded'}
 const guidance=reference?{location:reference.location||'Unknown',badge:reference.badgeName||'',status:reference.status,note:reference.note||''}:null;
 return {region,requirement:r,available,reason,kind:field?'field':'access',guidance};
}
function edgeRequirements(edge,region,ctx){
 const requirements=edge.requires.map(r=>access(region,r,ctx));
 const overlay=typeof module==='object'&&module.exports?require('./v5-progression-gates.js'):globalThis.V5ProgressionGates;
 if(edge.requirementsUnknown===true)requirements.push({region,requirement:'Connection requirements not reviewed',available:false,reason:'Review the specific access gate and crossing; no geometry or access assumed.',kind:'unreviewed',guidance:null});
 if(edge.storyGate&&overlay)requirements.push(...overlay.requirements(edge,ctx));
 return requirements;
}
function enumerate({from,to,adj,edgeKey,edgeAccess,startAccess=[],maxSearch=100,maxPaths=8}){
 if(!Number.isInteger(maxSearch)||maxSearch<2||maxSearch>200||!Number.isInteger(maxPaths)||maxPaths<1||maxPaths>12)throw Error('Invalid route search limits');
 const options=new Map(),attempts=new Set(),queue=[];let searches=0;
 function bfs(relaxed,banned){
  if(!relaxed&&startAccess.some(x=>!x.available))return null;
  const prev=new Map([[from,null]]),q=[from];
  for(let i=0;i<q.length;i++){
   const at=q[i];if(at===to){const steps=[];let x=at;while(prev.get(x)){const e=prev.get(x);steps.unshift(e);x=e.from}return steps}
   for(const e of adj(at)){if(banned===edgeKey(e)||prev.has(e.to)||!relaxed&&edgeAccess(e).some(x=>!x.available))continue;prev.set(e.to,e);q.push(e.to)}
  }
  return null;
 }
 function run(relaxed,banned=null){
  const attempt=JSON.stringify([relaxed,banned]);if(attempts.has(attempt)||searches>=maxSearch)return;
  attempts.add(attempt);searches++;const steps=bfs(relaxed,banned);if(steps===null)return;
  const id=JSON.stringify(steps.map(edgeKey));if(options.has(id))return;
  const req=new Map();for(const a of startAccess.concat(steps.flatMap(edgeAccess)))req.set(JSON.stringify([a.region,norm(a.requirement)]),a);
  const requirements=[...req.values()],missing=requirements.filter(x=>!x.available);
  const row={id,steps,requirements,missing,available:missing.length===0};
  options.set(id,row);queue.push(row);
 }
 run(false);run(true);
 // Seek a different corridor by removing one edge of a previously found route. Never mutate the source graph.
 for(let i=0;i<queue.length&&searches<maxSearch;i++){
  const steps=queue[i].steps;if(!steps.length)continue;
  const indices=[...new Set([0,steps.length-1,...Array.from({length:Math.min(12,steps.length)},(_,j)=>Math.floor(j*(steps.length-1)/Math.max(1,Math.min(12,steps.length)-1)))])];
  for(const j of indices){run(false,edgeKey(steps[j]));run(true,edgeKey(steps[j]));if(searches>=maxSearch)break}
  if(options.size>=maxPaths*4)break;
 }
 const all=[...options.values()].sort((a,b)=>a.steps.length-b.steps.length||a.missing.length-b.missing.length||a.id.localeCompare(b.id));
 const available=all.filter(x=>x.available).slice(0,maxPaths),locked=all.filter(x=>!x.available).slice(0,maxPaths);
 return {available,locked,searches,bounded:true,status:available.length?'Available under recorded access':locked.length?'All discovered routes require additional access':'No recorded route found — coverage may be incomplete'};
}
// Search-local access records may be reused internally, but callers still receive
// independent requirement summaries for each route, with missing pointing into that summary.
function detachRequirements(result){
 for(const row of result.available.concat(result.locked)){
  row.requirements=row.requirements.map(r=>({...r,guidance:r.guidance?{...r.guidance}:r.guidance}));
  row.missing=row.requirements.filter(r=>!r.available);
 }
 return result;
}
function areas(g,from,to,ctx,includeManual=true){
 const nodes=new Map(g.nodes.map(n=>[n.id,n]));if(!nodes.has(from)||!nodes.has(to))throw Error('Choose known areas');
 const adj=new Map(),cache=new Map();for(const [i,e] of g.edges.entries()){if(!includeManual&&e.authority==='manual')continue;const x={...e,edgeId:String(i)};if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(x)}
 // Each edge has a stable identity and the access context is fixed for this search.
 const edgeAccess=e=>{if(!cache.has(e))cache.set(e,edgeRequirements(e,nodes.get(e.from).region,ctx));return cache.get(e)};
 return detachRequirements(enumerate({from,to,adj:n=>adj.get(n)||[],edgeKey:e=>e.edgeId,edgeAccess,maxSearch:100,maxPaths:6}));
}
// Cover each recorded arrival and departure edge independently. A shortest
// global search can omit an entire corridor. Never invent a reverse edge.
function directionalAreas(g,from,to,ctx,includeManual=true){
 const nodes=new Map(g.nodes.map(n=>[n.id,n]));
 if(!nodes.has(to)||from&&!nodes.has(from))throw Error('Choose known areas');
 const edges=g.edges.filter(e=>includeManual||e.authority!=='manual'),out=new Map(),incoming=new Map(),cache=new Map();
 for(const e of edges){if(!out.has(e.from))out.set(e.from,[]);out.get(e.from).push(e);if(!incoming.has(e.to))incoming.set(e.to,[]);incoming.get(e.to).push(e);}
 function req(e){if(!cache.has(e)){cache.set(e,edgeRequirements(e,nodes.get(e.from).region,ctx));}return cache.get(e);}
 function allowed(e,mode){return mode===2||mode===1&&!e.requirementsUnknown||mode===0&&req(e).every(r=>r.available);}
 // Expand each frontier only as far as requested, then resume it for the
 // next corridor. Arrival prefixes retain the original forward BFS choices.
 const forward=new Map(),backward=new Map();
 function forwardPath(start,end,mode,avoid,trees){
  if(start===avoid||end===avoid)return null;
  if(!trees.has(mode))trees.set(mode,{queue:[start],cursor:0,prev:new Map([[start,null]])});
  const tree=trees.get(mode),{queue,prev}=tree;
  while(!prev.has(end)&&tree.cursor<queue.length){
   const at=queue[tree.cursor++];
   for(const e of out.get(at)||[]){const next=e.to;if(next===avoid||prev.has(next)||!allowed(e,mode))continue;prev.set(next,e);queue.push(next);}
  }
  if(!prev.has(end))return null;
  const steps=[];for(let at=end;prev.get(at);){const e=prev.get(at);steps.push(e);at=e.from;}
  return steps.reverse();
 }
 const prefix=(end,mode)=>forwardPath(from,end,mode,to,forward);
 // A single unique departure only needs its own forward search. Otherwise
 // a shared reverse frontier pays off when corridors overlap.
 const oneDeparture=new Set((out.get(from)||[]).map(e=>e.to)).size<=1;
 const singleDeparture=new Map();
 function suffix(start,mode){
  if(start===from)return null;
  if(oneDeparture)return forwardPath(start,to,mode,from,singleDeparture);
  if(!backward.has(mode))backward.set(mode,{queue:[to],cursor:0,distance:new Map([[to,0]])});
  const tree=backward.get(mode),{queue,distance}=tree;
  while(!distance.has(start)&&tree.cursor<queue.length){
   const at=queue[tree.cursor++],next=distance.get(at)+1;
   for(const e of incoming.get(at)||[]){const previous=e.from;if(previous===from||distance.has(previous)||!allowed(e,mode))continue;distance.set(previous,next);queue.push(previous);}
  }
  if(!distance.has(start))return null;
  const steps=[];
  // All shorter-distance nodes have been discovered. Select the first
  // eligible outgoing edge that reduces distance, preserving forward BFS
  // tie order rather than using reverse traversal's incidental ordering.
  for(let at=start;at!==to;){
   const e=(out.get(at)||[]).find(e=>distance.get(e.to)===distance.get(at)-1&&allowed(e,mode));
   steps.push(e);at=e.to;
  }
  return steps;
 }
 function describe(steps){if(steps===null)return null;const requirements=[...new Map(steps.flatMap(req).map(x=>[JSON.stringify([x.region,norm(x.requirement)]),x])).values()],missing=requirements.filter(x=>!x.available);return {steps,requirements,missing,available:missing.length===0};}
 function corridor(edge,kind){
  if(!from)return {edge,status:'choose-start',available:null,conditional:null,requirements:req(edge)};
  function build(mode){
   if(!allowed(edge,mode))return null;
   if(kind==='arrival'){const steps=prefix(edge.from,mode);return steps===null?null:steps.concat(edge);}
   const steps=suffix(edge.to,mode);return steps===null?null:[edge,...steps];
  }
  const available=describe(build(0)),known=describe(build(1)),unreviewed=describe(build(2));
  // A conditional alternative may be shorter even where a reviewed detour exists.
  const conditional=[known,unreviewed].filter(x=>x&&!x.available).sort((a,b)=>a.steps.length-b.steps.length||a.missing.length-b.missing.length)[0]||null;
  return {edge,status:available?'available':conditional?'conditional':'no-path',available,conditional,requirements:req(edge)};
 }
 if(from===to)return {arrivals:[],departures:[],best:null,status:'already-there'};
 const arrivals=(incoming.get(to)||[]).map(e=>corridor(e,'arrival')),departures=from?(out.get(from)||[]).map(e=>corridor(e,'departure')):[];
 const best=arrivals.filter(x=>x.available).sort((a,b)=>a.available.steps.length-b.available.steps.length)[0]?.available||null;
 return {arrivals,departures,best,status:!from?'choose-start':best?'available':arrivals.some(x=>x.conditional)?'conditional':'no-path'};
}
// Compare a direct ground route and explicitly recorded Fly landing areas.
 // Reverse BFS once per review level, not a separate full graph search per city.
 function flyOptions(g,from,to,ctx,landings=[],departureConfirmed=false,includeManual=true){
  const nodes=new Map(g.nodes.map(n=>[n.id,n])),start=nodes.get(from),goal=nodes.get(to);
  if(!start||!goal)throw Error('Choose known start and destination');
  if(start.region!==goal.region)return {status:'regional-travel-required',ground:null,landings:[],best:null};
  const region=start.region,reverse=new Map(),cache=new Map(),strict={...ctx,strict:true};
  const isFly=e=>e.requires.some(r=>norm(r)==='fly')||/\bfly\b/i.test(e.direction||'');
  for(const e of g.edges){if(!includeManual&&e.authority==='manual'||nodes.get(e.from)?.region!==region||nodes.get(e.to)?.region!==region||isFly(e))continue;
   const req=edgeRequirements(e,region,strict);
   cache.set(e,req);if(!reverse.has(e.to))reverse.set(e.to,[]);reverse.get(e.to).push(e);
  }
  function search(mode){const q=[to],next=new Map([[to,null]]);for(let i=0;i<q.length;i++)for(const e of reverse.get(q[i])||[]){if(next.has(e.from)||mode===0&&cache.get(e).some(r=>!r.available)||mode===1&&e.requirementsUnknown===true)continue;next.set(e.from,e);q.push(e.from);}return next;}
  const trees=[search(0),search(1),search(2)];
  function path(id,tree){if(!tree.has(id))return null;const steps=[];while(tree.get(id)){const e=tree.get(id);steps.push(e);id=e.to;}const requirements=[...new Map(steps.flatMap(e=>cache.get(e)).map(x=>[JSON.stringify([x.region,norm(x.requirement)]),x])).values()];return {steps,requirements,missing:requirements.filter(x=>!x.available)};}
  function onward(id){const available=path(id,trees[0]),conditional=[path(id,trees[1]),path(id,trees[2])].filter(x=>x&&x.missing.length).sort((a,b)=>a.steps.length-b.steps.length||a.missing.length-b.missing.length)[0]||null;return {available,conditional,status:available?'available':conditional?'conditional':'no-path'};}
  const ground=onward(from),permission=access(region,'Fly',{...strict,fieldAbilities:[...(strict.fieldAbilities||[]),'Fly']});
  const seen=new Set(),rows=[];
  for(const l of landings){if(!l||!nodes.has(l.nodeId)||nodes.get(l.nodeId).region!==region||l.nodeId===from||seen.has(l.nodeId))continue;seen.add(l.nodeId);
   const route=onward(l.nodeId),missing=[];if(!permission.available)missing.push(permission);if(l.unlocked!==true)missing.push({region,requirement:'Fly destination: '+nodes.get(l.nodeId).area,available:false,reason:'Destination not explicitly unlocked'});
   if(departureConfirmed!==true)missing.push({region,requirement:'Fly departure',available:false,reason:'Confirm current position permits Fly and actual field-use setup'});
   rows.push({...route,nodeId:l.nodeId,flightMissing:missing,status:route.available&&!missing.length?'available':route.available||route.conditional?'conditional':'no-path'});
  }
  rows.sort((a,b)=>Number(b.status==='available')-Number(a.status==='available')||((a.available||a.conditional)?.steps.length??Infinity)-((b.available||b.conditional)?.steps.length??Infinity)||a.nodeId.localeCompare(b.nodeId));
  const options=[...(ground.available?[{mode:'ground',connections:ground.available.steps.length}]:[]),...rows.filter(x=>x.status==='available').map(x=>({mode:'fly',nodeId:x.nodeId,connections:1+x.available.steps.length}))].sort((a,b)=>a.connections-b.connections||(a.mode==='ground'?-1:1));
  return {status:options.length?'available':ground.conditional||rows.some(x=>x.status==='conditional')?'conditional':'no-path',ground,landings:rows,best:options[0]||null};
 }
function tiles(map,T,ctx,settings={},now=Date.now()){
 const g=T.validate(map.tileGrid);if(!g.start||!g.end)return {available:[],locked:[],status:'Choose start and destination',bounded:true,searches:0};
 const cells=T.obstacleState(g,now).cells,risk=settings.avoidTrainers?T.trainerRisk(g):new Set(),all=new Set(T.fieldAbilities.map(norm));
 // The obstacle snapshot, trainer risk and encounter preference cannot change within one synchronous plan.
 const passByType=new Map(),requirementsByType=new Map(),neighbors=new Map();
 const pass=i=>{
  if(risk.has(i))return false;
  const type=cells[i];
  if(!passByType.has(type))passByType.set(type,T.canTraverse(type,all,settings.avoidEncounters===true));
  return passByType.get(type);
 };
 const id=p=>p.row*g.cols+p.col,start=id(g.start),end=id(g.end),point=i=>({col:i%g.cols,row:Math.floor(i/g.cols)});
 if(!pass(start)||!pass(end))return {available:[],locked:[],status:'Start or destination lacks reviewed traversable terrain',bounded:true,searches:0};
 const required=i=>{
  const type=cells[i];
  if(!requirementsByType.has(type))requirementsByType.set(type,(T.terrain[type]?.requires||[]).map(r=>access(map.region,r,ctx)));
  return requirementsByType.get(type);
 };
 const dirs=[[0,-1,'north'],[1,0,'east'],[0,1,'south'],[-1,0,'west']],directional=new Set(dirs.map(x=>x[2]));
 const adj=i=>{
  if(neighbors.has(i))return neighbors.get(i);
  const p=point(i),out=[],type=cells[i];
  for(const [dx,dy,d] of dirs){if(directional.has(type)&&type!==d)continue;const c=p.col+dx,r=p.row+dy;if(c<0||r<0||c>=g.cols||r>=g.rows)continue;const to=r*g.cols+c;if(pass(to))out.push({from:i,to})}
  neighbors.set(i,out);return out;
 };
 const result=detachRequirements(enumerate({from:start,to:end,adj,edgeKey:e=>e.from+':'+e.to,edgeAccess:e=>required(e.to),startAccess:required(start),maxSearch:32,maxPaths:4}));
 for(const r of result.available.concat(result.locked)){r.steps=r.steps.map(e=>({...e}));r.points=[point(start),...r.steps.map(e=>point(e.to))]}
 return result;
}
// Reuse the production cross-map solver, including its portal validation,
// terrain, special crossing, trainer and encounter rules. Relax access only.
function crossMaps(maps,links,from,to,T,ctx,settings={},now=Date.now()){
 const by=new Map(maps.map(m=>[m.id,m])),regions=[...new Set(maps.map(m=>m.region))],actual=Object.create(null),relaxed=Object.create(null),all=new Set(T.fieldAbilities);
 for(const l of links)for(const r of (l.requires||[]).concat(T.specialRules[l.kind]||[]))all.add(r);
 // The access context, maps and observation timestamp are fixed for this
 // operation. Cache exact raw requirements, not their normalized display key.
 const accessByRegion=new Map(),cells=new Map(),terrainRequirements=new Map();
 function reviewedAccess(region,r){
  if(!accessByRegion.has(region))accessByRegion.set(region,new Map());
  const cache=accessByRegion.get(region);
  if(!cache.has(r))cache.set(r,access(region,r,ctx));
  return cache.get(r);
 }
 function requirementsAt(type){
  if(!terrainRequirements.has(type))terrainRequirements.set(type,T.terrain[type]?.requires||[]);
  return terrainRequirements.get(type);
 }
 for(const region of regions){relaxed[region]=[...all];actual[region]=[...all].filter(r=>reviewedAccess(region,r).available)}
 const fly=ctx.strict?ctx.flyMaps||[]:maps.map(m=>m.id),current={byRegion:actual,flyMaps:fly},future={byRegion:relaxed,flyMaps:maps.map(m=>m.id)};
 const pair=(a,b)=>JSON.stringify([a.mapId,a.col,a.row,b.mapId,b.col,b.row]),options=new Map(),attempts=new Set(),queue=[];
 const indexedLinks=links.map(link=>({link,key:pair(link.from,link.to)}));
 const add=(reqs,region,r)=>reqs.set(JSON.stringify([region,norm(r)]),reviewedAccess(region,r));
 function run(prospective,ban=null){
  const attempt=JSON.stringify([prospective,ban]);if(attempts.has(attempt)||attempts.size>=16)return;
  attempts.add(attempt);
  const result=T.multiFind(maps,indexedLinks.filter(l=>l.key!==ban).map(l=>l.link),from,to,prospective?future:current,settings.avoidTrainers===true,settings.avoidEncounters===true,now);
  if(result.status!=='Connected')return;
  const id=JSON.stringify([result.steps,result.crossings.map(x=>[x.step,x.kind])]);if(options.has(id))return;
  const reqs=new Map();
  for(const p of result.steps){const m=by.get(p.mapId);if(!cells.has(m.id))cells.set(m.id,T.obstacleState(m.tileGrid,now).cells);const type=cells.get(m.id)[p.row*m.tileGrid.cols+p.col];for(const r of requirementsAt(type))add(reqs,m.region,r)}
  for(const c of result.crossings){const region=by.get(c.from.mapId).region;for(const r of c.requires)add(reqs,region,r);
   if(c.kind==='Fly'&&ctx.strict&&!fly.includes(c.to.mapId)){const target=by.get(c.to.mapId);reqs.set(JSON.stringify(['fly',target.id]),{region:target.region,requirement:'Fly destination: '+target.title,available:false,reason:'Destination not marked unlocked',guidance:null})}}
  const requirements=[...reqs.values()],missing=requirements.filter(x=>!x.available),row={...result,id,requirements,missing,available:missing.length===0};
  options.set(id,row);queue.push(row);
 }
 run(false);run(true);
 for(let i=0;i<queue.length&&attempts.size<16;i++)for(const c of queue[i].crossings){run(false,pair(c.from,c.to));run(true,pair(c.from,c.to));if(attempts.size>=16)break}
 const allRows=[...options.values()].sort((a,b)=>a.steps.length-b.steps.length||a.missing.length-b.missing.length),available=allRows.filter(x=>x.available).slice(0,4),locked=allRows.filter(x=>!x.available).slice(0,4);
 return detachRequirements({available,locked,searches:attempts.size,bounded:true,status:available.length?'Available under recorded access':locked.length?'All discovered routes require additional access':'No confirmed route found — coverage may be incomplete'});
}
const api={access,edgeRequirements,enumerate,areas,directionalAreas,flyOptions,tiles,crossMaps};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5RouteAlternatives=api;
})(globalThis);
