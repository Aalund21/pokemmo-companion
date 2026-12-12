/* Local next-stop review. Uses the existing graph, not straight-line distances. */
const V5AreaNext=(function(){
'use strict';
// Scope must be positively tied to this area, not simply in the same region.
function areaScope(route,maps,links,T){
 const counts=new Map();for(const m of maps)counts.set(m?.id,(counts.get(m?.id)||0)+1);
 return maps.filter(m=>{
  if(!m?.tileGrid||!m.id||counts.get(m.id)!==1||m.region!==route.region||!T.sourceGridEligible(m))return false;
  const linked=links.filter(x=>x.mapId===m.id&&x.valid&&x.route?.id),ids=new Set([m.candidateEvidence?.routeId,m.visualReference?.routeId,...linked.map(x=>x.route.id)].filter(Boolean));
  if(ids.size>1||ids.size===1&&!ids.has(route.id))return false;
  return ids.has(route.id);
 });
}
function calculate({route,map,maps=[map],connections=[],links,checks,position,access,run=null,objectives=null,blockedObjectives=[],avoidTrainers=false,avoidEncounters=false,now=Date.now()},R,T){
 const out={status:'',rows:[],excluded:[],best:null,ready:false,reviewedAt:now};
 if(!map?.tileGrid)return {...out,status:'Calibrate this map before reviewing walking distances'};
 const scope=areaScope(route,maps,links,T),byMap=new Map(scope.map(m=>[m.id,m]));
 if(byMap.size!==scope.length||!byMap.has(map.id))return {...out,status:'Review area map identity'};
 const start=R.manualNavigationStatus(position,scope,T);
 if(!start.current||!byMap.has(start.mapId))return {...out,status:'Confirm your current position on a reviewed map in this area'};
 if(access===null||access===undefined)return {...out,status:'Enable reviewed regional field access first'};
 if(run&&!Array.isArray(objectives?.rows))return {...out,status:'Review active playthrough objectives first'};
 const byKey=new Map((objectives?.rows||[]).map(x=>[x.key,x])),targets=[];
 if(byKey.size!==(objectives?.rows||[]).length)return {...out,status:'Review conflicting objective identities'};
 out.ready=true;
 const counts=new Map();for(const link of links)counts.set(link.key,(counts.get(link.key)||0)+1);
 const blocked=new Set(blockedObjectives.map(x=>x.key));
 const current=R.mappedObjectives([route],scope,checks||{});
 for(const link of links){
  if(!byMap.has(link.mapId)||link.route?.id!==route.id||link.done||link.excluded||link.repeatable)continue;
  const row=byKey.get(link.key),name=link.entry?.name||'Unresolved checkpoint';
  const reject=reason=>out.excluded.push({key:link.key,name,reason});
  if(!link.valid||!link.routeAllowed||link.conflict||counts.get(link.key)!==1){reject('Invalid or unresolved checkpoint');continue}
  if(link.entry?.choiceGroup&&!run){reject('Choose an alternative gift first');continue}
  if(blocked.has(link.key)){reject('Earlier story action required');continue}
  if(run&&row?.state!=='selected'){reject(row?.state||'Not selected by current run');continue}
  const gate=R.objectiveAccess(link,access);if(!gate.allowed){reject(gate.status);continue}
  const targetMap=byMap.get(link.mapId),p=targetMap.markers[link.index],fresh=current.find(x=>x.key===link.key&&x.mapId===link.mapId&&x.index===link.index);if(!p||p.routeCheckpoint!==link.key||!fresh?.valid||!fresh.routeAllowed||fresh.done||fresh.conflict||fresh.excluded||fresh.repeatable){reject('No current reviewed interaction marker');continue}
  try{targets.push({id:link.key,name,required:row?.required===true,floor:targetMap.floor||null,point:{mapId:targetMap.id,...T.cellAt(targetMap.tileGrid,p)}})}catch{reject('Interaction position needs review')}
 }
 if(!targets.length)return {...out,status:'No eligible mapped objectives in reviewed area maps; review remaining checklist'};
 if(targets.length>100||scope.reduce((sum,m)=>sum+m.tileGrid.cells.length,0)*targets.length>500000)return {...out,ready:false,status:'Too many targets or tiles for one review; choose a smaller area'};
 const eligibleConnections=connections.filter(x=>byMap.has(x.from?.mapId)&&byMap.has(x.to?.mapId));
 const q=T.multiFindBatch(scope,eligibleConnections,start.point,targets,access,run?run.rules.avoid===true:avoidTrainers,avoidEncounters,now);
 const byTarget=new Map(targets.map(x=>[x.id,x]));
 out.rows=q.rows.map(x=>({...x,...byTarget.get(x.id)})).sort((a,b)=>Number(b.required)-Number(a.required)||(a.steps??Infinity)-(b.steps??Infinity)||a.name.localeCompare(b.name));
 // Never substitute a convenient optional stop for an unreachable mandatory one.
 const required=out.rows.filter(x=>x.required),pendingRequired=(objectives?.rows||[]).some(x=>x.required&&!['done','alternative-excluded','choice-pending','repeatable','future-stage'].includes(x.state)),pool=required.length?required:pendingRequired?[]:out.rows;
 out.best=pool.find(x=>x.steps!==null&&!x.error)||null;
 if(out.best){const path=T.multiFind(scope,eligibleConnections,start.point,out.best.point,access,run?run.rules.avoid===true:avoidTrainers,avoidEncounters,now);if(path.status==='Connected')out.path=path;else{out.best=null;out.path=null}}
 out.status=out.best?'Next reviewed interaction — verify story and access in game':required.length||pendingRequired?'Required objectives need path or reference review; optional stops not substituted':'No reviewed path to eligible mapped objectives';
 return out;
}
/* Bounded exact ordering on a directed distance matrix. No simulated completion. */
function orderStops(targets,matrix,finish=null){
 const n=targets.length;if(n>10||matrix.length!==n+1||matrix.some(r=>r.length!==n||r.some(v=>v!==null&&(!Number.isInteger(v)||v<0))))throw Error('Invalid bounded distance matrix');
 if(finish!==null&&(!Array.isArray(finish)||finish.length!==n+1||finish.some(v=>v!==null&&(!Number.isInteger(v)||v<0))))throw Error('Invalid exit distances');
 const mandatory=targets.reduce((m,x,i)=>m|(x.required?1<<i:0),0),count=m=>{let c=0;while(m){m&=m-1;c++}return c};
 const dp=Array.from({length:1<<n},()=>new Map());dp[0].set(n,{cost:0,order:[]});
 let best=finish===null?{mask:0,cost:0,order:[],exitSteps:0}:null;
 function better(mask,cost){return !best||count(mask&mandatory)>count(best.mask&mandatory)||count(mask&mandatory)===count(best.mask&mandatory)&&(count(mask)>count(best.mask)||count(mask)===count(best.mask)&&cost<best.cost)}
 for(let mask=0;mask<dp.length;mask++)for(const [last,z] of dp[mask]){
  const exitSteps=finish===null?0:finish[last];if(exitSteps!==null&&better(mask,z.cost+exitSteps))best={mask,order:z.order,cost:z.cost+exitSteps,exitSteps};
  for(let i=0;i<n;i++){const bit=1<<i;if(mask&bit||((mask&mandatory)!==mandatory&&!targets[i].required))continue;const d=matrix[last][i];if(d===null)continue;const next=mask|bit,cost=z.cost+d,old=dp[next].get(i);if(!old||cost<old.cost)dp[next].set(i,{cost,order:[...z.order,i]})}
 }
 if(!best)return null;
 return {order:best.order,steps:best.cost,exitSteps:best.exitSteps,omitted:targets.map((_,i)=>i).filter(i=>!(best.mask&(1<<i)))};
}
function exitOptions(maps,T){
 return maps.flatMap(m=>!m?.tileGrid?.revision?[]:(m.tileGrid.portals||[]).filter(p=>['Exit','Entrance','Stairs','Ladder','Portal'].includes(p.kind)&&T.landmarkPortalCurrent(m,p)).map(p=>({ref:T.portalRef(m,p),label:p.label,kind:p.kind,floor:m.floor||null})));
}
function sweep(input,R,T){
 const q=calculate(input,R,T),out={...q,plan:null};
 const {route,map,maps=[map],connections=[],position,access,run=null,objectives=null,blockedObjectives=[],gate=null,exitBlock=null,teamAllowed=false,avoidTrainers=false,avoidEncounters=false,now=Date.now(),exit=null,exitConfirmed=false,links=[]}=input;
 const scope=areaScope(route,maps,links,T),ids=new Set(scope.map(m=>m.id)),edges=connections.filter(x=>ids.has(x.from?.mapId)&&ids.has(x.to?.mapId));
 const startStatus=R.manualNavigationStatus(position,scope,T);
 if(!q.ready||!startStatus.current||!map?.tileGrid||!ids.has(map.id)||ids.size!==scope.length||access==null||run&&!Array.isArray(objectives?.rows))return out;
 const avoid=run?run.rules.avoid===true:avoidTrainers,start=startStatus.point;
 let destination=null;
 if(exit!==null){
  if(exitConfirmed!==true){out.planStatus='Confirm the selected exit and actual story access first';return out}
  if(run&&(gate?.allowed!==true||exitBlock||(['team','both'].includes(run.rules.shinyMode)&&teamAllowed!==true))){out.planStatus='Required objectives, encounter or story gates need review before routing to exit';return out}
  const match=exitOptions(scope,T).find(x=>JSON.stringify(x.ref)===JSON.stringify(exit));
  if(!match){out.planStatus='Exit reference changed or is outside the reviewed area';return out}
  destination=match;
  const direct=T.multiFind(scope,edges,start,destination.ref,access,avoid,avoidEncounters,now);
  if(direct.status!=='Connected'){out.planStatus='No reviewed path to the selected exit';return out}
 }
 if(!q.best&&!destination)return out;
 const selected=q.rows.filter(x=>x.steps!==null&&!x.error);
 const requiredKeys=new Set((objectives?.rows||[]).filter(x=>x.required&&!['done','alternative-excluded','choice-pending','repeatable','future-stage'].includes(x.state)).map(x=>x.key));
 const unresolved=[...requiredKeys].some(k=>!selected.some(x=>x.id===k));
 const candidates=unresolved?selected.filter(x=>x.required):selected;
 if(!candidates.length&&!destination)return out;
 if(candidates.length>10||scope.reduce((sum,m)=>sum+m.tileGrid.cells.length,0)*(candidates.length+1)>500000){out.planStatus='Maximum 10 stops per optimized sweep; review a smaller area';return out}
 if(destination&&!candidates.length&&(unresolved||q.rows.length||q.excluded.length)){out.planStatus='Pending objectives need review before an exit-only route';return out}
 const fromPoints=[...candidates.map(x=>x.point),start],exitId='__area_exit__';
 const batches=fromPoints.map(from=>{const targets=destination?[...candidates,{id:exitId,point:destination.ref}]:candidates;const batch=T.multiFindBatch(scope,edges,from,targets,access,avoid,avoidEncounters,now);return new Map(batch.rows.map(x=>[x.id,x.steps]))});
 const matrix=batches.map(by=>candidates.map(x=>by.get(x.id)??null)),finish=destination?batches.map(by=>by.get(exitId)??null):null;
 const p=orderStops(candidates,matrix,finish);if(!p){out.planStatus='No reviewed sweep can finish at the selected exit';return out}
 const legs=[];let previous=candidates.length;
 for(const i of p.order){legs.push({...candidates[i],legSteps:matrix[previous][i]});previous=i}
 const omitted=[...p.omitted.map(i=>candidates[i]),...selected.filter(x=>!candidates.includes(x)),...q.rows.filter(x=>x.steps===null||x.error)];
 const unresolvedRequired=unresolved||omitted.some(x=>x.required);
 if(destination&&unresolvedRequired){out.planStatus='Required objectives need review before routing to exit';return out}
 out.plan={legs,steps:p.steps,exit:destination?{...destination,steps:p.exitSteps}:null,omitted,unresolvedRequired,notice:'Exact minimum graph distance for the largest eligible ordered subset within this bounded snapshot; mandatory stops first. '+(destination?'Includes the route to the selected transition tile, not automatic travel beyond it. ':'No final exit included. ')+'Unmapped objectives and story requirements remain in the checklist. Recalculate after moving, battles, pickups or access changes.'};
 return out;
}
return {calculate,sweep,orderStops,exitOptions,areaScope};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5AreaNext;
