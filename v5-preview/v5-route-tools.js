/* Route data validation and exact-name item acquisition index. */
const V5RouteTools=(function routeTools(){
const npcLeadFactory=typeof module!=='undefined'&&module.exports?require('./v5-route-npc-leads.js'):V5RouteNpcLeads;
const {regionalNpcItemLeads,historicalNpcLeadContext}=npcLeadFactory(),sourceListedGiftNpcReferences=npcLeadFactory.sourceListedGiftNpcReferences;
const {npcTradeIndex,npcServiceNoteIndex}=(typeof module!=='undefined'&&module.exports?require('./v5-route-npc-services.js'):V5RouteNpcServices)();
const {npcRewardPrerequisiteIndex,pokemonRequestIndex,gymRewardIndex,dexRewardIndex,battleRewardIndex,gymRewardEvidence,conditionalRewardEvidence,rematchRewardEvidence,giftReviewEvidence}=(typeof module!=='undefined'&&module.exports?require('./v5-route-reward-evidence.js'):V5RouteRewardEvidence)();
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function validate(routes){const ids=new Set();for(const r of routes){if(ids.has(r.id)||!r.region||!r.name||!r.source?.url||!r.source?.licenseUrl)throw Error('Invalid route');ids.add(r.id);for(const kind of ['items','trainers']){const seen=new Set();for(const x of r[kind]){if(seen.has(x.id)||!x.name)throw Error('Duplicate checkpoint');seen.add(x.id);if(kind==='items'&&x.quantity!==null&&(!Number.isInteger(x.quantity)||x.quantity<1))throw Error('Invalid quantity');if(kind==='trainers'&&x.listedReward!==null&&(!Number.isInteger(x.listedReward)||x.listedReward<0))throw Error('Invalid reward')}}}return routes}
const reportedUnavailable=x=>x?.reportedUnavailable===true;
function acquisition(routes,itemName){return routes.flatMap(r=>r.items.filter(x=>x.identityUnknown!==true&&!reportedUnavailable(x)&&norm(x.name)===norm(itemName)).map(x=>({route:r,item:x})))}
const checkpointKey=(route,kind,id)=>JSON.stringify([route.id,kind,id]);
const checkpointDone=(route,kind,id,checks)=>checks[checkpointKey(route,kind,id)]===true;
function summary(routes,checks){let out={items:0,trainers:0,itemsDone:0,trainersDone:0};for(const r of routes)for(const k of ['items','trainers'])for(const x of r[k]){if(k==='items'&&reportedUnavailable(x))continue;out[k]++;if(checkpointDone(r,k,x.id,checks))out[k+'Done']++}return out}
function completion(route,kind,entry,checks){
 const done=checkpointDone(route,kind,entry.id,checks);
 if(kind==='items'&&reportedUnavailable(entry))return {done,excluded:true,conflict:false,repeatable:false,routeAllowed:false,reportedUnavailable:true};
 const choices=kind==='items'&&entry.choiceGroup?route.items.filter(x=>x.choiceGroup===entry.choiceGroup&&!reportedUnavailable(x)):[];
 const selected=choices.filter(x=>checkpointDone(route,kind,x.id,checks));
 const conflict=selected.length>1,excluded=!done&&selected.length===1;
 return {done,excluded,conflict,repeatable:kind==='items'&&!!entry.repeat,routeAllowed:!done&&!excluded&&!conflict};
}
function setCompletion(route,kind,id,checks,value){
 if(!['items','trainers'].includes(kind)||typeof value!=='boolean')throw Error('Invalid checkpoint change');
 const entry=route[kind].find(x=>x.id===id);if(!entry)throw Error('Unknown checkpoint');
 const key=checkpointKey(route,kind,id),next={...checks};
 if(value&&kind==='items'&&reportedUnavailable(entry))throw Error('This is a historical item reference, not a current collection objective');
 if(value&&kind==='items'&&entry.choiceGroup&&route.items.some(x=>x.id!==id&&x.choiceGroup===entry.choiceGroup&&!reportedUnavailable(x)&&checkpointDone(route,kind,x.id,next)))throw Error('Uncheck the previous alternative first');
 next[key]=value;return next;
}
function completionSummary(routes,checks){
 const totals={itemObjectives:0,itemObjectivesDone:0,choiceGroups:0,choiceConflicts:0,repeatable:0,repeatableCollected:0,trainers:0,trainersDone:0};
 for(const r of routes){
  // Count flags once; per-item exclusion/conflict is only needed by individual cards and routing.
  const groups=new Map();
  for(const x of r.items){
   if(reportedUnavailable(x))continue;
   const done=checkpointDone(r,'items',x.id,checks);
   if(x.repeat){totals.repeatable++;if(done)totals.repeatableCollected++;continue}
   if(x.choiceGroup){groups.set(x.choiceGroup,(groups.get(x.choiceGroup)||0)+Number(done));continue}
   totals.itemObjectives++;if(done)totals.itemObjectivesDone++;
  }
  totals.choiceGroups+=groups.size;
  totals.itemObjectives+=groups.size;
  for(const count of groups.values()){
   if(count===1)totals.itemObjectivesDone++;
   if(count>1)totals.choiceConflicts++;
  }
  for(const x of r.trainers){totals.trainers++;if(checkpointDone(r,'trainers',x.id,checks))totals.trainersDone++}
 }
 return totals;
}
function connections(routes){
 const areaKey=(region,name)=>JSON.stringify([String(region),norm(name)]),byArea=new Map(),edges=[],missing=new Map(),byId=new Map(),idCount=new Map();
 for(const r of routes){const k=areaKey(r.region,r.name),a=byArea.get(k)||[];a.push(r);byArea.set(k,a);byId.set(r.id,r);idCount.set(r.id,(idCount.get(r.id)||0)+1)}
 for(const r of routes)for(const c of r.connections||[]){
  const region=c.region||r.region,key=areaKey(region,c.name),targets=byArea.get(key)||[],target=c.referenceOnly!==true&&targets.length===1?targets[0]:null;
  // A contextual destination can be inspected, never traversed. Require a unique exact canonical identity.
  const contextual=c.referenceOnly===true&&typeof c.referenceTargetId==='string'&&region===r.region&&targets.length===1&&targets[0].name===c.name&&targets[0].id===c.referenceTargetId&&targets[0].id!==r.id&&!targets[0].referenceOnly&&idCount.get(c.referenceTargetId)===1?targets[0]:null;
  const edge={from:r.id,to:target?.id??null,region,name:c.name,direction:c.direction||'Unknown',requires:c.referenceOnly!==true&&Array.isArray(c.requires)?[...new Set(c.requires)]:null,source:c.source||r.source?.revision||r.source?.url||null,status:contextual?'Area context only; not a travel route':c.referenceOnly===true?'Source-only landmark; access unverified':target?'Source-listed':targets.length?'Ambiguous destination':'Destination not in library',...(c.referenceOnly===true?{referenceOnly:true}:{}),...(contextual?{referenceTargetId:contextual.id}:{}),...(c.note?{note:c.note}:{})};
  edges.push(edge);if(!target&&!contextual){const gap=missing.get(key)||{region,name:c.name,status:edge.status,from:[]};gap.from.push({id:r.id,name:r.name,direction:edge.direction});missing.set(key,gap)}
 }
 return {byId,edges,missing:[...missing.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name))};
}
// Index the static schematic once; source order and one-way evidence stay intact.
function connectionNeighborhood(routes){
 const {byId,edges}=connections(routes),areas=new Map();
 const entry=id=>{if(!areas.has(id))areas.set(id,{out:[],incoming:[]});return areas.get(id)};
 for(const edge of edges){
  entry(edge.from).out.push(edge);
  if(edge.to!==null&&edge.to!==edge.from)entry(edge.to).incoming.push(edge);
 }
 const area=id=>areas.get(id)||{out:[],incoming:[]};
 const linked=(id,target)=>{
  if(!byId.has(target))return false;
  const {out,incoming}=area(id);
  return out.some(e=>e.to===target)||incoming.some(e=>e.from===target);
 };
 return {byId,area,linked};
}
function travelRequirements(routes){
 const values=new Map(),add=x=>{if(typeof x==='string'&&x.trim()){const k=abilityKey(x);values.set(k,k==='bike'?'Bike':x)}};
 for(const r of routes){for(const e of r.connections||[])if(e.referenceOnly!==true)for(const x of e.requires||[])add(x);for(const w of r.throughReview||[])for(const x of w.requires||[])add(x);for(const w of r.reviewedSectorCrossings||[])for(const x of w.requires||[])add(x)}
 return [...values.values()].sort();
}
function recordedTravelRequirements(routes,checks={}){
 const byId=new Map();
 for(const r of routes){const bucket=byId.get(r.id)||[];bucket.push(r);byId.set(r.id,bucket)}
 const matchingArea=(id,region)=>(byId.get(id)||[]).filter(r=>r.region===region);
 const complete=(routeId,region,trainerId,name,gymActivityId=null)=>{
  const matching=matchingArea(routeId,region);
  if(matching.length!==1)return false;
  const trainers=matching[0].trainers.filter(t=>t.id===trainerId);
  return trainers.length===1&&trainers[0].name===name&&!trainers[0].identityUnknown&&!trainers[0].stageUnresolved&&(!gymActivityId||trainers[0].gymActivityId===gymActivityId)&&checks?.[JSON.stringify([routeId,'trainers',trainerId])]===true;
 };
 const gates=[['johto:blackthorn-city','Johto','npc:johto:blackthorn-city:gym-leader-clair','Gym Leader Clair','Clair defeated'],['kanto:pewter-city','Kanto','npc:kanto:pewter-city:gym-leader-brock','Gym Leader Brock','Brock defeated'],['kanto:route-22','Kanto','npc:kanto:route-22:gary-late','Rival Gary (required)','Route 22 late rival defeated']];
 const result=gates.flatMap(([route,region,id,name,requirement])=>complete(route,region,id,name)?[requirement]:[]);
 const gyms=[['pewter-city','brock','Brock'],['cerulean-city','misty','Misty'],['vermilion-city','lt-surge','Lt. Surge'],['celadon-city','erika','Erika'],['fuchsia-city','koga','Koga'],['saffron-city','sabrina','Sabrina'],['cinnabar-island','blaine','Blaine'],['viridian-city','giovanni','Giovanni']];
 const badgeChecks=gyms.map(([city,slug,name],i)=>complete('kanto:'+city,'Kanto','npc:kanto:'+city+':gym-leader-'+slug,'Gym Leader '+name,'gym:Kanto:'+i));
 if(badgeChecks.slice(0,7).every(Boolean))result.push('Kanto first seven badges');
 if(badgeChecks.every(Boolean))result.push('Kanto eight badges');
 const mansions=matchingArea('kanto:pokemon-mansion','Kanto');
 if(mansions.length===1){const keys=mansions[0].items.filter(x=>x.id==='secret-key-14');if(keys.length===1&&keys[0].name==='Secret Key'&&keys[0].floor==='B1F'&&keys[0].kind==='item'&&!keys[0].identityUnknown&&checks?.[JSON.stringify(['kanto:pokemon-mansion','items','secret-key-14'])]===true)result.push('Secret Key acquired');}
 const silph=matchingArea('kanto:silph-co','Kanto');
 if(silph.length===1&&silph[0].trainers.filter(t=>t.id==='npc:kanto:silph-co:11f-boss-giovanni'&&t.floor==='11F').length===1&&complete('kanto:silph-co','Kanto','npc:kanto:silph-co:11f-boss-giovanni','Boss Giovanni'))result.push('Silph Co. Giovanni defeated');
 const lavender=matchingArea('kanto:lavender-town','Kanto');
 if(lavender.length===1){const flute=lavender[0].items.filter(x=>x.id==='poke-flute');if(flute.length===1&&flute[0].name==='Poké Flute'&&flute[0].kind==='reward'&&flute[0].location==='Mr. Fuji after completing Pokémon Tower'&&!flute[0].identityUnknown&&checks?.[JSON.stringify(['kanto:lavender-town','items','poke-flute'])]===true)result.push('Mr. Fuji rescued');}
 const route25=matchingArea('kanto:route-25','Kanto');
 if(route25.length===1){const tickets=route25[0].items.filter(x=>x.id==='ss-ticket');if(tickets.length===1&&tickets[0].name==='S.S. Ticket'&&tickets[0].kind==='reward'&&tickets[0].location==='Help Bill restore his normal form in Sea Cottage'&&!tickets[0].identityUnknown&&checks?.[JSON.stringify(['kanto:route-25','items','ss-ticket'])]===true)result.push('S.S. Ticket acquired');}
 return result;
}
function referencePath(routes,from,to,{available=null,avoidUnreviewedThrough=false}={}){
 return referencePathFromConnections(connections(routes),from,to,{available,avoidUnreviewedThrough});
}
function referencePathFromConnections(g,from,to,{available=null,avoidUnreviewedThrough=false}={}){
 if(!g.byId.has(from)||!g.byId.has(to))throw Error('Choose sourced start and destination areas');
 if(available!==null&&!Array.isArray(available))throw Error('Invalid field access selection');
 // An area name alone cannot identify a player's side of a split corridor.
 const startSectorUnresolved=from!==to&&['kanto:route-2','kanto:viridian-forest','kanto:route-4','kanto:mt-moon','kanto:route-10','kanto:rock-tunnel','kanto:route-12','kanto:route-16','kanto:route-20','kanto:seafoam-islands','kanto:route-23','kanto:victory-road'].includes(from);
 if(startSectorUnresolved&&avoidUnreviewedThrough)return {status:'No sourced chain',steps:[],required:[],unknownRequirements:true,throughWarnings:[],startSectorUnresolved:true};
 const access=available===null?null:new Set(available.map(abilityKey)),adj=new Map(),has=x=>access===null||access.has(abilityKey(x));
 for(const e of g.edges){if(!e.to||access&&(e.requires===null||e.requires.some(x=>!has(x))))continue;const a=adj.get(e.from)||[];a.push(e);adj.set(e.from,a)}
 const seen=new Map([[JSON.stringify([null,from]),0]]),queue=[{id:from,prev:null,cost:0,parent:null,edges:[],warning:null}];
 // Explicit source-reviewed multi-mouth itineraries may revisit an area; never infer reverse edges.
 const enqueue=(state)=>{const key=JSON.stringify([state.prev,state.id]),cost=state.cost;if(seen.has(key)&&seen.get(key)<=cost)return;seen.set(key,cost);let j=queue.length;while(j>0&&queue[j-1].cost>cost)j--;queue.splice(j,0,state);};
 while(queue.length){
  const cur=queue.shift();if(seen.get(JSON.stringify([cur.prev,cur.id]))!==cur.cost)continue;
  if(cur.id===to){
   const steps=[],throughWarnings=[];
   for(let cursor=cur;cursor.parent;cursor=cursor.parent){for(let j=cursor.edges.length-1;j>=0;j--)steps.push(cursor.edges[j]);if(cursor.warning)throughWarnings.push(cursor.warning);}
   steps.reverse();throughWarnings.reverse();
   const required=[...new Map([...steps.flatMap(e=>e.requires||[]),...throughWarnings.filter(w=>w.requirementMode==='mandatory').flatMap(w=>w.requires)].map(x=>[abilityKey(x),x])).values()];
   return {status:'Source-listed chain',steps,required,unknownRequirements:startSectorUnresolved||steps.some(e=>e.requires===null)||throughWarnings.some(w=>w.requirementMode!=='mandatory'),throughWarnings,...(startSectorUnresolved?{startSectorUnresolved:true}:{})};
  }
  for(const e of adj.get(cur.id)||[]){
   if(e.to===cur.prev)continue;
   const r=g.byId.get(cur.id),previous=g.byId.get(cur.prev),next=g.byId.get(e.to),review=(r.throughReview||[]).find(x=>previous&&next&&norm(x.from)===norm(previous.name)&&norm(x.to)===norm(next.name));
   const mode=review&&['mandatory','alternative'].includes(review.requirementMode)?review.requirementMode:'unresolved',requires=Array.isArray(review?.requires)?review.requires:[];
   // A recorded one-way barrier is never a direct walking shortcut, even in advisory mode.
   if(review?.requirementMode==='blocked')continue;
   const mandatoryMet=mode==='mandatory'&&requires.length>0&&access!==null&&requires.every(has);
   if(review&&(avoidUnreviewedThrough&&!mandatoryMet||access&&mode==='mandatory'&&!mandatoryMet))continue;
   enqueue({id:e.to,prev:cur.id,cost:cur.cost+1,parent:cur,edges:[e],warning:review?{area:r.name,from:previous.name,to:next.name,via:review.via,requires,note:review.note,requirementMode:mode}:null});
  }
  for(const crossing of g.byId.get(cur.id).reviewedSectorCrossings||[]){
   if((crossing.from!==cur.prev&&!(crossing.allowFromStart===true&&cur.parent===null&&cur.prev===null))||!crossing.source||!Array.isArray(crossing.requires)||crossing.requires.some(x=>!has(x))||!Array.isArray(crossing.steps)||crossing.steps.length<2||crossing.steps.at(-1)?.to!==crossing.to)continue;
   let at=cur.id,prev=cur.prev,steps=[],valid=true;
   for(const leg of crossing.steps){const choices=g.edges.filter(e=>e.from===at&&e.to===leg.to&&(leg.connectionDirection===undefined||typeof leg.connectionDirection==='string'&&leg.connectionDirection===e.direction));if(choices.length!==1||!leg.direction){valid=false;break}const e=choices[0],previous=g.byId.get(prev),next=g.byId.get(e.to),blocked=(g.byId.get(at).throughReview||[]).some(w=>w.requirementMode==='blocked'&&previous&&next&&norm(w.from)===norm(previous.name)&&norm(w.to)===norm(next.name));const reviewed=e.requires===null&&typeof leg.connectionDirection==='string'&&Array.isArray(leg.reviewedRequires)?leg.reviewedRequires:e.requires;if(blocked||!Array.isArray(reviewed)||reviewed.some(x=>typeof x!=='string'||!x.trim()||!has(x))){valid=false;break}steps.push({...e,direction:leg.direction,source:crossing.source,requires:steps.length?reviewed:[...new Set([...reviewed,...crossing.requires])]});prev=at;at=e.to;}
   if(valid&&at===crossing.to)enqueue({id:at,prev,cost:cur.cost+steps.length,parent:cur,edges:steps,warning:null});
  }
 }
 return {status:'No sourced chain',steps:[],required:[],unknownRequirements:startSectorUnresolved,throughWarnings:[],...(startSectorUnresolved?{startSectorUnresolved:true}:{})};
}
function checkpointLookup(routes){const index=new Map();for(const route of routes){if(index.has(route.id))continue;const kinds={};for(const kind of ['items','trainers']){const entries=new Map();for(const e of route[kind]||[])if(!entries.has(e.id))entries.set(e.id,e);kinds[kind]=entries}index.set(route.id,{route,kinds})}return key=>{let v;try{v=JSON.parse(key)}catch{return null}if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||!['items','trainers'].includes(v[1]))return null;const r=index.get(v[0]),entry=r?.kinds[v[1]].get(v[2]);return entry?{route:r.route,kind:v[1],entry,key:JSON.stringify(v)}:null}}
function sourceMarkerCurrent(routes,map,p){
 if(!p?.visualLandmark)return true;
 try{
  const A=typeof module!=='undefined'&&module.exports?require('./v5-atlas.js'):V5Atlas,T=typeof module!=='undefined'&&module.exports?require('./v5-tile-path.js'):V5TilePath;
  return A.visualMarkerEligible(map,p,routes,T);
 }catch{return false}
}
function compatibleMarker(route,kind,entry,map,marker){return (!marker.visualLandmark||map.visualReference?.routeId===route.id)&&route.region===map.region&&(!map.candidateEvidence||route.id===map.candidateEvidence.routeId)&&entry.identityUnknown!==true&&(kind!=='items'||!reportedUnavailable(entry))&&(kind==='trainers'?marker.kind==='Trainer':entry.kind==='hidden'?marker.kind==='Hidden item':entry.kind==='gift'?['NPC','Item'].includes(marker.kind):marker.kind==='Item')}
function checkpoint(routes,key){
 let v;try{v=JSON.parse(key)}catch{return null}if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||!['items','trainers'].includes(v[1]))return null;
 const route=routes.find(r=>r.id===v[0]),entry=route?.[v[1]]?.find(x=>x.id===v[2]);return entry?{route,kind:v[1],entry,key:JSON.stringify(v)}:null;
}
function markerOptions(routes,map,marker){
 if(!sourceMarkerCurrent(routes,map,marker))return [];
 const result=[];for(const r of routes){if(r.region!==map.region||map.candidateEvidence&&r.id!==map.candidateEvidence.routeId)continue;for(const kind of ['items','trainers'])for(const entry of r[kind]||[]){
 if(compatibleMarker(r,kind,entry,map,marker))result.push({key:JSON.stringify([r.id,kind,entry.id]),route:r,kind,entry});
 }}return result.sort((a,b)=>Number(norm(b.route.name)===norm(map.title))-Number(norm(a.route.name)===norm(map.title))||a.route.name.localeCompare(b.route.name)||a.entry.name.localeCompare(b.entry.name));
}
function linkMarker(routes,maps,mapId,index,key){
 const m=maps.find(x=>x.id===mapId),p=m?.markers?.[index];if(!p)throw Error('Unknown marker');
 if(!key){const {routeCheckpoint,candidateObjective,...rest}=p;return rest}if(p.candidateObjective&&key!==p.routeCheckpoint)throw Error('Remove the reviewed candidate association before linking a different checkpoint');
 if(!sourceMarkerCurrent(routes,m,p))throw Error('Source landmark needs review before linking');
 const x=checkpoint(routes,key);if(!x||!compatibleMarker(x.route,x.kind,x.entry,m,p))throw Error('Choose a compatible checkpoint in the map region');
 if(maps.some(z=>z.markers.some((q,i)=>q.routeCheckpoint===x.key&&(z.id!==mapId||i!==index))))throw Error('Checkpoint already linked to another marker');
 return {...p,routeCheckpoint:x.key};
}
function candidateObjectiveCurrent(m,p){
 const z=p.candidateObjective,q=m.candidateEvidence,g=m.tileGrid;
 if(!z||!q||!g||z.revision!==q.revision||z.revision!==g.revision||z.surfaceId!==q.surface.id||z.key!==p.routeCheckpoint||p.kind!=='Item'||!Number.isInteger(z.markIndex)||!Number.isInteger(z.col)||!Number.isInteger(z.row)||z.col<0||z.row<0||z.col>=g.cols||z.row>=g.rows)return false;
 const mark=q.surface.marks[z.markIndex];return !!mark&&mark.kind==='Item object'&&Math.abs(z.col-(mark.col-1))+Math.abs(z.row-(mark.row-1))<=1&&['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water'].includes(z.terrain)&&g.cells[z.row*g.cols+z.col]===z.terrain&&Math.abs(p.x-(z.col+.5)/g.cols)<1e-8&&Math.abs(p.y-(z.row+.5)/g.rows)<1e-8;
}
function mappedObjectives(routes,maps,checks){
 const out=[],lookup=checkpointLookup(routes);for(const m of maps)for(let i=0;i<m.markers.length;i++){const p=m.markers[i];if(!p.routeCheckpoint)continue;const x=lookup(p.routeCheckpoint),valid=!!x&&compatibleMarker(x.route,x.kind,x.entry,m,p)&&(!p.candidateObjective||candidateObjectiveCurrent(m,p))&&sourceMarkerCurrent(routes,m,p);
 const z=valid?completion(x.route,x.kind,x.entry,checks):null;out.push({mapId:m.id,index:i,key:p.routeCheckpoint,valid,done:z?.done===true,excluded:z?.excluded===true,conflict:z?.conflict===true,repeatable:z?.repeatable===true,routeAllowed:z?.routeAllowed===true,entry:x?.entry,route:x?.route});}
 const counts=new Map();for(const x of out)counts.set(x.key,(counts.get(x.key)||0)+1);
 for(const x of out)if(counts.get(x.key)>1){x.valid=false;x.done=false;x.routeAllowed=false;x.duplicate=true}
 return out;
}
function abilityKey(value){const s=norm(value);return s==='bicycle'?'bike':s}
function objectiveAccess(link,available){
 if(!link?.valid)return {status:'Unlinked or invalid objective',options:[],missing:[],allowed:!link};
 const e=link.entry,region=link.route.region,abilities=Array.isArray(available)?available:available?.byRegion?.[region]||[];
 const kind=link.kind||checkpoint([link.route],link.key)?.kind;
 const ref=kind==='trainers'?{...e,requires:e.requires??null}:e;
 const z=requirementStatus(ref,abilities);return {...z,allowed:z.status==='Listed field access met',region};
}
function objectiveFieldRequirements(routes){
 const seen=new Map();for(const r of routes)for(const e of [...r.items.filter(i=>!reportedUnavailable(i)),...r.trainers])for(const x of [...(e.requires||[]),...(e.alternativeRequires||[]).flat()])if(typeof x==='string'&&x.trim())seen.set(abilityKey(x),abilityKey(x)==='bike'?'Bike':x);
 return [...seen.values()];
}
function objectiveAllowed(link,mode='completion'){
 if(!link)return mode!=='gather';
 if(!link.valid||link.conflict||link.excluded)return false;
 return mode==='gather'?link.repeatable===true:link.routeAllowed===true;
}
function validateObjectiveSelection(links,selected){
 const wanted=new Set(selected),groups=new Set();
 for(const x of links){if(!wanted.has(JSON.stringify([x.mapId,x.index])))continue;
 if(!x.valid||x.conflict||x.excluded)throw Error('Resolve invalid or unavailable objective before routing');
 if(x.entry?.choiceGroup){const k=JSON.stringify([x.route.id,x.entry.choiceGroup]);if(groups.has(k))throw Error('Select only one alternative gift per group');groups.add(k)}
 }
 return true;
}
// Audits actual local graph reachability independently of story completion.
function objectiveReachability(routes,maps,links,checks,keys,from,access,T,avoidTrainers=false,avoidEncounters=false,now=Date.now()){
 if(!Number.isFinite(now))throw Error('Invalid review time');
 if(!Array.isArray(keys)||!keys.length||keys.length>12||new Set(keys).size!==keys.length)throw Error('Select 1–12 distinct walkthrough objectives');
 const by=new Map(maps.map(m=>[m.id,m])),start=by.get(from?.mapId);if(!start?.tileGrid)throw Error('Choose a reviewed start tile');
 const linked=mappedObjectives(routes,maps,checks),out=[],targets=[];
 for(const key of keys){const x=checkpoint(routes,key);if(!x)throw Error('Unknown objective');
  const base={key,name:x.entry.name,area:x.route.name,region:x.route.region},hits=linked.filter(l=>l.key===key),gate=objectiveAccess({valid:true,entry:x.entry,route:x.route,kind:x.kind},access);
  const stop=(status)=>out.push({...base,status,steps:null,validUntil:null});
  if(hits.length!==1||!hits[0].valid){stop(hits.length?'Invalid or duplicate marker':'No linked interaction marker');continue}
  const l=hits[0],m=by.get(l.mapId);if(!l.routeAllowed){stop(l.done?'Already completed':'Objective unavailable');continue}
  if(!gate.allowed){stop(gate.status);continue}
  if(!m?.tileGrid){stop('No reviewed grid');continue}
  try{targets.push({id:key,point:{mapId:m.id,...T.cellAt(m.tileGrid,m.markers[l.index])}});out.push({...base,mapId:m.id,pending:true})}catch(e){stop('Route review needed: '+e.message)}
 }
 if(!targets.length)return out;
 const batch=T.multiFindBatch(maps.filter(m=>m.tileGrid),links,from,targets,access,avoidTrainers,avoidEncounters,now),results=new Map(batch.rows.map(x=>[x.id,x]));
 return out.map(x=>{if(!x.pending)return x;const {pending,...base}=x,r=results.get(x.key);if(r.error){const {mapId,...rest}=base;return {...rest,status:'Route review needed: '+r.error,steps:null,validUntil:null}}return {...base,status:r.status==='Connected'?'Mapped path available — verify story state':r.status,steps:r.steps,validUntil:r.validUntil}});
}
function objectiveCoverage(routes,maps,checks,T){
 const linked=mappedObjectives(routes,maps,checks),byKey=new Map(),byMap=new Map(maps.map(m=>[m.id,m])),rows=[],regions=new Map(),gridChecks=new Map();
 const validGrid=m=>{if(!gridChecks.has(m.id)){try{T.validate(m.tileGrid);gridChecks.set(m.id,true)}catch{gridChecks.set(m.id,false)}}return gridChecks.get(m.id)};
 for(const l of linked){const list=byKey.get(l.key)||[];list.push(l);byKey.set(l.key,list)}
 for(const route of routes)for(const kind of ['items','trainers'])for(const entry of route[kind]||[]){
  if(kind==='items'&&reportedUnavailable(entry))continue;
  const key=JSON.stringify([route.id,kind,entry.id]),links=byKey.get(key)||[],z=completion(route,kind,entry,checks),done=z.done;let status='Not mapped',mapId=null;
  if(links.length){if(links.length!==1||!links[0].valid)status='Conflicting or invalid link';else{const l=links[0],m=byMap.get(l.mapId),p=m.markers[l.index];mapId=m.id;status='Marker only';if(m.tileGrid){try{if(!validGrid(m))throw Error('Invalid grid');const pos=T.cellAt(m.tileGrid,p),terrain=m.tileGrid.cells[pos.row*m.tileGrid.cols+pos.col];status=['unknown','blocked'].includes(terrain)||T.terrain[terrain]?.complex?'Interaction tile needs review':'Reviewed interaction tile'}catch{status='Interaction tile needs review'}}}}
  rows.push({key,region:route.region,area:route.name,name:entry.name,kind,status,mapId,done,excluded:z.excluded,conflict:z.conflict,repeatable:z.repeatable});
  const r=regions.get(route.region)||{region:route.region,total:0,completed:0,reviewed:0,unmapped:0,needsReview:0};r.total++;if(done)r.completed++;if(status==='Reviewed interaction tile')r.reviewed++;else if(status==='Not mapped')r.unmapped++;else r.needsReview++;regions.set(route.region,r);
 }
 return {rows,regions:[...regions.values()].sort((a,b)=>a.region.localeCompare(b.region)),invalidLinks:linked.filter(x=>!x.valid).map(x=>({mapId:x.mapId,index:x.index,key:x.key,duplicate:x.duplicate===true}))};
}
function requirementStatus(entry,available=null){
 return requirementStatusWithAccess(entry,available,()=>new Set(available.map(abilityKey)));
}
function requirementStatusWithAccess(entry,available,readAccess){
 if(available!==null&&!Array.isArray(available))throw Error('Invalid field access list');
 const valid=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.trim().length>0);
 if(reportedUnavailable(entry))return {status:'Historical item reference — reported unavailable',options:[],missing:[]};
 const common=entry.requires,alternatives=entry.alternativeRequires;
 if(entry.identityUnknown===true||entry.requirementsUnknown===true||!valid(common)||alternatives!==undefined&&(!Array.isArray(alternatives)||!alternatives.length||alternatives.some(a=>!valid(a)||!a.length)))return {status:'Requirements unknown',options:[],missing:[]};
 const options=(alternatives||[[]]).map(a=>[...new Set([...common,...a])]);
 if(available===null)return {status:'Not evaluated',options,missing:[]};
 const access=readAccess(),missing=options.map(a=>a.filter(x=>!access.has(abilityKey(x)))),status=missing.some(a=>a.length===0)?'Listed field access met':'Listed field access missing';
 return {status,options,missing};
}
function acquisitionRequirementText(entry){
 const r=requirementStatus(entry);
 if(r.status==='Historical item reference — reported unavailable')return r.status;
 if(r.status==='Requirements unknown')return 'Requirements unknown';
 if(r.options.every(x=>!x.length))return 'No field requirements listed';
 return 'Listed field access: '+r.options.map(x=>x.join(' + ')).join(' OR ');
}
function accessItems(routes,available=null,{region='',query='',filter='all'}={}){
 if(!['all','met','missing','unknown','repeatable'].includes(filter))throw Error('Invalid item filter');
 const q=norm(query),rows=[];
 // An item list uses one field-access snapshot; unknown or unevaluated entries need no index.
 let fieldAccess;
 const readAccess=()=>fieldAccess??=new Set(available.map(abilityKey));
 for(const r of routes){if(region&&r.region!==region)continue;for(const item of r.items){if(reportedUnavailable(item))continue;if(q&&!norm(item.name+' '+r.name+' '+item.location).includes(q))continue;const access=requirementStatusWithAccess(item,available,readAccess);
 if(filter==='met'&&access.status!=='Listed field access met'||filter==='missing'&&access.status!=='Listed field access missing'||filter==='unknown'&&access.status!=='Requirements unknown'||filter==='repeatable'&&!item.repeat)continue;
 rows.push({route:r,item,key:JSON.stringify([r.id,'items',item.id]),access})}}
 return rows;
}
function conditionalStoryRosters(trainer){
 const rows=trainer?.conditionalStoryRosters;if(!Array.isArray(rows)||!rows.length)return [];
 if(rows.some(v=>!v.id||!v.label||!v.opponent||!/^https:\/\//.test(v.source)||!Array.isArray(v.team)||!v.team.length||v.team.length>6||v.listedReward!==null&&(!Number.isInteger(v.listedReward)||v.listedReward<0))||new Set(rows.map(v=>v.id)).size!==rows.length)throw Error('Invalid conditional story roster reference');
 return rows;
}
function battleStages(trainer){
 const stages=[{id:'initial',stage:trainer.postStoryOnly?'Not fought in initial story':trainer.stageUnresolved?'Unassigned source battle stage':'Initial battle',team:trainer.team||[],teamVariants:trainer.teamVariants||[],listedReward:trainer.listedReward??null}];
 const seen=new Set(['initial']);
 for(const s of trainer.rematchStages||[]){if(typeof s.stage!=='string'||!s.stage.trim()||!Array.isArray(s.team)||s.listedReward!==null&&(!Number.isInteger(s.listedReward)||s.listedReward<0))throw Error('Invalid rematch reference');
 const id='rematch:'+s.stage;if(seen.has(id))throw Error('Duplicate rematch stage');seen.add(id);
 stages.push({id,stage:s.stage,team:s.team,teamVariants:s.teamVariants||[],listedReward:s.listedReward,...(s.source?{source:s.source}:{}),...(Number.isInteger(s.listedBattlePoints)?{listedBattlePoints:s.listedBattlePoints}:{}),...(s.format?{format:s.format}:{}),...(s.scaling?{scaling:s.scaling}:{}),...(s.rotation?{rotation:s.rotation}:{}),...(s.trainerItems?{trainerItems:s.trainerItems}:{})});}
 return stages;
}
function selectBattleStage(trainer,id='initial'){
 const s=battleStages(trainer).find(x=>x.id===id);if(!s)throw Error('Unknown battle stage');
 return {...trainer,team:s.team,teamVariants:s.teamVariants,listedReward:s.listedReward,battleStage:s.stage,battleStageId:s.id,battleStageReference:s.source||null,battleListedBattlePoints:s.listedBattlePoints??null,battleFormat:s.format||null,battleScaling:s.scaling||null,battleRotation:s.rotation||null,battleTrainerItems:s.trainerItems||[]};
}
// Display-only sections. Boss phases and partner opponents never become a combined singles roster.
function trainerRosterSections(t,stageId='initial'){
 const stage=battleStages(t).find(x=>x.id===stageId);if(!stage)throw Error('Unknown battle stage');
 const initial=stageId==='initial',unassigned=initial&&t.stageUnresolved===true;
 const validTeam=x=>Array.isArray(x)&&x.length>0&&x.length<=6&&Array.from(x).every(p=>p&&typeof p==='object'&&!Array.isArray(p));
 const make=(kind,label,team,starter=null,issue=null)=>({kind,label,starter,team:issue||!validTeam(team)?[]:team,issue:issue||(!validTeam(team)?'Roster not recorded or invalid':null)});
 const rows=[],raw=stage.teamVariants,variants=Array.isArray(raw)?raw:[],names=variants.map(v=>v?.starter);
 if(initial&&t.postStoryOnly)return [make('opponent',stage.stage,[],null,'Post-story opponent only; select a listed later battle')];
 if(initial&&conditionalStoryRosters(t).length)return conditionalStoryRosters(t).map(v=>({...make('condition',v.label+' · '+v.opponent,v.team),source:v.source,listedReward:v.listedReward}));
 if(unassigned)return [make('opponent',stage.stage,[],null,'Initial battle stage unresolved')];
 if(!Array.isArray(raw)||Array.from(variants).some(v=>!v||typeof v!=='object'||typeof v.starter!=='string'||!v.starter.trim()))rows.push(make('opponent',stage.stage,[],null,'Malformed starter variant reference'));
 else if(variants.length){
  for(const v of variants){
   const validSummary=Array.isArray(v.species)&&Array.from(v.species).every(n=>n==null||typeof n==='string');
   let issue=null,team=[];
   if(names.filter(n=>n===v.starter).length!==1)issue='Ambiguous starter variant';
   else if(v.team!=null){
    if(!validTeam(v.team))issue='Invalid detailed roster';
    else if(v.species!=null&&(!validSummary||v.species.length!==v.team.length||v.team.some((p,i)=>(p.species??null)!==(v.species[i]??null))))issue='Conflicting starter rosters';
    else team=v.team;
   }else if(!validTeam(stage.team)||!validSummary||v.species.length!==stage.team.length)issue='Starter summary does not match listed slots';
   else team=v.species.map((species,i)=>({species,level:stage.team[i].level}));
   rows.push(make('opponent',v.starter+' starter',team,v.starter,issue));
  }
 }else if(initial&&Array.isArray(t.battlePhases)&&t.battlePhases.length){
  for(const phase of t.battlePhases)rows.push(make('phase',typeof phase?.name==='string'&&phase.name.trim()?phase.name:'Unidentified battle phase',phase?.team,null,typeof phase?.name==='string'&&phase.name.trim()?null:'Phase identity unresolved'));
 }else rows.push(make('opponent',stage.stage,stage.team));
 if(initial&&t.partnerTeam!=null)rows.push(make('partner','Partner opponent — separate roster',t.partnerTeam));
 return rows;
}
function trainerHeldItemLabel(slot){
 if(!slot||!Object.prototype.hasOwnProperty.call(slot,'heldItem'))return 'Not recorded';
 if(slot.heldItem===null)return 'None listed by source';
 return typeof slot.heldItem==='string'&&slot.heldItem.trim()?slot.heldItem:'Not recorded';
}
function trainerStageRosterCoverage(trainer,stageId){
 if(stageId==='initial'&&trainer.postStoryOnly)return {listed:0,missing:0,unresolved:0,applicable:false};
 let listed=0,missing=0,unresolved=0;
 for(const section of trainerRosterSections(trainer,stageId)){
  if(section.issue){unresolved++;continue}
  for(const p of section.team){if(typeof p.species==='string'&&p.species.trim())listed++;else missing++}
 }
 return {listed,missing,unresolved,applicable:true};
}
function trainerStageHasRosterGap(trainer,stage){
 const c=trainerStageRosterCoverage(trainer,stage.id);
 return c.missing>0||c.unresolved>0;
}
function trainerReferences(routes,{region='',query='',filter='all',stage=''}={}){
 if(!['all','rematch','stages','unknown','roster-gaps'].includes(filter))throw Error('Invalid trainer filter');
 const q=norm(query),rows=[];
 for(const route of routes){if(region&&route.region!==region)continue;for(const trainer of route.trainers){
 const stages=battleStages(trainer),matched=stages.filter(s=>(!stage||s.id===stage)&&(filter!=='roster-gaps'||trainerStageHasRosterGap(trainer,s)));
 if(!matched.length||q&&!norm(trainer.name+' '+route.name).includes(q)||filter==='rematch'&&trainer.rematchListed!==true||filter==='stages'&&stages.length<2||filter==='unknown'&&trainer.rematchListed!==null&&trainer.rematchListed!==undefined)continue;
 rows.push({route,trainer,stages:matched,key:JSON.stringify([route.id,'trainers',trainer.id])});
 }}return rows;
}
// Build once for an immutable source catalog. No progress, inventory or imported data retained.
function trainerReferenceIndex(routes){
 const rows=trainerReferences(routes).map(row=>({...row,search:norm(row.trainer.name+' '+row.route.name),gapStages:new Set(row.stages.filter(s=>trainerStageHasRosterGap(row.trainer,s)).map(s=>s.id))}));
 const stages=[...new Map(rows.flatMap(row=>row.stages.map(s=>[s.id,s.stage]))).entries()];
 return {stages,search({region='',query='',filter='all',stage=''}={}){
  if(!['all','rematch','stages','unknown','roster-gaps'].includes(filter))throw Error('Invalid trainer filter');
  const q=norm(query),out=[];
  for(const row of rows){
   const {route,trainer,stages,key}=row;
   if(region&&route.region!==region||q&&!row.search.includes(q)||filter==='rematch'&&trainer.rematchListed!==true||filter==='stages'&&stages.length<2||filter==='unknown'&&trainer.rematchListed!==null&&trainer.rematchListed!==undefined)continue;
   const matched=stages.filter(s=>(!stage||s.id===stage)&&(filter!=='roster-gaps'||row.gapStages.has(s.id)));
   if(matched.length)out.push({route,trainer,stages:matched.map(s=>({...s})),key});
  }
  return out;
 }};
}
function connectionKey(e){return JSON.stringify([e.from,e.region,norm(e.name),e.direction,e.requires===null?null:e.requires.map(abilityKey).sort(),e.source])}
function portalPairKey(l){return JSON.stringify([l.from,l.to])}
function confirmPortalReference(routes,maps,links,T,key,pair,note,confirmed){
 if(confirmed!==true||typeof note!=='string'||!note.trim()||note.length>500)throw Error('Confirm actual directed passage and enter evidence notes');
 const q=portalCoverage(routes,maps,links,T),rows=q.rows.filter(x=>x.key===key);
 if(rows.length!==1)throw Error('Connection reference missing or ambiguous');
 const row=rows[0],hits=row.matches.filter(x=>x.pair===pair);
 if(hits.length!==1||!hits[0].reviewed||!hits[0].requirementsMet)throw Error('Choose a unique current portal pair with reviewed terrain and listed requirements');
 const l=links[hits[0].index];
 return {...l,routeReference:{key,note:note.trim()}};
}
function transitionEvidenceKey(x){return JSON.stringify([x.sessionId,x.fromKey,x.toKey])}
function portalVideoCandidates(row,transitions){
 return transitions.filter(x=>x.method==='Manually reviewed direct transition'&&['Walk','Entrance / exit','Field move'].includes(x.kind)&&typeof x.sessionId==='string'&&x.sessionId&&typeof x.fromKey==='string'&&typeof x.toKey==='string'&&Number.isFinite(x.first)&&Number.isFinite(x.last)&&x.first>=0&&x.last>x.first&&x.last-x.first<=300&&typeof x.note==='string'&&x.note.trim()&&x.note.length<=500&&norm(x.from?.region)===norm(row.region)&&norm(x.from?.area)===norm(row.fromName)&&norm(x.to?.region)===norm(row.toRegion)&&norm(x.to?.area)===norm(row.toName));
}
function attachPortalVideo(routes,maps,links,T,key,pair,transitions,evidenceKey,confirmed){
 if(confirmed!==true)throw Error('Confirm the recording shows this exact directed portal pair');
 const rows=portalCoverage(routes,maps,links,T).rows.filter(x=>x.key===key);
 if(rows.length!==1)throw Error('Connection reference missing or ambiguous');
 const row=rows[0],hits=row.matches.filter(x=>x.pair===pair&&x.reviewed&&x.requirementsMet&&x.routeReference?.key===key&&x.routeReference.note?.trim());
 if(hits.length!==1)throw Error('Confirm a unique current portal reference first');
 const candidates=portalVideoCandidates(row,transitions).filter(x=>transitionEvidenceKey(x)===evidenceKey);
 if(candidates.length!==1)throw Error('Choose a unique matching reviewed recording transition');
 const x=candidates[0],l=links[hits[0].index],video={sessionId:x.sessionId,fromKey:x.fromKey,toKey:x.toKey,first:x.first,last:x.last,kind:x.kind,note:x.note,from:{region:x.from.region,area:x.from.area},to:{region:x.to.region,area:x.to.area}};
 return {...l,routeReference:{...l.routeReference,video}};
}
// Coverage is directional. A title match is a candidate, never an identity confirmation.
function recordingPassageQueue(maps,links,transitions,T){
 const eligible=transitions.filter(x=>x?.method==='Manually reviewed direct transition'&&x.kind==='Entrance / exit'&&typeof x.sessionId==='string'&&x.sessionId.trim()&&x.sessionId.length<=120&&typeof x.fromKey==='string'&&x.fromKey.length>0&&x.fromKey.length<=500&&typeof x.toKey==='string'&&x.toKey.length>0&&x.toKey.length<=500&&Number.isFinite(x.first)&&Number.isFinite(x.last)&&x.first>=0&&x.last>x.first&&x.last<=86400&&x.last-x.first<=300&&typeof x.note==='string'&&x.note.trim()&&x.note.length<=500&&x.from?.region&&x.from?.area&&x.to?.region&&x.to?.area&&norm(x.from.region)===norm(x.to.region));
 const counts=new Map();for(const x of eligible){const k=transitionEvidenceKey(x);counts.set(k,(counts.get(k)||0)+1)}
 const same=(a,b)=>['mapId','col','row','kind','label','revision'].every(k=>(a?.[k]??null)===(b?.[k]??null));
 const current=l=>{try{const a=maps.find(m=>m.id===l.from.mapId),b=maps.find(m=>m.id===l.to.mapId);return same(T.portalRef(a,l.from),l.from)&&same(T.portalRef(b,l.to),l.to)&&T.sectionLinkValid(l,a,b)}catch{return false}};
 const options=area=>maps.filter(m=>norm(m.region)===norm(area.region)&&norm(m.title)===norm(area.area)).flatMap(m=>{try{const g=T.validate(m.tileGrid);return g.portals.filter(p=>T.landmarkPortalCurrent(m,p)&&T.canTraverse(g.cells[p.row*g.cols+p.col],new Set(T.fieldAbilities.map(x=>x.toLowerCase())))).map(p=>({ref:T.portalRef(m,p),area:m.title,floor:m.floor||''}))}catch{return []}});
 return eligible.filter(x=>counts.get(transitionEvidenceKey(x))===1).map(x=>{
  const key=transitionEvidenceKey(x),from=options(x.from),to=options(x.to),associated=links.filter(l=>l.passage?.recordingKey===key),valid=associated.filter(current);
  const reverse=valid.some(l=>links.some(y=>same(l.from,y.to)&&same(l.to,y.from)&&current(y)));
  return {key,evidence:x,from,to,valid:valid.length,stale:associated.length-valid.length,reverse,status:valid.length?'Directed connection saved':associated.length?'Existing connection needs review':!from.length||!to.length?'Missing reviewed endpoints':!from.some(a=>to.some(b=>a.ref.mapId!==b.ref.mapId))?'Separate destination map needed':'Review exact endpoint pair'};
 });
}
function connectRecordingPassage(maps,links,transitions,input,T){
 if(input.confirmed!==true||input.stateIndependent!==true||typeof input.note!=='string'||!input.note.trim())throw Error('Confirm exact observed directed passage and repeatable geometry');
 const row=recordingPassageQueue(maps,links,transitions,T).find(r=>r.key===input.key);
 if(!row||row.status!=='Review exact endpoint pair')throw Error('Choose a current unlinked recording transition');
 const get=(rows,p)=>rows.find(x=>JSON.stringify(x.ref)===JSON.stringify(p))?.ref,from=get(row.from,input.from),to=get(row.to,input.to);
 if(!from||!to)throw Error('Select exact current departure and arrival');
 const a=maps.find(m=>m.id===from.mapId),b=maps.find(m=>m.id===to.mapId),x=row.evidence;
 const l=T.reviewedPassage(a,b,from,to,{...input,source:x.sessionId,first:x.first,last:x.last});
 l.passage.recordingKey=row.key;
 if(!T.sectionLinkValid(l,a,b)||links.length>=1000||links.some(y=>portalPairKey(y)===portalPairKey(l)))throw Error('Invalid or duplicate directed connection');
 return l;
}
function portalCoverage(routes,maps,links,T){
 return portalCoverageFromGraph(connections(routes),maps,links,T);
}
// Guide planning consumes only one exact directed area pair. Build the
// current canonical graph once and use the same portal evidence checks,
// without constructing coverage rows for unrelated areas or caching them.
function directedPortalCoverage(routes,maps,links,T,from,to){
 const graph=connections(routes),edges=graph.edges.filter(e=>e.from===from&&e.to===to);
 return {edges,rows:portalCoverageFromGraph({...graph,edges},maps,links,T).rows};
}
function portalCoverageFromGraph(graph,maps,links,T){
 const titles=new Map(),byId=new Map(maps.map(m=>[m.id,m])),key=(r,n)=>JSON.stringify([norm(r),norm(n)]);
 for(const m of maps){const k=key(m.region,m.title),a=titles.get(k)||[];let grid=false;try{T.validate(m.tileGrid);grid=true}catch{}a.push({id:m.id,floor:m.floor||'',grid,portals:grid?m.tileGrid.portals.length:0});titles.set(k,a)}
 const pairs=new Map(),stale=[];
 const same=(a,b)=>['mapId','col','row','kind','label','revision'].every(k=>(a[k]??null)===(b[k]??null));
 for(const [index,l] of links.entries()){
  const a=byId.get(l.from?.mapId),b=byId.get(l.to?.mapId);
  try{T.validate(a.tileGrid);T.validate(b.tileGrid);if(!same(T.portalRef(a,l.from),l.from)||!same(T.portalRef(b,l.to),l.to)||!T.sectionLinkValid(l,a,b))throw Error('Stale portal');}catch{stale.push({from:l.from?.mapId??null,to:l.to?.mapId??null,label:l.from?.label??''});continue}
  // Special crossings and transport do not prove an ordinary area entrance.
  if(l.kind||l.section||a.id===b.id)continue;
  const k=JSON.stringify([key(a.region,a.title),key(b.region,b.title)]),hits=pairs.get(k)||[];
  const terrain=(m,p)=>m.tileGrid.cells[p.row*m.tileGrid.cols+p.col],f=terrain(a,l.from),z=terrain(b,l.to),reviewed=x=>!['unknown','blocked'].includes(x)&&!T.terrain[x]?.complex;
  hits.push({index,pair:portalPairKey(l),from:l.from,to:l.to,terrain:[f,z],reviewed:reviewed(f)&&reviewed(z),requires:Array.isArray(l.requires)?l.requires:null,routeReference:l.routeReference??null});pairs.set(k,hits)
 }
 const rows=[],regions=new Map();
 for(const e of graph.edges){
  const a=graph.byId.get(e.from),from=key(a.region,a.name),to=key(e.region,e.name),sources=titles.get(from)||[],destinations=titles.get(to)||[],matches=pairs.get(JSON.stringify([from,to]))||[];
  const refKey=connectionKey(e);const checked=matches.map(m=>({...m,requirementsMet:e.requires!==null&&m.requires!==null&&e.requires.every(x=>m.requires.some(y=>abilityKey(x)===abilityKey(y)))}));const confirmed=checked.filter(m=>m.reviewed&&m.requirementsMet&&m.routeReference?.key===refKey&&typeof m.routeReference.note==='string'&&m.routeReference.note.trim());
  let status=!sources.length||!destinations.length?'Missing map title candidate':!sources.some(x=>x.grid)||!destinations.some(x=>x.grid)?'Missing valid grid':!sources.some(x=>x.portals)||!destinations.some(x=>x.portals)?'Missing portal markers':!matches.length?'Missing directed link':matches.some(x=>x.reviewed)?'Title-matched link candidate':'Link terrain needs review';
  if(confirmed.length)status='Player-confirmed reference link';
  const row={key:refKey,from:e.from,fromName:a.name,region:a.region,to:e.to,toName:e.name,toRegion:e.region,direction:e.direction,requires:e.requires,status,sources,destinations,matches:checked,confirmed:confirmed.length,ambiguous:sources.length>1||destinations.length>1};rows.push(row);
  const r=regions.get(a.region)||{region:a.region,total:0,missingMaps:0,missingGrids:0,missingPortals:0,missingLinks:0,terrainReview:0,candidates:0,confirmed:0,ambiguous:0};r.total++;r[{'Missing map title candidate':'missingMaps','Missing valid grid':'missingGrids','Missing portal markers':'missingPortals','Missing directed link':'missingLinks','Link terrain needs review':'terrainReview','Title-matched link candidate':'candidates','Player-confirmed reference link':'confirmed'}[status]]++;if(row.ambiguous)r.ambiguous++;regions.set(a.region,r)
 }
 return {rows,regions:[...regions.values()].sort((a,b)=>a.region.localeCompare(b.region)),stale};
}
// Audit the exact incoming and outgoing directed links for a chosen map, not merely its name.
function throughPortals(maps,links,mapId,T){
 const by=new Map(maps.map(m=>[m.id,m])),map=by.get(mapId);if(!map)throw Error('Choose a current map');T.validate(map.tileGrid);
 const same=(a,b)=>['mapId','col','row','kind','label','revision'].every(k=>(a[k]??null)===(b[k]??null));
 const valid=l=>{try{return same(T.portalRef(by.get(l.from.mapId),l.from),l.from)&&same(T.portalRef(by.get(l.to.mapId),l.to),l.to)&&Array.isArray(l.requires)}catch{return false}};
 const incoming=[],outgoing=[],local=[],stale=[];
 for(const [index,l] of links.entries()){
  if(l.from?.mapId!==mapId&&l.to?.mapId!==mapId)continue;
  if(!valid(l)){stale.push(index);continue}
  if(l.from.mapId===mapId&&l.to.mapId===mapId){if(l.kind&&!['Fly','Teleport','Dig'].includes(l.kind))local.push(l);continue}
  if(l.kind||l.section)continue;
  const row={index,pair:portalPairKey(l),from:l.from,to:l.to,requires:l.requires.slice()};
  if(l.to.mapId===mapId)incoming.push(row);if(l.from.mapId===mapId)outgoing.push(row);
 }
 return {map,incoming,outgoing,local,stale};
}
function auditThrough(maps,links,mapId,inPair,outPair,T,access=[],avoidTrainers=false,avoidEncounters=false,now=Date.now()){
 const q=throughPortals(maps,links,mapId,T),a=q.incoming.filter(x=>x.pair===inPair),b=q.outgoing.filter(x=>x.pair===outPair);
 if(a.length!==1||b.length!==1)throw Error('Choose unique current arrival and departure links');
 const incoming=a[0],outgoing=b[0],by=new Map(maps.map(m=>[m.id,m])),abilities=m=>new Set((Array.isArray(access)?access:access.byRegion?.[m.region]||[]).map(abilityKey)),missing=(l)=>l.requires.filter(x=>!abilities(by.get(l.from.mapId)).has(abilityKey(x)));
 const missingArrival=missing(incoming),missingDeparture=missing(outgoing),r=T.multiFind([q.map],q.local,incoming.to,outgoing.from,access,avoidTrainers,avoidEncounters,now);
 return {incoming,outgoing,missingArrival,missingDeparture,stale:q.stale.length,result:r,localReachable:r.status==='Connected',requirementsMet:!missingArrival.length&&!missingDeparture.length};
}
// Compare a proposed shared tile coordinate between two reviewed sections without assuming overlap proves identity.
function sectionOverlap(a,b,first,second,T){
 if(!a||!b||a.id===b.id||norm(a.region)!==norm(b.region)||norm(a.title)!==norm(b.title)||!T.sameFloor(a,b))throw Error('Choose two different sections of the same named area and floor');
 const g=T.validate(a.tileGrid),h=T.validate(b.tileGrid),inside=(p,m)=>p&&Number.isInteger(p.col)&&Number.isInteger(p.row)&&p.col>=0&&p.row>=0&&p.col<m.cols&&p.row<m.rows;
 if(!inside(first,g)||!inside(second,h))throw Error('Choose valid corresponding tile coordinates');
 const dx=first.col-second.col,dy=first.row-second.row,left=Math.max(0,dx),top=Math.max(0,dy),right=Math.min(g.cols,dx+h.cols),bottom=Math.min(g.rows,dy+h.rows);
 let agree=0,unknown=0,conflicts=0;const differences=[];
 for(let row=top;row<bottom;row++)for(let col=left;col<right;col++){
  const x=g.cells[row*g.cols+col],y=h.cells[(row-dy)*h.cols+col-dx];
  if(x==='unknown'||y==='unknown')unknown++;else if(x===y)agree++;else{conflicts++;if(differences.length<100)differences.push({first:{col,row,terrain:x},second:{col:col-dx,row:row-dy,terrain:y}})}
 }
 return {dx,dy,overlap:(right-left)*(bottom-top),agree,unknown,conflicts,differences,status:conflicts?'Conflicting terrain':agree<4?'Insufficient reviewed overlap':'Compatible terrain candidate'};
}
// A non-destructive composite of two confirmed coordinate sections. No route entities are transferred.
function sectionComposite(a,b,first,second,T,confirmed){
 if(confirmed!==true)throw Error('Confirm corresponding physical tiles before building a composite');
 const q=sectionOverlap(a,b,first,second,T);if(q.status!=='Compatible terrain candidate')throw Error('Resolve conflicts and review at least four matching tiles first');
 const g=T.validate(a.tileGrid),h=T.validate(b.tileGrid),left=Math.min(0,q.dx),top=Math.min(0,q.dy),cols=Math.max(g.cols,q.dx+h.cols)-left,rows=Math.max(g.rows,q.dy+h.rows)-top,grid=T.create(cols,rows),coverage=Array(cols*rows).fill(0);
 for(const [source,ox,oy,bit] of [[g,-left,-top,1],[h,q.dx-left,q.dy-top,2]])for(let y=0;y<source.rows;y++)for(let x=0;x<source.cols;x++){
  const i=(y+oy)*cols+x+ox,t=source.cells[y*source.cols+x];coverage[i]|=bit;
  if(t!=='unknown'){if(grid.cells[i]!=='unknown'&&grid.cells[i]!==t)throw Error('Conflicting reviewed terrain');grid.cells[i]=t}
 }
 return {grid:T.validate(grid),coverage,origin:{col:left,row:top},offsets:[{mapId:a.id,col:-left,row:-top,revision:g.revision??null},{mapId:b.id,col:q.dx-left,row:q.dy-top,revision:h.revision??null}],classified:grid.cells.filter(x=>x!=='unknown').length,uncovered:coverage.filter(x=>!x).length,unknown:grid.cells.filter(x=>x==='unknown').length};
}
// Resolve reviewed coordinate bridges as undirected spatial constraints, not travel permissions.
function sectionNetwork(maps,links,rootId,T,confirmed){
 if(confirmed!==true||!Array.isArray(maps)||!Array.isArray(links)||links.length>1000)throw Error('Confirm reviewed shared-section links');
 const by=new Map(maps.map(m=>[m.id,m])),root=by.get(rootId);if(!root||by.size!==maps.length)throw Error('Invalid map selection');
 const positions=new Map([[rootId,{col:0,row:0}]]),queue=[rootId],adj=new Map(),stale=[];
 const same=m=>m&&m.region===root.region&&m.title===root.title&&T.sameFloor(m,root);
 const portal=(m,p)=>p&&p.revision===(m.tileGrid.revision??null)&&m.tileGrid.portals.some(x=>x.col===p.col&&x.row===p.row&&x.kind===p.kind&&x.label===p.label);
 const add=(id,e)=>{if(!adj.has(id))adj.set(id,[]);adj.get(id).push(e)};
 for(const l of links){if(!l.section)continue;const a=by.get(l.from?.mapId),b=by.get(l.to?.mapId);if(!same(a)||!same(b))continue;
 T.validate(a.tileGrid);T.validate(b.tileGrid);
 if(!portal(a,l.from)||!portal(b,l.to)||!T.sectionLinkValid(l,a,b)){stale.push([a.id,b.id]);continue}
 add(a.id,{id:b.id,dx:l.section.dx,dy:l.section.dy});add(b.id,{id:a.id,dx:-l.section.dx,dy:-l.section.dy});
 }
 for(let i=0;i<queue.length;i++){const id=queue[i],p=positions.get(id);for(const e of adj.get(id)||[]){const next={col:p.col+e.dx,row:p.row+e.dy},old=positions.get(e.id);if(old){if(old.col!==next.col||old.row!==next.row)throw Error('Inconsistent section coordinate cycle; review links')}else{positions.set(e.id,next);queue.push(e.id);if(queue.length>12)throw Error('Composite supports up to 12 connected sections')}}}
 if(stale.some(pair=>pair.some(id=>positions.has(id))))throw Error('Stale section link touches this group; review or remove it');
 if(queue.length<2)throw Error('Link at least two reviewed sections first');
 const parts=queue.map(id=>({id,...positions.get(id),g:T.validate(by.get(id).tileGrid)}));
 const left=Math.min(...parts.map(p=>p.col)),top=Math.min(...parts.map(p=>p.row)),right=Math.max(...parts.map(p=>p.col+p.g.cols)),bottom=Math.max(...parts.map(p=>p.row+p.g.rows)),grid=T.create(right-left,bottom-top),coverage=Array(grid.cells.length).fill(0),offsets=[];
 for(const p of parts){const col=p.col-left,row=p.row-top;offsets.push({mapId:p.id,col,row,revision:p.g.revision??null});for(let y=0;y<p.g.rows;y++)for(let x=0;x<p.g.cols;x++){const i=(row+y)*grid.cols+col+x,t=p.g.cells[y*p.g.cols+x];coverage[i]++;if(t==='unknown')continue;if(grid.cells[i]!=='unknown'&&grid.cells[i]!==t)throw Error('Conflicting terrain between connected sections');grid.cells[i]=t}}
 return {grid:T.validate(grid),coverage,coverageMeaning:'Number of source section bounds covering each tile',origin:{col:left,row:top},offsets,classified:grid.cells.filter(x=>x!=='unknown').length,uncovered:coverage.filter(x=>!x).length,unknown:grid.cells.filter(x=>x==='unknown').length};
}
// Read-only projection: spatial alignment never adds or reverses a travel edge.
function sectionProjection(plan,maps,route,T){
 const g=T.validate(plan.grid),by=new Map(maps.map(m=>[m.id,m])),offsets=new Map(),sections=[],markers=[];
 if(!Array.isArray(plan.offsets)||plan.offsets.length<2||plan.offsets.length>12)throw Error('Choose a reviewed section group');
 for(const o of plan.offsets){
  const m=by.get(o.mapId),h=T.validate(m?.tileGrid);
  if(offsets.has(o.mapId)||o.revision!==(h.revision??null)||!Number.isInteger(o.col)||!Number.isInteger(o.row)||o.col<0||o.row<0||o.col+h.cols>g.cols||o.row+h.rows>g.rows)throw Error('Stale composite coordinates');
  offsets.set(o.mapId,o);sections.push({id:m.id,col:o.col,row:o.row,cols:h.cols,rows:h.rows,title:m.title,floor:m.floor||''});
  for(const [index,p] of (m.markers||[]).entries()){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)continue;
   markers.push({mapId:m.id,index,label:p.label,kind:p.kind,x:o.col+p.x*h.cols,y:o.row+p.y*h.rows});
  }
 }
 const segments=[];let outside=0,previous=null;
 const crossings=new Set((route?.crossings||[]).map(x=>x.step));
 for(const [step,p] of (route?.steps||[]).entries()){
  const o=offsets.get(p.mapId),m=by.get(p.mapId);
  if(!o){outside++;previous=null;continue}
  if(!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=m.tileGrid.cols||p.row>=m.tileGrid.rows)throw Error('Route contains a stale tile');
  const point={x:o.col+p.col+.5,y:o.row+p.row+.5},last=segments.at(-1);
  if(previous===p.mapId&&last&&!crossings.has(step)&&Math.abs(last.points.at(-1).x-point.x)+Math.abs(last.points.at(-1).y-point.y)===1)last.points.push(point);else segments.push({mapId:p.mapId,points:[point]});
  previous=p.mapId;
 }
 return {cols:g.cols,rows:g.rows,sections,markers,segments,outside};
}
// Bounded image/terrain registration at integer tile offsets; does not require portal markers.
function sectionImageSearch(a,b,readA,readB,T){
 if(!a||!b||a.id===b.id||a.region!==b.region||a.title!==b.title||!T.sameFloor(a,b))throw Error('Choose two sections of the same area and floor');
 const g=T.validate(a.tileGrid),h=T.validate(b.tileGrid);
 if(g.cells.length*h.cells.length>4000000)throw Error('Search exceeds four million tile pairs; use smaller sections or manual alignment');
 const cache=(grid,read)=>grid.cells.map((_,i)=>{const s=read(i%grid.cols,Math.floor(i/grid.cols));if(s===null)return null;if(!Array.isArray(s)||s.length!==48||s.some(v=>!Number.isInteger(v)||v<0||v>255))throw Error('Invalid tile image descriptor');return s});
 const u=cache(g,readA),v=cache(h,readB),ranks=[];
 for(let dy=1-h.rows;dy<g.rows;dy++)for(let dx=1-h.cols;dx<g.cols;dx++){
  const left=Math.max(0,dx),top=Math.max(0,dy),right=Math.min(g.cols,dx+h.cols),bottom=Math.min(g.rows,dy+h.rows),area=(right-left)*(bottom-top);
  if(area<8||area<Math.min(g.cells.length,h.cells.length)*.2)continue;
  let sum=0,visible=0,agree=0,conflicts=0,anchor=null;const colors=new Set();
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
   const i=y*g.cols+x,j=(y-dy)*h.cols+x-dx,s=u[i],t=v[j],k=g.cells[i],l=h.cells[j];
   if(k!=='unknown'&&l!=='unknown'){if(k!==l)conflicts++;else agree++}
   if(!s||!t)continue;let d=0;for(let n=0;n<48;n++)d+=Math.abs(s[n]-t[n]);sum+=d/(48*255);visible++;colors.add(s.filter((_,n)=>n%6===0).map(n=>Math.floor(n/32)).join(','));if(!anchor&&k!=='unknown'&&k===l)anchor={first:{col:x,row:y},second:{col:x-dx,row:y-dy}};
  }
  if(conflicts||visible<8||visible/area<.65||colors.size<3)continue;
  ranks.push({dx,dy,error:sum/visible,visible,agree,area,distinct:colors.size,first:anchor?.first||{col:left,row:top},second:anchor?.second||{col:left-dx,row:top-dy}});
 }
 ranks.sort((a,b)=>a.error-b.error||b.visible-a.visible);const best=ranks[0],second=ranks[1];
 return {status:!best?'No distinctive compatible overlap':best.error>.08?'No close image match':second&&second.error-best.error<.025?'Ambiguous overlap':'Image overlap candidate — manual review',total:ranks.length,candidates:ranks.slice(0,5)};
}
// Compare only reviewed, marked portal pairs with matching ordinary terrain.
// Matching terrain is a candidate, never proof of the same physical tile.
function sectionCandidates(a,b,T){
 if(!a||!b||a.id===b.id||norm(a.region)!==norm(b.region)||norm(a.title)!==norm(b.title)||!T.sameFloor(a,b))throw Error('Choose different sections of the same named area and floor');
 const g=T.validate(a.tileGrid),h=T.validate(b.tileGrid),p=g.portals||[],q=h.portals||[];
 if(p.length*q.length>100)throw Error('Too many marked tile pairs; compare a specific shared tile instead');
 const rows=[],offsets=new Map();
 for(const first of p)for(const second of q){
 const x=g.cells[first.row*g.cols+first.col],y=h.cells[second.row*h.cols+second.col];
 if(x!==y||!['walk','grass'].includes(x))continue;
 const key=JSON.stringify([first.col-second.col,first.row-second.row]);
 let r=offsets.get(key);if(!r){r=sectionOverlap(a,b,first,second,T);offsets.set(key,r)}
 if(r.status!=='Compatible terrain candidate')continue;
 const kinds=new Set();for(let row=Math.max(0,r.dy);row<Math.min(g.rows,r.dy+h.rows);row++)for(let col=Math.max(0,r.dx);col<Math.min(g.cols,r.dx+h.cols);col++){const t=g.cells[row*g.cols+col];if(t!=='unknown'&&t===h.cells[(row-r.dy)*h.cols+col-r.dx])kinds.add(t)}
 rows.push({first:{col:first.col,row:first.row},second:{col:second.col,row:second.row},dx:r.dx,dy:r.dy,agree:r.agree,unknown:r.unknown,overlap:r.overlap,distinctTerrain:kinds.size});
 }
 rows.sort((a,b)=>b.distinctTerrain-a.distinctTerrain||b.agree-a.agree||a.unknown-b.unknown);
 const distinctOffsets=new Set(rows.map(r=>JSON.stringify([r.dx,r.dy]))).size;
 return {pairs:p.length*q.length,distinctOffsets,status:!rows.length?'No compatible marked pairs':distinctOffsets>1?'Multiple possible offsets — manual review':rows[0].distinctTerrain<2?'Repeated terrain — manual review':'Compatible offset candidate — manual review',candidates:rows.slice(0,20),total:rows.length};
}
function makeSectionLinks(a,b,first,second,T,links,note,confirmed,reverse=false){
 if(confirmed!==true||typeof note!=='string'||!note.trim()||note.length>500)throw Error('Confirm the same physical tile in both sections and describe evidence');
 const q=sectionOverlap(a,b,first,second,T);if(q.status!=='Compatible terrain candidate')throw Error('Resolve overlapping terrain conflicts and review at least four matching tiles');
 const from=T.portalRef(a,first),to=T.portalRef(b,second),link={from,to,requires:[],section:{dx:q.dx,dy:q.dy,note:note.trim()}};
 if(!T.sectionLinkValid(link,a,b))throw Error('Choose matching reviewed ordinary terrain at marked shared tiles');
 const next=[link,...(reverse===true?[{from:to,to:from,requires:[],section:{dx:-q.dx,dy:-q.dy,note:note.trim()}}]:[])];
 if(links.length+next.length>1000||next.some(x=>links.some(l=>portalPairKey(l)===portalPairKey(x))))throw Error('Connection limit or duplicate directed pair');
 return next;
}
function movementTrace(map,session,points,T){
 const g=T.validate(map?.tileGrid);if(typeof session!=='string'||!session.trim()||session.length>120||!Array.isArray(points)||points.length<2||points.length>500)throw Error('Enter 2–500 observed positions from one recording');
 const rows=points.map((p,i)=>{if(!Number.isFinite(p.seconds)||p.seconds<0||i&&p.seconds<=points[i-1].seconds||!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows)throw Error('Positions must be in bounds and strictly chronological');return {seconds:p.seconds,col:p.col,row:p.row}});
 let adjacent=0,gaps=0,stationary=0,conflicts=0;const transitions=[];
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],dx=b.col-a.col,dy=b.row-a.row,d=Math.abs(dx)+Math.abs(dy),direction=d===1?(dx===1?'East':dx===-1?'West':dy===1?'South':'North'):null,terrain=g.cells[b.row*g.cols+b.col],origin=g.cells[a.row*g.cols+a.col];let status=d===0?'Stationary':d===1?'Adjacent observation':'Unobserved intermediate movement';
 if(d===0)stationary++;else if(d===1)adjacent++;else gaps++;
 if(d===1&&(['blocked','unknown'].includes(terrain)||['blocked','unknown'].includes(origin)||T.terrain[terrain]?.complex||T.terrain[origin]?.complex||['north','east','south','west'].includes(origin)&&origin!==direction.toLowerCase())){status='Terrain or direction needs review';conflicts++}
 transitions.push({from:a,to:b,direction,status,terrain,requires:T.terrain[terrain]?.requires||[]});
 }
 return {session,mapId:map.id,revision:g.revision??null,points:rows,transitions,adjacent,gaps,stationary,conflicts};
}
// Position evidence and terrain classification are separate axes. Never interpolate gaps.
function movementCoverage(map,traces,positions,T){
 const g=T.validate(map.tileGrid),revision=g.revision??null,visited=new Set(),edges=new Set(),stale={traces:0,positions:0},issues=[];
 const accept=p=>p&&Number.isInteger(p.col)&&Number.isInteger(p.row)&&p.col>=0&&p.row>=0&&p.col<g.cols&&p.row<g.rows;
 const index=p=>p.row*g.cols+p.col;
 for(const p of positions||[]){if(p.mapId!==map.id)continue;if(p.revision!==revision){stale.positions++;continue}if(accept(p))visited.add(index(p))}
 for(const t of traces||[]){if(t.mapId!==map.id)continue;if(t.revision!==revision){stale.traces++;continue}
 let r;try{r=movementTrace(map,t.session,t.points,T)}catch{issues.push('Invalid movement trace');continue}
 for(const p of r.points)visited.add(index(p));
 for(const e of r.transitions)if(e.direction)edges.add(index(e.from)+':'+index(e.to));
 }
 const counts={observedPositions:visited.size,classifiedUnvisited:0,unknownUnvisited:0,observedUnknown:0,observedBlocked:0,observedClassified:0,adjacentPairs:edges.size};
 const frontier=new Set(),flags=[];
 for(let i=0;i<g.cells.length;i++){
 const terrain=g.cells[i];if(!visited.has(i)){if(terrain==='unknown')counts.unknownUnvisited++;else counts.classifiedUnvisited++;continue}
 if(terrain==='unknown'){counts.observedUnknown++;flags.push({col:i%g.cols,row:Math.floor(i/g.cols),reason:'Observed position on unclassified tile'})}
 else if(terrain==='blocked'){counts.observedBlocked++;flags.push({col:i%g.cols,row:Math.floor(i/g.cols),reason:'Observed position conflicts with blocked classification'})}
 else counts.observedClassified++;
 const x=i%g.cols,y=Math.floor(i/g.cols);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,j=ny*g.cols+nx;if(nx>=0&&ny>=0&&nx<g.cols&&ny<g.rows&&!visited.has(j)&&g.cells[j]==='unknown')frontier.add(j)}
 }
 return {counts,stale,issues,flags,observed:[...visited].sort((a,b)=>a-b).map(i=>({col:i%g.cols,row:Math.floor(i/g.cols),terrain:g.cells[i]})),frontierCount:frontier.size,frontier:[...frontier].slice(0,100).map(i=>({col:i%g.cols,row:Math.floor(i/g.cols)})),meaning:'Confirmed positions only; adjacent observations are not proof of an uninterrupted step. Unknown and visually classified tiles remain distinct. No terrain or routes changed.'};
}
// A reviewed occupied tile is not automatically ordinary ground. The operator must confirm the actual terrain.
function classifyObservedTerrain(map,traces,positions,input,T){
 const g=T.validate(map.tileGrid),r=movementCoverage(map,traces,positions,T),allowed=['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf','dark-cave'];
 if(input.confirmed!==true||!Array.isArray(input.tiles)||!input.tiles.length||input.tiles.length>100||!allowed.includes(input.terrain))throw Error('Confirm 1–100 observed tiles and their actual terrain');
 const observed=new Set(r.observed.filter(p=>p.terrain==='unknown').map(p=>p.row*g.cols+p.col)),indices=new Set();
 for(const p of input.tiles){if(!p||!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.col>=g.cols||p.row<0||p.row>=g.rows)throw Error('Invalid tile');const i=p.row*g.cols+p.col;if(!observed.has(i)||indices.has(i))throw Error('Only distinct currently unclassified, reviewed positions can be changed');indices.add(i)}
 const cells=g.cells.slice();for(const i of indices)cells[i]=input.terrain;
 return {grid:T.validate({...g,cells}),changed:indices.size};
}
function reviewedPosition(map,sample,p,confirmed,T){
 if(confirmed!==true||!sample||typeof sample.id!=='string'||!sample.id||typeof sample.sessionId!=='string'||!sample.sessionId||sample.sessionId.length>120||!Number.isFinite(sample.seconds)||sample.seconds<0)throw Error('Confirm exact recording position');
 const g=T.validate(map.tileGrid);if(!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows)throw Error('Position outside grid');
 return {sampleId:sample.id,sessionId:sample.sessionId,seconds:sample.seconds,mapId:map.id,revision:g.revision??null,col:p.col,row:p.row};
}
function sampleTrace(map,positions,session,T){
 const g=T.validate(map.tileGrid),points=positions.filter(p=>p.mapId===map.id&&p.sessionId===session&&p.revision===(g.revision??null)).sort((a,b)=>a.seconds-b.seconds);
 if(new Set(points.map(p=>p.seconds)).size!==points.length)throw Error('Conflicting positions at the same recording time');
 return movementTrace(map,session,points,T);
}
function trainerPatrol(map,input,T){
 const g=T.validate(map.tileGrid),name=String(input.name||'').trim(),session=String(input.session||'').trim(),points=input.points;
 if(input.confirmed!==true||!name||name.length>100||!session||session.length>120||!Array.isArray(points)||!points.length||points.length>100)throw Error('Confirm actual trainer poses and measured sight ranges');
 let next=g;const poses=[];
 for(const [i,p] of points.entries()){
  if(!Number.isFinite(p.seconds)||p.seconds<0||i&&p.seconds<=points[i-1].seconds||!Number.isInteger(p.col)||!Number.isInteger(p.row)||!Number.isInteger(p.range)||p.range<0||p.range>20||p.facing==='unknown'&&p.range!==0)throw Error('Use chronological observed trainer poses, unknown facing with zero range');
  next=T.trainerEdit(next,name,p,p.facing,p.range);poses.push({seconds:p.seconds,col:p.col,row:p.row,facing:p.facing,range:p.range});
 }
 return {grid:next,evidence:{mapId:map.id,revision:g.revision??null,name,session,poses}};
}
// A patrol's name alone is not an identity. Require one exact checkpoint,
// a unique canonical name in the area, a matching grid revision and anchor.
function guidePatrolTarget(route,map,link,anchor,evidence){
 const entry=link?.entry,g=map?.tileGrid;
 if(!link?.valid||!g||link.mapId!==map.id||link.key!==checkpointKey(route,'trainers',entry?.id)||!entry?.name||!anchor||
    (route.trainers||[]).filter(x=>norm(x.name)===norm(entry.name)).length!==1)return false;
 return (Array.isArray(evidence)?evidence:[]).some(r=>{
  if(r?.mapId!==map.id||r.revision!==(g.revision??null)||norm(r.name)!==norm(entry.name)||!r.session||!Array.isArray(r.poses))return false;
  const points=r.poses.filter(p=>p&&Number.isInteger(p.col)&&Number.isInteger(p.row)&&p.col>=0&&p.row>=0&&p.col<g.cols&&p.row<g.rows);
  return points.some(p=>p.col===anchor.col&&p.row===anchor.row)&&points.some(p=>p.col!==anchor.col||p.row!==anchor.row);
 });
}

function obstacleEvidence(map,p,before,after,R,T,confirmed,note){
 const g=T.validate(map.tileGrid),type=g.cells[p.row*g.cols+p.col],labels={'cut-tree':'Cut tree','smash-rock':'Rock Smash rock','strength-boulder':'Strength boulder',blocked:'Other blocked terrain'};
 if(confirmed!==true||!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows||!labels[type]||typeof note!=='string'||!note.trim()||note.length>300)throw Error('Confirm a reviewed obstacle tile and evidence note');
 const a=R.reviewKey(before),b=R.reviewKey(after),x=before.identity,y=after.identity;
 if(x.kind!=='obstacle'||y.kind!=='obstacle'||x.obstacleType!==labels[type]||y.obstacleType!==labels[type]||x.state!=='Present'||y.state!=='Cleared'||before.sessionId!==after.sessionId||after.seconds<=before.seconds||after.seconds-before.seconds>600)throw Error('Select same-session present then cleared reviews of the correct obstacle');
 return {mapId:map.id,revision:g.revision??null,col:p.col,row:p.row,terrain:type,session:before.sessionId,first:before.seconds,last:after.seconds,keys:[a,b],note:note.trim()};
}
function exactMarkerCandidates(routes,maps,map,marker){
 const used=new Set(maps.flatMap(x=>x.markers.map(y=>y.routeCheckpoint).filter(Boolean)));
 return markerOptions(routes,map,marker).filter(x=>norm(x.route.name)===norm(map.title)&&norm(x.entry.name)===norm(marker.label)&&!used.has(x.key)&&x.entry.identityUnknown!==true);
}
// Union of known names, not a claim of complete geography. Full official location strings are retained.
// Regional index leads only; not proof of implemented areas, access, floors or complete geography.
const regionalIndex={
  "Kanto": {
    "source": "https://pokemmo.shoutwiki.com/wiki/Kanto",
    "routes": [
      1,
      25
    ],
    "names": "Pallet Town|Viridian City|Pewter City|Cerulean City|Vermilion City|Lavender Town|Celadon City|Fuchsia City|Saffron City|Cinnabar Island|Cerulean Cave|Diglett's Cave|Indigo Plateau|Mt. Moon|Pokémon Mansion|Pokémon Tower|Power Plant|Rock Tunnel|Rocket Game Corner|Safari Zone|Seafoam Islands|Silph Co.|Victory Road|Viridian Forest|S.S. Anne|Underground Route 5-6|Underground Route 7-8"
  },
  "Johto": {
    "source": "https://pokemmo.shoutwiki.com/wiki/Johto",
    "routes": [
      26,
      48
    ],
    "names": "New Bark Town|Cherrygrove City|Violet City|Azalea Town|Goldenrod City|Ecruteak City|Olivine City|Cianwood City|Mahogany Town|Blackthorn City|Safari Zone Gate|Frontier Access|Dark Cave|Sprout Tower|Ruins of Alph|Union Cave|Slowpoke Well|Ilex Forest|Goldenrod Radio Tower|Global Terminal|Goldenrod Tunnel|National Park|Pokéathlon Dome|Bell Tower|Bellchime Trail|Burned Tower|Moomoo Farm|Glitter Lighthouse|Battle Frontier|Cliff Edge Gate|Cliff Cave|Embedded Tower|Safari Zone (Johto)|Whirl Islands|Mt. Mortar|Lake of Rage|Team Rocket HQ|Ice Path|Dragon's Den|Tohjo Falls|Victory Road|Mt. Silver"
  },
  "Hoenn": {
    "source": "https://pokemmo.shoutwiki.com/wiki/Hoenn",
    "routes": [
      101,
      134
    ],
    "names": "Littleroot Town|Oldale Town|Petalburg City|Rustboro City|Dewford Town|Slateport City|Mauville City|Verdanturf Town|Fallarbor Town|Lavaridge Town|Fortree City|Lilycove City|Mossdeep City|Sootopolis City|Pacifidlog Town|Ever Grande City|Petalburg Woods|Rusturf Tunnel|Granite Cave|New Mauville|Mt. Chimney|Fiery Path|Cave of Origin|Scorched Slab|Safari Zone|Seafloor Cavern|Sealed Chamber|Meteor Falls|Shoal Cave|Mt. Pyre|Jagged Pass|Sky Pillar|Abandoned Ship|Trainer Hill|Battle Frontier (Hoenn)|Artisan Cave|Desert Underpass|Mirage Tower|Underwater"
  },
  "Sinnoh": {
    "source": "https://pokemmo.fandom.com/wiki/Sinnoh",
    "routes": [
      201,
      230
    ],
    "names": "Twinleaf Town|Sandgem Town|Jubilife City|Oreburgh City|Floaroma Town|Eterna City|Hearthome City|Solaceon Town|Veilstone City|Pastoria City|Celestic Town|Canalave City|Snowpoint City|Sunyshore City|Pokémon League|Fight Area|Survival Area|Resort Area|Oreburgh Gate|Oreburgh Mine|Oreburgh Mining Museum|Ravaged Path|Floaroma Meadow|Valley Windworks|Eterna Forest|Old Chateau|Wayward Cave|Snowpoint Temple"
  },
  "Unova": {
    "source": "https://pokemmo.shoutwiki.com/wiki/Unova",
    "routes": [
      1,
      18
    ],
    "names": "Nuvema Town|Accumula Town|Striaton City|Nacrene City|Castelia City|Nimbasa City|Driftveil City|Mistralton City|Icirrus City|Opelucid City|Pokémon League|Lacunosa Town|Undella Town|Black City|Anville Town|P2 Laboratory|Dreamyard|Wellspring Cave|Pinwheel Forest|Skyarrow Bridge|Desert Resort|Relic Castle|Driftveil Drawbridge|Cold Storage|Mistralton Cave|Chargestone Cave|Celestial Tower|Twist Mountain|Dragonspiral Tower|Moor of Icirrus|Tubeline Bridge|Challenger's Cave|Victory Road|Village Bridge|Giant Chasm|Undella Bay|Abundant Shrine|Poké Transfer Lab|Marvelous Bridge|Lostlorn Forest"
  }
};
function regionalInventory(routes,species,maps,regionData,hmEntries,T,includeIndex=false){
 const normKey=(region,name)=>JSON.stringify([region,norm(name)]),rows=new Map(),add=(region,name,source)=>{
  if(typeof region!=='string'||!Object.hasOwn(regionData,region)||typeof name!=='string'||!name.trim())return null;
  const key=normKey(region,name),r=rows.get(key)||{key,region,name,sources:[],maps:[],routes:[],hm:[],floors:[],speciesIds:[]};if(!r.sources.includes(source))r.sources.push(source);rows.set(key,r);return r;
 };
 for(const [region,d] of Object.entries(regionData))for(const name of d.places||[])add(region,name,'Milestone checklist');
 if(includeIndex)for(const [region,d] of Object.entries(regionalIndex)){for(const name of [...d.names.split('|'),...Array.from({length:d.routes[1]-d.routes[0]+1},(_,i)=>'Route '+(d.routes[0]+i))]){const r=add(region,name,'Community region index — candidate');if(r)r.indexSource=d.source}}
 for(const p of species||[])for(const l of p.locations||[]){const base=l.location_name||l.location_name_full,full=l.location_name_full||base,r=add(l.region_name,base,'Official encounters');if(!r)continue;if(full!==base&&!r.floors.includes(full))r.floors.push(full);if(!r.speciesIds.includes(p.id))r.speciesIds.push(p.id)}
 for(const r of routes){const z=add(r.region,r.name,'Route reference');if(z)z.routes.push(r.id);for(const e of r.connections||[])add(e.region||r.region,e.name,e.referenceOnly===true?'Source-only landmark':'Listed destination')}
 for(const h of hmEntries||[]){const z=add(h.region,h.location,'HM acquisition reference');if(z)z.hm.push({ability:h.ability,status:h.status,badge:h.badgeName||null})}
 for(const m of maps||[]){const z=add(m.region,m.title,'Private atlas');if(!z)continue;let reviewed=0,total=0;try{const g=T.validate(m.tileGrid);total=g.cells.length;reviewed=g.cells.filter(x=>x!=='unknown').length}catch{}z.maps.push({id:m.id,floor:m.floor||'',reviewed,total})}
 const list=[...rows.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name)),regions=[];
 for(const [region] of Object.entries(regionData)){const a=list.filter(x=>x.region===region);regions.push({region,areas:a.length,reference:a.filter(x=>x.routes.length).length,mapped:a.filter(x=>x.maps.length).length,classified:a.filter(x=>x.maps.some(m=>m.total&&m.reviewed===m.total)).length,missingReference:a.filter(x=>!x.routes.length).length,missingMaps:a.filter(x=>!x.maps.length).length})}
 return {rows:list,regions,officialSpeciesAvailable:Array.isArray(species)&&species.length>0};
}
// Combined local/reference coverage. Counts are record counts, never a claim of
// complete physical coverage or current player reachability.
// Read-only floor navigator. Floor labels are grouping metadata, never inferred links.
// A cursor indexes route visits, not unique maps, so revisits stay distinct.
function manualNavigationPoint(map,p,T,now=Date.now()){
 const g=T.validate(map?.tileGrid);if(typeof map.id!=='string'||!map.id||typeof g.revision!=='string'||!g.revision||!Number.isFinite(now)||now<=0)throw Error('Choose a current calibrated grid with a revision');
 T.center(g,p);
 return {mapId:map.id,revision:g.revision,cols:g.cols,rows:g.rows,col:p.col,row:p.row,at:now};
}
function manualNavigationStatus(point,maps,T){
 if(!point)return {status:'Not recorded',current:false};
 const map=maps.find(m=>m.id===point.mapId);try{const p=manualNavigationPoint(map,point,T,point.at);if(p.revision!==point.revision||p.cols!==point.cols||p.rows!==point.rows)throw Error('Grid changed');
 return {status:'Manually recorded',current:true,point:p,terrain:map.tileGrid.cells[p.row*p.cols+p.col],mapId:map.id}}catch{return {status:'Map or grid changed — record again',current:false}}
}
function manualRouteMatches(point,route,maps,T,now=Date.now()){
 const p=manualNavigationStatus(point,maps,T);if(!p.current)return [];
 const q=routeVisitCursor(route,maps,T,0,now);if(!q)return [];
 return q.visits.flatMap((v,index)=>v.mapId===point.mapId?v.points.flatMap((x,i)=>x.col===point.col&&x.row===point.row?[{visit:index,step:v.start+i,remaining:route.steps.length-1-v.start-i}]:[]):[]);
}
function resumeManualNavigation(maps,links,position,destination,T,access,settings={},now=Date.now()){
 const a=manualNavigationStatus(position,maps,T),b=manualNavigationStatus(destination,maps,T);
 if(!a.current||!b.current)throw Error('Record current position and destination on current grids first');
 const result=T.multiFind(maps.filter(m=>m.tileGrid),links,a.point,b.point,access,settings.avoidTrainers===true,settings.avoidEncounters===true,now);
 return {result,position:a.point,destination:b.point};
}
function routeVisitCursor(route,maps,T,index=0,now=Date.now()){
 if(!route?.steps?.length||route.validUntil&&route.validUntil<=now)return null;
 const by=new Map(maps.map(m=>[m.id,m])),segments=T.routeSegments(route.steps,route.crossings||[]),crossings=new Map((route.crossings||[]).map(x=>[x.step,x])),visits=[];let step=0;
 for(const s of segments){const m=by.get(s.mapId);if(!m?.tileGrid)return null;const g=T.validate(m.tileGrid);
  if(s.points.some(p=>!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows))return null;
  const start=step,end=step+s.points.length-1;visits.push({mapId:m.id,area:m.title,floor:T.physicalFloor(m),start,end,points:s.points,arrival:crossings.get(start)||null,departure:crossings.get(end+1)||null});step=end+1;
 }
 const i=Math.min(visits.length-1,Math.max(0,Number.isInteger(index)?index:0));
 return {index:i,total:visits.length,current:visits[i],previous:i?visits[i-1]:null,next:i+1<visits.length?visits[i+1]:null,visits};
}
function floorOverview(maps,links,rootId,T,access,route=null,settings={},now=Date.now()){
 const by=new Map(maps.map(m=>[m.id,m])),root=by.get(rootId);if(!root||by.size!==maps.length)throw Error('Choose an existing map');
 const local=maps.filter(m=>m.region===root.region&&norm(m.title)===norm(root.title)),ids=new Set(local.map(m=>m.id)),groups=new Map(),rows=[],seen=new Set(),stale=[];
 const floor=m=>T.physicalFloor(m),group=m=>{const f=floor(m);return f?JSON.stringify(['floor',f]):JSON.stringify(['unresolved',m.id])};
 const same=(a,b)=>['mapId','col','row','kind','label','revision'].every(k=>(a?.[k]??null)===(b?.[k]??null));
 const all=new Set(T.fieldAbilities.map(x=>x.toLowerCase())),manual=Array.isArray(access),abilities=m=>new Set((manual?access:access?.byRegion?.[m.region]||[]).map(x=>String(x).trim().toLowerCase())),prepared=new Map();
 function prepare(m){if(prepared.has(m.id))return prepared.get(m.id);const g=T.validate(m.tileGrid),o=T.obstacleState(g,now),v={g,cells:o.cells,risk:settings.avoidTrainers?T.trainerRisk(g):new Set()};prepared.set(m.id,v);return v}
 const pass=(m,p)=>{const v=prepare(m),i=p.row*v.g.cols+p.col;return !v.risk.has(i)&&T.canTraverse(v.cells[i],abilities(m),settings.avoidEncounters===true)};
 for(const m of local){const k=group(m),f=groups.get(k)||{key:k,label:floor(m)||'Floor not established',maps:[]};let total=0,unknown=0,portals=0;try{const v=prepare(m);total=v.g.cells.length;unknown=v.g.cells.filter(x=>x==='unknown').length;portals=v.g.portals.filter(p=>T.landmarkPortalCurrent(m,p)).length}catch{}f.maps.push({id:m.id,label:m.floor||'Unspecified section',total,unknown,portals,selected:m.id===rootId});groups.set(k,f)}
 for(const l of links){
  const a=by.get(l?.from?.mapId),b=by.get(l?.to?.mapId);if(!ids.has(a?.id)&&!ids.has(b?.id))continue;
  try{
   if(!a||!b||!same(T.portalRef(a,l.from),l.from)||!same(T.portalRef(b,l.to),l.to)||!T.sectionLinkValid(l,a,b)||!Array.isArray(l.requires)||l.requires.length>20||l.requires.some(x=>typeof x!=='string'||!x.trim()||x.length>80)||a.id===b.id&&l.from.col===l.to.col&&l.from.row===l.to.row)throw Error('Stale endpoint or malformed link');
   const special=l.kind?T.specialLink(l.from,l.to,l.kind,l.requires,l.note,l.encounter):null,requirements=special?.requires||l.requires,missing=requirements.filter(x=>!abilities(a).has(x.trim().toLowerCase()));
   for(const [m,p] of [[a,l.from],[b,l.to]]){const v=prepare(m);if(!T.canTraverse(v.g.cells[p.row*v.g.cols+p.col],all))throw Error('Endpoint terrain needs review')}
   const pair=JSON.stringify([l.from,l.to]);if(seen.has(pair))continue;seen.add(pair);
   if(!manual&&l.kind==='Fly'&&!access?.flyMaps?.includes(b.id))missing.push('Destination not marked unlocked');
   const blocked=!pass(a,l.from)||!pass(b,l.to)||special&&(settings.avoidTrainers||settings.avoidEncounters&&special.encounter);
   rows.push({pair,from:l.from,to:l.to,fromFloor:floor(a),toFloor:floor(b),fromArea:a.title,toArea:b.title,kind:l.passage?.type||l.kind||(l.section?'Section bridge':'Map transition'),note:l.passage?.note||l.note||l.section?.note||'',requirements,missing,available:!missing.length&&!blocked,status:missing.length?'Access missing':blocked?'Endpoint terrain or avoidance restriction':'Endpoint access available',external:!ids.has(a.id)||!ids.has(b.id)});
  }catch(e){stale.push({from:l?.from?.mapId||null,to:l?.to?.mapId||null,reason:e.message})}
 }
 for(const r of rows)r.reverse=rows.some(x=>same(x.from,r.to)&&same(x.to,r.from));
 const visits=[],crossings=new Map((route?.crossings||[]).map(x=>[x.step,x]));
 for(const [i,p] of (route?.steps||[]).entries()){
  if(!ids.has(p.mapId))continue;const m=by.get(p.mapId),v=prepare(m);
  if(!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=v.g.cols||p.row>=v.g.rows)continue;
  const last=visits.at(-1);if(last&&last.mapId===m.id&&last.end===i-1&&!crossings.has(i)){last.end=i;last.points.push({col:p.col,row:p.row})}
  else visits.push({mapId:m.id,floor:floor(m),start:i,end:i,points:[{col:p.col,row:p.row}],arrival:crossings.get(i)?.kind||null});
 }
 return {region:root.region,area:root.title,floors:[...groups.values()].sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true})),links:rows,stale,visits,notice:'Endpoint access only; does not prove a complete path. Floor order and reverse passages are not inferred.'};
}
function navigationCoverage(routes,maps,links,inventory,A,T){
 const key=(region,name)=>JSON.stringify([region,norm(name)]),areas=new Map(),byId=new Map(maps.map(m=>[m.id,m]));
 const fresh=(region,name)=>({key:key(region,name),region,name,reference:false,sources:[],panels:0,importedPanels:0,maps:[],listed:0,confirmed:0,unresolvedDirections:[],linkedDirections:0,staleLinks:0});
 const get=(region,name)=>{const k=key(region,name);if(!areas.has(k))areas.set(k,fresh(region,name));return areas.get(k)};
 for(const x of inventory.rows){const a=get(x.region,x.name);a.sources=x.sources.slice();a.reference=x.routes.length>0}
 const visual=A.visualCoverage(routes,maps,T);
 for(const x of visual.rows){const a=get(x.region,x.area);a.panels+=x.panels.length;a.importedPanels+=x.imported}
 const same=(a,b)=>['mapId','col','row','revision','kind','label'].every(k=>(a?.[k]??null)===(b?.[k]??null));
 const counts=new Map(),endpointKeys=new Set(),currentLinks=[],allAbilities=new Set(T.fieldAbilities.map(x=>x.toLowerCase()));
 for(const l of links){
  const a=byId.get(l.from?.mapId),b=byId.get(l.to?.mapId);let valid=false;
  try{valid=same(T.portalRef(a,l.from),l.from)&&same(T.portalRef(b,l.to),l.to)&&T.sectionLinkValid(l,a,b)&&Array.isArray(l.requires)&&l.requires.length<=20&&l.requires.every(x=>typeof x==='string'&&x.trim()&&x.length<=80)&&(!l.kind||Object.hasOwn(T.specialRules,l.kind));if(valid&&l.kind)T.specialLink(l.from,l.to,l.kind,l.requires,l.note,l.encounter);if(valid&&a.id===b.id&&l.from.col===l.to.col&&l.from.row===l.to.row)valid=false;if(valid)for(const [m,p] of [[a,l.from],[b,l.to]]){const g=m.tileGrid;valid=valid&&T.canTraverse(g.cells[p.row*g.cols+p.col],allAbilities)}}catch{valid=false}
  if(!valid){if(a)get(a.region,a.title).staleLinks++;continue}
  const k=JSON.stringify([l.from,l.to]);if(endpointKeys.has(k))continue;endpointKeys.add(k);currentLinks.push(l);
  const aCount=counts.get(a.id)||{out:0,in:0},bCount=a.id===b.id?aCount:counts.get(b.id)||{out:0,in:0};
  aCount.out++;bCount.in++;counts.set(a.id,aCount);counts.set(b.id,bCount);get(a.region,a.title).linkedDirections++;
 }
 for(const m of maps){
  const a=get(m.region,m.title),row={id:m.id,floor:m.floor||'',physicalFloor:T.physicalFloor(m),status:'Image only',tiles:0,classified:0,unknown:0,ordinary:0,portals:0,reviewedPortals:0,stalePortals:0,evidence:0,staleEvidence:0,markers:0,...(counts.get(m.id)||{out:0,in:0})};
  try{if(m.tileGrid){const g=T.validate(m.tileGrid);row.tiles=g.cells.length;row.classified=g.cells.filter(x=>x!=='unknown').length;row.unknown=row.tiles-row.classified;row.ordinary=g.cells.filter(x=>T.canTraverse(x,new Set())).length;row.portals=g.portals.length;row.reviewedPortals=g.portals.filter(p=>T.landmarkPortalCurrent(m,p)&&T.canTraverse(g.cells[p.row*g.cols+p.col],allAbilities)).length;row.stalePortals=row.portals-row.reviewedPortals;row.status=row.unknown?'Terrain gaps':'All grid cells classified';const audit=A.privateTerrainAudit(m,T);row.evidence=audit.active.length;row.staleEvidence=audit.stale}}
  catch(e){row.status='Grid or evidence review needed';row.error=e.message}
  row.markers=(m.markers||[]).filter(p=>A.visualMarkerEligible(m,p,routes,T)).length;a.maps.push(row);
 }
 const coverage=portalCoverage(routes,maps,currentLinks,T);
 for(const x of coverage.rows){const a=get(x.region,x.fromName);a.listed++;if(x.confirmed)a.confirmed++;else a.unresolvedDirections.push({to:x.toName,region:x.toRegion,status:x.status,requirements:x.requires})}
 const rows=[...areas.values()].map(a=>{
  const sum=k=>a.maps.reduce((n,m)=>n+m[k],0),tiles=sum('tiles'),classified=sum('classified'),unknown=sum('unknown'),evidence=sum('evidence'),portals=sum('reviewedPortals');
  const next=!a.maps.length?(a.panels?'Import existing source image':'Locate or import source map'):a.maps.some(m=>m.error)?'Review grid / evidence errors':a.importedPanels<a.panels?'Import remaining source panels':a.maps.some(m=>!m.tiles)?'Calibrate imported maps':unknown?'Review unknown terrain':a.staleLinks||sum('stalePortals')?'Review stale or blocked endpoints':a.unresolvedDirections.length?'Review listed directed connections':!portals?'Review transition coverage':'Audit movement and floor coverage';
  return {...a,tiles,classified,unknown,evidence,portals,next};
 }).sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name));
 const regions=[...new Set(rows.map(x=>x.region))].map(region=>{const r=rows.filter(x=>x.region===region),sum=k=>r.reduce((n,x)=>n+x[k],0);return {region,areas:r.length,mapped:r.filter(x=>x.maps.length).length,gridded:r.filter(x=>x.tiles>0).length,panels:sum('panels'),importedPanels:sum('importedPanels'),tiles:sum('tiles'),classified:sum('classified'),unknown:sum('unknown'),evidence:sum('evidence'),listed:sum('listed'),confirmed:sum('confirmed'),linkedDirections:sum('linkedDirections'),staleLinks:sum('staleLinks')}});
 return {rows,regions,notice:'Reference inventory and private atlas records only; overlapping sections may duplicate tiles. Classified terrain is not proof of complete movement, and recorded directions may require access. No percentage of game-wide completeness is inferred.'};
}
// Evidence-first work list: tasks are derived, not completion checkboxes.
function mappingWorkQueue(coverage,{privateRows=[],recordings=[],reconstruction={},recordedTasks=[],sourceLoaded=false}={}){
 const tasks=[],seen=new Set(),areaKey=(r,n)=>JSON.stringify([r,norm(n)]),existing=new Map(),captureMaps=new Set();
 const add=(kind,region,area,target,label,note,mapIds=[],evidence=null,priority=50)=>{
  const id=JSON.stringify([kind,region,area,target]);if(seen.has(id))return;seen.add(id);
  tasks.push({id,kind,region,area,label,note,mapIds:[...new Set(mapIds.filter(Boolean))],evidence,priority});
 };
 for(const x of privateRows){const p=x.panel;if(!p)continue;const k=areaKey(p.region,p.area);existing.set(k,(existing.get(k)||0)+1);
  if(x.status==='Ready to import')add('reuse',p.region,p.area,JSON.stringify([p.file,p.page,p.object]),'Import saved source panel',p.label||x.ref?.label||'Exact panel ready',[],{file:p.file,page:p.page,object:p.object},10);
  else if(!x.map)add('repair',p.region,p.area,JSON.stringify([p.file,p.page,p.object]),'Resolve saved panel association',x.status,[],{file:p.file,page:p.page,object:p.object},15);
 }
 for(const x of recordings){const e=x.evidence;if(!e||x.valid&&!x.stale)continue;
  add('reuse',e.from.region,e.from.area,x.key,'Review recorded transition to '+e.to.area,x.status,[...x.from.map(p=>p.ref.mapId),...x.to.map(p=>p.ref.mapId)],{session:e.sessionId,first:e.first,last:e.last,note:e.note},20);
 }
 for(const x of recordedTasks){const state=x.current?x.saved?.state:null;
  add(state==='Needs in-game verification'?'capture-check':'reuse',x.region,x.area,x.id,x.label,(x.note||'Review existing recorded-area evidence')+(state?' · Current decision: '+state+' — '+x.saved.note:''),x.mapIds||[],x.recording||null,state==='Evidence reviewed'?60:state==='Deferred'?95:state==='Needs in-game verification'?85:25);
 }
 for(const w of reconstruction.capture||[]){captureMaps.add(w.mapId);
  add('capture-check',w.region,w.title,JSON.stringify([w.mapId,w.revision,w.index]),'Review missing image window','Check saved source imagery and recordings first; capture only if the window remains missing.',[w.mapId],{floor:w.floor,top:w.top+1,bottom:w.bottom+1,left:w.left+1,right:w.right+1,missingPixels:w.missingPixels,anchorTiles:w.anchorTiles},80);
 }
 for(const a of coverage.rows){const ids=a.maps.map(m=>m.id),k=areaKey(a.region,a.name);
  if(!a.maps.length&&!existing.has(k))add(a.panels?'reuse':'source-check',a.region,a.name,'missing-map',a.panels?'Import existing referenced map':'Check for existing area imagery',a.panels?'Exact source panels are listed; locate the private files.':'Search existing sources and footage before requesting a capture.',[],null,a.panels?12:90);
  if(a.maps.length&&a.panels>a.importedPanels&&!existing.has(k))add('reuse',a.region,a.name,'remaining-panels','Import remaining referenced panels',(a.panels-a.importedPanels)+' source panels not uniquely imported',ids,null,12);
  for(const m of a.maps){
   if(m.error)add('repair',a.region,a.name,m.id,'Review invalid grid or evidence',m.error,[m.id],null,15);
   else if(!m.tiles)add('review',a.region,a.name,m.id,'Calibrate imported section',m.floor||'Floor unspecified',[m.id],null,30);
   else if(m.unknown)add('review',a.region,a.name,m.id,'Review '+m.unknown+' unknown grid cells','Use existing map and movement evidence; do not infer collision from imagery alone.',[m.id],{floor:m.floor,hasImageGaps:captureMaps.has(m.id)},40);
   if(m.stalePortals||m.staleEvidence)add('repair',a.region,a.name,m.id,'Review stale endpoints or evidence',m.stalePortals+' endpoint records · '+m.staleEvidence+' historical tile references',[m.id],null,16);
  }
  if(a.staleLinks)add('repair',a.region,a.name,'stale-links','Review stale directed links',a.staleLinks+' local directed records need review',ids,null,16);
  if(a.unresolvedDirections.length)add('review',a.region,a.name,'listed-links','Review '+a.unresolvedDirections.length+' listed directions','Use source-listed requirements and existing endpoint / transition records.',ids,a.unresolvedDirections,50);
 }
 tasks.sort((a,b)=>a.priority-b.priority||a.region.localeCompare(b.region)||a.area.localeCompare(b.area)||a.id.localeCompare(b.id));
 const counts={};for(const t of tasks)counts[t.kind]=(counts[t.kind]||0)+1;
 return {tasks,counts,sourceLoaded,notice:'Existing evidence first. Capture-check and source-check tasks are conditional, not requests for new footage. Tasks may overlap and do not measure regional completeness.'};
}
function progressionAudit(routes,hmEntries,records,checks,T,regionData){
 const snap=T.regionalAccess(records,checks),refs=new Map(hmEntries.map(x=>[JSON.stringify([x.region,abilityKey(x.ability)]),x])),rows=[];
 for(const region of Object.keys(regionData)){const required=new Map(),add=(x,where)=>{const key=abilityKey(x),a=required.get(key)||{ability:x,uses:[]};if(!a.uses.includes(where))a.uses.push(where);required.set(key,a)};
 for(const r of routes.filter(x=>x.region===region)){for(const e of r.connections||[])if(e.referenceOnly!==true)for(const x of e.requires||[])add(x,r.name+' → '+e.name);for(const i of r.items)for(const x of [...(i.requires||[]),...(i.alternativeRequires||[]).flat()])add(x,r.name+' / '+i.name);for(const w of r.throughReview||[])for(const x of w.requires||[])add(x,r.name+' / '+w.via)}
 for(const h of hmEntries.filter(x=>x.region===region))add(h.ability,'HM reference');
 for(const [key,x] of required){const ref=refs.get(JSON.stringify([region,key])),actual=snap.status.find(s=>s.region===region&&abilityKey(s.ability)===key);rows.push({region,...x,reference:ref||null,available:actual?.available===true,status:actual?.available?'Player-confirmed available':actual?actual.missing.join(' / '):'No player-confirmed access rule',referenceStatus:ref?.status||'Missing acquisition reference'})}}
 return rows;
}
function evidenceAudit(routes,{region='',category='all',query=''}={}){
 const categories={items:'Item details',trainers:'Trainer details',connections:'Connection details',visual:'Map evidence',source:'Source metadata'};
 if(category!=='all'&&category!=='coverage'&&!Object.hasOwn(categories,category))throw Error('Unknown evidence category');
 const arr=x=>Array.isArray(x)?x:[],nonempty=x=>typeof x==='string'&&x.trim().length>0,norm=x=>String(x??'').trim().toLowerCase(),q=norm(query);
 const rows=[],regions=new Map(),areaNames=new Map();
 for(const r of routes){const k=JSON.stringify([r.region,norm(r.name)]);areaNames.set(k,(areaNames.get(k)||0)+1)}
 for(const r of routes){
  const issues=[],add=(category,kind,label,id,detail)=>issues.push({category,kind,label,id,detail});
  const items=arr(r.items),trainers=arr(r.trainers),connections=arr(r.connections),g=r.gameplayEvidence,v=r.visualMapEvidence;
  if(!r.source?.revision)add('source','revision',r.name,null,'Source revision not recorded; review reference metadata.');
  for(const x of items){
   const missing=[];
   if(x.identityUnknown===true)missing.push('identity');
   if(!Number.isInteger(x.quantity)||x.quantity<1)missing.push('quantity');
   if(x.requirementsUnknown===true||!Array.isArray(x.requires)||x.requires.some(y=>!nonempty(y))||x.alternativeRequires!==undefined&&(!Array.isArray(x.alternativeRequires)||!x.alternativeRequires.length||x.alternativeRequires.some(y=>!Array.isArray(y)||!y.length||y.some(z=>!nonempty(z)))))missing.push('field access');
   if(missing.length)add('items','item',x.name,x.id,missing.join(', ')+' unresolved');
  }
  for(const t of trainers){
   const gaps=[];
   if(t.rematchListed!==true&&t.rematchListed!==false)gaps.push('rematch eligibility');
   if(t.stageUnresolved===true)gaps.push('battle stage identity');
   const stages=[{stage:'Initial',team:t.team,teamVariants:t.teamVariants,listedReward:t.listedReward},...arr(t.rematchStages)];
   for(const s of stages){
    const teams=arr(s.teamVariants).length?arr(s.teamVariants).map(v=>({label:v.starter||'variant',team:Array.isArray(v.team)&&v.team.length?v.team:arr(v.species).map(species=>({species,level:null}))})):[{label:'',team:arr(s.team)}];
    for(const v of teams){
     const team=arr(v.team),name=[s.stage||'Unknown stage',v.label].filter(Boolean).join(' / ');
     const missingSpecies=team.filter(p=>!nonempty(p?.species)).length,missingLevels=team.filter(p=>!Number.isInteger(p?.level)||p.level<1).length;
     if(!team.length)gaps.push(name+': roster absent');
     else if(missingSpecies||missingLevels)gaps.push(name+': '+[missingSpecies?missingSpecies+' species unknown':'',missingLevels?missingLevels+' levels unknown':''].filter(Boolean).join(', '));
    }
    if(!Number.isInteger(s.listedReward)||s.listedReward<0)gaps.push((s.stage||'Unknown stage')+': listed reward unknown');
   }
   if(gaps.length)add('trainers','trainer',t.name,t.id,gaps.join('; '));
  }
  for(const [i,c] of connections.entries()){
   const gaps=[],matches=areaNames.get(JSON.stringify([c.region||r.region,norm(c.name)]))||0;
   if(!Array.isArray(c.requires)||c.requires.some(x=>!nonempty(x)))gaps.push('field access unknown');
   if(!nonempty(c.direction)||norm(c.direction)==='unknown')gaps.push('direction unknown');
   if(matches!==1)gaps.push(matches?'ambiguous destination':'destination not in library');
   if(gaps.length)add('connections','connection',c.name,String(i),gaps.join('; '));
  }
  const visual=arr(v?.panelDetails).length>0||arr(v?.observations).some(nonempty),gameplay=arr(g?.observations).length>0||arr(g?.transitions).length>0;
  const layout=arr(r.layoutReferences).length>0||arr(v?.panels).length>0;
  const evidence=gameplay?'Gameplay observations':visual?'Visual reference reviewed':layout?'Layout labels only':'No reviewed visual record';
  if(!gameplay&&!visual)add('visual','review',r.name,null,layout?'Layout labels only; check source images first.':'No reviewed visual record; check existing references first.');
  const counts=Object.fromEntries(Object.keys(categories).map(k=>[k,issues.filter(x=>x.category===k).length]));
  const total=issues.length,summary=regions.get(r.region)||{region:r.region,areas:0,areasWithGaps:0,gameplay:0,visual:0,layoutOnly:0,noVisual:0,items:0,trainers:0,connections:0,source:0,visualIssues:0,emptyItemLists:0,emptyTrainerLists:0};
  summary.areas++;summary.emptyItemLists+=items.length===0?1:0;summary.emptyTrainerLists+=trainers.length===0?1:0;summary.areasWithGaps+=total?1:0;summary.gameplay+=gameplay?1:0;summary.visual+=!gameplay&&visual?1:0;summary.layoutOnly+=!gameplay&&!visual&&layout?1:0;summary.noVisual+=!gameplay&&!visual&&!layout?1:0;
  for(const k of ['items','trainers','connections','source'])summary[k]+=counts[k];summary.visualIssues+=counts.visual;regions.set(r.region,summary);
  if(region&&r.region!==region)continue;
  const coverageFlags=[...(items.length===0?['No item rows registered']:[]),...(trainers.length===0?['No trainer rows registered']:[])];
  const coverageMatch=coverageFlags.length>0&&(!q||norm([r.name,...coverageFlags,r.coverage?.items,r.coverage?.trainers].join(' ')).includes(q));
  const selected=issues.filter(x=>(category==='all'||x.category===category)&&(!q||norm(r.name+' '+x.label+' '+x.detail).includes(q)));
  if(selected.length||category==='all'&&!q||category==='coverage'&&coverageMatch)rows.push({id:r.id,region:r.region,name:r.name,source:r.source?.revision||r.source?.url||null,evidence,coverageFlags,coverage:{items:r.coverage?.items||'Not stated',trainers:r.coverage?.trainers||'Not stated'},listed:{items:items.length,trainers:trainers.length,connections:connections.length},counts,total,issues:selected});
 }
 rows.sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name));
 return {schemaVersion:1,notice:'Source-record gaps only; counts are not game completion or requests for new footage. Empty lists are not proof that an area has no content. Reviewed visual or gameplay evidence does not establish exact tile geometry.',filters:{region,category,query},categories,regions:[...regions.values()].sort((a,b)=>a.region.localeCompare(b.region)),rows};
}
function evidenceAuditText(a){
 const lines=['PokeMMO source evidence review',a.notice,'Filter: '+(a.filters.region||'All regions')+' / '+((a.filters.category==='coverage'?'Empty source lists':a.categories[a.filters.category])||'All categories')+(a.filters.query?' / '+a.filters.query:''),'Review existing sources first. Verify only unresolved details during natural gameplay; do not replay one-time events.'];
 for(const r of a.rows){if(!r.issues.length&&a.filters.category!=='coverage')continue;lines.push('',r.region+' / '+r.name,r.evidence,r.source||'No source link','Item coverage: '+r.coverage.items,'Trainer coverage: '+r.coverage.trainers,...(r.coverageFlags||[]).map(x=>'- '+x+' (not proof of missing content)'),...r.issues.map(i=>'- '+a.categories[i.category]+' / '+i.label+' — '+i.detail));}
 if(a.filters.category==='coverage'?!a.rows.length:!a.rows.some(r=>r.issues.length))lines.push(a.filters.category==='coverage'?'No matching empty source lists.':'No matching structured gaps.');
 return lines.join('\n');
}
function objectiveReview(routes,maps,checks,T,{region='',query='',kind='all',status='all',completionFilter='all'}={}){
 if(!['all','items','trainers'].includes(kind)||!['all','gaps','reviewed','unmapped','invalid'].includes(status)||!['all','open','done','excluded','conflict'].includes(completionFilter))throw Error('Invalid objective review filter');
 const coverage=objectiveCoverage(routes,maps,checks,T),by=new Map(routes.map(r=>[r.id,r])),refs=new Map(),mapIndex=new Map();
 for(const r of routes)for(const k of ['items','trainers'])for(const e of r[k])refs.set(JSON.stringify([r.id,k,e.id]),{route:r,entry:e});
 for(const m of maps){
  const k=JSON.stringify([m.region,norm(m.title)]),p=m.candidateEvidence?.routeId;
  for(const key of [k,...(p?['candidate:'+p]:[])]){const a=mapIndex.get(key)||[];a.push(m);mapIndex.set(key,a)}
 }
 const rows=coverage.rows.flatMap(x=>{
  if(region&&x.region!==region||kind!=='all'&&x.kind!==kind||status==='gaps'&&x.status==='Reviewed interaction tile'||status==='reviewed'&&x.status!=='Reviewed interaction tile'||status==='unmapped'&&x.status!=='Not mapped'||status==='invalid'&&x.status!=='Conflicting or invalid link'||completionFilter==='open'&&(x.done||x.excluded||x.conflict)||completionFilter==='done'&&!x.done||completionFilter==='excluded'&&!x.excluded||completionFilter==='conflict'&&!x.conflict)return [];
  const ref=refs.get(x.key);if(!ref)return [];
  const {route:r,entry:e}=ref;
  if(query&&!norm([x.name,x.area,e.floor,e.location].filter(Boolean).join(' ')).includes(norm(query)))return [];
  const candidates=[...new Map([...(mapIndex.get(JSON.stringify([r.region,norm(r.name)]))||[]),...(mapIndex.get('candidate:'+r.id)||[])].filter(m=>m.region===r.region&&(!m.candidateEvidence||m.candidateEvidence.routeId===r.id)).map(m=>[m.id,m])).values()];
  const floor=typeof e.floor==='string'?e.floor.trim():'',mapsForReview=candidates.map(m=>({id:m.id,title:m.title,floor:m.floor||'',floorStatus:!floor||!m.floor?'Floor not established':norm(floor)===norm(m.floor)?'Exact floor label':'Different floor label',grid:!!m.tileGrid})).sort((a,b)=>Number(b.floorStatus==='Exact floor label')-Number(a.floorStatus==='Exact floor label')||a.title.localeCompare(b.title));
  return [{...x,floor,location:e.location||'',source:r.source?.revision||r.source?.url||null,identityUnknown:e.identityUnknown===true,mapsForReview}];
 });
 rows.sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)||a.name.localeCompare(b.name)||a.key.localeCompare(b.key));
 return {...coverage,rows,notice:'Source checkpoints and private map candidates only. Exact area/floor labels are not proof of a matching interaction tile. No new recording is implied.'};
}
function objectiveReviewText(q){
 return ['PokeMMO private objective map review',q.notice,...q.rows.map(r=>[r.region+' / '+r.area+' / '+r.name,r.kind+' | '+r.status+(r.done?' | Checklist complete':'')+(r.excluded?' | Alternative excluded':'')+(r.conflict?' | Choice conflict':''),[r.floor,r.location].filter(Boolean).join(' / ')||'Location detail not recorded',r.source||'Source not linked',r.identityUnknown?'Identity unresolved; do not link yet':'Review actual interaction tile before linking',...r.mapsForReview.map(m=>'Local candidate: '+m.title+' / '+(m.floor||'floor unspecified')+' — '+m.floorStatus)].join('\n'))].join('\n\n');
}
function initialRosterCoverage(t){
 const variants=Array.isArray(t.teamVariants)?t.teamVariants:[],base=Array.isArray(t.team)?t.team:[],names=variants.map(v=>v?.starter);
 const contexts=(variants.length?variants:[null]).map(v=>{
  const starter=v?.starter??null,ambiguous=!!v&&(!starter||names.filter(n=>n===starter).length!==1);
  const team=v?(Array.isArray(v.team)?v.team:Array.isArray(v.species)&&v.species.length===base.length?v.species.map((species,i)=>({species,level:base[i]?.level})):[]):base;
  const conflict=!!v&&Array.isArray(v.team)&&Array.isArray(v.species)&&(v.team.length!==v.species.length||v.team.some((p,i)=>(p?.species??null)!==(v.species[i]??null)));
  const invalid=ambiguous||conflict||!team.length||team.length>6||team.some(p=>!p||typeof p!=='object'||Array.isArray(p));
  const unknown=team.filter(p=>typeof p?.species!=='string'||!p.species.trim()).length,unknownLevels=team.filter(p=>!Number.isInteger(p?.level)||p.level<1||p.level>100).length;
  const stageUnresolved=t.stageUnresolved===true;
  return {starter,slots:team.length,unknown,unknownLevels,stageUnresolved,invalid,complete:!invalid&&!stageUnresolved&&!unknown&&!unknownLevels,team:invalid||stageUnresolved?[]:team};
 });
 return {contexts,slots:contexts.reduce((n,c)=>n+c.slots,0),unknown:contexts.reduce((n,c)=>n+c.unknown,0),unknownLevels:contexts.reduce((n,c)=>n+c.unknownLevels,0),complete:contexts.filter(c=>c.complete).length,unresolved:contexts.filter(c=>!c.complete).length};
}
function derivedNpcInteractions(route){
 if(!route||!Array.isArray(route.items))return [];
 const explicit=Array.isArray(route.npcs)?route.npcs:[],claimed=new Set(explicit.flatMap(n=>Array.isArray(n?.itemIds)?n.itemIds:[]));
 return regionalNpcItemLeads.filter(n=>n.areaId===route.id&&route.source?.url===n.source&&(route.source?.revision||null)===n.revision).flatMap(n=>{
  if(n.items.some(x=>claimed.has(x.id)||route.items.filter(i=>i?.id===x.id).length!==1))return [];
  const matches=n.items.map(x=>route.items.find(i=>i.id===x.id));
  if(matches.some((i,j)=>reportedUnavailable(i)||i.name!==n.items[j].name||i.kind!==n.items[j].kind||i.location!==n.items[j].location))return [];
  const environmental=n.id==='interaction-derived:unova:pinwheel-forest:challenge-rock',facility=["interaction-derived:hoenn:lilycove-city:beauty-ribbon-service","interaction-derived:hoenn:lilycove-city:cool-ribbon-service","interaction-derived:hoenn:lilycove-city:cute-ribbon-service","interaction-derived:hoenn:lilycove-city:smart-ribbon-service","interaction-derived:hoenn:lilycove-city:tough-ribbon-service"].includes(n.id);
  const historical=historicalNpcLeadContext[n.id];
  return [{id:n.id,name:n.name,kind:environmental?'Environmental reward lead':facility?'Facility reward reference':'Item-derived interaction lead',location:matches.map(i=>i.location).join(' · '),role:environmental?'Source-listed environmental reward; current access and repeat interval require review.':facility?'Contest Hall ribbon reward references; current contest mechanics, eligibility and giver identity unverified. Categories are not distinct NPCs.':historical?.role||'Source-listed item acquisition; exact NPC identity and current access require review.',itemIds:matches.map(i=>i.id),source:historical?.source||n.revision||n.source,verification:'Derived from existing area item reference; no current gameplay or exact tile verification',derived:true}];
 });
}
function exactNpcRewardEndpoint(routes,e,{requestOnly=false}={}){
 const rr=routes.filter(r=>r?.id===e.area);if(rr.length!==1)return null;
 const r=rr[0],ii=(Array.isArray(r.items)?r.items:[]).filter(i=>i?.id===e.id);
 if(ii.length!==1)return null;
 const i=ii[0];
 // The Route 6 request itself is documented independently of the disputed
 // reward. Keep the read-only Pokémon request available, never its payout.
 const disputedRequest=requestOnly===true&&e.area==='unova:route-6'&&e.id==='leaf-reward'&&e.kind==='forms'&&i.kind==='gift'&&i.availabilityDisputed===true&&i.identityUnknown===true;
 if(i.identityUnknown===true&&!disputedRequest||reportedUnavailable(i)||i.name!==e.name||i.location!==e.location||(r.source?.revision||r.source?.url)!==e.source)return null;
 return {r,i};
}
// A grouped prerequisite is only exposed when every exact endpoint still matches.
function npcRewardGroupCurrent(routes,x){
 return !x.group||npcRewardPrerequisiteIndex.filter(e=>e.group===x.group).every(e=>exactNpcRewardEndpoint(routes,e.target)&&exactNpcRewardEndpoint(routes,e.need));
}
function npcRewardPrerequisites(routes,areaId,itemId,checks={}){
 if(!Array.isArray(routes))return [];
 const find=e=>exactNpcRewardEndpoint(routes,e);
 return npcRewardPrerequisiteIndex.filter(x=>x.target.area===areaId&&x.target.id===itemId).flatMap(x=>{
  const t=find(x.target),n=find(x.need);if(!t||!n||!npcRewardGroupCurrent(routes,x))return [];
  const state=completion(t.r,'items',t.i,checks),prior=completion(n.r,'items',n.i,checks);
  return [{key:JSON.stringify([n.r.id,'items',n.i.id]),areaId:n.r.id,area:n.r.name,region:n.r.region,name:n.i.name,reason:x.reason,group:x.group||null,source:x.need.source,marked:prior.done,targetStatus:state.conflict?'Conflicting choices':state.excluded?'Alternative selected':state.done?'Marked collected':'Not marked collected',status:prior.conflict?'Prerequisite choice conflict':prior.excluded?'Prerequisite alternative excluded':prior.done?'Prerequisite marked collected; verify actual story action or possession':'Prerequisite not marked collected; review in game'}];
 });
}
// Reverse lookup uses the same exact source endpoints; no inventory or story inference.
function npcRewardUses(routes,areaId,itemId,checks={}){
 if(!Array.isArray(routes))return [];
 return npcRewardPrerequisiteIndex.filter(x=>x.need.area===areaId&&x.need.id===itemId).flatMap(x=>{
  const n=exactNpcRewardEndpoint(routes,x.need),t=exactNpcRewardEndpoint(routes,x.target);if(!n||!t||!npcRewardGroupCurrent(routes,x))return [];
  const state=completion(t.r,'items',t.i,checks);
  return [{key:JSON.stringify([t.r.id,'items',t.i.id]),areaId:t.r.id,area:t.r.name,region:t.r.region,name:t.i.name,reason:x.reason,source:x.target.source,status:state.conflict?'Conflicting choices':state.excluded?'Alternative selected':state.done?'Marked collected':'Not marked collected'}];
 });
}
function pokemonRewardRequests(routes,areaId,itemId){
 if(!Array.isArray(routes))return [];
 return pokemonRequestIndex.filter(e=>e.area===areaId&&e.id===itemId).flatMap(e=>{const endpoint=exactNpcRewardEndpoint(routes,e,{requestOnly:true});return endpoint?[{kind:e.kind,condition:e.condition,species:e.species.slice(),source:e.source,...(endpoint.i.identityUnknown===true?{rewardIdentityUnverified:true}:{})}]:[];});
}
function npcTradeReferences(routes,areaId){
 if(!Array.isArray(routes))return [];
 const matches=routes.filter(r=>r?.id===areaId);if(matches.length!==1)return [];
 const r=matches[0];
 return npcTradeIndex.filter(e=>e.area===areaId&&(r.source?.revision||r.source?.url)===e.source).flatMap(e=>{
  if(e.kind==='note'&&(r.navigationNotes||[]).filter(n=>n===e.evidence).length!==1)return [];
  if(e.kind==='item'&&!exactNpcRewardEndpoint(routes,{area:areaId,source:e.source,...e.evidence}))return [];
  if(e.kind==='npc'){const n=(r.npcs||[]).filter(n=>n.id===e.evidence.id);if(n.length!==1||!['name','role','location','source'].every(k=>n[0][k]===e.evidence[k]))return [];}
  return [{id:e.kind+':'+(e.kind==='note'?areaId:e.evidence.id),input:e.input,output:e.output,location:e.location,held:e.held,gender:e.gender,status:e.status,source:e.citation||e.source,itemKey:e.kind==='item'?JSON.stringify([areaId,'items',e.evidence.id]):null}];
 });
}
// Existing canonical source references only; conflicted egg identities and unnamed gifts stay unresolved.
const npcGiftIndex=[
 {"area":"unova:nuvema-town","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Nuvema_Town&oldid=65402","citation":"https://pokemmo.fandom.com/wiki/Starter_Pok%C3%A9mon","species":"Snivy","method":"starter","evidence":"Starter gift alternatives and two initial rival battles occur at home.","condition":"Choose Snivy from Professor Juniper’s gift box at home before the opening rival battles. Pick one of Snivy, Tepig, or Oshawott."},
 {"area":"unova:nuvema-town","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Nuvema_Town&oldid=65402","citation":"https://pokemmo.fandom.com/wiki/Starter_Pok%C3%A9mon","species":"Tepig","method":"starter","evidence":"Starter gift alternatives and two initial rival battles occur at home.","condition":"Choose Tepig from Professor Juniper’s gift box at home before the opening rival battles. Pick one of Snivy, Tepig, or Oshawott."},
 {"area":"unova:nuvema-town","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Nuvema_Town&oldid=65402","citation":"https://pokemmo.fandom.com/wiki/Starter_Pok%C3%A9mon","species":"Oshawott","method":"starter","evidence":"Starter gift alternatives and two initial rival battles occur at home.","condition":"Choose Oshawott from Professor Juniper’s gift box at home before the opening rival battles. Pick one of Snivy, Tepig, or Oshawott."},
 {"area":"unova:dreamyard","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Dreamyard&oldid=61105","citation":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/","species":"Panpour","method":"gift","condition":"Choose Snivy as your original Unova starter. One gift only; before the Cut barrier.","item":{"id":"early-monkey-gift","name":"Elemental monkey gift","location":"From the girl beyond the two early trainers, before the Cut barrier. One Pokémon based on the original starter.","kind":"gift","floor":null,"note":null}},
 {"area":"unova:dreamyard","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Dreamyard&oldid=61105","citation":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/","species":"Pansage","method":"gift","condition":"Choose Tepig as your original Unova starter. One gift only; before the Cut barrier.","item":{"id":"early-monkey-gift","name":"Elemental monkey gift","location":"From the girl beyond the two early trainers, before the Cut barrier. One Pokémon based on the original starter.","kind":"gift","floor":null,"note":null}},
 {"area":"unova:dreamyard","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Dreamyard&oldid=61105","citation":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/","species":"Pansear","method":"gift","condition":"Choose Oshawott as your original Unova starter. One gift only; before the Cut barrier.","item":{"id":"early-monkey-gift","name":"Elemental monkey gift","location":"From the girl beyond the two early trainers, before the Cut barrier. One Pokémon based on the original starter.","kind":"gift","floor":null,"note":null}}
 ,{"area":"sinnoh:eterna-forest","source":"https://pokemmo.shoutwiki.com/wiki/Eterna_Forest","species":"Chansey","method":"egg","item":{"id":"egg","name":"Chansey Egg","location":"Cheryl after escort; free party slot","kind":"gift","floor":"Main Path","note":null}},{"area":"sinnoh:eterna-city","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Eterna_City&oldid=66147","species":"Togepi","method":"egg","item":{"id":"togepi","name":"Togepi Egg","location":"Cynthia near cycle shop","kind":"gift","floor":null,"note":null}},{"area":"hoenn:mossdeep-city","source":"https://pokemmo.shoutwiki.com/wiki/Mossdeep_City","species":"Beldum","method":"gift","item":{"id":"beldum","name":"Beldum","location":"Steven's house after Elite Four","kind":"gift","floor":null,"note":"Pokémon gift, not bag item."}},{"area":"unova:route-18","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_18","species":"Larvesta","method":"egg","item":{"id":"larvesta-egg","name":"Larvesta Egg","location":"Ranger in island house","kind":"gift","floor":null,"note":"Prose-listed gift; PokeMMO availability needs confirmation."}},{"area":"johto:dragon-s-den","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragon%27s_Den&oldid=66606","species":"Dratini","method":"gift","item":{"id":"dratini","name":"Dratini","location":"Return to shrine master after Dragon Pulse reward","kind":"gift","floor":null,"note":"Source reports Extreme Speed if every quiz answer is correct; game availability unverified."}},{"area":"kanto:celadon-city","source":"https://pokemmo.shoutwiki.com/wiki/Celadon_City","species":"Eevee","method":"gift","item":{"id":"eevee","name":"Eevee","location":"Rooftop room reached by rear entrance","kind":"gift","floor":null,"note":"Source lists level 25; one-time gift."}},{"area":"hoenn:weather-institute","source":"https://pokemmo.shoutwiki.com/wiki/Weather_Institute","species":"Castform","method":"gift","item":{"id":"castform","name":"Castform","location":"Head scientist after defeating Team Aqua; level 25","kind":"gift","floor":null,"note":"One-time Pokémon gift, not an inventory item."}},{"area":"johto:mt-mortar","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Mortar","species":"Tyrogue","method":"gift","item":{"id":"basement-tyrogue-1","name":"Tyrogue","location":"Level 10 gift after defeating Kiyo","kind":"gift","floor":"Basement","note":"Gift Pokémon, not ordinary inventory item."}},{"area":"kanto:silph-co","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","species":"Lapras","method":"gift","item":{"id":"7f-lapras","name":"Lapras","location":"Employee near rival battle","kind":"gift","floor":"7F","note":"Gift Pokémon"}},{"area":"hoenn:route-101","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_101&oldid=65779","species":"Treecko","method":"starter","evidence":"Starter selection occurs during the Professor Birch rescue. Gifted starter choices: Treecko, Torchic or Mudkip at level 5."},{"area":"hoenn:route-101","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_101&oldid=65779","species":"Torchic","method":"starter","evidence":"Starter selection occurs during the Professor Birch rescue. Gifted starter choices: Treecko, Torchic or Mudkip at level 5."},{"area":"hoenn:route-101","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_101&oldid=65779","species":"Mudkip","method":"starter","evidence":"Starter selection occurs during the Professor Birch rescue. Gifted starter choices: Treecko, Torchic or Mudkip at level 5."},{"area":"johto:goldenrod-city","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_City&oldid=64548","species":"Eevee","method":"gift","evidence":"Gym maze and return dialogue after battle need pre-completion verification. Radio Tower and underground are separate maps. Eevee gift reported; not yet entered as item.","item":{"id":"bill-eevee","name":"Eevee","kind":"gift","floor":null,"location":"Bill's house west of Pokémon Center","note":"Community reference lead; current availability and precise tile unverified. Meet Bill in Ecruteak City first according to community sources."}},{"area":"johto:cianwood-city","source":"https://pokemmo.shoutwiki.com/wiki/Cianwood_City","species":"Shuckle","method":"gift","evidence":"Shuckle gift and Eusine battle reported in prose; exact current conditions, roster and item table not reviewed. Source denied subsequent table access."},{"area":"sinnoh:veilstone-city","source":"https://pokemmo.shoutwiki.com/wiki/Veilstone_City","species":"Porygon","method":"gift","evidence":"After gym, source describes helping Dawn/Lucas recover Pokédex. Warehouse/HQ locked doors require Storage Key/Galactic Key; Fly and Dusk Stone are reported in warehouse, Master Ball from Cyrus in HQ, not duplicated in outdoor items. Daily massage service, Porygon gift, four Deoxys meteorites, Hidden Power type NPC and department store described; actual PokeMMO availability pending."},{"area":"kanto:route-4","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Kanto_Route_4&oldid=61222","species":"Magikarp","method":"purchase","evidence":"Magikarp purchase at western Pokémon Center reported at 500; not a free gift."}];
function npcGiftAcquisition(routes,name){
 if(!Array.isArray(routes)||typeof name!=='string'||!name.trim())return [];
 const key=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase():'';
 return npcGiftIndex.filter(e=>key(e.species)===key(name)).flatMap(e=>{
  const hits=routes.filter(r=>r?.id===e.area);if(hits.length!==1)return [];
  const r=hits[0];if((r.source?.revision||r.source?.url)!==e.source)return [];
  // A reviewed canonical gift supersedes its older prose lead; never fall back when a conflicting item exists.
  if(e.item&&e.evidence&&!(r.items||[]).some(i=>i.id===e.item.id))e={...e,item:null};
  let itemKey=null,location=e.condition||e.evidence,field=null;
  if(e.item){
   const items=(r.items||[]).filter(i=>i.id===e.item.id);if(items.length!==1)return [];
   const i=items[0];if(!['name','location','kind','floor','note'].every(k=>(i[k]??null)===e.item[k]))return [];
   itemKey=JSON.stringify([r.id,'items',i.id]);location=[i.floor,i.location,e.condition,i.note].filter(Boolean).join(' · ');field=requirementStatus(i).status;
  }else if((r.navigationNotes||[]).filter(n=>n===e.evidence).length!==1)return [];
  return [{id:e.item?'item:'+e.item.id+(e.condition?':'+key(e.species):''):'note:'+e.method+':'+e.species,areaId:r.id,region:r.region,area:r.name,species:e.species,method:e.method,location,field,itemKey,source:e.citation||e.source,status:e.item?'source-listed':'prose-lead'}];
 });
}
function fossilDexAcquisition(routes,name,fossils,evidence){
 if(!Array.isArray(routes)||typeof name!=='string'||!fossils?.search||!evidence?.check)return null;
 const key=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase():'';
 const hits=fossils.search(name).filter(x=>key(x.species)===key(name));if(hits.length!==1)return null;
 const f=hits[0],stations=(evidence.stations||[]).flatMap(s=>{
  const q=evidence.check(f.item,s.routeId,routes);return q.compatible===true?[{...s,areaId:s.routeId}]:[];
 });
 const pickups=acquisition(routes,f.item).filter(x=>routes.filter(r=>r.id===x.route.id).length===1&&(x.route.items||[]).filter(i=>i.id===x.item.id).length===1).map(({route:r,item:i})=>({areaId:r.id,region:r.region,area:r.name,location:i.location,floor:i.floor??null,choiceGroup:i.choiceGroup??null,itemKey:JSON.stringify([r.id,'items',i.id]),source:r.source?.revision||r.source?.url}));
 return {item:f.item,species:f.species,source:f.source,stations,pickups,rule:evidence.rule,unresolved:evidence.unresolved};
}
// Build once per reference snapshot, not once per species or page render.
function npcAcquisitionDirectory(routes,fossils=null,evidence=null){
 const byName=new Map(),norm=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase().replace(/’/g,"'"):'';
 if(!Array.isArray(routes))return byName;
 const add=(name,method,record)=>{const k=norm(name);if(!k)return;const a=byName.get(k)||[];a.push({method,record});byName.set(k,a);};
 for(const name of new Set(npcGiftIndex.map(x=>x.species)))for(const q of npcGiftAcquisition(routes,name))add(name,q.method,q);
 for(const r of routes)for(const q of npcTradeReferences(routes,r.id))if(q.output&&q.status!=='conflict')add(q.output,'trade',{...q,areaId:r.id,region:r.region,area:r.name});
 if(fossils?.search&&evidence?.check)for(const f of fossils.search()){
  const q=fossilDexAcquisition(routes,f.species,fossils,evidence);if(q)add(q.species,'fossil',q);
 }
 return byName;
}
// Advisory acquisition planning only. Never modify encounter rows, run gates, or objective totals.
function areaNonwildAcquisition(routes,areaId,species,dex={},fossils=null,evidence=null){
 if(!Array.isArray(routes)||routes.filter(r=>r?.id===areaId).length!==1)return [];
 const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase().replace(/’/g,"'"):'';
 const local=Array.isArray(species)?species:[],byName=new Map(),byId=new Map();
 for(const p of local){const k=norm(p?.name);if(!k||!Number.isInteger(p.id)||p.id<=0)continue;const n=byName.get(k)||[];n.push(p);byName.set(k,n);byId.set(p.id,(byId.get(p.id)||0)+1);}
 const rows=[],add=(q,name,method,detail)=>{
  const candidates=byName.get(norm(name))||[],p=candidates.length===1&&byId.get(candidates[0].id)===1?candidates[0]:null;
  rows.push({id:q.id,name,method,detail,source:q.source,itemKey:q.itemKey??null,status:q.status,dexStatus:npcTradeDexStatus(p,dex),obtainable:p?.obtainable??null,areaId});
 };
 for(const name of new Set(npcGiftIndex.filter(q=>q.area===areaId).map(q=>q.species)))for(const q of npcGiftAcquisition(routes,name).filter(q=>q.areaId===areaId))add(q,name,q.method,q.location);
 for(const q of npcTradeReferences(routes,areaId))if(q.output&&q.status!=='conflict')add({...q,id:'trade:'+q.id},q.output,'trade',(q.input?'Offer '+q.input+(q.gender?' ('+q.gender+')':''):'Required offer unresolved')+' · '+q.location);
 if(fossils?.search&&evidence?.check)for(const f of fossils.search()){
  const q=fossilDexAcquisition(routes,f.species,fossils,evidence);if(!q)continue;
  for(const p of q.pickups.filter(p=>p.areaId===areaId))add({...p,id:'fossil-pickup:'+p.itemKey,status:'source-listed'},q.species,'fossil-pickup',q.item+' · '+p.location+(p.choiceGroup?' · Alternative choice; not both guaranteed':'')+' · Revive separately');
  for(const s of q.stations.filter(s=>s.areaId===areaId))add({...s,id:'fossil-revival:'+q.item,status:'source-listed'},q.species,'fossil-revival',q.item+' · '+s.location+' · Requires fossil and station access');
 }
 return rows.sort((a,b)=>Number(a.dexStatus==='ot-recorded')-Number(b.dexStatus==='ot-recorded')||a.name.localeCompare(b.name)||a.method.localeCompare(b.method));
}
// Reverse acquisition lookup; trades are never added to wild encounter or OT completion counts.
function npcTradeAcquisition(routes,name){
 if(!Array.isArray(routes)||typeof name!=='string'||!name.trim())return [];
 const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase().replace(/’/g,"'"):'';
 const wanted=norm(name),rows=[];
 for(const r of routes){
  if(!r||typeof r.id!=='string')continue;
  for(const q of npcTradeReferences(routes,r.id)){
   if(q.status==='conflict'||!q.output||norm(q.output)!==wanted)continue;
   rows.push({...q,areaId:r.id,area:r.name,region:r.region});
  }
 }
 return rows.sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)||a.id.localeCompare(b.id));
}
function npcTradeDexStatus(imported,dex){
 // Use only the unique imported species identity, never the national number as a fallback.
 if(!Number.isInteger(imported?.id)||imported.id<=0||!dex||typeof dex!=='object')return 'unresolved';
 const entry=Object.prototype.hasOwnProperty.call(dex,imported.id)?dex[imported.id]:null;
 return entry?.ot===true?'ot-recorded':entry?.seen===true?'seen-recorded':'not-marked';
}
// Read-only comparison against the active character's imported snapshot, never live trade eligibility.
function npcTradeCandidates(routes,areaId,tradeId,records,options={}){
 const result={status:'manual-review',rows:[],excluded:0,notice:'Snapshot only; trading consumes the offered Pokémon. Verify all exchange terms in game.'};
 const matches=npcTradeReferences(routes,areaId).filter(q=>q.id===tradeId);
 if(matches.length!==1)return {...result,status:'no-trade'};
 const q=matches[0];if(q.status!=='source-listed'||!q.input||!q.output)return result;
 if(!Array.isArray(records))return {...result,status:'no-snapshot'};
 if(records.length>100000)return {...result,status:'invalid-snapshot'};
 const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase():'';
 const seen=new Set(),duplicates=new Set();
 for(const p of records){if(typeof p?.object_id!=='string'||!p.object_id)continue;if(seen.has(p.object_id))duplicates.add(p.object_id);seen.add(p.object_id)}
 const consumed=new Set(options.consumedIds||[]),reserved=new Set(options.reservedIds||[]),protectedIds=new Set(options.protectedIds||[]);
 for(const p of records){
  if(!p||typeof p.object_id!=='string'||!p.object_id||duplicates.has(p.object_id)||consumed.has(p.object_id)||!['party','pc'].includes(p.location)){result.excluded++;continue}
  if(norm(p.species_name)!==norm(q.input))continue;
  const requiredGender=q.gender==='female'||q.input==='Nidoran♀'?1:q.gender==='male'||q.input==='Nidoran♂'?0:null;
  if(requiredGender!==null&&[0,1].includes(p.gender)&&p.gender!==requiredGender)continue;
  const reasons=[];
  const protectedRecord=reserved.has(p.object_id)||protectedIds.has(p.object_id)||p.shiny===true||p.secret_shiny===true||p.alpha===true||p.hidden_ability===true||p.location==='party'||p.locations?.includes('party')||p.capture_data?.fateful_encounter===true||p.ribbons?.length>0||p.particles?.length>0;
  if(protectedRecord)reasons.push('Protected or reserved Pokémon — review before any trade.');
  if(requiredGender!==null&&p.gender!==requiredGender)reasons.push('Required gender not confirmed.');
  if(p.form_id!==0)reasons.push('Form not confirmed as base form; verify in game.');
  reasons.push('Confirm the exchange and any other eligibility restrictions in game.');
  result.rows.push({name:p.species_name,level:Number.isInteger(p.level)?p.level:null,location:p.location,gender:p.gender===0?'Male':p.gender===1?'Female':'Unknown',protected:!!protectedRecord,reasons});
 }
 result.rows.sort((a,b)=>Number(a.protected)-Number(b.protected)||a.name.localeCompare(b.name));
 return {...result,status:'compared'};
}
// Only evaluate attributes with an established snapshot schema. Missing or dynamic conditions stay manual.
const requestSnapshotRules={
 'johto:new-bark-town|elm-everstone':{species:'Togepi',review:'Mystery Egg origin must be verified in game.'},
 'sinnoh:oreburgh-city|geodude-heal':{species:'Geodude'},
 'unova:pinwheel-forest|hard':{type:'Fighting'},
 'unova:route-6|leaf-reward':{species:'Deerling',review:'Seasonal form identities and all-form requirement must be verified in game.'},
 'hoenn:slateport-city|effort':{ev:510},
 'unova:driftveil-city|expert':{level:30},
 'johto:olivine-city|cheri':{species:'Krabby',trade:true},
 'unova:opelucid-city|battery':{move:'Charge'},
 'johto:blackthorn-city|effort-ribbon':{ev:510},
 'johto:blackthorn-city|smoke-ball':{species:'Dragonair',gender:1,trade:true},
 'sinnoh:pastoria-city|macho-brace':{species:'Combee',genders:true},
 'hoenn:route-123|giga-drain':{type:'Grass'},
 'sinnoh:route-222|net-ball':{species:'Remoraid',review:'Actual size and requested threshold must be checked in game.'}
};
function pokemonRequestCandidates(routes,areaId,itemId,records,reference=[],options={}){
 const request=pokemonRewardRequests(routes,areaId,itemId)[0],rule=requestSnapshotRules[areaId+'|'+itemId];
 const result={status:'manual-review',rows:[],matched:0,review:0,excluded:0,group:null,notice:'Snapshot comparison only; no live eligibility or reward claim.'};
 if(!request)return {...result,status:'no-request'};
 if(!rule)return {...result,notice:'Current export attributes or exact request criteria are insufficient; check in game.'};
 if(!Array.isArray(records))return {...result,status:'no-snapshot'};
 if(records.length>100000)return {...result,status:'invalid-snapshot'};
 const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase():'';
 const ids=new Set(),duplicates=new Set();for(const p of records){if(typeof p?.object_id!=='string'||!p.object_id)continue;if(ids.has(p.object_id))duplicates.add(p.object_id);ids.add(p.object_id)}
 const refs=new Map(),ambiguous=new Set();if(rule.type)for(const x of Array.isArray(reference)?reference:[]){if(!Number.isInteger(x?.id))continue;if(refs.has(x.id))ambiguous.add(x.id);refs.set(x.id,x)}
 const consumed=new Set(options.consumedIds||[]),reserved=new Set(options.reservedIds||[]),protectedIds=new Set(options.protectedIds||[]);
 const group=new Set();
 for(const p of records){
  if(!p||typeof p.object_id!=='string'||!p.object_id||duplicates.has(p.object_id)||consumed.has(p.object_id)||!['party','pc'].includes(p.location)){result.excluded++;continue}
  if(rule.species&&norm(p.species_name)!==norm(rule.species))continue;
  if(rule.gender!=null&&p.gender!==rule.gender)continue;
  const reasons=[];
  if(rule.genders&&![0,1].includes(p.gender))reasons.push('Gender not confirmed');
  if(rule.type){const ref=refs.get(p.species_id);if(p.form_id!==0||ambiguous.has(p.species_id)||!ref||norm(ref.name)!==norm(p.species_name)||!Array.isArray(ref.types)||!ref.types.length)continue;if(!ref.types.some(t=>norm(t)===norm(rule.type)))continue;}
  if(rule.move&&!Array.isArray(p.moves))continue;
  if(rule.move&&!p.moves.some(m=>norm(m?.move_name)===norm(rule.move)))continue;
  if(rule.level!=null&&p.level!==rule.level)continue;
  if(rule.ev!=null&&(!Array.isArray(p.ev)||p.ev.length!==6||p.ev.some(x=>!Number.isInteger(x)||x<0||x>252)||p.ev.reduce((a,b)=>a+b,0)!==rule.ev))continue;
  if(rule.review)reasons.push(rule.review);
  const held=reserved.has(p.object_id)||protectedIds.has(p.object_id)||p.shiny===true||p.secret_shiny===true||p.alpha===true||p.hidden_ability===true||p.location==='party'||p.locations?.includes('party')||p.capture_data?.fateful_encounter===true||p.ribbons?.length>0||p.particles?.length>0;
  if(rule.trade)reasons.push(held?'Protected or reserved Pokémon — do not trade without reviewing protection.':'Trade consumes the offered Pokémon; confirm the exchange in game.');
  if(rule.genders&&[0,1].includes(p.gender))group.add(p.gender);
  const row={name:p.species_name,level:Number.isInteger(p.level)?p.level:null,location:p.location,gender:p.gender===0?'Male':p.gender===1?'Female':'Unknown',form:Number.isInteger(p.form_id)?p.form_id:null,status:reasons.length?'review':'attribute-match',reasons};
  if(rule.ev!=null)row.evTotal=rule.ev;
  if(reasons.length)result.review++;else result.matched++;
  result.rows.push(row);
 }
 if(rule.genders)result.group={male:group.has(0),female:group.has(1),completeInSnapshot:group.size===2};
 result.rows.sort((a,b)=>Number(a.status==='review')-Number(b.status==='review')||Number(b.location==='party')-Number(a.location==='party')||a.name.localeCompare(b.name));
 result.status='compared';return result;
}
function collectibleMilestoneRequirements(routes,areaId,itemId,regionData={},progress={}){
 if(!Array.isArray(routes))return [];
 const rows=[...gymRewardIndex,...dexRewardIndex].filter(e=>e.area===areaId&&e.id===itemId);
 return rows.flatMap(e=>{
  const hit=exactNpcRewardEndpoint(routes,e);if(!hit||hit.r.region!==e.region)return [];
  if(e.gyms){
   const names=regionData[e.region]?.gyms;if(!Array.isArray(names)||names.length!==8||e.gyms.some(i=>typeof names[i]!=='string'||!names[i]))return [];
   const milestones=e.gyms.map(i=>({key:e.region+':gym'+i,label:names[i],marked:progress[e.region+':gym'+i]===true}));
   return [{kind:'gym',region:e.region,source:e.source,note:e.note,milestones,marked:milestones.filter(m=>m.marked).length}];
  }
  return [{kind:'dex',region:e.region,source:e.source,minimum:e.minimum,metric:e.metric,scope:e.scope}];
 });
}
function exactRewardMetadata(route,itemId,index){
 if(!route||!Array.isArray(route.items))return null;
 const row=index.find(x=>x.area===route.id&&x.item.id===itemId),hits=route.items.filter(x=>x?.id===itemId);
 if(!row||hits.length!==1||(route.source?.revision||route.source?.url)!==row.source||hits[0].identityUnknown===true||reportedUnavailable(hits[0])||!Object.entries(row.item).every(([k,v])=>(hits[0][k]??null)===v))return null;
 return row;
}
function sourceRewardCondition(route,itemId){
 const gym=exactRewardMetadata(route,itemId,gymRewardEvidence);if(gym)return {stage:'gym-story',source:gym.source,note:'Source-listed story gym reward; not a confirmed rematch payout.'};
 const q=exactRewardMetadata(route,itemId,conditionalRewardEvidence);if(!q)return null;
 return {count:q.count,consecutive:q.consecutive,stage:q.stage,source:q.source,note:q.note||'Individual checklist victories do not establish a successful group run or reward eligibility.'};
}
function battleRewardPrerequisites(route,itemId,checks={}){
 if(!route||!Array.isArray(route.items)||!Array.isArray(route.trainers))return [];
 const row=battleRewardIndex.find(x=>x.area===route.id&&x.item.id===itemId);
 if(!row||(route.source?.revision||route.source?.url)!==row.source)return [];
 const items=route.items.filter(i=>i?.id===itemId),i=items[0];
 if(items.length!==1||i.identityUnknown===true||reportedUnavailable(i)||i.name!==row.item.name||i.location!==row.item.location||(i.floor||'')!==row.item.floor)return [];
 const trainers=row.trainers.map(e=>{const matches=route.trainers.filter(t=>t?.id===e.id),t=matches[0];
  if(matches.length!==1||t.identityUnknown===true||t.stageUnresolved===true||t.name!==e.name||(t.floor||'')!==e.floor)return null;
  const key=JSON.stringify([route.id,'trainers',t.id]);return {id:t.id,key,name:t.name,floor:t.floor||'',marked:checks[key]===true};
 });
 if(trainers.some(t=>!t))return [];
 return [{key:JSON.stringify([route.id,'items',i.id]),name:i.name,source:row.source,note:[row.note,i.availabilityNote].filter(Boolean).join(' '),trainers,marked:trainers.filter(t=>t.marked).length}];
}
function trainerRematchRewardLeads(route,trainerId){
 if(!route||!Array.isArray(route.trainers)||!Array.isArray(route.items))return [];
 return rematchRewardEvidence.filter(q=>q.area===route.id&&q.trainer.id===trainerId).flatMap(q=>{
  const ts=route.trainers.filter(t=>t?.id===trainerId),t=ts[0],is=route.items.filter(i=>i?.id===q.item.id),i=is[0];
  if(ts.length!==1||is.length!==1||(route.source?.revision||route.source?.url)!==q.source||t.identityUnknown===true||t.stageUnresolved===true||t.rematchListed!==true||t.name!==q.trainer.name||(t.floor||'')!==q.trainer.floor||i.identityUnknown===true||reportedUnavailable(i)||!Object.entries(q.item).every(([k,v])=>(i[k]??null)===v))return [];
  return [{key:JSON.stringify([route.id,'items',i.id]),name:i.name,source:q.source,note:q.note,stage:'rematch-unverified'}];
 });
}
function trainerRewardReferences(route,trainerId,checks={}){
 return battleRewardIndex.filter(x=>x.area===route?.id&&x.trainers.some(t=>t.id===trainerId)).flatMap(x=>battleRewardPrerequisites(route,x.item.id,checks));
}
function npcServiceNotes(r){
 if(!r||typeof r.id!=='string'||!Array.isArray(r.navigationNotes))return [];
 return npcServiceNoteIndex.filter(e=>e.area===r.id&&e.source===(r.source?.revision||r.source?.url)&&r.navigationNotes.filter(n=>n===e.evidence).length===1).map(({id,name,location,detail,source})=>({id,name,location,detail,source}));
}
function npcInteractionCards(route,checks={}){
 if(!route||typeof route.id!=='string')return [];
 const npcs=[...(Array.isArray(route.npcs)?route.npcs:[]),...derivedNpcInteractions(route),...sourceListedGiftNpcReferences(route)],items=Array.isArray(route.items)?route.items:[],trainers=Array.isArray(route.trainers)?route.trainers:[];
 return npcs.filter(n=>n&&typeof n.id==='string'&&n.id&&typeof n.name==='string'&&n.name&&npcs.filter(x=>x?.id===n.id).length===1&&!items.some(x=>x?.id===n.id)&&!trainers.some(x=>x?.id===n.id)).map(n=>{
  const linked=[],unresolved=[];
  for(const id of new Set(Array.isArray(n.itemIds)?n.itemIds:[])){
   if(typeof id!=='string'||!id){unresolved.push('Invalid item identity');continue}
   const hits=items.filter(x=>x?.id===id);
   if(hits.length!==1){unresolved.push(id);continue}
   if(reportedUnavailable(hits[0]))continue;
   const i=hits[0],z=completion(route,'items',i,checks);
   linked.push({id,name:i.name,location:i.location||'',floor:i.floor||'',note:[i.note,i.availabilityNote].filter(Boolean).join(' '),repeat:i.repeat||'',key:JSON.stringify([route.id,'items',id]),status:z.conflict?'Conflicting choices':z.excluded?'Alternative already selected':z.repeatable?(z.done?'Previously collected; repeatable':'Repeatable; not marked collected'):z.done?'Marked collected':'Not marked collected',fieldRequirements:i.requirementsUnknown||i.requires===null?'Unresolved':Array.isArray(i.alternativeRequires)&&i.alternativeRequires.length&&i.alternativeRequires.every(x=>Array.isArray(x)&&x.length)?i.alternativeRequires.map(x=>x.join(' + ')).join(' OR '):Array.isArray(i.requires)&&i.requires.length?i.requires.join(', '):Array.isArray(i.requires)?'No field move listed':'Unresolved'});
  }
  return {id:n.id,name:n.name,kind:n.kind||'Interaction',location:n.location||n.floor||'',role:n.role||n.note||'',source:typeof n.source==='string'&&n.source.startsWith('https://')?n.source:null,verification:n.verification||'Current gameplay unverified',derived:n.derived===true,linked,unresolved};
 });
}
function unresolvedGiftReferences(routes){
 if(!Array.isArray(routes))return [];
 const counts=new Map(),out=[];for(const r of routes)if(r&&typeof r.id==='string')counts.set(r.id,(counts.get(r.id)||0)+1);
 for(const r of routes){
  if(!r||counts.get(r.id)!==1||!Array.isArray(r.items))continue;
  const linked=new Set(npcInteractionCards(r).flatMap(n=>n.linked.map(i=>i.key)));
  for(const t of r.trainers||[])for(const q of trainerRewardReferences(r,t.id))linked.add(q.key);
  const itemCounts=new Map();for(const i of r.items)if(i&&typeof i.id==='string')itemCounts.set(i.id,(itemCounts.get(i.id)||0)+1);
  for(const i of r.items){
   if(!i||i.kind!=='gift'||reportedUnavailable(i)||itemCounts.get(i.id)!==1)continue;
   const key=JSON.stringify([r.id,'items',i.id]),source=r.source?.revision||r.source?.url||'',e=giftReviewEvidence[r.id+'/'+i.id];
   const conflict=!!(e&&source===e.source&&Object.entries(e.identity).every(([k,v])=>(i[k]??null)===v)),associated=linked.has(key);
   if(!associated||conflict)out.push({areaId:r.id,region:r.region,area:r.name,itemId:i.id,name:i.name,location:i.location||'',floor:i.floor||'',note:i.note||'',source:source.startsWith('https://')?source:'',linked:associated,reason:conflict?e.reason:'No reviewed acquisition association recorded.'});
  }
 }return out;
}
function areaNPCs(route,checks={}){
 const done=t=>checks[JSON.stringify([route.id,'trainers',t.id])]===true;
 const trainers=(route.trainers||[]).map(t=>{const roster=initialRosterCoverage(t);return {id:t.id,name:t.name,floor:t.floor||'',location:t.location||'',done:done(t),stageUnresolved:t.stageUnresolved===true,slots:roster.slots,unknown:roster.unknown,unknownLevels:roster.unknownLevels,rosterContexts:roster.contexts.length,completeContexts:roster.complete,unresolvedContexts:roster.unresolved,variants:(t.teamVariants||[]).length,entry:t}});
 const other=[];
 for(const n of route.npcs||[])other.push({kind:'NPC',name:n.name||'Unidentified NPC',location:n.location||n.floor||'',detail:n.role||n.note||'',entry:n});
 for(const n of route.exchangeReferences||[])other.push({kind:'Exchange',name:n.npc||n.name||'Unidentified NPC',location:n.location||'',detail:[n.input,n.name].filter(Boolean).join(' → '),entry:n});
 for(const n of route.shopReferences||[])other.push({kind:'Shop reference',name:n.name||'Unnamed shop',location:n.floor||'',detail:(n.items||[]).length+' listed items',entry:n});
 for(const n of route.items||[])if(!reportedUnavailable(n)&&['gift','reward','trade','exchange','purchase'].includes(String(n.kind).toLowerCase()))other.push({kind:'Item interaction reference',name:n.name,location:[n.floor,n.location].filter(Boolean).join(' · '),detail:n.kind,entry:n});
 for(const n of route.specialEncounters||[])if(n.story===true)other.push({kind:'Special story encounter',name:n.name,location:n.location||'',detail:n.format||'',entry:n});
 for(const n of route.storyEncounters||[])other.push({kind:'Story encounter',name:n.name||n.species||'Unknown encounter',location:n.location||'',detail:n.note||'',entry:n});
 return {trainers,other,remaining:trainers.filter(t=>!t.done).length,unknown:trainers.reduce((s,t)=>s+t.unknown,0)};
}
function matchAreaTrainer(route,{text='',floor='',position=null}={}){
 const normal=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const name=normal(text),fl=normal(floor);
 const all=(route.trainers||[]).filter(t=>!fl||!t.floor||normal(t.floor)===fl);
 let rows=all.filter(t=>name&&[t.name,...(Array.isArray(t.aliases)?t.aliases:[])].some(n=>normal(n)===name));
 let method='exact name';
 if(!name&&position&&typeof position.mapId==='string'&&position.mapId&&Number.isInteger(position.x)&&Number.isInteger(position.y)&&fl){
  rows=all.filter(t=>normal(t.floor)===fl&&(t.engagementTiles||[]).some(p=>p.verified===true&&p.mapId===position.mapId&&p.x===position.x&&p.y===position.y));method='verified engagement tile';
 }
 return {status:rows.length===1?'matched':rows.length?'ambiguous':'unmatched',ids:rows.map(t=>t.id),method:rows.length?method:null};
}
function areaTrainerStep(route,checks,selected,direction){
 const rows=areaNPCs(route,checks).trainers;
 if(!rows.length)return null;
 const i=rows.findIndex(t=>t.id===selected);
 if(direction==='next-unfinished')return [...rows.slice(i+1),...rows.slice(0,Math.max(0,i))].find(t=>!t.done)?.id??null;
 if(direction==='previous')return rows[i-1]?.id??null;
 if(direction==='next')return rows[i+1]?.id??null;
 return null;
}
function npcCoverage(routes){
 const out={areas:routes.length,trainers:0,unresolvedSlots:0,unresolvedLevels:0,rosterContexts:0,completeContexts:0,unresolvedContexts:0,unresolvedStages:0,otherReferences:0,regions:{}};
 for(const r of routes){const a=areaNPCs(r),z=out.regions[r.region]??={areas:0,trainers:0,unresolvedSlots:0,unresolvedLevels:0,rosterContexts:0,completeContexts:0,unresolvedContexts:0,unresolvedStages:0,otherReferences:0};z.areas++;for(const o of [out,z]){o.trainers+=a.trainers.length;o.unresolvedSlots+=a.unknown;for(const t of a.trainers){o.unresolvedLevels+=t.unknownLevels;o.rosterContexts+=t.rosterContexts;o.completeContexts+=t.completeContexts;o.unresolvedContexts+=t.unresolvedContexts;}o.unresolvedStages+=a.trainers.filter(t=>t.stageUnresolved).length;o.otherReferences+=a.other.length;}}
 return out;
}
function observedRosterGroups(route){
 const byId=new Map(),duplicates=new Set(),groups=[];
 for(const t of route.trainers||[]){if(byId.has(t.id))duplicates.add(t.id);else byId.set(t.id,t);}for(const id of duplicates)byId.delete(id);
 const clean=x=>String(x??'').trim().toLowerCase(),levels=t=>(t||[]).map(p=>p.level).sort((a,b)=>a-b);
 for(const [index,g] of (route.gameplayEvidence?.battleGroups||[]).entries()){
 const ids=[...new Set(g.sourceIds||[])],trainers=ids.map(id=>byId.get(id)).filter(t=>t&&clean(t.floor)===clean(g.floor)&&!t.stageUnresolved&&!t.postStoryOnly&&!t.teamVariants?.length&&!t.battlePhases?.length&&!t.partnerTeam?.length&&!t.conditionalStoryRosters?.length&&Array.isArray(t.team)&&t.team.length>0&&t.team.every(p=>p&&Number.isInteger(p.level)&&p.level>=1&&p.level<=100));
 const rows=(g.battles||[]).map(b=>{
 const valid=Array.isArray(b.team)&&b.team.length>0&&b.team.every(x=>typeof x.species==='string'&&x.species.trim()&&Number.isInteger(x.level)&&x.level>=1&&x.level<=100);
 const candidates=valid?trainers.filter(t=>t.team.length===b.team.length&&JSON.stringify(levels(t.team))===JSON.stringify(levels(b.team))).filter(t=>{const bag=b.team.map(x=>JSON.stringify([clean(x.species),x.level]));for(const p of t.team.filter(x=>x.species)){const i=bag.indexOf(JSON.stringify([clean(p.species),p.level]));if(i<0)return false;bag.splice(i,1)}return true}).map(t=>t.id):[];
 return {order:b.order,team:b.team||[],clip:b.clip,start:b.start,end:b.end,reward:Number.isInteger(b.reward)&&b.reward>=0?b.reward:null,rewardEvidence:typeof b.rewardEvidence==='string'&&b.rewardEvidence.trim()?b.rewardEvidence.trim():null,candidates,valid};
 });
 const usable=rows.length>0&&rows.every(b=>b.valid&&b.candidates.length>0),complete=usable&&ids.length===(g.sourceIds||[]).length&&rows.length===ids.length&&trainers.length===ids.length&&new Set(rows.map(b=>b.order)).size===rows.length;
 // Candidate assignments are not proof of individual trainer identity. Require a full matching before describing group coverage.
 let perfect=false;
 if(complete&&rows.length<=64){const assigned=new Map();function augment(i,seen){for(const id of rows[i].candidates){if(seen.has(id))continue;seen.add(id);if(!assigned.has(id)||augment(assigned.get(id),seen)){assigned.set(id,i);return true}}return false}perfect=rows.every((_,i)=>augment(i,new Set()));}
 groups.push({index,floor:g.floor,label:g.label,identityStatus:g.identityStatus,sourceIds:ids,rows,groupCoverage:perfect?'Compatible group coverage; individual identities unresolved':'Partial or conflicting group evidence',complete:perfect,observedSlots:rows.reduce((s,b)=>s+(b.valid?b.team.length:0),0)});
 }
 return groups;
}

const regionStarters={Kanto:['Bulbasaur','Charmander','Squirtle'],Johto:['Chikorita','Cyndaquil','Totodile'],Hoenn:['Treecko','Torchic','Mudkip'],Sinnoh:['Turtwig','Chimchar','Piplup'],Unova:['Snivy','Tepig','Oshawott']};
function regionalStarter(settings,region){const s=settings?.[region];return regionStarters[region]?.includes(s)?s:''}
function setRegionalStarter(settings,region,starter){if(!regionStarters[region]||starter!==''&&!regionStarters[region].includes(starter))throw Error('Choose the original starter for this region');const next={...(settings||{})};if(starter)next[region]=starter;else delete next[region];return next}
function battleStarter(settings,region,battle){const s=regionalStarter(settings,region);return (battle?.teamVariants||[]).some(v=>v.starter===s)?s:''}
function starterVariantAudit(routes){const rows=[];for(const r of routes)for(const t of r.trainers||[])for(const stage of battleStages(t)){const vs=stage.teamVariants;if(!vs.length)continue;const expected=regionStarters[r.region]||[],names=vs.map(v=>v.starter),issues=[];if(new Set(names).size!==names.length)issues.push('Duplicate starter');if(expected.some(s=>!names.includes(s)))issues.push('Missing regional starter');if(names.some(s=>!expected.includes(s)))issues.push('Unexpected starter');for(const v of vs){const team=Array.isArray(v.team)?v.team:null,species=team?team.map(x=>x.species):v.species||[];if(species.length!==stage.team.length)issues.push(v.starter+': roster size differs');if(species.some(x=>!x))issues.push(v.starter+': unresolved species');if(team&&Array.isArray(v.species)&&JSON.stringify(species)!==JSON.stringify(v.species))issues.push(v.starter+': detailed and summary species differ')}
 rows.push({region:r.region,area:r.name,routeId:r.id,trainerId:t.id,trainer:t.name,stage:stage.id,stageUnresolved:t.stageUnresolved===true,variants:names,issues});}return rows}


/* Local reference navigation only; no location or battle is inferred. */
function areaPickerMatches(routes,query=''){
 const tokens=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 const words=tokens(String(query).slice(0,120));
 return routes.filter(r=>{const keys=tokens(r.region+' '+r.name);
  return words.every(w=>keys.some(k=>/^\d+$/.test(w)?k===w:k.startsWith(w)));});
}
function areaResume(routes,history,active,target){
 const index=new Map(routes.map(r=>[r.id,r])),old=Array.isArray(history)?history:[],clean=x=>{
  const r=index.get(x?.id);if(!r)return null;
  const t=(r.trainers||[]).find(t=>t.id===x.prepTrainer);
  const stage=t?battleStages(t).find(y=>y.id===x.prepStage)||battleStages(t).find(y=>y.id==='initial'):null;
  return {id:r.id,prepTrainer:t?.id??null,prepStage:stage?.id||'initial',prepStarter:stage?.teamVariants?.some(v=>v.starter===x.prepStarter)?x.prepStarter:''};
 };
 const a=clean(active),dest=index.get(target);if(!dest)throw Error('Choose a known area');
 const map=new Map();for(const x of [a,...old.map(clean)])if(x&&!map.has(x.id))map.set(x.id,x);
 const next=map.get(target)||clean({id:target});
 return {next,history:[next,...[...map.values()].filter(x=>x.id!==target)].slice(0,12)};
}
function areaTrainerLookup(routes,{text='',region='',floor=''}={}){
 if(typeof text!=='string'||!text.trim()||text.length>200)return [];
 const rows=[];
 for(const r of routes){if(region&&r.region!==region)continue;const result=matchAreaTrainer(r,{text,floor});for(const id of result.ids){const t=r.trainers.find(x=>x.id===id);rows.push({routeId:r.id,region:r.region,area:r.name,trainerId:id,name:t.name,floor:t.floor||'',stageUnresolved:t.stageUnresolved===true});}}
 return rows;
}
function areaCollectionPreset(mode){
 const presets={all:{},remaining:{itemStatus:'remaining',dex:'missing'},hidden:{items:'hidden',itemStatus:'remaining'},pokemon:{dex:'missing'},lure:{condition:'lure'},repeatable:{itemStatus:'repeatable'}};
 if(!Object.hasOwn(presets,mode))throw Error('Unknown collection preset');
 return {...presets[mode]};
}


function markerReference(routes,maps,checks,mapId,index){
 const m=maps.find(x=>x.id===mapId),p=Number.isInteger(index)?m?.markers[index]:null;
 if(!p)return {status:'Marker unavailable',target:null};
 if(!p.routeCheckpoint)return {status:'Unlinked marker — review identity first',target:null};
 const link=mappedObjectives(routes,maps,checks).find(x=>x.mapId===mapId&&x.index===index);
 if(!link?.valid)return {status:link?.duplicate?'Duplicate checkpoint link — review first':'Invalid or stale checkpoint link — review first',target:null};
 const x=checkpoint(routes,link.key);
 return {status:'Reviewed checkpoint link',target:x,done:link.done,excluded:link.excluded,conflict:link.conflict};
}
function markerTapCandidates(markers,point,width,height,radius=22){
 if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||!Number.isFinite(width)||width<=0||!Number.isFinite(height)||height<=0||!Number.isFinite(radius)||radius<=0||radius>64)return [];
 return markers.map((p,index)=>({index,distance:Math.hypot((p.x-point.x)*width,(p.y-point.y)*height)})).filter(x=>x.distance<=radius).sort((a,b)=>a.distance-b.distance||a.index-b.index).map(x=>x.index);
}


function areaTrainerFilter(route,checks={},filter={}){
 const q=areaNPCs(route,checks),floors=[...new Set(q.trainers.map(t=>t.floor).filter(Boolean))],floor=typeof filter.floor==='string'?filter.floor:'',status=['remaining','done','unknown'].includes(filter.status)?filter.status:'all';
 const eligible=q.trainers.filter(t=>(!floor||floor==='@unknown'&&!t.floor||t.floor===floor)&&(status==='all'||status==='remaining'&&!t.done||status==='done'&&t.done||status==='unknown'&&t.unresolvedContexts>0));
 return {rows:eligible,floors,unknownFloor:q.trainers.filter(t=>!t.floor).length,remaining:eligible.filter(t=>!t.done).length,total:q.trainers.length};
}
function filteredTrainerStep(route,checks,selected,direction,filter={}){
 const rows=areaTrainerFilter(route,checks,filter).rows,i=rows.findIndex(t=>t.id===selected);
 if(direction==='next-unfinished')return [...rows.slice(i+1),...rows.slice(0,Math.max(0,i))].find(t=>!t.done)?.id??null;
 if(direction==='previous')return rows[i-1]?.id??null;
 if(direction==='next')return rows[i+1]?.id??null;
 return null;
}
function markerObjectiveStatus(marker,link){
 if(!marker?.routeCheckpoint)return 'unlinked';
 if(!link?.valid)return 'review';
 if(link.conflict)return 'conflict';
 if(link.excluded)return 'excluded';
 if(link.done)return link.repeatable?'repeatable':'done';
 return 'remaining';
}
function markerObjectiveVisible(marker,link,mode){
 const status=markerObjectiveStatus(marker,link);
 return mode==='remaining'?['remaining','review','conflict'].includes(status)||status==='unlinked'&&!(marker.collected||marker.defeated):mode==='review'?['review','conflict','unlinked'].includes(status):true;
}

// Factual display-only move metadata checked against the PokeMMO-specific move index.
const trainerMoveSource='https://mmobreeder.com/moves';
// Unlike general search normalization, retain custom boss move markers (+, star, etc.).
const trainerMoveKey=s=>{
 const key=typeof s==='string'?s.normalize('NFC').trim().toLowerCase().replace(/[\s-]+/g,''):'';
 // Explicit historical spellings only; never strip boss markers or infer Fusion Fire.
 return key==='faintattack'?'feintattack':key==='hijumpkick'?'highjumpkick':key;
};
const trainerMoveFallback=new Map([
 ["Bug","Physical",["Fury Cutter", "U-turn", "X-Scissor"]],
 ["Dark","Physical",["Bite", "Crunch"]],
 ["Electric","Special",["Charge Beam"]],
 ["Fighting","Physical",["Arm Thrust", "Drain Punch", "Jump Kick", "Revenge", "Rock Smash"]],
 ["Fire","Physical",["Fire Fang", "Flame Charge", "Heat Crash"]],
 ["Fire","Special",["Ember", "Flame Burst", "Incinerate"]],
 ["Flying","Physical",["Acrobatics"]],
 ["Grass","Physical",["Seed Bomb", "Vine Whip"]],
 ["Grass","Special",["Giga Drain", "Grass Knot", "Leaf Tornado", "Mega Drain"]],
 ["Grass","Status",["Leech Seed"]],
 ["Ground","Physical",["Bulldoze"]],
 ["Normal","Physical",["Fake Out", "Fury Swipes", "Retaliate", "Tackle", "Take Down", "Wrap"]],
 ["Normal","Status",["Focus Energy", "Leer", "Moonlight", "Odor Sleuth", "Tail Whip", "Work Up", "Yawn"]],
 ["Psychic","Special",["Psybeam", "Psychic", "Psywave"]],
 ["Psychic","Status",["Hypnosis", "Light Screen", "Reflect"]],
 ["Water","Physical",["Razor Shell"]],
 ["Water","Special",["Scald", "Surf", "Water Gun", "Water Pulse"]],
 ["Water","Status",["Water Sport"]],
 ["Flying","Special",["Gust","Hurricane","Air Cutter","Air Slash"]],
 ["Flying","Physical",["Aerial Ace","Sky Attack","Sky Drop"]],
 ["Flying","Status",["Roost"]],
 ["Normal","Status",["Growl","Growth","Recover","Refresh","Roar","Swagger","Swords Dance","Teeter Dance","Disable","Sleep Talk","Slack Off","Shell Smash","Glare","Helping Hand","Minimize","Pain Split"]],
 ["Normal","Physical",["Quick Attack","Scratch","Return","Rapid Spin","Horn Drill","Self-Destruct","Skull Bash","Slam","Slash","Super Fang","Hyper Fang","Double Hit","Double-Edge"]],
 ["Normal","Special",["Swift","Tri Attack","Hyper Beam"]],
 ["Ground","Status",["Sand Attack"]],
 ["Ground","Special",["Mud-Slap","Mud Bomb"]],
 ["Ground","Physical",["Dig"]],
 ["Rock","Physical",["Rock Tomb","Rock Blast","Rock Slide","Rollout"]],
 ["Rock","Special",["Ancient Power"]],
 ["Psychic","Status",["Rest","Teleport"]],
 ["Psychic","Physical",["Psycho Cut"]],
 ["Psychic","Special",["Psyshock","Confusion","Mirror Coat","Future Sight"]],
 ["Dark","Physical",["Pursuit","Thief","Night Slash"]],
 ["Dark","Status",["Taunt","Torment","Hone Claws","Nasty Plot"]],
 ["Dark","Special",["Dark Pulse","Night Daze"]],
 ["Electric","Special",["Shock Wave","Thunder","Thunderbolt","Volt Switch","Discharge"]],
 ["Electric","Physical",["Thunder Fang","Thunder Punch"]],
 ["Electric","Status",["Thunder Wave"]],
 ["Ice","Special",["Ice Beam","Frost Breath","Icy Wind"]],
 ["Ice","Physical",["Ice Fang","Ice Punch","Ice Shard","Icicle Spear"]],
 ["Fire","Physical",["Sacred Fire"]],
 ["Fire","Special",["Heat Wave","Overheat","Fusion Flare"]],
 ["Grass","Physical",["Razor Leaf"]],
 ["Grass","Status",["Sleep Powder","Synthesis"]],
 ["Grass","Special",["Frenzy Plant"]],
 ["Ghost","Special",["Shadow Ball","Night Shade","Hex"]],
 ["Ghost","Physical",["Shadow Claw","Shadow Sneak"]],
 ["Ghost","Status",["Curse","Destiny Bond","Nightmare"]],
 ["Poison","Status",["Toxic","Acid Armor","Coil"]],
 ["Poison","Special",["Sludge Bomb","Sludge Wave","Smog","Venoshock"]],
 ["Poison","Physical",["Cross Poison","Gunk Shot"]],
 ["Fighting","Physical",["Close Combat","Double Kick","Superpower","Seismic Toss","Hammer Arm","High Jump Kick"]],
 ["Water","Physical",["Aqua Jet"]],
 ["Water","Special",["Hydro Pump","Hydro Cannon","Muddy Water","Octazooka"]],
 ["Water","Status",["Rain Dance"]],
 ["Bug","Special",["Signal Beam","Silver Wind"]],
 ["Dragon","Special",["Twister"]],
 ["Steel","Physical",["Gear Grind","Gyro Ball"]],
 ["Steel","Status",["Shift Gear"]],
 ["Water","Physical",["Aqua Tail","Waterfall"]],
 ["Water","Special",["Brine","Bubble Beam"]],
 ["Water","Status",["Withdraw"]],
 ["Fighting","Special",["Aura Sphere","Focus Blast"]],
 ["Fighting","Physical",["Brick Break","Low Kick","Low Sweep","Mach Punch","Submission","Wake-Up Slap"]],
 ["Fighting","Status",["Bulk Up"]],
 ["Ice","Special",["Aurora Beam","Blizzard"]],
 ["Ice","Physical",["Avalanche"]],
 ["Dark","Physical",["Beat Up","Feint Attack","Foul Play","Sucker Punch"]],
 ["Dark","Special",["Snarl"]],
 ["Fire","Special",["Blast Burn","Fire Blast","Flamethrower","Lava Plume"]],
 ["Fire","Physical",["Fire Punch","Flame Wheel","Flare Blitz"]],
 ["Fire","Status",["Sunny Day","Will-O-Wisp"]],
 ["Normal","Physical",["Body Slam","Endeavor","Explosion","Extreme Speed","Facade","Head Charge","Headbutt","Mega Punch","Pound","Strength"]],
 ["Normal","Special",["Echoed Voice"]],
 ["Normal","Status",["Heal Bell","Lovely Kiss","Stockpile","Whirlwind"]],
 ["Flying","Physical",["Bounce","Brave Bird","Drill Peck","Fly","Peck","Pluck","Wing Attack"]],
 ["Flying","Status",["Feather Dance"]],
 ["Bug","Special",["Bug Buzz"]],
 ["Bug","Physical",["Megahorn"]],
 ["Grass","Physical",["Bullet Seed","Leaf Blade","Power Whip","Wood Hammer"]],
 ["Grass","Special",["Energy Ball","Magical Leaf","Petal Dance","Solar Beam"]],
 ["Grass","Status",["Stun Spore"]],
 ["Psychic","Status",["Calm Mind","Kinesis"]],
 ["Psychic","Special",["Extrasensory"]],
 ["Dragon","Special",["Draco Meteor","Dragon Breath","Dragon Pulse"]],
 ["Dragon","Physical",["Dragon Claw"]],
 ["Dragon","Status",["Dragon Dance"]],
 ["Ground","Physical",["Drill Run","Earthquake","Magnitude"]],
 ["Ground","Special",["Earth Power"]],
 ["Steel","Special",["Flash Cannon"]],
 ["Steel","Physical",["Iron Head","Iron Tail","Metal Claw","Steel Wing"]],
 ["Electric","Physical",["Wild Charge"]],
 ["Electric","Special",["Zap Cannon"]],
 ["Electric","Status",["Magnet Rise"]],
 ["Poison","Physical",["Poison Fang","Poison Jab"]],
 ["Poison","Status",["Poison Gas","Poison Powder"]],
 ["Rock","Physical",["Stone Edge"]],
 ["Rock","Status",["Stealth Rock"]],
 // Additional ordinary move type/category facts, cross-checked against the existing MMOBreeder move reference (2026-12-07).
 ["Poison","Special",["Acid","Acid Spray","Clear Smog"]],
 ["Poison","Physical",["Poison Tail"]],
 ["Poison","Status",["Toxic Spikes"]],
 ["Psychic","Status",["Agility","Amnesia","Barrier","Cosmic Power","Heal Pulse","Healing Wish","Psycho Shift","Skill Swap","Trick","Trick Room"]],
 ["Psychic","Special",["Dream Eater","Luster Purge","Mist Ball","Stored Power"]],
 ["Psychic","Physical",["Heart Stamp","Zen Headbutt"]],
 ["Water","Status",["Aqua Ring","Soak"]],
 ["Water","Physical",["Crabhammer","Dive"]],
 ["Water","Special",["Water Pledge","Water Spout"]],
 ["Dark","Physical",["Assurance","Fling","Knock Off","Payback"]],
 ["Dark","Status",["Fake Tears"]],
 ["Bug","Physical",["Attack Order","Bug Bite","Leech Life","Pin Missile"]],
 ["Bug","Status",["Defend Order","Heal Order","Quiver Dance","Rage Powder"]],
 ["Bug","Special",["Struggle Bug"]],
 ["Normal","Status",["Attract","Baton Pass","Belly Drum","Charm","Double Team","Encore","Endure","Follow Me","Harden","Me First","Mean Look","Milk Drink","Morning Sun","Perish Song","Protect","Sing","Soft-Boiled","Substitute","Sweet Kiss","Transform","Wish"]],
 ["Normal","Physical",["Bide","Bind","Chip Away","Covet","Feint","Flail","Fury Attack","Giga Impact","Horn Attack","Last Resort","Mega Kick","Natural Gift","Secret Power","Stomp","Tail Slap"]],
 ["Normal","Special",["Hyper Voice","Razor Wind","Uproar","Weather Ball","Wring Out"]],
 ["Fire","Physical",["Blaze Kick","V-create"]],
 ["Fire","Special",["Eruption","Fiery Dance","Fire Pledge","Inferno","Magma Storm"]],
 ["Ground","Physical",["Bonemerang","Sand Tomb"]],
 ["Ground","Special",["Mud Shot"]],
 ["Ground","Status",["Mud Sport","Spikes"]],
 ["Steel","Physical",["Bullet Punch","Heavy Slam","Magnet Bomb","Metal Burst","Meteor Mash"]],
 ["Steel","Status",["Iron Defense"]],
 ["Steel","Special",["Mirror Shot"]],
 ["Electric","Status",["Charge"]],
 ["Electric","Special",["Electroweb"]],
 ["Electric","Physical",["Spark","Volt Tackle"]],
 ["Fighting","Physical",["Circle Throw","Counter","Cross Chop","Dynamic Punch","Focus Punch","Force Palm","Reversal","Sacred Sword","Storm Throw"]],
 ["Fighting","Special",["Final Gambit","Vacuum Wave"]],
 ["Ghost","Status",["Confuse Ray","Grudge"]],
 ["Ghost","Physical",["Lick","Shadow Punch"]],
 ["Grass","Status",["Aromatherapy","Cotton Guard","Grass Whistle","Ingrain","Spore"]],
 ["Grass","Special",["Grass Pledge","Leaf Storm"]],
 ["Grass","Physical",["Horn Leech"]],
 ["Flying","Status",["Defog","Tailwind"]],
 ["Dragon","Physical",["Dragon Rush","Dragon Tail","Dual Chop","Outrage"]],
 ["Ice","Status",["Haze"]],
 ["Ice","Physical",["Icicle Crash"]],
 ["Rock","Physical",["Head Smash","Rock Throw","Rock Wrecker"]],
 ["Rock","Special",["Power Gem"]],
 ["Rock","Status",["Rock Polish","Sandstorm","Wide Guard"]],
].flatMap(([type,category,names])=>names.map(name=>[trainerMoveKey(name),{name,type,category,source:trainerMoveSource}])));
const moveColors={Normal:'#d4dbe2',Fire:'#ffad84',Water:'#97c5ff',Electric:'#f8db70',Grass:'#a8e294',Ice:'#acf0f4',Fighting:'#ffa2a2',Poison:'#e1b5f0',Ground:'#e5bc87',Flying:'#c1c8ff',Psychic:'#ffafd5',Bug:'#cbe182',Rock:'#dfce91',Ghost:'#c9b8ef',Dragon:'#c1b2ff',Dark:'#d6c4b6',Steel:'#c2d6e1',Fairy:'#ffbce8'};
const moveType=value=>Object.keys(moveColors).find(t=>t.toUpperCase()===String(value??'').trim().toUpperCase())||null;
const moveCategory=value=>['Physical','Special','Status'].find(t=>t.toLowerCase()===String(value??'').trim().toLowerCase())||null;
function trainerMoveIndex(rows=[]){
 const imported=new Map();
 for(const row of Array.isArray(rows)?rows:[]){const k=trainerMoveKey(row?.name);if(!k)continue;const x=[moveType(row.type),moveCategory(row.skill_damage_type)];const old=imported.get(k);imported.set(k,old===undefined?x:old&&old[0]===x[0]&&old[1]===x[1]?old:null);}
 return name=>{const key=trainerMoveKey(name),fallback=trainerMoveFallback.get(key),local=imported.get(key);
  // An opponent's Hidden Power type cannot be determined from its generic move name or catalog type.
  if(key==='hiddenpower')return {type:null,category:imported.has(key)?local?.[1]??null:'Special',color:null,source:imported.has(key)?null:trainerMoveSource,variableType:true};
  const [type,category]=imported.has(key)?(local||[null,null]):[fallback?.type??null,fallback?.category??null];
  return {type,category,color:type?moveColors[type]:null,source:imported.has(key)?null:fallback?.source??null};
 };
}
// Contextual source discrepancies are notes, never aliases or combat metadata.
function trainerMoveEvidence(routeId,trainerId,stageId,section,slot,name){
 if(stageId!=='initial'||!section||!slot)return null;
 const n=trainerMoveKey(name),species=slot.species;
 if(routeId==='unova:n-s-castle'&&trainerId==='npc:unova:n-s-castle:n'&&section.kind==='opponent'&&section.starter===null&&species==='Reshiram'&&slot.level===52&&n==='fusionfire')
 return {note:'Alternate community roster lists Fusion Flare in this slot. Move spelling conflicts; verify the exact in-game move.',source:'https://pokemmo.fandom.com/wiki/N%27s_Castle'};
 if(routeId!=='johto:bell-tower'||trainerId!=='npc:johto:bell-tower:roof-ho-oh-boss-encounter'||section.kind!=='phase'||species!=='Ho-Oh'||slot.level!==45)return null;
 if(section.label==='First Phase'&&n==='burningwind')return {note:'Another community story roster lists Burning Wind; its type and damage category are not established.',source:'https://pokemmo.fandom.com/wiki/Bell_Tower'};
 if(section.label==='Second Phase'&&n==='sacredfire☆')return {note:'Marked boss move: community FAQ documents modified Sacred Fire attacks. Do not apply ordinary Sacred Fire metadata without exact evidence.',source:'https://forums.pokemmo.com/index.php?/topic/154255-faq-thread/'};
 if(section.label==='Second Phase'&&n==='purification')return {note:'Community FAQ describes custom Purification effects; exact story-phase type and damage category remain unverified. Rematch reports do not certify this story move.',source:'https://forums.pokemmo.com/index.php?/topic/154255-faq-thread/'};
 return null;
}
// Explicit story identity links. Same-name matches alone are not identity evidence.
const biancaAppearances=[
 ['unova:nuvema-town','npc:unova:nuvema-town:bianca-first','First rival battle in the player’s house'],
 ['unova:route-2','npc:unova:route-2:bianca','Story battle near the Striaton approach'],
 ['unova:castelia-city','npc:unova:castelia-city:rival-bianca','Battle listed after the Insect Badge'],
 ['unova:driftveil-city','npc:unova:driftveil-city:rival-bianca','Story battle after Clay; Fly handoff'],
 ['unova:route-8','npc:unova:route-8:rival-bianca','Story battle near the Tubeline Bridge gate after the Dark Stone']
];
// Explicit identity groups. Never infer links from name, team, level, or adjacent area.
const storyAppearanceGroups=[{region:'Unova',label:'Rival Bianca',entries:biancaAppearances.map(([rid,tid,checkpoint])=>[rid,tid,'Rival Bianca',checkpoint])},...[{"region":"Unova","label":"Rival Cheren","entries":[["unova:nuvema-town","npc:unova:nuvema-town:cheren-first","Rival Cheren","First rival battle"],["unova:striaton-city","npc:unova:striaton-cheren","Rival Cheren","Source-listed battle"],["unova:route-3","npc:unova:rival-cheren","Rival Cheren","Source-listed battle"],["unova:route-4","npc:unova:route-4:rival-cheren","Rival Cheren","Source-listed battle"],["unova:route-5","npc:unova:route-5:rival-cheren","Rival Cheren","Source-listed battle"],["unova:twist-mountain","npc:unova:twist-mountain:rival-cheren","Rival Cheren","Source-listed battle"],["unova:route-10","npc:unova:route-10:rival-cheren","Rival Cheren","Source-listed battle"]]},{"region":"Unova","label":"N","entries":[["unova:accumula-town","npc:unova:accumula-n","N","Source-listed battle"],["unova:nacrene-city","npc:unova:nacrene-city:n","N","Source-listed battle"],["unova:nimbasa-city","npc:unova:nimbasa-city:n","N","Source-listed battle"],["unova:chargestone-cave","npc:unova:chargestone-cave:n-fourth","N","Source-listed battle"],["unova:n-s-castle","npc:unova:n-s-castle:n","N","Source-listed battle"]]},{"region":"Kanto","label":"Gary","entries":[["kanto:pallet-town","npc:kanto:pallet-gary-first","Rival Gary","First rival battle"],["kanto:route-22","npc:kanto:route-22:gary-early","Rival Gary (optional)","Optional after parcel delivery; disappears following Cerulean rival battle"],["kanto:route-24","npc:kanto:route-24:rival-gary","Rival Gary","Source-listed battle"],["kanto:s-s-anne","npc:kanto:s-s-anne:rival-gary-17","Rival Gary","Source-listed battle"],["kanto:pokemon-tower","npc:kanto:pokemon-tower:rival-gary-area","Rival Gary","Source-listed battle"],["kanto:silph-co","npc:kanto:silph-co:7f-rival-gary","Rival Gary","7F · Source-listed battle"],["kanto:route-22","npc:kanto:route-22:gary-late","Rival Gary (required)","Required after eight badges; separate story battle"],["kanto:indigo-plateau","npc:kanto:indigo-plateau:champion-gary-area","Champion Gary","Champion battle"]]},{"region":"Johto","label":"Rival Silver","entries":[["johto:azalea-town","npc:johto:azalea-town:silver","Rival Silver","Source-listed battle"],["johto:burned-tower","npc:johto:burned-tower:rival-silver","Rival Silver","Source-listed battle"],["johto:goldenrod-tunnel","npc:johto:goldenrod-tunnel:rival-silver-14","Rival Silver","B2F · Source-listed battle"],["johto:victory-road","npc:johto:victory-road:rival-silver","Rival Silver","Source-listed battle"]]},{"region":"Sinnoh","label":"Rival Barry","entries":[["sinnoh:route-201","npc:sinnoh:route-201:rival-barry","Rival Barry","Source-listed battle"],["sinnoh:route-203","npc:sinnoh:route-203:barry","Rival Barry","Source-listed battle"],["sinnoh:route-209","npc:sinnoh:route-209:rival-barry","Rival Barry","Source-listed battle"],["sinnoh:pastoria-city","npc:sinnoh:pastoria-city:rival-barry","Rival Barry","Source-listed battle"],["sinnoh:pokemon-league","npc:sinnoh:pokemon-league:rival-barry","Rival Barry","Source-listed battle"]]},{"region":"Hoenn","label":"Rival Brendan / May","entries":[["hoenn:route-103","npc:hoenn:route-103:rival","Rival Brendan / May","West · Source-listed battle"],["hoenn:rustboro-city","npc:hoenn:rustboro:rival","Rival Brendan / May","Near Mart after Devon Goods rescue · Source-listed battle"],["hoenn:route-119","npc:hoenn:route-119:rival-brendan-may","Rival Brendan / May","Source-listed battle"],["hoenn:lilycove-city","npc:hoenn:lilycove-city:rival-brendan-may","Rival Brendan / May","Source-listed battle"]]},{"region":"Hoenn","label":"Wally","entries":[["hoenn:mauville-city","npc:hoenn:mauville-city:wally-first","Wally","Source-listed battle"],["hoenn:victory-road","npc:hoenn:victory-road:wally","Wally","Source-listed battle"]]},{"region":"Kanto","label":"Boss Giovanni","entries":[["kanto:rocket-game-corner","npc:kanto:rocket-game-corner:boss-giovanni-14","Boss Giovanni","B4F · Source-listed battle"],["kanto:silph-co","npc:kanto:silph-co:11f-boss-giovanni","Boss Giovanni","11F · Source-listed battle"]]}],...[{"region":"Johto","label":"Executive Proton","entries":[["johto:slowpoke-well","npc:johto:slowpoke-well:proton","Proton","Source-listed battle"],["johto:goldenrod-radio-tower","npc:johto:goldenrod-radio-tower:executive-proton-area","Executive Proton","Source-listed battle"]]},{"region":"Johto","label":"Executive Petrel","entries":[["johto:team-rocket-hq","npc:johto:team-rocket-hq:b3f-executive-petrel","Executive Petrel","B3F · Source-listed battle"],["johto:goldenrod-radio-tower","npc:johto:goldenrod-radio-tower:executive-petrel-area","Executive Petrel","Source-listed battle"]]},{"region":"Johto","label":"Executive Ariana","entries":[["johto:team-rocket-hq","npc:johto:team-rocket-hq:b1f-executive-ariana","Executive Ariana","B1F · Source-listed battle · Partner grunt zero payout per source; grouped pending verification."],["johto:goldenrod-radio-tower","npc:johto:goldenrod-radio-tower:executive-ariana-area","Executive Ariana","Source-listed battle"]]},{"region":"Hoenn","label":"Aqua Admin Shelly","entries":[["hoenn:weather-institute","npc:hoenn:weather-institute:aqua-admin-shelly","Aqua Admin Shelly","2F · Source-listed battle"],["hoenn:seafloor-cavern","npc:hoenn:seafloor-cavern:aqua-admin-shelly-6","Aqua Admin Shelly","Source-listed battle"]]},{"region":"Hoenn","label":"Magma Admin Tabitha","entries":[["hoenn:mt-chimney","npc:hoenn:mt-chimney:magma-admin-tabitha","Magma Admin Tabitha","First visit · Source-listed battle · Source lists a Super Potion."],["hoenn:magma-hideout","npc:hoenn:magma-hideout:magma-admin-tabitha-17","Magma Admin Tabitha","B4F · Source-listed battle"]]},{"region":"Hoenn","label":"Maxie","entries":[["hoenn:mt-chimney","npc:hoenn:mt-chimney:maxie","Maxie","First visit · Source-listed battle · Source card labels him Aqua Admin Maxie; class conflict unresolved."],["hoenn:magma-hideout","npc:hoenn:magma-hideout:maxie-18","Maxie","Source-listed battle"]]},{"region":"Sinnoh","label":"Commander Mars","entries":[["sinnoh:valley-windworks","npc:sinnoh:valley-windworks:commander-mars","Commander Mars","Interior · Source-listed battle"],["sinnoh:lake-verity","npc:sinnoh:lake-verity:commander-mars-area","Commander Mars","Source-listed battle"],["sinnoh:spear-pillar","npc:sinnoh:spear-pillar:commander-mars","Commander Mars","Source-listed battle · Multi battle with Jupiter; Barry partners player"]]}]];
function trainerStoryAppearances(routes,routeId,trainerId){
 if(!Array.isArray(routes))return [];
 const groups=storyAppearanceGroups.filter(g=>g.entries.some(([r,t])=>r===routeId&&t===trainerId));if(groups.length!==1)return [];
 const group=groups[0],result=group.entries.flatMap(([rid,tid,name,checkpoint])=>{
  const areas=routes.filter(r=>r?.id===rid&&r.region===group.region);if(areas.length!==1)return [];
  const route=areas[0],matches=(route.trainers||[]).filter(t=>t?.id===tid);
  if(matches.length!==1||matches[0].name!==name||matches[0].stageUnresolved||matches[0].identityUnknown)return [];
  const source=matches[0].variantSource||route.source?.url;if(typeof source!=='string'||!source.startsWith('https://'))return [];
  const t=matches[0],formats=[t.battleGroup?'Grouped encounter':null,Array.isArray(t.partnerTeam)&&t.partnerTeam.length?'Partner battle':null,Array.isArray(t.battlePhases)&&t.battlePhases.length?'Multi-phase encounter':null].filter(Boolean);
  return [{routeId:rid,trainerId:tid,checkpoint,area:route.name,name,character:group.label,current:rid===routeId&&tid===trainerId,source,formats}];
 });
 return result.some(x=>x.current)?result:[];
}


// Historical community guide leads, reviewed 2026-12-07. Not confirmed current rematches or payouts.
const rematchGuideRows={"unova:shopping-mall-nine":[["npc:unova:shopping-mall-nine:lady-isabel","Lady Isabel",6120,6120]],"unova:route-10":[["npc:unova:route-10:johan","Ace Trainer Johan",4704,4452],["npc:unova:route-10:karla","Veteran Karla",4704,4950],["npc:unova:route-10:cheyenne","Ace Trainer Cheyenne",4692,4452],["npc:unova:route-10:chester","Veteran Chester",4704,4950]],"unova:route-13":[["npc:unova:route-13:socialite-marian","Socialite Marian",8100,8100],["npc:unova:route-13:gentleman-yan","Gentleman Yan",8100,8100]],"sinnoh:route-214":[["npc:sinnoh:route-214:pi-carlos","PI Carlos",9000,9000]],"sinnoh:route-215":[["npc:sinnoh:route-215:ace-trainer-dennis","Ace Trainer Dennis",4704,4704],["npc:sinnoh:route-215:ace-trainer-maya","Ace Trainer Maya",4704,4704]],"sinnoh:route-222":[["npc:sinnoh:route-222:rich-boy-trey","Rich Boy Trey",6360,6360]],"sinnoh:route-212":[["npc:sinnoh:route-212:gentleman-jeremy","Gentleman Jeremy",5880,5880],["npc:sinnoh:route-212:socialite-reina","Socialite Reina",5880,6000],["npc:sinnoh:route-212:rich-boy-jason","Rich Boy Jason",6000,6000],["npc:sinnoh:route-212:lady-melissa","Lady Melissa",6000,6000]],"sinnoh:route-226":[["npc:sinnoh:route-226:ace-trainer-graham","Ace Trainer Graham",5568,5568]],"sinnoh:route-225":[["npc:sinnoh:route-225:ace-trainer-quinn","Ace Trainer Quinn",5568,5472],["npc:sinnoh:route-225:ace-trainer-rodolfo","Ace Trainer Rodolfo",5568,5472],["npc:sinnoh:route-225:pokemon-ranger-dwayne","Pokémon Ranger Dwayne",4896,5220]],"sinnoh:route-210":[["npc:sinnoh:route-210:veteran-brian","Veteran Brian",6960,6240],["npc:sinnoh:route-210:ace-trainer-ernest","Ace Trainer Ernest",5568,4896],["npc:sinnoh:route-210:double-team-zac-jen","Double Team Zac & Jen",3744,6000],["npc:sinnoh:route-210:ace-trainer-alyssa","Ace Trainer Alyssa",5568,4800],["npc:sinnoh:route-210:belle-pa-ava-matt","Belle & Pa Ava & Matt",7896,7896]],"sinnoh:route-229":[["npc:sinnoh:route-229:ace-trainer-felix","Ace Trainer Felix",5472,5472],["npc:sinnoh:route-229:ace-trainer-dana","Ace Trainer Dana",5472,5472]]};
const rematchGuideSources=[{name:'PikaMMO trainer runs',url:'https://pikammo.fr/Pokemmo/en/money/trainer-runs',conditions:'Guide labels payout as base; progression and exact version not established.'},{name:'Crescent trainer rerun guide',url:'https://crescentschaos.github.io/pokemmo-resources/tools/trainerrerun/',conditions:'Listed payout; bonus and progression conditions not established.'}];
function rematchGuideReference(route,trainer){
 if(!route||!trainer||!Array.isArray(route.trainers)||!Object.hasOwn(rematchGuideRows,route.id))return null;
 const row=rematchGuideRows[route.id].find(x=>x[0]===trainer.id&&x[1]===trainer.name);if(!row)return null;
 const hits=route.trainers.filter(t=>t?.id===trainer.id||t?.name===trainer.name);
 if(hits.length!==1||hits[0].id!==trainer.id||hits[0].name!==trainer.name||hits[0].identityUnknown||hits[0].stageUnresolved)return null;
 const listed=hits[0].rematchListed;
 return {trainerId:row[0],routeId:route.id,reviewed:'2026-12-07',reports:rematchGuideSources.map((s,i)=>({...s,payout:row[i+2]})),differentPayouts:row[2]!==row[3],eligibilityConflict:listed===false,listedEligibility:typeof listed==='boolean'?listed:null};
}
function rematchGuideReview(routes){
 return routes.flatMap(r=>Array.isArray(r.trainers)?r.trainers.flatMap(t=>{const q=rematchGuideReference(r,t);return q?[{...q,region:r.region,area:r.name,trainer:t.name}]:[]}):[]);
}

// Read-only detail coverage uses the same canonical sections as trainer cards.
// Reuse the current roster-section resolver, including conditional battles and partners.
function trainerRosterGaps(routes){
 const rows=[],counts={initial:0,rematch:0,missingSpecies:0,unresolvedSections:0,missingVariant:0},regions={};
 for(const r of routes)for(const t of r.trainers||[]){
  const region=regions[r.region]??={initial:0,rematch:0,missingSpecies:0,unresolvedSections:0,missingVariant:0};
  for(const stage of battleStages(t)){
   if(stage.id==='initial'&&t.postStoryOnly)continue;
   const add=(s,i,missingVariant=false)=>{
    const missingSlots=s.team.flatMap((p,j)=>typeof p.species==='string'&&p.species.trim()?[]:[{slot:j+1,level:p.level??null}]);
    if(!s.issue&&!missingSlots.length&&!missingVariant)return;
    for(const c of [counts,region]){c[stage.id==='initial'?'initial':'rematch']++;c.missingSpecies+=missingSlots.length;c.unresolvedSections+=Number(!!s.issue);c.missingVariant+=Number(missingVariant)}
    rows.push({region:r.region,area:r.name,routeId:r.id,trainer:t.name,trainerId:t.id,floor:t.floor||null,location:t.location||null,stageId:stage.id,stage:stage.stage,sectionIndex:i,section:s.label,kind:s.kind,starter:s.starter,source:s.source||stage.source||t.source||r.source?.revision||r.source?.url||null,knownTeamSize:s.team.length||null,missingSlots,issue:s.issue,missingVariant});
   };
   const sections=trainerRosterSections(t,stage.id);sections.forEach((s,i)=>add(s,i));
   if(stage.teamVariants.length&&!(stage.id==='initial'&&(t.stageUnresolved||conditionalStoryRosters(t).length))){
    const expected=regionStarters[r.region]||[];
    for(const starter of expected)if(!stage.teamVariants.some(v=>v?.starter===starter))add({label:starter+' starter',kind:'opponent',starter,team:[],issue:'Starter roster not recorded'},null,true);
   }
  }
 }
 return {counts,regions,rows};
}
function trainerDetailGaps(routes){
 const blank=()=>({stages:0,sections:0,unresolvedSections:0,knownSlots:0,missingLevel:0,missingMoves:0,partialMoves:0,missingAbility:0,missingItem:0,unlistedRematch:0}),counts=blank(),regions={},rows=[];
 const named=x=>typeof x==='string'&&x.trim().length>0,level=x=>Number.isInteger(x)&&x>=1&&x<=100;
 for(const r of routes){const region=regions[r.region]??=blank(),inc=(k)=>{counts[k]++;region[k]++};
 for(const t of r.trainers||[]){
  const stages=battleStages(t),base={region:r.region,area:r.name,routeId:r.id,trainer:t.name,trainerId:t.id};
  if(t.rematchListed===true&&!stages.some(s=>s.id!=='initial')){inc('unlistedRematch');rows.push({...base,stageId:null,section:'Rematch roster not recorded',source:t.source||r.source?.revision||r.source?.url||null,issue:'Rematch listed without a later roster',slots:[]})}
  for(const stage of stages){
   if(stage.id==='initial'&&t.postStoryOnly)continue;
   inc('stages');
   for(const [sectionIndex,s] of trainerRosterSections(t,stage.id).entries()){
    inc('sections');if(s.issue)inc('unresolvedSections');
    const slots=[];
    for(const [i,p] of s.team.entries()){
     if(!named(p.species))continue;
     inc('knownSlots');
     const moves=Array.isArray(p.moves)?Array.from(p.moves):[],validMoves=moves.filter(named).length,range=p.levelRange;
     const flags={missingLevel:!(level(p.level)||(range&&level(range.min)&&level(range.max)&&range.min<=range.max)),missingMoves:validMoves===0||validMoves!==moves.length,partialMoves:validMoves===moves.length&&validMoves>0&&validMoves<4,missingAbility:!named(p.ability),missingItem:!Object.hasOwn(p,'heldItem')||(p.heldItem!==null&&!named(p.heldItem))};
     for(const [k,v] of Object.entries(flags))if(v)inc(k);
     if(Object.values(flags).some(Boolean))slots.push({slot:i+1,species:p.species,...flags});
    }
    if(s.issue||slots.length)rows.push({...base,stageId:stage.id,stage:stage.stage,sectionIndex,section:s.label,kind:s.kind,starter:s.starter,source:s.source||stage.source||t.source||r.source?.revision||r.source?.url||null,issue:s.issue,slots});
   }
  }
 }}
 return {counts,regions,rows};
}

return {reportedUnavailable,guidePatrolTarget,areaPickerMatches,trainerRematchRewardLeads,sourceRewardCondition,unresolvedGiftReferences,acquisitionRequirementText,trainerRosterGaps,trainerDetailGaps,rematchGuideReference,rematchGuideReview,npcTradeReferences,npcAcquisitionDirectory,areaNonwildAcquisition,npcGiftAcquisition,fossilDexAcquisition,npcTradeAcquisition,npcTradeDexStatus,npcTradeCandidates,pokemonRequestCandidates,pokemonRewardRequests,collectibleMilestoneRequirements,battleRewardPrerequisites,trainerRewardReferences,npcRewardUses,npcRewardPrerequisites,npcServiceNotes,npcInteractionCards,trainerRosterSections,trainerStageRosterCoverage,trainerHeldItemLabel,trainerMoveIndex,trainerMoveEvidence,trainerStoryAppearances,initialRosterCoverage,areaTrainerFilter,filteredTrainerStep,markerObjectiveStatus,markerObjectiveVisible,markerReference,markerTapCandidates,areaResume,areaTrainerLookup,areaCollectionPreset,regionStarters,regionalStarter,setRegionalStarter,battleStarter,starterVariantAudit,observedRosterGroups,areaNPCs,matchAreaTrainer,areaTrainerStep,npcCoverage,manualNavigationPoint,manualNavigationStatus,manualRouteMatches,resumeManualNavigation,mappingWorkQueue,routeVisitCursor,floorOverview,navigationCoverage,sectionProjection,recordingPassageQueue,connectRecordingPassage,objectiveReview,objectiveReviewText,evidenceAudit,evidenceAuditText,objectiveReachability,sectionImageSearch,sectionNetwork,sectionComposite,classifyObservedTerrain,movementCoverage,sectionCandidates,regionalInventory,progressionAudit,reviewedPosition,sampleTrace,trainerPatrol,obstacleEvidence,exactMarkerCandidates,makeSectionLinks,movementTrace,throughPortals,auditThrough,sectionOverlap,transitionEvidenceKey,portalVideoCandidates,attachPortalVideo,connectionKey,portalPairKey,confirmPortalReference,portalCoverage,directedPortalCoverage,validate,acquisition,summary,objectiveAccess,objectiveFieldRequirements,objectiveAllowed,validateObjectiveSelection,completion,completionSummary,setCompletion,connections,connectionNeighborhood,travelRequirements,recordedTravelRequirements,referencePath,referencePathFromConnections,checkpoint,markerOptions,linkMarker,mappedObjectives,objectiveCoverage,requirementStatus,accessItems,conditionalStoryRosters,battleStages,selectBattleStage,trainerReferences,trainerReferenceIndex};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RouteTools;
