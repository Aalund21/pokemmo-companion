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
   const to=node(r.region,c.name);
   if(to===id)continue;
   const known=Array.isArray(c.requires)&&c.requirementsUnknown!==true&&typeof (r.source?.revision||r.source?.url)==='string'&&!!(r.source.revision||r.source.url).trim();
   const gate=advisory.get(JSON.stringify([id,to,c.direction||'Connection']));
   const edge={from:id,to,storyGate:gate?.storyGate,requires:Array.isArray(c.requires)?c.requires.slice():[],requirementsUnknown:!known||!!gate,authority:'reviewed',direction:c.direction||'Connection',source:r.source?.revision||r.source?.url||'',edgeId:String(out.get(id)?.length||0)};
   if(!out.has(id))out.set(id,[]);
   out.get(id).push(edge);
  }
 }
 const ctx={...context,strict:true,fieldAbilities:[...new Set(['Cut','Fly','Surf','Strength','Flash','Rock Smash','Waterfall','Dive','Defog','Whirlpool','Rock Climb',...(context.fieldAbilities||[])])]};
 function routeOptions(from,to){
  if(!nodes.has(from)||!nodes.has(to))throw Error('Choose exact regional area IDs');
  const region=nodes.get(from).region;
  if(region!==nodes.get(to).region)return {available:[],locked:[]};
  const encode=(prev,cur)=>JSON.stringify([prev,cur]),terminal='destination',start=encode(null,from);
  const unknown=(reason)=>({region,requirement:'Connection requirements not reviewed',available:false,kind:'unreviewed',reason});
  function adjacent(state){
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
  const access=e=>e.terminal?[]:[...e.actual.requires.map(r=>alternativesApi.access(region,r,ctx)),...(e.actual.requirementsUnknown?[unknown(e.actual.throughNotes.join(' ')||'The source does not establish all access requirements.')]:[])];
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
 return {nodes:[...nodes.values()],plan,routeOptions};
}
const api={buildFlyAreaPlanner};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5FlyAreaAdapter=api;
})(globalThis);
