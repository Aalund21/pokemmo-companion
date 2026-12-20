/* Time-aware multi-crop cash and seed simulation, manual inputs only. */
const V5Rotation=(function farmRotation(){
 const n=10;
 const num=(x,min=0,max=1e9)=>{if(x===''||x===null||x===undefined||!Number.isFinite(+x)||+x<min||+x>max)throw Error('Invalid numeric value');return +x};
 const int=(x,min,max)=>{let y=num(x,min,max);if(!Number.isInteger(y))throw Error('Expected whole number');return y};
 const vector=(v,check)=>{if(!Array.isArray(v)||v.length!==n)throw Error('Ten seed types required');return v.map(check)};
function calendarAvailability(rotation,saved,events,S,resolveConflicts=rotation.resolveConflicts!==false){
 const startAt=Date.parse(rotation.startAt),end=startAt+Number(rotation.horizonHours)*3600000;
 const blocked=Number.isFinite(startAt)&&Number.isFinite(end)&&end>startAt?S.calendarReservations(events,{start:startAt,end}).map(e=>[e.start,e.end]):[];
 return {week:saved.week||Array(7).fill(''),duration:saved.duration??10,durations:saved.durations,buffer:saved.buffer??30,startAt,resolveConflicts,blocked};
}
function scheduledCycles(rows,horizon,settings,S){
 if(!S?.plan)throw Error('Availability planner unavailable');
 const H=3600000,M=60000,start=Number(settings.startAt),end=start+horizon*H;
 if(!Number.isFinite(start)||start<=0||!Number.isFinite(end)||end>8640000000000000)throw Error('Choose a valid rotation start time');
 const duration=int(settings.duration??10,1,120),durations=S.visitDurations(duration,settings.durations),buffer=int(settings.buffer??30,0,120);
 S.availability(settings.week);
 const external=settings.blocked??[];if(!Array.isArray(external)||external.length>2000||external.some(x=>!Array.isArray(x)||x.length!==2||!x.every(Number.isFinite)||x[0]>=x[1]))throw Error('Invalid existing calendar reservations');
 let events=[],visits=[],unplanned=[],count=0;const exclusive=settings.resolveConflicts===true,reserved=external.map(x=>x.slice());
 for(let i=0;i<rows.length;i++){
  const r=rows[i],c=r.care;
  if(!c||typeof c.water!=='string'||typeof c.initial!=='boolean')throw Error('Configure watering assumptions for '+r.name+' before using availability mode');
  const maxGap=num(c.maxGap,1,48),wilt=num(c.wilt,.25,24);
  let ready=start+r.start*H;
  while(ready+r.hours*H+durations.harvest*M<=end){
   if(count>=120)throw Error('Availability mode supports up to 120 completed batches; shorten horizon or reduce crops');
   let horizonDays=Math.max(1,Math.min(7,(end-ready)/86400000));
   const result=S.plan({week:settings.week,start:ready,horizon:horizonDays,duration,durations,buffer,growth:r.hours,water:c.water,initial:c.initial,maxGap,wilt,limit:1,order:'completion',blocked:exclusive?reserved:external});
   const b=result.choices[0];
   if(!b||b.harvest+durations.harvest*M>end){unplanned.push({crop:r.name,readyAt:ready,reason:'No modeled full care and harvest cycle fits the remaining search window'});break}
   const plant=(b.plant-start)/H,harvest=(b.harvest+durations.harvest*M-start)/H;
   events.push({time:plant,at:b.plant,type:'plant',i},{time:harvest,at:b.harvest+durations.harvest*M,type:'harvest',i});
   const batchVisits=[{crop:r.name,kind:'Plant',at:b.plant,minutes:durations.plant},...b.water.map(at=>({crop:r.name,kind:'Check / water',at,minutes:durations.water})),{crop:r.name,kind:'Harvest',at:b.harvest,minutes:durations.harvest}];visits.push(...batchVisits);
   if(exclusive)for(const v of batchVisits)reserved.push([v.at,v.at+v.minutes*M]);
   count++;ready=b.harvest+durations.harvest*M;
  }
 }
 visits.sort((a,b)=>a.at-b.at);
 let overlap=0,latest=-Infinity;for(const v of visits){if(v.at<latest)overlap++;latest=Math.max(latest,v.at+v.minutes*M)}
 return {events,visits,overlap,unplanned,exclusive,calendarReservations:external.length,activeMinutes:visits.reduce((n,v)=>n+v.minutes,0)};
}
 function simulateRotation({crops,stock,prices,horizonHours,fee=0,tool=0,plotCapacity=156,availability=null},scheduler,recordLedger){
  const horizon=int(horizonHours,1,720),capacity=int(plotCapacity,1,100000);fee=num(fee,0,100);tool=num(tool);
  let seeds=vector(stock,x=>int(x,0,1e9)),costs=vector(prices,x=>num(x)),purchased=Array(n).fill(0),spent=Array(n).fill(0),produced=Array(n).fill(0),externalRequired=Array(n).fill(0);
  if(!Array.isArray(crops)||!crops.length||crops.length>20)throw Error('Choose one to twenty crops');
  let rows=crops.map(c=>{let recipe=vector(c.recipe,x=>int(x,0,3));if(![2,3].includes(recipe.reduce((a,b)=>a+b,0)))throw Error('Recipe must use 2 or 3 seeds');let plots=int(c.plots,1,capacity),hours=int(c.hours,1,720),yieldPerPlot=num(c.berryYield,0,100),extract=int(c.extract,0,Math.floor(plots*yieldPerPlot)),start=int(c.start??0,0,horizon),seedYield=vector(c.seedYield,x=>num(x,0,100));if(typeof c.name!=='string'||!c.name.trim())throw Error('Crop name required');return {name:c.name,recipe,plots,hours,yieldPerPlot,extract,start,seedYield,care:c.care,berryPrice:num(c.berryPrice),cycles:0,harvest:0,sold:0}});
  let timed=availability?scheduledCycles(rows,horizon,availability,scheduler):null,events=timed?timed.events:[];if(!timed)for(let i=0;i<rows.length;i++){let r=rows[i];for(let t=r.start;t+r.hours<=horizon;t+=r.hours){events.push({time:t,type:'plant',i},{time:t+r.hours,type:'harvest',i});if(events.length>20000)throw Error('Too many cycles')}}
  events.sort((a,b)=>a.time-b.time||(a.type===b.type?0:a.type==='harvest'?-1:1)||a.i-b.i);
  let active=0,peak=0,cash=0,revenue=0,buyCost=0,toolCost=0,firstShortage=null,history=[],cashFlows=[];
  for(let e of events){let r=rows[e.i],flow=recordLedger?{hour:e.time,at:e.at??null,crop:r.name,type:e.type,sales:0,seedCost:0,extractionCost:0}:null;if(e.type==='harvest'){active-=r.plots;r.cycles++;let berries=Math.floor(r.plots*r.yieldPerPlot);r.harvest+=berries;r.sold+=berries-r.extract;let income=(berries-r.extract)*r.berryPrice*(1-fee/100),cost=r.extract*tool;if(flow){flow.sales=income;flow.extractionCost=cost;}revenue+=income;toolCost+=cost;cash+=income-cost;for(let i=0;i<n;i++){let v=Math.floor(r.seedYield[i]*r.extract);seeds[i]+=v;produced[i]+=v}}
   else{active+=r.plots;peak=Math.max(peak,active);if(active>capacity)throw Error('Plot capacity exceeded at hour '+e.time);let buy=0;for(let i=0;i<n;i++){let need=r.recipe[i]*r.plots,short=Math.max(0,need-seeds[i]);if(short&&firstShortage===null)firstShortage=e.time;purchased[i]+=short;spent[i]+=need;externalRequired[i]=Math.max(externalRequired[i],spent[i]-produced[i]);seeds[i]+=short-need;buy+=short*costs[i]}if(flow)flow.seedCost=buy;buyCost+=buy;cash-=buy}
   if(flow){cashFlows.push(flow);if(history.length<100)history.push({hour:e.time,crop:r.name,type:e.type,cash,active});}
  }
  return {schedule:timed?{visits:timed.visits,overlap:timed.overlap,unplanned:timed.unplanned,exclusive:timed.exclusive,calendarReservations:timed.calendarReservations,activeMinutes:timed.activeMinutes}:null,rows,stockEnd:seeds,purchased,spent,produced,externalRequired,firstShortage,peak,cash,revenue,buyCost,toolCost,netSeedValue:seeds.reduce((s,x,i)=>s+(x-stock[i])*costs[i],0),history,cashFlows,historyTruncated:events.length>100,completed:rows.reduce((s,x)=>s+x.cycles,0),noPurchases:purchased.every(x=>x===0)};
 }
 // Detailed views and funding calculations still receive the complete ledger.
 function simulate(input,scheduler=null){return simulateRotation(input,scheduler,true);}
function compareAllocations(input,scheduler=null,{objective='cash',avoidPurchases=false}={}){
 if(!['cash','stock'].includes(objective))throw Error('Invalid allocation objective');
 const capacity=int(input.plotCapacity??156,1,1000),horizon=int(input.horizonHours,1,720),crops=input.crops;
 if(!Array.isArray(crops)||!crops.length||crops.length>20)throw Error('Choose one to twenty crop candidates');
 // Validate every candidate independently before searching, including candidates that might never be selected.
 for(const c of crops)simulateRotation({...input,availability:null,plotCapacity:capacity,crops:[c]},null,false);
 const plans=[],seen=new Set();
 function add(parts){
  const p=parts.filter(x=>x.plots>0).sort((a,b)=>a.index-b.index),key=JSON.stringify(p);
  if(seen.has(key))return;seen.add(key);
  const configured=p.map(({index,plots})=>{const c=crops[index];return {...c,plots,extract:Math.min(Math.floor(plots*c.berryYield),Math.round(c.extract*plots/c.plots))}});
  plans.push({key,parts:p,crops:configured});
 }
 // Empty plan is a valid alternative to losing money.
 add([]);
 add(crops.map((c,index)=>({index,plots:Number(c.plots)})));
 for(let i=0;i<crops.length;i++){
  add([{index:i,plots:capacity}]);
  add([{index:i,plots:Number(crops[i].plots)}]);
  for(let j=i+1;j<crops.length;j++)for(const share of [.25,.5,.75]){
   let a=Math.round(capacity*share);add([{index:i,plots:a},{index:j,plots:capacity-a}]);
  }
 }
 function evaluate(p,availability){
  if(!p.crops.length)return {...p,cash:0,netSeedValue:0,score:0,completed:0,purchases:0,peak:0,overlap:0};
  try{
   const r=simulateRotation({...input,availability,crops:p.crops},scheduler,false);
   const purchases=r.purchased.reduce((a,b)=>a+b,0),score=r.cash+(objective==='stock'?r.netSeedValue:0);
   if(avoidPurchases&&purchases)return null;
   if(r.schedule?.overlap)return null;
   return {...p,cash:r.cash,netSeedValue:r.netSeedValue,score,completed:r.completed,purchases,peak:r.peak,overlap:r.schedule?.overlap??0};
  }catch(e){if(/Plot capacity exceeded|Too many cycles|up to 120 completed batches/.test(e.message))return null;throw e}
 }
 const sort=(a,b)=>b.score-a.score||a.purchases-b.purchases||a.peak-b.peak||a.key.localeCompare(b.key);
 // Standard estimates are a screening step; the final availability shortlist is evaluated again chronologically.
 const screened=plans.map(p=>evaluate(p,null)).filter(Boolean).sort(sort);
 let ranked=screened,checked=screened.length;
 if(input.availability){
  // Always consider the idle plan, current mix, and all single-crop full-capacity plans, plus six highest screened mixtures.
  const currentKey=JSON.stringify(crops.map((c,index)=>({index,plots:Number(c.plots)})));
  const shortlist=plans.filter(p=>p.parts.length===0||p.parts.length===1&&p.parts[0].plots===capacity||p.key===currentKey);
  const keys=new Set(shortlist.map(p=>p.key));for(const p of screened.filter(p=>p.parts.length>1).slice(0,6))if(!keys.has(p.key)){shortlist.push(p);keys.add(p.key)}
  checked=shortlist.length;ranked=shortlist.map(p=>evaluate(p,input.availability)).filter(Boolean).sort(sort);
 }
 return {rows:ranked.slice(0,10),generated:plans.length,checked,availability:!!input.availability,objective,avoidPurchases,limited:true};
}
 function efficiency(result,horizonHours,extraMinutes=0,extraCost=0){
 const horizon=num(horizonHours,1,720),minutes=num(extraMinutes,0,100000),cost=num(extraCost,0,1e9),cash=result.cash-cost,stockChange=result.netSeedValue,net=cash+stockChange;
 if(!Number.isFinite(cash)||!Number.isFinite(stockChange))throw Error('Invalid rotation totals');
 const schedule=result.schedule,active=schedule?num(schedule.activeMinutes,0,1000000)+minutes:null;
 const reason=!schedule?'Availability-based schedule required':schedule.overlap?'Overlapping visits: resolve conflicts first':!result.completed?'No completed batches':!active?'No active time recorded':null;
 return {cash,stockChange,net,activeMinutes:active,extraMinutes:minutes,extraCost:cost,horizonHours:horizon,cashPerElapsedHour:cash/horizon,netPerElapsedHour:net/horizon,cashPerActiveHour:reason?null:cash*60/active,netPerActiveHour:reason?null:net*60/active,reason};
}
 
function cashFunding(result,{startingCash=0,saleDelayHours=0,extraCost=0,reserve=0,horizonHours}={}){
 const initial=int(startingCash,0,1e12),delay=num(saleDelayHours,0,720),extra=num(extraCost,0,1e12),floor=int(reserve,0,1e12),horizon=num(horizonHours,1,720);
 if(!Array.isArray(result?.cashFlows)||result.cashFlows.length>20000)throw Error('Invalid rotation cash flow');
 const events=[];if(extra)events.push({hour:0,kind:'Expense',amount:-extra,crop:'Other costs'});
 for(const f of result.cashFlows){
  const hour=num(f.hour,0,horizon),sales=num(f.sales,0,1e15),seed=num(f.seedCost,0,1e15),extract=num(f.extractionCost,0,1e15);
  if(seed)events.push({hour,kind:'Seed purchase',amount:-seed,crop:f.crop});
  if(extract)events.push({hour,kind:'Extraction cost',amount:-extract,crop:f.crop});
  if(sales)events.push({hour:hour+delay,kind:'Sale proceeds',amount:sales,crop:f.crop});
 }
 // Conservative cash timing: extraction and seed expenses are paid before sales at the same timestamp.
 events.sort((a,b)=>a.hour-b.hour||a.amount-b.amount);
 let balance=initial,min=balance,firstShortfall=null,pendingSales=0,receivedSales=0;
 const timeline=[];
 for(const e of events){if(e.hour>horizon){pendingSales+=e.amount;continue}balance+=e.amount;if(e.kind==='Sale proceeds')receivedSales+=e.amount;min=Math.min(min,balance);if(balance<floor&&firstShortfall===null)firstShortfall={hour:e.hour,crop:e.crop,kind:e.kind,balance};if(timeline.length<200)timeline.push({...e,balance})}
 const fundingGap=Math.max(0,floor-min),requiredStartingCash=Math.max(0,initial+floor-min);
 if(initial<floor)firstShortfall={hour:0,crop:'Starting balance',kind:'Reserve',balance:initial};
 return {startingCash:initial,reserve:floor,minimumBalance:min,endingCash:balance,receivedSales,pendingSales,fundingGap,requiredStartingCash,firstShortfall,feasible:fundingGap===0,timeline,truncated:events.filter(e=>e.hour<=horizon).length>timeline.length};
}
function stressRotation(input,scheduler=null,{yieldReduction=20,seedReduction=20,priceReduction=15,seedPriceIncrease=15,startingCash=0,saleDelayHours=0,reserve=0,extraCost=0}={}){
 const y=num(yieldReduction,0,100),s=num(seedReduction,0,100),p=num(priceReduction,0,100),c=num(seedPriceIncrease,0,200);
 const scenarios=[{id:'base',label:'Entered assumptions',yield:1,seed:1,price:1,cost:1},{id:'yield',label:'Lower berry and seed yields',yield:1-y/100,seed:1-s/100,price:1,cost:1},{id:'market',label:'Lower sale prices, higher seed prices',yield:1,seed:1,price:1-p/100,cost:1+c/100},{id:'combined',label:'Combined stress',yield:1-y/100,seed:1-s/100,price:1-p/100,cost:1+c/100}];
 const rows=scenarios.map(z=>{
  const crops=input.crops.map(x=>{const berryYield=Number(x.berryYield)*z.yield;return {...x,berryYield,extract:Math.min(Number(x.extract),Math.floor(Number(x.plots)*berryYield)),seedYield:x.seedYield.map(v=>Number(v)*z.seed),berryPrice:Number(x.berryPrice)*z.price}});
  const prices=input.prices.map(v=>Number(v)*z.cost),r=simulate({...input,crops,prices},scheduler);
  const funding=cashFunding(r,{startingCash,saleDelayHours,reserve,extraCost,horizonHours:input.horizonHours});
  return {id:z.id,label:z.label,completed:r.completed,cash:r.cash-extraCost,netSeedValue:r.netSeedValue,purchased:r.purchased,externalRequired:r.externalRequired,stockEnd:r.stockEnd,shortage:r.firstShortage,overlap:r.schedule?.overlap??0,funding};
 });
 return {rows,assumptions:{yieldReduction:y,seedReduction:s,priceReduction:p,seedPriceIncrease:c,saleDelayHours,reserve},notice:'Stress scenarios are user-selected what-if assumptions, not predicted losses or live GTL prices. Delayed sales affect available cash only; planned cycles are not automatically cancelled.'};
}

return {simulate,compareAllocations,efficiency,calendarAvailability,cashFunding,stressRotation};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Rotation;
