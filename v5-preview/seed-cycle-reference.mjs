// Offline sequential crop projection. All recipe, extraction output totals, tools, costs and yield scenarios are reviewed caller inputs, not PokeMMO reference facts. Extraction quantities are total per batch, not per berry. Does not model seed purchases or reinvestment. Stops at first infeasible cycle; no partial harvest or real inventory writes. Scenario completion is finite-horizon feasibility, not indefinite self-sufficiency. A single timeline is conservative; parallel crops belong in farm portfolio review.
export function projectSeedCycles(plan,policy){
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 const int=(n,min=0,max=1000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const fail=reason=>({status:"blocked",reason,actualInventoryChanged:false});
 if(!plan||!key(plan.scope)||plan.scope!==policy?.scope||!Array.isArray(plan.stock)||!Array.isArray(plan.cycles)||!plan.cycles.length||plan.cycles.length>30||plan.stock.length>200||!int(plan.cashBudget)||plan.stockReviewed!==true)return fail("invalid-plan");
 const initial=new Map();
 for(const x of plan.stock){if(!x||!key(x.assetKey)||!int(x.quantity)||initial.has(x.assetKey))return fail("invalid-stock");initial.set(x.assetKey,BigInt(x.quantity));}
 const labels=["low","expected","high"],ids=new Set();
 const validRows=rows=>Array.isArray(rows)&&rows.length<=100&&rows.every(r=>r&&key(r.assetKey)&&int(r.quantity,1))&&new Set(rows.map(r=>r.assetKey)).size===rows.length;
 let previousEnd=0;
 for(const c of plan.cycles){
   if(!c||!key(c.id)||ids.has(c.id)||!key(c.berryKey)||!int(c.plots,1,100000)||!Number.isSafeInteger(c.start)||!Number.isSafeInteger(c.end)||c.start<previousEnd||c.end<=c.start||c.recipeReviewed!==true||c.yieldReviewed!==true||c.extractionReviewed!==true||c.scheduleReviewed!==true||c.accessReviewed!==true||!validRows(c.seedsPerPlot)||!c.seedsPerPlot.length||!validRows(c.tools)||!int(c.extractBerries)||!int(c.reserveBerries)||!int(c.cashCost)||c.costReviewed!==true||!c.harvest||!labels.every(s=>int(c.harvest[s]))||c.harvest.low>c.harvest.expected||c.harvest.expected>c.harvest.high||!c.extraction||!labels.every(s=>validRows(c.extraction[s]))||c.extractBerries===0&&labels.some(s=>c.extraction[s].length))return fail("unreviewed-or-invalid-cycle");
   // Tool and seed entries share one inventory; berry extraction is a distinct post-harvest use.
   if([...c.seedsPerPlot,...c.tools].some(x=>x.assetKey===c.berryKey)||labels.some(s=>c.extraction[s].some(x=>x.assetKey===c.berryKey)))return fail("asset-role-conflict");
   ids.add(c.id);previousEnd=c.end;
 }
 const scenarios={};
 for(const s of labels){
   const stock=new Map(initial),rows=[];let cash=BigInt(plan.cashBudget),blocked=null;
   for(const c of plan.cycles){
     const needs=new Map();
     for(const x of c.seedsPerPlot)needs.set(x.assetKey,BigInt(x.quantity)*BigInt(c.plots));
     for(const x of c.tools)needs.set(x.assetKey,(needs.get(x.assetKey)??0n)+BigInt(x.quantity));
     const shortages=[...needs].filter(([k,n])=>(stock.get(k)??0n)<n).map(([assetKey,n])=>({assetKey,quantity:(n-(stock.get(assetKey)??0n)).toString()}));
     if(shortages.length||cash<BigInt(c.cashCost)){blocked={cycleId:c.id,reason:shortages.length?"stock-shortage":"cash-shortage",shortages};break;}
     // Do not extrapolate extraction output from fewer berries than the reviewed scenario.
     const harvest=BigInt(c.harvest[s])*BigInt(c.plots);
     if(harvest<BigInt(c.extractBerries)+BigInt(c.reserveBerries)){blocked={cycleId:c.id,reason:"harvest-shortfall",harvest:harvest.toString()};break;}
     for(const [k,n] of needs)stock.set(k,(stock.get(k)??0n)-n);
     cash-=BigInt(c.cashCost);
     for(const x of c.extraction[s])stock.set(x.assetKey,(stock.get(x.assetKey)??0n)+BigInt(x.quantity));
     // Held berries remain stock, sale candidates are withheld from seed stock and not assumed sold.
     stock.set(c.berryKey,(stock.get(c.berryKey)??0n)+BigInt(c.reserveBerries));
     rows.push({cycleId:c.id,harvest:harvest.toString(),extractedBerries:String(c.extractBerries),reservedBerries:String(c.reserveBerries),availableToSell:(harvest-BigInt(c.extractBerries)-BigInt(c.reserveBerries)).toString(),projectedSeeds:c.extraction[s].map(x=>({...x})),cashRemaining:cash.toString()});
   }
   scenarios[s]={completedCycles:rows.length,rows,blocked,projectedStock:[...stock].map(([assetKey,n])=>({assetKey,quantity:n.toString()})),cashRemaining:cash.toString(),selfSustainingWithinPlan:!blocked};
 }
 return {status:"projected",scenarios,actualInventoryChanged:false,assumesSaleProceeds:false,guaranteedYield:false};
}
