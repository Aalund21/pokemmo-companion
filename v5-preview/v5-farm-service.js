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
return {detour,schedule};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmService;
