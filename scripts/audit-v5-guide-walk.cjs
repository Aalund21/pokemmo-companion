'use strict';
const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {auditRoutes}=require('./audit-v5-map-connections.cjs');
const native=require('./v5-guide-map-audit.cjs');
const R=require('../v5-preview/v5-route-tools.js'),C=require('../v5-preview/v5-challenge.js');
const W=require('../v5-preview/v5-guide-walk.js'),S=require('../v5-preview/v5-story-evidence.js');
const reference=require('../v5-preview/v5-challenge-reference.js');
const refs=new Map([...reference.objectives,...reference.storyReviewCandidates].map(r=>[r.id,r]));
const {connectionInteriorReference}=require('../v5-preview/v5-map-interior-references.js');
const regions=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
function routesFromDisk(){
 const dir=path.join(__dirname,'../v5-preview/routes');
 return fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
}
function scope(r){
 if(r.kind==='gym')return 'badge';
 if(r.classification==='mandatory')return 'required';
 if(r.proposedClassification==='mandatory')return 'proposed';
 return r.classification==='optional'||r.proposedClassification==='optional'?'optional':'undecided';
}
function keys(row,route){
 const ref=refs.get(row.id);
 if(!route||!ref)return [];
 const action=C.guideActionOptions(route).find(x=>x.id===row.id);
 if(action)return [action.key];
 if(ref.targets.length)return ref.targets.map(pair=>JSON.stringify([route.id,...pair]));
 return row.classification==='mandatory'?[JSON.stringify([route.id,'story',row.id])]:[];
}
// One canonical lookup per complete audit; share the same selection and
// classification logic across both action and item/battle target reports.
function mapBindingLookup(routes){
 const read=require('../v5-preview/beta-npc-references.cjs').createReferenceIndex('const V5Routes='+JSON.stringify(routes)+';');
 const map=require('../v5-preview/v5-map-npc-card.js');
 return (route,target)=>{
  const loc=C.guideMapStepLocation(route,target),descriptor=loc&&map.guideObjectiveDescriptor(read(loc.area,route.region),loc.goal);
  const category=!descriptor?'noDescriptor':descriptor.directionalExit?'releaseDependent':descriptor.kind==='rooms'?'roomReferences':'exactDescriptors';
  return {mapArea:loc?.area||null,goal:loc?.goal||null,category};
 };
}
// Audit the same exact map-only actions the active Guide uses, including
// cross-area scenes. A descriptor is not a resolved native marker, much
// less a verified walk. This is metadata-only and requires no private pack.
function actionMapBindings(routes,binding=mapBindingLookup(routes)){
 const regions={},rows=[];
 for(const route of routes){
  const counts=regions[route.region]??={actions:0,exactDescriptors:0,roomReferences:0,releaseDependent:0,noDescriptor:0};
  for(const action of C.guideActionOptions(route)){
   const found=binding(route,{keys:[action.key],action:{kind:'guide',key:action.key}});
   counts.actions++;counts[found.category]++;
   rows.push({region:route.region,area:route.id,id:action.id,...found});
  }
 }
 return {regions,rows};
}
// Separate target-level census for mandatory/proposed item and battle
// references. Choice and grouped battle candidates are not independent
// completions; League steps are evaluated with their actual event shape.
function mandatoryTargetMapBindings(routes,binding=mapBindingLookup(routes)){
 const byId=new Map(routes.map(r=>[r.id,r])),regions={},rows=[];
 const actions=new Map(routes.map(r=>[r.id,new Set(C.guideActionOptions(r).map(x=>x.id))]));
 for(const ref of refs.values()){
  if(ref.classification!=='mandatory'&&ref.proposedClassification!=='mandatory')continue;
  const route=byId.get(ref.areaId);
  if(!route||actions.get(route.id).has(ref.id))continue;
  const league=/^(kanto|johto|hoenn|sinnoh|unova)-first-(elite-four|champion)$/.test(ref.id);
  for(const [kind,id] of ref.targets||[]){
   if(!['items','trainers'].includes(kind))continue;
   const key=JSON.stringify([route.id,kind,id]);
   const target=league?{keys:[key],leagueEvent:{kind:'victory',opponent:id}}:{keys:[key],action:{kind,key}};
   const found=binding(route,target);
   const counts=regions[route.region]??={targets:0,exactDescriptors:0,roomReferences:0,releaseDependent:0,noDescriptor:0};
   counts.targets++;counts[found.category]++;
   rows.push({region:route.region,area:route.id,objective:ref.id,key,groupKind:ref.kind,league,...found});
  }
 }
 return {regions,rows};
}
// A replay verifies only that run, visit, source tile and target. Only counts
// and blocker categories leave this script. No profile or map records are output.
function replay(key,route,routes,samples){
 const trials=samples.filter(x=>x.target===key);
 if(!trials.length)return 'no reviewed leg supplied';
 let last;
 for(const s of trials){
  if(!Number.isSafeInteger(s.now)||!Array.isArray(s.history))throw Error('Missing replay time or run history');
  const ctx=S.routingContext(s.history,s.run,route,s.now);
  const result=W.plan({...s,prior:[],ctx,route,routes,target:key});
  if(result.result?.status==='Connected')return 'connected';
  last=result.reason;
 }
 return last;
}
function audit(routes,inventory={},samples=[]){
 const topology=auditRoutes(routes),graph=R.connections(routes),areas=new Map(routes.map(r=>[r.id,r]));
 const binding=mapBindingLookup(routes);
 const result={regions:{},objectives:[],areas:[],guideActions:actionMapBindings(routes,binding),mandatoryTargets:mandatoryTargetMapBindings(routes,binding)};
 for(const region of regions){
  const {review,...source}=topology[region],pack=inventory[region];
  const lookup=new Map();
  for(const r of routes.filter(r=>r.region===region)){
   const out=graph.edges.filter(e=>e.from===r.id),match=pack?.lookup(r.name)??null;
   lookup.set(r.id,match);
   result.areas.push({region,area:r.id,directMap:match?!!match.sections:null,candidateGeometry:match?!!match.geometry:null,
    listed:out.length,unknownAccess:out.filter(e=>e.requires===null).length,
    unresolved:out.filter(e=>!e.to&&!e.referenceTargetId).map(e=>e.name),contextualAreaReferences:out.filter(e=>e.referenceTargetId).map(e=>({name:e.name,referenceTargetId:e.referenceTargetId})),interiorReferences:out.map(connectionInteriorReference).filter(Boolean),unresolvedAreaDestinations:out.filter(e=>!e.to&&!e.referenceTargetId&&!connectionInteriorReference(e)).map(e=>e.name),sourceOnlyLandmarks:out.filter(e=>e.referenceOnly===true&&!e.referenceTargetId).map(e=>e.name),reverseUnlisted:out.filter(e=>e.to&&!graph.edges.some(t=>t.from===e.to&&t.to===r.id)).map(e=>e.name)});
  }
  const rows=C.storyReferencePlan(region,routes).map(row=>{
   const route=areas.get(row.areaId),match=lookup.get(row.areaId),targets=keys(row,route);
   const items=targets.map(k=>R.checkpoint([route],k)).filter(Boolean);
   const unknown=items.filter(x=>R.requirementStatus(x.entry).status==='Requirements unknown').length;
   const binding=!row.available||row.missing?'missing record':!targets.length?'no exact key':targets.length>1?
    (refs.get(row.id).kind==='choose-one'?'choose one':'multiple targets'):items.length?items[0].kind:JSON.parse(targets[0])[1];
   const tests=targets.map(k=>replay(k,route,routes,samples));
   const connected=tests.filter(t=>t==='connected').length;
   const verified=!!targets.length&&!row.missing&&(binding==='choose one'?connected===1:connected===targets.length);
   const reasons=[];
   if(!row.available||row.missing)reasons.push('unresolved record');
   if(!targets.length)reasons.push('no exact Guide action');
   if(match&&!match.sections)reasons.push('no direct area map match');
   else if(match&&!match.geometry)reasons.push('no candidate geometry on direct match');
   if(unknown)reasons.push('field access unknown');
   if(targets.length>1)reasons.push(binding);
   if(!verified)reasons.push(...tests.filter(t=>t!=='connected'));
   return {region,area:row.areaId,id:row.id,scope:scope(row),binding,targets:targets.length,unknownAccess:unknown,
    directMap:match?!!match.sections:null,candidateGeometry:match?!!match.geometry:null,verified,reasons:[...new Set(reasons)]};
  });
  const required=rows.filter(x=>x.scope==='required'),count=scope=>rows.filter(x=>x.scope===scope).length;
  result.regions[region]={...source,privateMap:pack?.summary??null,directMaps:pack?[...lookup.values()].filter(v=>v?.sections).length:null,
   required:required.length,proposed:count('proposed'),undecided:count('undecided'),optional:count('optional'),badges:count('badge'),
   requiredWithDirectMap:pack?required.filter(x=>x.directMap).length:null,
   requiredWithUnknownAccess:required.filter(x=>x.unknownAccess).length,requiredSingleMarker:required.filter(x=>['trainers','items'].includes(x.binding)).length,
   requiredVerified:required.filter(x=>x.verified).length};
  result.objectives.push(...rows);
 }
 return result;
}
async function main(){
 const {values}=parseArgs({options:{unova:{type:'string'},four:{type:'string'},nuvema:{type:'boolean'},replays:{type:'string'}}});
 if(values.nuvema&&!values.unova)throw Error('--nuvema requires --unova ARCHIVE');
 const inventory={};
 if(values.unova)inventory.Unova=await native.unova(values.unova,values.nuvema);
 if(values.nuvema)return inventory.Unova;
 if(values.four)Object.assign(inventory,await native.four(values.four));
 const samples=values.replays?JSON.parse(fs.readFileSync(values.replays,'utf8')):[];
 if(!Array.isArray(samples))throw Error('Replays must be an array');
 return {opening:inventory.Unova?.opening??null,...audit(routesFromDisk(),inventory,samples)};
}
if(require.main===module)main().then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={audit,routesFromDisk,scope,keys,actionMapBindings,mandatoryTargetMapBindings};
