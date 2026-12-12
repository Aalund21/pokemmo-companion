// Offline companion to existing V5BerrySchedule/V5FarmCare, not a new berry mechanics source. Caller provides reviewed recipes, yield scenarios, plot access, per-asset quotes, other costs, fee amount and feasible visit intervals from scheduler. Reserve means withheld berries, not automatic seed extraction. Costs are for the whole batch; fixed fee scenario must be reviewed. No actual harvest, sales, live access or ranking. Schedule selection is input-order feasibility only; no concurrent inventory or cash reservation across batches. Active and elapsed estimates are distinct.
export function estimateFarmBatch(batch,policy){
 const int=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const time=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(x)?Date.parse(x):NaN;
 const now=time(policy?.now),fail=reason=>({status:"blocked",reason,realizedProfit:null});
 if(!batch||!key(batch.id)||!key(batch.scope)||batch.scope!==policy?.scope||!key(batch.cropId)||!int(batch.plots,1,100000)||!Number.isFinite(now)||!int(policy.maxQuoteAgeMs,1)||batch.recipeReviewed!==true||batch.yieldReviewed!==true||batch.scheduleReviewed!==true||batch.accessReviewed!==true)return fail("unreviewed-batch");
 const b=batch.yieldPerPlot;
 if(!b||!int(b.low)||!int(b.expected)||!int(b.high)||b.low>b.expected||b.expected>b.high||!int(batch.reserveBerries)||!Array.isArray(batch.inputs)||!batch.inputs.length||!Array.isArray(batch.visits)||batch.visits.length<2||batch.visits.length>100)return fail("invalid-input");
 const visits=batch.visits;
 const start=visits[0]?.start,end=visits.at(-1)?.end;
 if(visits[0]?.kind!=="plant"||visits.at(-1)?.kind!=="harvest"||visits.some((v,i)=>!v||!Number.isSafeInteger(v.start)||!Number.isSafeInteger(v.end)||v.end<=v.start||v.start<0||v.start%60000!==0||v.end%60000!==0||i>0&&v.start<visits[i-1].end||i>0&&i<visits.length-1&&v.kind!=="water")||!int(end-start,1,30*86400000))return fail("invalid-visits");
 const activeMinutes=visits.reduce((a,v)=>a+(v.end-v.start)/60000,0),elapsedMinutes=(end-start)/60000;
 const validQuote=q=>q&&q.reviewed===true&&q.currency==="pokeyen"&&int(q.amount)&&Number.isFinite(time(q.observedAt))&&time(q.observedAt)<=now&&now-time(q.observedAt)<=policy.maxQuoteAgeMs&&["confirmed","asking","manual-estimate"].includes(q.basis);
 const read=(q,asset)=>validQuote(q)&&q.assetKey===asset?BigInt(q.amount):null;
 const sum=a=>a.some(x=>x===null)?null:a.reduce((s,x)=>s+x,0n);
 const str=x=>x===null?null:x.toString();
 const seen=new Set(),parts=[];
 for(const x of batch.inputs){
   if(!x||!key(x.assetKey)||!int(x.quantity,1)||seen.has(x.assetKey)||!int(x.ownedQuantity,0,x.quantity))return fail("invalid-or-duplicate-input");
   seen.add(x.assetKey);
   const purchased=x.quantity-x.ownedQuantity,q=read(x.purchaseQuote,x.assetKey),o=read(x.ownedValueQuote,x.assetKey);
   parts.push({assetKey:x.assetKey,quantity:x.quantity,cash:purchased===0?0n:q===null?null:q*BigInt(purchased),owned:x.ownedQuantity===0?0n:o===null?null:o*BigInt(x.ownedQuantity)});
 }
 const cash=sum([...parts.map(x=>x.cash),batch.otherCostsReviewed===true&&int(batch.otherCashCost)?BigInt(batch.otherCashCost):null]);
 const economic=sum([cash,...parts.map(x=>x.owned)]);
 const quote=read(batch.saleQuote,batch.cropId),percentage=batch.saleFeeBps!==undefined;
 const fee=batch.saleFeeReviewed===true&&(percentage?batch.saleFee===undefined&&int(batch.saleFeeBps,0,10000):int(batch.saleFee))?BigInt(percentage?batch.saleFeeBps:batch.saleFee):null;
 const scenarios={};
 for(const label of ["low","expected","high"]){
   const harvested=BigInt(batch.plots)*BigInt(b[label]),reserve=BigInt(batch.reserveBerries),saleUnits=harvested>reserve?harvested-reserve:0n;
   const revenue=quote===null?null:saleUnits*quote;
   // Conservative whole-Pokeyen scenario rounding; not verified GTL fee mechanics.
   const scenarioFee=fee===null||revenue===null?null:percentage?(revenue*fee+9999n)/10000n:fee;
   const net=revenue===null||scenarioFee===null?null:revenue-scenarioFee;
   const profit=net===null||economic===null?null:net-economic,cashSurplus=net===null||cash===null?null:net-cash;
   scenarios[label]={harvested:str(harvested),reserved:str(harvested-saleUnits),reserveShortfall:str(reserve>harvested?reserve-harvested:0n),saleUnits:str(saleUnits),revenue:str(revenue),economicProfit:str(profit),cashSurplus:str(cashSurplus),perActiveHour:profit===null?null:Number(profit)*60/activeMinutes,perElapsedDay:profit===null?null:Number(profit)*1440/elapsedMinutes};
 }
 return {status:cash!==null&&economic!==null&&quote!==null&&fee!==null?"estimated":"partial-estimate",id:batch.id,cashCost:str(cash),economicCost:str(economic),quoteBasis:quote===null?null:batch.saleQuote.basis,activeMinutes,elapsedMinutes,scenarios,realizedProfit:null,autoRank:false};
}
export function compareFarmSchedule(batches,policy){
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 if(!Array.isArray(batches)||batches.length>100||!Array.isArray(policy?.reserved)||policy.reserved.length>2000||policy.reserved.some(x=>!Number.isSafeInteger(x?.start)||!Number.isSafeInteger(x?.end)||x.start>=x.end))throw TypeError("Invalid schedule");
 const ids=new Set(),accepted=[],rejected=[],appointments=[...policy.reserved],occupancy=[];
 for(const b of batches){
   if(!b||!key(b.id)||ids.has(b.id)){rejected.push({id:b?.id??null,reason:"duplicate-or-invalid-id"});continue;}ids.add(b.id);
   const estimate=estimateFarmBatch(b,policy);
   if(estimate.status==="blocked"){rejected.push({id:b.id,reason:estimate.reason});continue;}
   if(!Array.isArray(b.plotIds)||b.plotIds.length!==b.plots||new Set(b.plotIds).size!==b.plotIds.length||!b.plotIds.every(key)){rejected.push({id:b.id,reason:"unreviewed-plot-identities"});continue;}
   const start=b.visits[0].start,end=b.visits.at(-1).end;
   if(occupancy.some(o=>start<o.end&&end>o.start&&b.plotIds.some(id=>o.plots.has(id)))){rejected.push({id:b.id,reason:"plot-overlap"});continue;}
   if(b.visits.some(v=>appointments.some(o=>v.start<o.end&&v.end>o.start))){rejected.push({id:b.id,reason:"visit-overlap"});continue;}
   occupancy.push({start,end,plots:new Set(b.plotIds)});appointments.push(...b.visits);accepted.push(estimate);
 }
 return {accepted,rejected,selection:"input-order-feasible-not-global-optimization",realizedProfit:null};
}
