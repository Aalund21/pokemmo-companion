/* Reviewed service detours for manual farming plans. No implied healing or purchase. */
const V5FarmService=(function(){
'use strict';
function detour({maps,connections=[],services,point,access,kinds,stepSeconds=1,transitionSeconds=0,serviceSeconds=0,avoidTrainers=false,avoidEncounters=false,now=Date.now()},T){
 if(!point||access==null||!Array.isArray(kinds)||!kinds.length||![stepSeconds,transitionSeconds,serviceSeconds].every(Number.isFinite)||stepSeconds<=0||stepSeconds>600||transitionSeconds<0||transitionSeconds>3600||serviceSeconds<0||serviceSeconds>3600)throw Error('Confirm position, field access and timing estimates');
 const origin=maps.find(m=>m.id===point.mapId);if(!origin?.tileGrid)return {best:null,unreachable:0,review:0,status:'Start map needs review'};
 const scope=maps.filter(m=>m.tileGrid&&m.region===origin.region),ids=new Set(scope.map(m=>m.id)),edges=connections.filter(x=>ids.has(x.from?.mapId)&&ids.has(x.to?.mapId));
 const rows=services.filter(s=>ids.has(s.mapId)&&kinds.includes(s.kind)&&s.routeAllowed===true);
 if(rows.length>100||scope.reduce((n,m)=>n+m.tileGrid.cells.length,0)*Math.max(1,rows.length)>1000000)return {best:null,status:'Choose fewer reviewed service maps or candidates',review:rows.length,unreachable:0};
 const safe=scope.map(m=>({...m,tileGrid:{...m.tileGrid,cells:m.tileGrid.cells.map(t=>t==='smash-rock'?'blocked':t),obstacles:(m.tileGrid.obstacles||[]).filter(x=>x.base!=='smash-rock')}}));
 const route=(a,b)=>T.multiFind(safe,edges,a,b,access,avoidTrainers,avoidEncounters,now);let best=null,unreachable=0,review=0;
 for(const s of rows){try{
  const m=scope.find(m=>m.id===s.mapId),target={mapId:m.id,...T.cellAt(m.tileGrid,s)},out=route(point,target),back=route(target,point);
  if(out.status!=='Connected'||back.status!=='Connected'){unreachable++;continue}
  const steps=out.steps.length+back.steps.length-2,transitions=(out.crossings?.length||0)+(back.crossings?.length||0),seconds=steps*stepSeconds+transitions*transitionSeconds+serviceSeconds;
  const expiry=[out.validUntil,back.validUntil].filter(Number.isFinite);const validUntil=expiry.length?Math.min(...expiry):null;
  if(validUntil!==null&&now+seconds*1000>=validUntil){review++;continue}
  if(!best||seconds<best.seconds||seconds===best.seconds&&steps<best.steps)best={service:s,point:target,steps,transitions,seconds,out,back,validUntil};
 }catch{review++}}
 return {best,unreachable,review,status:best?'Reviewed round-trip service candidate':'No reviewed round-trip service'};
}
function schedule({plan,pp,usesPerStop,maxPP,restorePP,stock,restoreSeconds,restorePrice=0,healAt},findHeal){
 const centerOnly=healAt==='center-only';
 if(!plan?.legs?.length||![pp,usesPerStop,maxPP].every(Number.isSafeInteger)||maxPP<1||maxPP>1000||pp<0||pp>maxPP||usesPerStop<1||usesPerStop>maxPP||(!centerOnly&&(![restorePP,stock,restorePrice].every(Number.isSafeInteger)||restorePP<1||restorePP>1000||stock<0||stock>100000||restorePrice<0||restorePrice>1e9||!Number.isFinite(restoreSeconds)||restoreSeconds<0||restoreSeconds>3600))||!['items-first','center-first','center-only'].includes(healAt))throw Error('Enter valid actual PP and recovery assumptions');
 let remaining=pp,items=centerOnly?0:stock,seconds=0,healCount=0,usedItems=0,steps=0;const visits=[],unresolved=[];
 for(let i=0;i<plan.legs.length;i++){
  const leg=plan.legs[i],point=i===0?plan.origin:plan.legs[i-1].point;
  if(remaining<usesPerStop){
   let healed=false;
   const heal=()=>{const q=findHeal(point,i,seconds);if(!q?.best||centerOnly&&q.best.service?.kind!=='Pokémon Center')return false;const h=q.best;remaining=maxPP;seconds+=h.seconds;steps+=h.steps;healCount++;visits.push({before:leg.id,kind:'heal',service:h.service.label,point,seconds:h.seconds,steps:h.steps,out:h.out,back:h.back});return true};
   if(healAt==='center-first'||centerOnly)healed=heal();
   if(!healed&&!centerOnly){while(remaining<usesPerStop&&items>0){items--;usedItems++;remaining=Math.min(maxPP,remaining+restorePP);seconds+=restoreSeconds;visits.push({before:leg.id,kind:'item',seconds:restoreSeconds})}if(remaining<usesPerStop)healed=heal()}
   if(remaining<usesPerStop){unresolved.push({id:leg.id,reason:centerOnly?'No reviewed Pokémon Center round trip; item recovery is disabled':'No reviewed recovery option before this stop'});break}
  }
  remaining-=usesPerStop;
 }
 return {visits,unresolved,complete:!unresolved.length,additionalSeconds:seconds,additionalSteps:steps,healCount,usedItems,consumedItemValue:centerOnly?0:usedItems*restorePrice,remainingPP:remaining,notice:'Manual one-move PP scenario. Service detours return to the previous stop, do not modify game state and require rechecking at departure. Item consumption is valued separately from actual cash expenses.'};
}
/* Explicit estimated resource budgets, not battle simulation. One Center visit resets every modeled pool. */
function validatePools(pools){
 if(!Array.isArray(pools)||!pools.length||pools.length>30)throw Error('Enter 1–30 resource pools');
 const ids=new Set(),hp=new Set(),pp=new Map();
 return pools.map(p=>{
  const id=String(p.id??'').trim(),member=String(p.member??'').trim(),label=String(p.label??'').trim(),kind=p.kind,max=p.max,current=p.current,use=p.use,reserve=p.reserve??(kind==='hp'?1:0);
  if(!id||id.length>120||ids.has(id)||!member||member.length>80||!label||label.length>80||!['hp','pp'].includes(kind)||![max,current,use,reserve].every(Number.isSafeInteger)||max<1||max>10000||current<0||current>max||use<0||use>max||reserve<0||reserve>max||kind==='hp'&&reserve<1)throw Error('Invalid or duplicate resource pool');
  ids.add(id);
  if(kind==='hp'){if(hp.has(member))throw Error('One HP pool per team member');hp.add(member)}
  else{const names=pp.get(member)||new Set();if(names.has(label.toLowerCase())||names.size>=4)throw Error('Maximum four distinct moves per member');names.add(label.toLowerCase());pp.set(member,names)}
  return {id,member,label,kind,max,current,use,reserve};
 });
}
function scheduleTeam({plan,pools},findHeal){
 if(!plan?.origin||!Array.isArray(plan.legs)||!plan.legs.length||plan.legs.length>40)throw Error('Build a reviewed farming circuit first');
 const remaining=validatePools(pools);
 if(new Set(remaining.map(p=>p.member)).size>6)throw Error('Maximum six team members');
 const visits=[],unresolved=[],stops=[];let additionalSeconds=0,additionalSteps=0;
 const needs=()=>remaining.filter(p=>p.current-p.use<p.reserve);
 for(let i=0;i<plan.legs.length;i++){
  const leg=plan.legs[i],point=i?plan.legs[i-1].point:plan.origin;
  const impossible=remaining.filter(p=>p.max-p.use<p.reserve);
  if(impossible.length){unresolved.push({id:leg.id,reason:'Even full recovery cannot satisfy the estimated use and reserve',pools:impossible.map(p=>p.id)});break}
  const low=needs();
  if(low.length){
   const h=findHeal(point,i,additionalSeconds)?.best;
   if(!h||h.service?.kind!=='Pokémon Center'||!Number.isFinite(h.seconds)||h.seconds<0||!Number.isSafeInteger(h.steps)||h.steps<0){unresolved.push({id:leg.id,reason:'No reviewed Pokémon Center round trip; restoration items disabled',pools:low.map(p=>p.id)});break}
   const restored=remaining.filter(p=>p.current<p.max).map(p=>({id:p.id,amount:p.max-p.current}));
   for(const p of remaining)p.current=p.max;
   additionalSeconds+=h.seconds;additionalSteps+=h.steps;
   visits.push({before:leg.id,kind:'heal',service:h.service.label,point,seconds:h.seconds,steps:h.steps,out:h.out,back:h.back,triggeredBy:low.map(p=>p.id),restored});
  }
  for(const p of remaining)p.current-=p.use;
  stops.push({id:leg.id,remaining:remaining.map(p=>({id:p.id,current:p.current}))});
 }
 return {complete:!unresolved.length,visits,unresolved,stops,remaining,additionalSeconds,additionalSteps,healCount:visits.length,usedItems:0,notice:'Center-only estimates: each stop consumes the entered HP/PP allowance; one reviewed Center visit resets all modeled pools. No predicted battle damage, healing while traveling, automatic game actions or restoration items. Recheck actual resources and route before every detour.'};
}
/* Consumable budget for a fixed circuit. Separate cash required from consumed inventory value. */
function supplyBudget({plan,additionalSteps=0,repel=null,supplies=[],confirmed=false}){
 if(confirmed!==true||!Number.isSafeInteger(plan?.steps)||plan.steps<0||!Array.isArray(plan.legs)||!plan.legs.length||!Number.isSafeInteger(additionalSteps)||additionalSteps<0||!Array.isArray(supplies)||supplies.length>20)throw Error('Confirm actual supply assumptions and a reviewed circuit');
 const steps=plan.steps+additionalSteps,stops=plan.legs.length,rows=[],ids=new Set();
 const whole=(v,max=1000000)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 const row=(p,needed)=>{const name=String(p.name??'').trim(),id=String(p.id??'').trim();if(!id||ids.has(id)||!name||name.length>120||!whole(p.stock)||!whole(p.price,1e9)||!whole(needed,1e9))throw Error('Invalid or duplicate supply');ids.add(id);const buy=Math.max(0,needed-p.stock);return {id,name,needed,stock:p.stock,buy,purchaseCost:buy*p.price,consumedValue:needed*p.price,remainingAfterPurchaseAndUse:Math.max(0,p.stock-needed)}};
 if(repel?.enabled===true){
  if(!whole(repel.duration)||repel.duration<1||!whole(repel.activeSteps)||repel.activeSteps>repel.duration)throw Error('Enter confirmed Repel duration and remaining active steps');
  const covered=Math.min(steps,repel.activeSteps),needed=Math.ceil((steps-covered)/repel.duration);
  rows.push({...row({...repel,id:'repel'},needed),kind:'repel',coveredSteps:steps,startingCoverage:covered,unusedCoverage:covered+needed*repel.duration-steps});
 }
 for(const p of supplies){
  if(!whole(p.perStop,1000)||!whole(p.reserve,100000)||p.kind==='restoration')throw Error('Use non-healing consumables only; restoration is handled by recovery policy');
  const consumed=stops*p.perStop,needed=consumed+p.reserve,r=row(p,needed);
  rows.push({...r,kind:'supply',consumed,reserve:p.reserve,consumedValue:consumed*p.price,remainingAfterPurchaseAndUse:Math.max(p.stock,needed)-consumed});
 }
 return {steps,stops,rows,shortages:rows.filter(r=>r.buy>0),purchaseCost:rows.reduce((n,r)=>n+r.purchaseCost,0),consumedValue:rows.reduce((n,r)=>n+r.consumedValue,0),ready:rows.every(r=>r.buy===0),notice:'Conservative full graph-step coverage, including modeled recovery detours. Repel behavior and per-stop consumable usage are player assumptions. Purchase shortages are preparation requirements, not proof of shop stock, automatic purchases or mid-route replenishment. Existing active Repel coverage is not charged again.'};
}
return {detour,schedule,validatePools,scheduleTeam,supplyBudget};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmService;
