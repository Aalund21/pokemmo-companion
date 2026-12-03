import { optimizeFarmCandidates } from './farm-candidate-optimizer.mjs';
// Offline farm-first itinerary bridge. Existing activity heuristic reserves farming visits; not global optimization across all activities. Caller supplies reviewed distinct non-farm reward/cost estimates, actual rematch engine, weekly availability, and any required farm travel buffer/expense. No projected income reinvested. Over-budget or timing conflicts block combined plan rather than silently assume funding. No game actions, writes or actual earnings.
export function planFarmAndActivities(batches, farmPolicy, activityInput, engines){
 const M=60000,H=3600000;
 const fail=reason=>({status:"blocked",reason,realizedProfit:null});
 if(!activityInput||!engines?.activity||typeof engines.activity.plan!=="function"||!engines.rematch||!engines.scheduler||!Number.isSafeInteger(activityInput.start)||activityInput.start%M!==0||!Number.isFinite(activityInput.hours)||activityInput.hours<1||activityInput.hours>168||!Number.isSafeInteger(activityInput.hours*60)||activityInput.start!==farmPolicy?.start||activityInput.start+activityInput.hours*H!==farmPolicy.end||!Array.isArray(activityInput.candidates)||!Array.isArray(activityInput.blocked)||!Array.isArray(farmPolicy.reserved))return fail("invalid-shared-horizon");
 // Do not combine unreviewed reward estimates or assume a farming visit teleports the player.
 if(activityInput.candidates.some(c=>c?.economicsReviewed!==true||c?.nonFarmReviewed!==true||c?.costReviewed!==true||c?.rewardReviewed!==true))return fail("activity-review-required");
 const reserved=[...farmPolicy.reserved,...activityInput.blocked];
 const optimized=optimizeFarmCandidates(batches,{...farmPolicy,reserved});
 const selected=new Set(optimized.selectedIds);
 const chosen=batches.filter(b=>selected.has(b.id));
 if(chosen.length&&activityInput.travel&&engines.farmTravelReviewed!==true)return fail("farm-travel-review-required");
 const farmVisits=chosen.flatMap(b=>b.visits.map(v=>({kind:v.kind,batchId:b.id,start:v.start,end:v.end,minutes:(v.end-v.start)/M})));
 // Farm visits must fit the same weekly availability used by the activity engine.
 const availability=engines.scheduler.availability(activityInput.week);
 if(farmVisits.some(v=>{for(let t=v.start;t<v.end;t+=M)if(!engines.scheduler.active(t,availability))return true;return false;}))return fail("farm-availability-conflict");
 const blocked=[...reserved,...farmVisits.map(v=>({start:v.start,end:v.end}))];
 const activity=engines.activity.plan({...activityInput,blocked},engines.rematch,engines.scheduler);
 if(!Array.isArray(activity.rows)||activity.rows.some(r=>!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start<farmPolicy.start||r.end>farmPolicy.end||r.end<=r.start||blocked.some(b=>r.start<b.end&&r.end>b.start)))return fail("activity-schedule-conflict");
 if(!Number.isSafeInteger(activity.net)||!Number.isSafeInteger(activity.minutes)||activity.minutes<0)return fail("activity-totals-unresolved");
 // Existing planner computes net rewards; it does not reserve working capital. Reserve all projected gross expenses conservatively, never assume income funds later runs.
 if(activity.rows.some(r=>!Number.isSafeInteger(r.cost)||r.cost<0))return fail("activity-cost-unresolved");
 const activityCost=activity.rows.reduce((a,r)=>a+BigInt(r.cost),0n);
 if(activityCost>BigInt(optimized.portfolio.cashRemaining))return fail("combined-cash-budget");
 const farmMinutes=farmVisits.reduce((a,v)=>a+v.minutes,0),activeMinutes=farmMinutes+activity.minutes;
 const combined=Object.fromEntries(["low","expected","high"].map(s=>[s,(BigInt(optimized.portfolio.estimatedEconomicProfit[s])+BigInt(activity.net)).toString()]));
 const timeline=[...farmVisits.map(v=>({...v,source:"farm"})),...activity.rows.map(r=>({source:"activity",id:r.id,name:r.name,start:r.start,end:r.end,minutes:r.minutes}))].sort((a,b)=>a.start-b.start);
 return {status:"planned",selectedFarmIds:optimized.selectedIds,farm:optimized.portfolio,activity,timeline,activeMinutes,elapsedMinutes:(farmPolicy.end-farmPolicy.start)/M,activityCost:activityCost.toString(),cashRemaining:(BigInt(optimized.portfolio.cashRemaining)-activityCost).toString(),combinedEstimatedEconomicProfit:combined,realizedProfit:null,assumesReinvestment:false,selection:"farm-first-then-existing-activity-heuristic"};
}
