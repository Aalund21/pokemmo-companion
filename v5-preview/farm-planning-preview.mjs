import { farmScheduleAdapter } from './farm-schedule-adapter.mjs';
import { optimizeFarmCandidates } from './farm-candidate-optimizer.mjs';
// Local scenario preview only. Manual timing, prices and recipes are assumptions, not independently verified game facts. Bounded alternatives (at most 16 total); no global search across all possible visit times. Plot group IDs represent shared numbered plots. No actual data writes or persistence.
export function runFarmPreview(input,scheduler){
 const M=60000,H=3600000;
 const int=(n,min=0,max=1000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,80}$/.test(s);
 if(!input||input.planningOnly!==true||!Number.isSafeInteger(input.start)||input.start%M!==0||!int(input.hours,24,168)||!int(input.cashBudget)||!["low","expected"].includes(input.objective)||!Array.isArray(input.crops)||input.crops.length>8||!input.crops.length||!Array.isArray(input.stock)||!Array.isArray(input.week))throw Error("Invalid preview settings");
 const week=scheduler.availability(input.week),scope="local-farm-preview",now=new Date(input.start).toISOString(),end=input.start+input.hours*H;
 const blocked=input.blocked===undefined?[]:input.blocked;
 if(!Array.isArray(blocked)||blocked.length>2000||blocked.some(x=>!Array.isArray(x)||x.length!==2||!x.every(Number.isSafeInteger)||x[0]>=x[1]))throw Error("Invalid reserved visit intervals");
 const reserved=blocked.map(([start,end])=>({start,end}));
 const batches=[],skipped=[],ids=new Set(),quota=input.crops.length===1?1:Math.floor(16/input.crops.length);
 for(const c of input.crops){
   if(!c||!key(c.id)||ids.has(c.id)||!key(c.cropId)||!key(c.plotGroup)||!int(c.plots,1,180)||!int(c.earliestHours,0,input.hours)||!c.timing||!int(c.low,0,100)||!int(c.expected,c.low,100)||!int(c.high,c.expected,100)||!int(c.reserve,0,18000)||!int(c.salePrice)||!(c.saleFeeBps===undefined?int(c.saleFee):c.saleFee===undefined&&int(c.saleFeeBps,0,10000))||!int(c.otherCost)||!Array.isArray(c.seeds)||!c.seeds.length||c.seeds.length>10)throw Error("Invalid crop candidate");
   ids.add(c.id);
   const q=(assetKey,amount)=>({assetKey,amount,basis:"manual-estimate",reviewed:true,currency:"pokeyen",observedAt:now});
   const inputs=c.seeds.map(s=>{
     if(!key(s.assetKey)||!int(s.perPlot,1,10)||!int(s.owned,0,s.perPlot*c.plots)||!int(s.purchasePrice)||!int(s.ownedValue))throw Error("Invalid seed requirements");
     return {assetKey:s.assetKey,quantity:s.perPlot*c.plots,ownedQuantity:s.owned,purchaseQuote:q(s.assetKey,s.purchasePrice),ownedValueQuote:q(s.assetKey,s.ownedValue)};
   });
   const cfg={...c.timing,week:input.week,start:input.start+c.earliestHours*H,horizon:Math.min(7,input.hours/24),limit:Math.max(quota,input.crops.length),order:"completion",blocked};
   const result=scheduler.plan(cfg),valid=result.choices.filter(choice=>choice.harvest+choice.durations.harvest*M<=end);
   const index=ids.size-1,preferred=valid[Math.min(index,valid.length-1)];
   const choices=[...new Set([valid[0],preferred,...valid].filter(Boolean))].slice(0,quota);let added=0,lastReason='no-fitting-schedule';
   for(const choice of choices){
   const batch={id:c.id+':'+added,alternativeGroup:c.id,scope,cropId:c.cropId,plots:c.plots,plotIds:Array.from({length:c.plots},(_,i)=>`${c.plotGroup}:${i+1}`),recipeReviewed:true,yieldReviewed:true,accessReviewed:true,yieldPerPlot:{low:c.low,expected:c.expected,high:c.high},reserveBerries:c.reserve,inputs,otherCostsReviewed:true,otherCashCost:c.otherCost,saleQuote:q(c.cropId,c.salePrice),saleFeeReviewed:true,saleFee:c.saleFee,saleFeeBps:c.saleFeeBps};
   const adapted=farmScheduleAdapter(choice,batch,{scope,timingReviewed:true,berryName:c.cropId},scheduler);
   if(adapted.status!=="planned"){lastReason=adapted.reason;continue;}
   if(adapted.batch.visits.some(v=>{for(let t=v.start;t<v.end;t+=M)if(!scheduler.active(t,week))return true;return false;})){lastReason="outside-availability";continue;}
   batches.push(adapted.batch);added++;
   }
   if(!added)skipped.push({id:c.id,reason:lastReason});
 }
 const result=optimizeFarmCandidates(batches,{scope,now,maxQuoteAgeMs:1,reserved,cashBudget:input.cashBudget,ownedInventory:input.stock,start:input.start,end,objective:input.objective});
 const selected=new Set(result.selectedIds);
 const visits=batches.filter(b=>selected.has(b.id)).flatMap(b=>b.visits.map(v=>({...v,id:b.alternativeGroup,cropId:b.cropId}))).sort((a,b)=>a.start-b.start);
 const groups=new Map(batches.map(b=>[b.id,b.alternativeGroup])),excludedIds=new Set(result.excluded.map(x=>x.id));
 const excluded=[...new Set(groups.values())].filter(id=>batches.filter(b=>b.alternativeGroup===id).every(b=>excludedIds.has(b.id))).map(id=>({id,reason:result.excluded.find(x=>groups.get(x.id)===id).reason}));
 const publicResult={...result,selectedIds:result.selectedIds.map(id=>groups.get(id)),excluded,portfolio:{...result.portfolio,accepted:result.portfolio.accepted.map(x=>({...x,id:groups.get(x.id)}))}};
 return {result:publicResult,visits,skipped,scheduleAlternatives:batches.length,planningOnly:true,actualInventoryChanged:false};
}
