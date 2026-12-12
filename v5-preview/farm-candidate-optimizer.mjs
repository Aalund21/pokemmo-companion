import { estimateFarmBatch, compareFarmSchedule } from './farm-economics-reference.mjs';
import { reviewFarmPortfolio } from './farm-portfolio-reference.mjs';
// Exact bounded subset search (max 16 reviewed candidate schedules). Maximizes low or expected economic-profit scenario, ties favor lower cash expense. No global optimality beyond supplied candidates and fixed time windows. No reinvestment, travel inference, guaranteed yields or inventory writes.
export function optimizeFarmCandidates(batches,policy){
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const int=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(batches)||batches.length>16||!["low","expected"].includes(policy?.objective)||!int(policy?.cashBudget)||!Array.isArray(policy.ownedInventory)||!Array.isArray(policy.reserved)||!int(policy.start)||!int(policy.end)||policy.end<=policy.start)throw TypeError("Invalid bounded optimization inputs");
 const stock=new Map();
 for(const x of policy.ownedInventory){if(!x||!key(x.assetKey)||!int(x.quantity)||stock.has(x.assetKey))throw TypeError("Invalid owned stock");stock.set(x.assetKey,BigInt(x.quantity));}
 const counts=new Map();for(const b of batches)if(key(b?.id))counts.set(b.id,(counts.get(b.id)??0)+1);
 const candidates=[],excluded=[];
 for(const b of batches){
   if(!key(b?.id)||counts.get(b.id)!==1){excluded.push({id:b?.id??null,reason:"duplicate-or-invalid-id"});continue;}
   if(b.alternativeGroup!==undefined&&!key(b.alternativeGroup)){excluded.push({id:b.id,reason:"invalid-alternative-group"});continue;}
   const e=estimateFarmBatch(b,policy);
   if(e.status!=="estimated"){excluded.push({id:b.id,reason:e.reason??"unknown-economics"});continue;}
   if(b.visits[0].start<policy.start||b.visits.at(-1).end>policy.end){excluded.push({id:b.id,reason:"outside-horizon"});continue;}
   const single=compareFarmSchedule([b],policy);
   if(!single.accepted.length){excluded.push({id:b.id,reason:single.rejected[0].reason});continue;}
   const profit=BigInt(e.scenarios[policy.objective].economicProfit);
   if(profit<=0n){excluded.push({id:b.id,reason:"nonpositive-objective"});continue;}
   const cash=BigInt(e.cashCost),needs=b.inputs.filter(x=>x.ownedQuantity>0).map(x=>[x.assetKey,BigInt(x.ownedQuantity)]);
   if(cash>BigInt(policy.cashBudget)||needs.some(([k,n])=>n>(stock.get(k)??0n))){excluded.push({id:b.id,reason:"individual-resource-limit"});continue;}
   candidates.push({b,e,profit,cash,needs});
 }
 candidates.sort((a,b)=>a.profit===b.profit?a.b.id.localeCompare(b.b.id):a.profit>b.profit?-1:1);
 const overlap=(a,b)=>a.start<b.end&&b.start<a.end;
 const conflict=(a,b)=>{
   if(a.b.alternativeGroup!==undefined&&a.b.alternativeGroup===b.b.alternativeGroup)return true;
   if(a.b.visits.some(v=>b.b.visits.some(w=>overlap(v,w))))return true;
   if(!overlap({start:a.b.visits[0].start,end:a.b.visits.at(-1).end},{start:b.b.visits[0].start,end:b.b.visits.at(-1).end}))return false;
   const plots=new Set(a.b.plotIds);return b.b.plotIds.some(x=>plots.has(x));
 };
 const masks=candidates.map((a,i)=>candidates.reduce((m,b,j)=>i!==j&&conflict(a,b)?m|(1<<j):m,0));
 const bound=Array(candidates.length+1).fill(0n);for(let i=candidates.length-1;i>=0;i--)bound[i]=bound[i+1]+candidates[i].profit;
 let best={profit:0n,cash:0n,mask:0},nodes=0;
 function dfs(i,mask,profit,cash){
   nodes++;
   if(profit>best.profit||profit===best.profit&&cash<best.cash)best={profit,cash,mask};
   if(i===candidates.length||profit+bound[i]<best.profit)return;
   const x=candidates[i];
   if(!(masks[i]&mask)&&cash+x.cash<=BigInt(policy.cashBudget)&&x.needs.every(([k,n])=>n<=(stock.get(k)??0n))){
     for(const [k,n] of x.needs)stock.set(k,stock.get(k)-n);
     dfs(i+1,mask|(1<<i),profit+x.profit,cash+x.cash);
     for(const [k,n] of x.needs)stock.set(k,stock.get(k)+n);
   }
   dfs(i+1,mask,profit,cash);
 }
 dfs(0,0,0n,0n);
 const selected=candidates.filter((_,i)=>best.mask&(1<<i)).map(x=>x.b);
 const portfolio=reviewFarmPortfolio(selected,policy);
 if(portfolio.rejected.length||portfolio.estimatedEconomicProfit[policy.objective]!==best.profit.toString())throw Error("Optimizer portfolio invariant failed");
 return {selectedIds:selected.map(x=>x.id),portfolio,excluded,objective:policy.objective,objectiveProfit:best.profit.toString(),nodes,optimalWithinCandidates:true,realizedProfit:null};
}
