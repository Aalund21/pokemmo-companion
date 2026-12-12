// Read-only purchase-all-seeds scenario using explicit saved patch choices.
// Not a confirmation of access, current inventory, balance, timing or actual care.
export function preparePatchFarmPreview({beds,area,choices,batches,berries,prices,schedule,events,start,hours,cashBudget,objective="expected"},catalog,scheduler){
 const safe=(v,min=0,max=1000000000)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const number=v=>(typeof v==="number"||typeof v==="string"&&v.trim()!=="")&&Number.isFinite(Number(v))?Number(v):null;
 const integer=v=>{const n=number(v);return safe(n)?n:null};
 if(!Array.isArray(beds)||!Array.isArray(batches)||!Array.isArray(berries)||!choices||!area?.region||!area?.location||!safe(start,1,8640000000000000)||start%60000||!safe(hours,24,168)||!safe(cashBudget)||!["low","expected"].includes(objective)||!Array.isArray(schedule?.week)||!Array.isArray(events))throw Error("Invalid patch preview settings");
 scheduler.availability(schedule.week);
 const end=start+hours*3600000,blocked=scheduler.calendarReservations(events,{start,end}).map(x=>[x.start,x.end]);
 const fee=prices?.feeSaved===true||Number(prices?.fee)>0?number(prices.fee):null;
 const feeBps=fee!==null&&Math.abs(fee*100-Math.round(fee*100))<1e-7&&safe(Math.round(fee*100),0,10000)?Math.round(fee*100):null;
 const crops=[],labels=[],skipped=[],seen=new Set();
 for(const bed of beds){
   if(!Array.isArray(bed?.plots)||!bed.plots.length||bed.plots[0]?.region!==area.region||bed.plots[0]?.location!==area.location)continue;
   const skip=reason=>skipped.push({key:bed.key,label:bed.label,reason});
   if(typeof bed.key!=="string"||seen.has(bed.key)||bed.plots.some(p=>p?.region!==area.region||p?.location!==area.location||p?.patch!==bed.plots[0].patch)){skip("invalid-patch");continue;}
   seen.add(bed.key);
   if(batches.some(b=>b?.patchKey===bed.key&&!b.done)){skip("active-crop");continue;}
   const berry=Object.hasOwn(choices,bed.key)?berries.find(b=>b.name===choices[bed.key]):null;
   if(!berry){skip("no-saved-crop");continue;}
   if(!safe(bed.plots.length,1,180)||!safe(berry.min,0,100)||!safe(berry.max,berry.min,100)){skip("unsupported-plot-or-yield");continue;}
   const recipe=berry.seeds??berry.alternatives?.[0];
   if(!Array.isArray(recipe)||!recipe.length||recipe.length>10||recipe.some(i=>!safe(i,0,9))){skip("missing-recipe");continue;}
   const salePrice=integer(prices?.sale?.[berry.name]);
   const seeds=[...new Set(recipe)].map(i=>({assetKey:"seed-"+i,perPlot:recipe.filter(j=>i===j).length,owned:0,purchasePrice:integer(prices?.prices?.[i]),ownedValue:integer(prices?.prices?.[i])}));
   if(salePrice===null||feeBps===null||seeds.some(s=>s.purchasePrice===null)){skip("missing-or-unsupported-price");continue;}
   const strategies=catalog.strategies(berry),strategy=strategies.find(s=>s.id===schedule.preset)??strategies[0];
   if(!strategy){skip("missing-timing-model");continue;}
   if(crops.length===8){skip("candidate-limit");continue;}
   const id="patch-"+crops.length;
   crops.push({id,cropId:"berry-"+berries.indexOf(berry),plotGroup:id,plots:bed.plots.length,earliestHours:0,timing:{...strategy,duration:schedule.duration??10,durations:schedule.durations,buffer:schedule.buffer??30},low:berry.min,expected:Math.floor((berry.min+berry.max)/2),high:berry.max,reserve:0,salePrice,saleFeeBps:feeBps,otherCost:0,seeds});
   labels.push({id,key:bed.key,label:bed.label,berry:berry.name,timingModel:strategy.id});
 }
 return {input:{planningOnly:true,start,hours,cashBudget,objective,week:schedule.week.slice(),stock:[],blocked,crops},labels,skipped,assumptions:{purchaseAllSeeds:true,sellAllHarvest:true,otherCostsIncluded:false,accessVerified:false,expectedYieldRoundedDown:true,feeRoundedUp:true}};
}
