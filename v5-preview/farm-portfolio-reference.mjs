import { estimateFarmBatch, compareFarmSchedule } from './farm-economics-reference.mjs';
// Offline conservative budget and seed reservation across planned crops. No future sales or seed extraction assumed. Caller supplies private current inventory, cash budget, reviewed quotes and schedule. Input-order selection is not global profit optimization; no game interaction or balance changes.
export function reviewFarmPortfolio(batches,policy){
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 if(!integer(policy?.cashBudget)||!Array.isArray(policy?.ownedInventory)||policy.ownedInventory.length>1000||!Array.isArray(batches)||batches.length>100)throw TypeError("Invalid portfolio limits");
 const remaining=new Map();
 for(const x of policy.ownedInventory){
   if(!x||!key(x.assetKey)||!integer(x.quantity)||remaining.has(x.assetKey))throw TypeError("Invalid or duplicate inventory asset");
   remaining.set(x.assetKey,BigInt(x.quantity));
 }
 let budget=BigInt(policy.cashBudget), totalCash=0n;
 const accepted=[],rejected=[],ids=new Set(),scheduled=[];
 const totals={low:0n,expected:0n,high:0n}, unknown={low:false,expected:false,high:false};
 for(const b of batches){
   if(!b||!key(b.id)||ids.has(b.id)){rejected.push({id:b?.id??null,reason:"duplicate-or-invalid-id"});continue;}ids.add(b.id);
   const estimate=estimateFarmBatch(b,policy);
   if(estimate.status==="blocked"){rejected.push({id:b.id,reason:estimate.reason});continue;}
   if(estimate.cashCost===null){rejected.push({id:b.id,reason:"cash-cost-unknown"});continue;}
   const cash=BigInt(estimate.cashCost);
   if(cash>budget){rejected.push({id:b.id,reason:"cash-budget"});continue;}
   if(b.inputs.some(x=>BigInt(x.ownedQuantity)>(remaining.get(x.assetKey)??0n))){rejected.push({id:b.id,reason:"owned-stock"});continue;}
   // Reuse the same occupancy and appointment checks for accepted batches only.
   const schedule=compareFarmSchedule([...scheduled,b],policy);
   if(schedule.rejected.length){rejected.push({id:b.id,reason:schedule.rejected.at(-1).reason});continue;}
   budget-=cash;totalCash+=cash;
   for(const x of b.inputs)if(x.ownedQuantity)remaining.set(x.assetKey,(remaining.get(x.assetKey)??0n)-BigInt(x.ownedQuantity));
   scheduled.push(b);accepted.push(estimate);
   for(const s of ["low","expected","high"]){const v=estimate.scenarios[s].economicProfit;if(v===null)unknown[s]=true;else totals[s]+=BigInt(v);}
 }
 return {accepted,rejected,cashReserved:totalCash.toString(),cashRemaining:budget.toString(),ownedRemaining:[...remaining].map(([assetKey,n])=>({assetKey,quantity:n.toString()})),estimatedEconomicProfit:Object.fromEntries(Object.keys(totals).map(s=>[s,unknown[s]?null:totals[s].toString()])),selection:"input-order-conservative",assumesReinvestment:false,realizedProfit:null};
}
