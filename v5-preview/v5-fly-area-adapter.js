/* Adapter from canonical route-library records to conservative Fly approaches. No inferred reverse edges or floor geometry. */
(function(root){
'use strict';
function buildFlyAreaPlanner({routes,graphApi,alternativesApi,flyApi,context={}}){
 if(!Array.isArray(routes)||routes.length>2500||!graphApi?.key||!alternativesApi?.enumerate||!alternativesApi?.access||!flyApi?.planFlyApproaches)throw Error('Invalid area planner dependencies');
 const key=graphApi.key,nodes=new Map(),out=new Map(),through=new Map();
 // Consume the integrated canonical graph's advisory progression overlay rather than bypassing it.
 const advisory=new Map();
 if(typeof graphApi.graph==='function'&&routes.every(r=>typeof r.id==='string')){
  for(const e of graphApi.graph(routes,[]).edges)if(e.storyGate||e.requirementsUnknown===true)advisory.set(JSON.stringify([e.from,e.to,e.direction]),e);
 }
 function node(region,area){const id=key(region,area);if(!nodes.has(id))nodes.set(id,{id,region,area});return id}
 for(const r of routes){
  const id=node(r.region,r.name);
  if(through.has(id))throw Error('Duplicate regional route identity');
  through.set(id,Array.isArray(r.throughReview)?r.throughReview:[]);
  for(const c of r.connections||[]){
   if(c.referenceOnly===true)continue;
   const to=node(r.region,c.name);
   if(to===id)continue;
   const known=Array.isArray(c.requires)&&c.requirementsUnknown!==true&&typeof (r.source?.revision||r.source?.url)==='string'&&!!(r.source.revision||r.source.url).trim();
   const gate=advisory.get(JSON.stringify([id,to,c.direction||'Connection']));
   const edge={from:id,to,storyGate:gate?.storyGate,requires:Array.isArray(c.requires)?c.requires.slice():[],requirementsUnknown:!known||!!gate,authority:'reviewed',direction:c.direction||'Connection',source:c.source||r.source?.revision||r.source?.url||'',edgeId:String(out.get(id)?.length||0)};
   if(!out.has(id))out.set(id,[]);
   out.get(id).push(edge);
  }
 }
 const ctx={...context,strict:true,fieldAbilities:[...new Set(['Cut','Fly','Surf','Strength','Flash','Rock Smash','Waterfall','Dive','Defog','Whirlpool','Rock Climb',...(context.fieldAbilities||[])])]};
 function traversal(from,to=null){
  if(!nodes.has(from)||to!==null&&!nodes.has(to))throw Error('Choose exact regional area IDs');
  const region=nodes.get(from).region;
  const encode=(prev,cur)=>JSON.stringify([prev,cur]),terminal='destination',start=encode(null,from);
  // Memoize only inside this traversal, never across requests or progress changes.
  const adjacencyCache=new Map(),accessCache=new WeakMap();
  function expand(state){
   if(state===terminal)return [];
   const [prev,cur]=JSON.parse(state);
   if(cur===to)return [{from:state,to:terminal,terminal:true}];
   return (out.get(cur)||[]).filter(e=>e.to!==prev).map(e=>{
    let requirements=e.requires.slice(),unreviewed=e.requirementsUnknown,notes=[];
    const rules=through.get(cur)||[];
    if(rules.length){
     const matching=prev===null?[]:rules.filter(r=>typeof r.from==='string'&&typeof r.to==='string'&&key(region,r.from)===prev&&key(region,r.to)===e.to);
     if(matching.length===1&&matching[0].requirementMode==='mandatory'&&Array.isArray(matching[0].requires)&&matching[0].requires.length){
      requirements.push(...matching[0].requires);notes.push(matching[0].note||'Reviewed mandatory crossing');
     }else{
      unreviewed=true;notes.push(prev===null?'Starting side within this divided area is not confirmed.':'Through-passage requirements for this approach are not reviewed.');
     }
    }
    if(e.storyGate)notes.push(e.storyGate.guidance||'Story gate requires separate review.');
    const actual={...e,requires:[...new Set(requirements)],requirementsUnknown:unreviewed,throughNotes:notes};
    return {from:state,to:encode(cur,e.to),actual};
   });
  }
  function adjacent(state){
   if(adjacencyCache.has(state))return adjacencyCache.get(state);
   const edges=expand(state);
   if(adjacencyCache.size<4000)adjacencyCache.set(state,edges);
   return edges;
  }
  function access(e){
   if(e.terminal)return [];
   if(accessCache.has(e))return accessCache.get(e);
   const requirements=alternativesApi.edgeRequirements(e.actual,region,ctx).map(r=>r.kind==='unreviewed'&&e.actual.throughNotes.length?{...r,reason:e.actual.throughNotes.join(' ')}:r);
   accessCache.set(e,requirements);return requirements;
  }
  return {start,terminal,adjacent,access};
 }
 function routeOptions(from,to){
  if(!nodes.has(from)||!nodes.has(to))throw Error('Choose exact regional area IDs');
  if(nodes.get(from).region!==nodes.get(to).region)return {available:[],locked:[]};
  const {start,terminal,adjacent,access}=traversal(from,to);
  const result=alternativesApi.enumerate({from:start,to:terminal,adj:adjacent,edgeKey:e=>JSON.stringify([e.from,e.to,e.actual?.edgeId??null]),edgeAccess:access,maxSearch:60,maxPaths:6});
  function convert(rows){
   return rows.map(row=>{
    const steps=row.steps.filter(e=>!e.terminal).map(e=>e.actual),ids=[from,...steps.map(e=>e.to)];
    if(new Set(ids).size!==ids.length)return null;
    return {...row,steps};
   }).filter(Boolean);
  }
  return {available:convert(result.available),locked:convert(result.locked)};
 }
 function plan({from,to,departureAccess,landings=[]}){
  const origin=nodes.get(from),destination=nodes.get(to);
  if(!origin||!destination||!Array.isArray(landings)||landings.length>200)throw Error('Choose exact regional area IDs and explicit Fly destinations');
  const fly=alternativesApi.access(origin.region,'Fly',{...ctx,fieldAbilities:[...(ctx.fieldAbilities||[]),'Fly']});
  const flyAccess=fly.available===true?true:(ctx.status||[]).some(x=>x.region===origin.region&&String(x.ability).toLowerCase()==='fly')?false:undefined;
  const flyDestinations=landings.map(l=>{const n=nodes.get(l.areaId);if(!n)throw Error('Unknown Fly landing area');return {...n,unlocked:l.unlocked===true?true:l.unlocked===false?false:undefined}});
  return flyApi.planFlyApproaches({origin,destination,flyAccess,departureAccess,flyDestinations,routeOptions,isReviewedStep:e=>e.requirementsUnknown!==true});
 }
 // Shared strict traversal; one bounded search per origin instead of one solve per target.
 function walkingTree(from){
  const {start,adjacent,access}=traversal(from),queue=[{state:start,steps:[],visited:new Set([from])}],states=new Set([start]),found=new Map([[from,[]]]);
  let truncated=false;
  for(let i=0;i<queue.length;i++){
   const q=queue[i];
   for(const e of adjacent(q.state)){
    const x=e.actual;if(!x||x.requires.some(r=>String(r).trim().toLowerCase()==='fly')||/\bfly\b/i.test(x.direction)||x.requirementsUnknown||q.visited.has(x.to)||states.has(e.to)||access(e).some(r=>!r.available))continue;
    if(queue.length>=4000){truncated=true;continue;}
    const steps=[...q.steps,x];states.add(e.to);queue.push({state:e.to,steps,visited:new Set([...q.visited,x.to])});
    if(!found.has(x.to))found.set(x.to,steps);
   }
  }
  return {found,truncated};
 }
 function itinerary({from,stops,departureAccess,landings=[],maxStops=15}){
  const origin=nodes.get(from);
  if(!origin||!Array.isArray(stops)||stops.length>2500||!Array.isArray(landings)||landings.length>200||!Number.isInteger(maxStops)||maxStops<1||maxStops>25)throw Error('Choose a known origin and bounded itinerary');
  const remaining=new Map();
  for(const s of stops){if(!s||typeof s.id!=='string'||remaining.has(s.id)||!nodes.has(s.id)||nodes.get(s.id).region!==origin.region||!Number.isInteger(s.count)||s.count<0)throw Error('Choose unique exact regional stops');remaining.set(s.id,s);}
  const legs=[];let at=from,truncated=false;
  const fly=alternativesApi.access(origin.region,'Fly',ctx).available===true,firstLandings=[];
  if(fly&&departureAccess===true){
   const seen=new Set([from]);
   for(const l of landings){if(!l||l.unlocked!==true||!nodes.has(l.areaId)||nodes.get(l.areaId).region!==origin.region||seen.has(l.areaId))continue;seen.add(l.areaId);if(firstLandings.length>=12){truncated=true;break;}firstLandings.push(l.areaId);}
  }
  const cache=new Map(),tree=id=>{if(!cache.has(id))cache.set(id,walkingTree(id));const t=cache.get(id);truncated=truncated||t.truncated;return t.found;};
  while(remaining.size&&legs.length<maxStops){
   const sources=[{id:at,method:'walk'},...(!legs.length?firstLandings.map(id=>({id,method:'fly'})):[])],choices=[];
   for(const s of sources){const paths=tree(s.id);for(const t of remaining.values())if(paths.has(t.id)){
    const steps=paths.get(t.id);choices.push({from:at,to:t.id,start:s.id,method:s.method,steps,walkingTransitions:steps.length,cost:steps.length+Number(s.method==='fly'),count:t.count});
   }}
   choices.sort((a,b)=>a.cost-b.cost||b.count-a.count||Number(a.method==='fly')-Number(b.method==='fly')||a.to.localeCompare(b.to)||a.start.localeCompare(b.start));
   if(!choices.length)break;
   const best=choices[0];legs.push(best);remaining.delete(best.to);at=best.to;
  }
  return {legs,unplaced:[...remaining.values()].map(s=>({...s,status:legs.length>=maxStops?'limit':'no-confirmed-route'})),bounded:true,truncated,walkingTransitions:legs.reduce((n,l)=>n+l.walkingTransitions,0),flights:legs.filter(l=>l.method==='fly').length,finalArea:at};
 }
 return {nodes:[...nodes.values()],plan,routeOptions,itinerary};
}
// Share identical walking legs only within one conditional simulation/comparison.
// Callers create a fresh wrapper for each render and progression snapshot.
function memoizeWalkingPlanner(engine){
 if(!engine||typeof engine.plan!=='function'||!Array.isArray(engine.nodes))throw Error('Invalid walking planner');
 const memo=new Map();
 return {...engine,plan(q){
  if(!q||typeof q.from!=='string'||typeof q.to!=='string'||q.departureAccess!==undefined||q.landings!==undefined&&(!Array.isArray(q.landings)||q.landings.length)||Object.keys(q).some(k=>!['from','to','departureAccess','landings'].includes(k)))return engine.plan(q);
  const k=JSON.stringify([q.from,q.to]);
  if(memo.has(k))return memo.get(k);
  const result=engine.plan(q);
  if(memo.size<512)memo.set(k,result);
  return result;
 }};
}
const api={buildFlyAreaPlanner,memoizeWalkingPlanner};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5FlyAreaAdapter=api;
})(globalThis);
