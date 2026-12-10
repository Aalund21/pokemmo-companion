/* Catalog access and modeled schedules independent of market value. */
const V5Catalog=(function catalog(A){
'use strict';
const timing={
 16:['short','shortDelayed'],
 20:['leppa','leppaDelayed'],
 42:['long42'],
 44:['long'],
 67:['long67']
};
const presets={...A.presets,
 long42:{name:'42h — estimated delayed checks',growth:42,water:'4-7,15-19,26-31,37-41',initial:false,maxGap:14,wilt:8},
 long67:{name:'67h — estimated delayed checks',growth:67,water:'4-7,15-19,27-31,39-43,51-55,61-65',initial:false,maxGap:14,wilt:8}
};
function strategies(berry){return (timing[berry.hours]||[]).map(id=>({id,...presets[id]}))}
function page(records,requested=0,size=50){if(!Array.isArray(records)||!Number.isInteger(size)||size<1||size>200)throw Error('Invalid page');const pages=Math.max(1,Math.ceil(records.length/size)),index=Math.max(0,Math.min(pages-1,Number.isFinite(+requested)?Math.floor(+requested):0));return {index,pages,total:records.length,rows:records.slice(index*size,(index+1)*size)}}
function quote(x){return x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isFinite(+x)&&+x>=0?+x:null}
function estimate(b,prices,sale,fee=0){sale=quote(sale);fee=quote(fee);if(fee===null||fee>100)throw Error('Invalid sale fee');const options=(b.alternatives||[]).filter(x=>x.length&&x.every(i=>quote(prices[i])!==null)).map(recipe=>({recipe,cost:recipe.reduce((v,i)=>v+quote(prices[i]),0)})).sort((a,b)=>a.cost-b.cost);const best=options[0]||null;
if(sale===null||!best)return {status:sale===null?'Sale price missing':'Seed prices incomplete',seedCost:best?.cost??null,profit:null,low:null,high:null,daily:null,recipe:best?.recipe??null};
const profit=y=>y*sale*(1-fee/100)-best.cost;return {status:'Estimated',seedCost:best.cost,profit:profit((b.min+b.max)/2),low:profit(b.min),high:profit(b.max),daily:profit((b.min+b.max)/2)*24/b.hours,recipe:best.recipe}}
// One batch, selling the modeled harvest. Missing information stays unknown.
function planBudget(b,{plots,prices=[],sale,fee,extra=0}={}){
 if(!b||!Number.isFinite(b.min)||!Number.isFinite(b.max)||b.min<0||b.max<b.min)throw Error('Invalid berry yields');
 const count=quote(plots),salePrice=quote(sale),feeRate=quote(fee),other=quote(extra);
 const validPlots=Number.isSafeInteger(count)&&count>0&&count<=100000;
 const validFee=feeRate!==null&&feeRate<=100;
 const estimateRow=estimate(b,Array.isArray(prices)?prices:[],salePrice,validFee?feeRate:0);
 const seedCost=validPlots&&estimateRow.seedCost!==null?estimateRow.seedCost*count:null;
 const quantity=validPlots?{low:b.min*count,expected:(b.min+b.max)*count/2,high:b.max*count}:null;
 const revenue=quantity&&salePrice!==null?quantity.expected*salePrice:null;
 const fees=validFee?(feeRate===0?0:revenue!==null?revenue*feeRate/100:null):null;
 const expenses=seedCost!==null&&fees!==null&&other!==null?seedCost+fees+other:null;
 const profit=revenue!==null&&expenses!==null?revenue-expenses:null;
 const range=profit===null?null:[quantity.low,quantity.high].map(q=>q*salePrice*(1-feeRate/100)-seedCost-other);
 const missing=[!validPlots&&'plot count',estimateRow.seedCost===null&&'seed prices',salePrice===null&&'sale price',!validFee&&'sale fee',other===null&&'additional costs'].filter(Boolean);
 return {plots:validPlots?count:null,quantity,recipe:estimateRow.recipe??b.seeds??b.alternatives?.[0]??[],seedCost,expenses,fees,revenue,profit,range,missing};
}
// Same-harvest decisions for one patch. Quote-based scenario, not a price forecast.
// Recorded harvest quantity is not current inventory or an executed sale.
function recordedHarvestSales(quantity,{prices=[],sale,fee,toolCost,recovery,minNet}={}){
 if(!Number.isSafeInteger(quantity)||quantity<0||quantity>10000000)return null;
 if(!quantity)return {quantity,saleBerries:0,saleSeeds:0,extractorTotal:0,saleGuide:'none'};
 const price=quote(sale),feeRate=quote(fee),tool=quote(toolCost),target=quote(minNet);
 const keep=feeRate!==null&&feeRate<=100?1-feeRate/100:null;
 const saleBerries=price!==null&&keep!==null?quantity*price*keep:null;
 const extractorTotal=tool!==null?quantity*tool:null;
 let outputValue=null;
 if(Array.isArray(recovery)&&recovery.length===10&&recovery.every(x=>Number.isFinite(x)&&x>=0&&x<=100)){
  outputValue=0;
  for(let i=0;i<10;i++){
   const n=Math.floor(quantity*recovery[i]+1e-9);
   if(!n)continue;
   const p=quote(prices[i]);if(p===null){outputValue=null;break}
   outputValue+=n*p;
  }
 }
 const saleSeeds=extractorTotal!==null&&keep!==null&&outputValue!==null?outputValue*keep-extractorTotal:null;
 const best=saleBerries!==null&&saleSeeds!==null?Math.max(saleBerries,saleSeeds):null;
 const saleGuide=best===null?'unpriced':best<=0||target!==null&&best+1e-6<quantity*target?'hold':Math.abs(saleBerries-saleSeeds)<1e-6?'tie':saleBerries>saleSeeds?'berries':'seeds';
 return {quantity,saleBerries,saleSeeds,extractorTotal,saleGuide};
}
function patchHarvestDecision(b,{plots,prices=[],sale,fee,toolCost,recovery,minNet,availableHarvest}={}){
 const r=b?.seeds??b?.alternatives?.[0];
 if(!Array.isArray(r)||!r.length||!r.every(i=>Number.isInteger(i)&&i>=0&&i<10)
    ||!Number.isInteger(plots)||plots<1||plots>1000||!Number.isFinite(b.min)||!Number.isFinite(b.max)||b.min<0||b.max<b.min||b.max>100)return null;
 const price=quote(sale),feeRate=quote(fee),tool=quote(toolCost),target=quote(minNet);
 const keep=feeRate!==null&&feeRate<=100?1-feeRate/100:null;
 const perBerry=price!==null&&keep!==null?price*keep:null;
 const yieldRange=[Math.floor(plots*b.min),Math.floor(plots*b.max)],expected=Math.floor(plots*(b.min+b.max)/2);
 // Explicit quantity only changes the replant constraint, not forecast sales or yield.
 // The existing catalog bounds imply at most 100,000 berries in one modeled patch.
 if(availableHarvest!==undefined&&(!Number.isSafeInteger(availableHarvest)||availableHarvest<0||availableHarvest>100000))return null;
 const available=availableHarvest??expected;
 const need=Array.from({length:10},(_,i)=>r.filter(j=>j===i).length*plots);
 const sum=amounts=>{
  let total=0;
  for(let i=0;i<10;i++){if(!amounts[i])continue;const unit=quote(prices[i]);if(unit===null)return null;total+=amounts[i]*unit}
  return total;
 };
 const rates=Array.isArray(recovery)&&recovery.length===10&&recovery.every(x=>Number.isFinite(x)&&x>=0&&x<=100)?recovery:null;
 const output=n=>rates.map(v=>Math.floor(n*v+1e-9));
 const saleBerries=perBerry!==null?perBerry*expected:null;
 const extractorTotal=tool!==null?tool*expected:null;
 const outputValue=rates?sum(output(expected)):null;
 const saleSeeds=extractorTotal!==null&&keep!==null&&outputValue!==null?outputValue*keep-extractorTotal:null;
 const preferred=saleSeeds!==null&&saleBerries!==null?(Math.abs(saleSeeds-saleBerries)<1e-6?'tie':saleSeeds>saleBerries?'seeds':'berries'):null;
 const bestNet=preferred?Math.max(saleBerries,saleSeeds):null;
 const saleGuide=bestNet===null?'unpriced':bestNet<=0||target!==null&&bestNet+1e-6<expected*target?'hold':preferred;
 let fullReserve=null,reserveEstimate=null,extract=null;
 const buy=sum(need);
 if(rates){
  const relevant=need.flatMap((n,i)=>n?[i]:[]);
  // Zero observed recovery stays unsupported even in the favorable scenario.
  if(relevant.every(i=>rates[i]>0)){
   const target=delta=>relevant.map(i=>{
    const rate=rates[i]+delta,value=rate>0?Math.ceil((need[i]-1e-9)/rate):Infinity;
    return {i,count:Number.isSafeInteger(value)?value:null};
   }).sort((a,b)=>(b.count??Infinity)-(a.count??Infinity)||a.i-b.i)[0];
   const favorable=target(.05),typical=target(0),cautious=target(-.05);
   reserveEstimate={low:favorable.count,typical:typical.count,high:cautious.count,
    seed:cautious.i,rate:rates[cautious.i],need:need[cautious.i]};
   if(typical.count!==null&&typical.count<=available)fullReserve=typical.count;
  }
  // Compare a partial extraction plus buying shortages, versus buying everything.
  // Charge foregone net berry sales and one extractor per berry; ignore surplus credit.
  if(tool!==null&&perBerry!==null)for(let n=1,max=fullReserve??available;n<=max;n++){
   const out=output(n),short=need.map((v,i)=>Math.max(0,v-out[i])),topup=sum(short);
   if(topup===null)continue;
   const total=n*(tool+perBerry)+topup;
   if(!extract||total<extract.total-1e-6)extract={berries:n,toolTotal:n*tool,foregone:n*perBerry,topup,short,total};
  }
 }
 // Compare full-cycle modeled profit using the recipe's saved replacement cost.
 // These are not historical cash expenses; extractor costs are already deducted from saleSeeds.
 const profitBerries=buy!==null&&saleBerries!==null?saleBerries-buy:null;
 const profitSeeds=buy!==null&&saleSeeds!==null?saleSeeds-buy:null;
 // Endpoint scenarios at catalog low/high harvest, with the same saved prices and sampled rates.
 // Not a statistical interval: seed recovery and sale prices may vary independently.
 const profitScenarios=yieldRange.map(quantity=>{
  const value=rates?sum(output(quantity)):null;
  return {quantity,berries:buy!==null&&perBerry!==null?quantity*perBerry-buy:null,
   seeds:buy!==null&&tool!==null&&keep!==null&&value!==null?value*keep-quantity*tool-buy:null};
 });
 const replantGuide=buy!==null&&available===0?'buy':buy===null||!extract?'unpriced':Math.abs(buy-extract.total)<1e-6?'tie':buy<extract.total?'buy':'extract';
 return {yieldRange,expected,available,need,buy,saleBerries,saleSeeds,profitBerries,profitSeeds,profitScenarios,saleGuide,extractorTotal,fullReserve,reserveEstimate,extract,replantGuide,tool,perBerry,hasRecovery:!!rates};
}
function compare(berries,settings,prices,sales,fee=0,overrides={}){
 if(!Array.isArray(berries)||berries.length>500)throw Error('Invalid berry catalog');let cache=new Map(),out=[];
 for(const b of berries){const custom=Object.hasOwn(overrides,b.name)?overrides[b.name]:null;const opts=custom?[{id:'custom',growth:b.hours,...custom}]:strategies(b);let best=null,count=0,err=null;
 for(const opt of opts){try{const cfg={...settings,...opt,growth:b.hours,limit:1},key=JSON.stringify([cfg.growth,cfg.water,cfg.initial,cfg.maxGap,cfg.wilt]);if(!cache.has(key))cache.set(key,A.plan(cfg));const r=cache.get(key);count+=r.feasible;const x=r.choices[0];if(x&&(!best||x.harvestDelayMinutes<best.harvestDelayMinutes||x.harvestDelayMinutes===best.harvestDelayMinutes&&(x.visits<best.visits||x.visits===best.visits&&x.plant<best.plant)))best={...x,strategy:opt.id,timing:{growth:b.hours,water:opt.water,initial:opt.initial,maxGap:opt.maxGap,wilt:opt.wilt}}}catch(e){err=e.message}}
 const money=estimate(b,prices,sales[b.name],fee);const scheduleDaily=best&&money.profit!==null?money.profit*24/((best.harvest+(settings.duration??10)*60000-settings.start)/3600000):null;
 out.push({...b,...money,best,feasible:count,timingStatus:err?'Check timing settings: '+err:!opts.length?'Timing not configured':best?'Fits modeled schedule':'No matching schedule',scheduleDaily});
 }
 return out.sort((a,b)=>Number(!!b.best)-Number(!!a.best)||Number(b.scheduleDaily!==null)-Number(a.scheduleDaily!==null)||(a.scheduleDaily!==null&&b.scheduleDaily!==null?b.scheduleDaily-a.scheduleDaily:0)||a.name.localeCompare(b.name));
}
// Community reference audit performed 2026-11-29 against ShoutWiki revision 69923.
// Numeric catalog entries are community reference facts, not measured current client behavior.
const berryAuditSource={url:'https://pokemmo.shoutwiki.com/w/index.php?title=Berry&oldid=69923',checked:'2026-11-29',wiltHours:8,secondary:'https://www.pikammo.fr/Pokemmo/en/money/berries',forum:'https://forums.pokemmo.com/index.php?/topic/62262-the-berry-farming-guide/'};
// Owner-provided Dec 3, 2026 in-game item description review.
// Values transcribed from tooltips, not GTL quotes. Flavor codes are qualitative
// displayed labels only: 0 unlisted, 1 plain, 2 very. NOT recipe seed totals.
const berryTooltipEvidence=Object.freeze(Object.fromEntries([["Leppa",20,600,"20110"],["Watmel",42,700,"00210"],["Rawst",16,400,"00020"],["Chesto",16,400,"02000"],["Wacan",42,700,"00202"],["Nanab",16,500,"00210"],["Persim",16,400,"11100"],["Oran",16,400,"01011"],["Wiki",20,600,"02000"],["Razz",16,500,"12000"],["Starf",67,600,"02220"],["Petaya",67,550,"20021"],["Babiri",42,700,"22000"],["Micle",44,700,"02200"],["Ganlon",67,550,"02120"],["Jaboca",44,700,"00022"],["Pinap",16,500,"10002"],["Apicot",67,550,"12002"],["Chople",42,700,"20020"],["Rindo",42,700,"20020"],["Tamato",44,600,"21000"],["Bluk",16,500,"01200"],["Charti",42,700,"22000"],["Cheri",16,400,"20000"],["Aspear",16,400,"00002"],["Kelpsy",44,600,"02001"],["Iapapa",20,600,"00002"],["Qualot",44,600,"10200"],["Sitrus",44,800,"00222"],["Liechi",67,550,"21200"],["Kasib",42,700,"02200"],["Enigma",42,700,"22000"],["Custap",44,700,"00220"],["Nomel",20,600,"10002"],["Chilan",42,700,"02200"],["Shuca",42,700,"20200"],["Pomeg",44,600,"20010"],["Durin",42,700,"00021"],["Spelon",42,700,"21000"],["Hondew",44,600,"01020"],["Figy",20,600,"20000"],["Mago",20,600,"00200"],["Lum",44,800,"22200"],["Lansat",67,600,"20202"],["Rabuta",20,600,"00021"],["Salac",67,550,"00212"],["Coba",42,700,"02020"],["Payapa",42,700,"00202"],["Wepear",16,500,"00012"],["Magost",20,600,"00210"],["Pamtre",42,700,"02100"],["Tanga",42,700,"20002"],["Pecha",16,400,"00200"],["Haban",42,700,"00220"],["Aguav",20,600,"00020"],["Grepa",44,600,"00102"],["Colbur",42,700,"20002"],["Occa",42,700,"20200"],["Kebia",42,700,"02002"],["Passho",42,700,"02020"],["Yache",42,700,"02002"],["Cornn",20,600,"02100"],["Rowap",44,700,"20002"],["Belue",42,700,"10002"]].map(([name,growth,sellPrice,flavor])=>[name,Object.freeze({growth,wiltHours:8,sellPrice,thirst:growth<=20?'Thirsty':'Not very thirsty',flavor:Object.freeze([...flavor].map(Number)),source:'Owner in-game item description review, 2026-12-03',scope:'Displayed tooltip facts only; exact moisture interval, yields, seed totals and GTL prices not verified'})])));

// One-cycle expected seed supply; no recursive/free seed assumptions.
function seedSupply(target,berries,{plots,prices,sales={},recovery=[],toolCost,sourcePlots=0}){
 if(!Number.isSafeInteger(plots)||plots<1||plots>100000||!Number.isSafeInteger(sourcePlots)||sourcePlots<0||sourcePlots>100000||!Array.isArray(prices)||prices.length!==10||!Array.isArray(berries)||berries.length>500)throw Error('Check seed supply inputs');
 const recipes=b=>(b?.alternatives||[]).filter(r=>Array.isArray(r)&&r.length>=2&&r.length<=3&&r.every(i=>Number.isInteger(i)&&i>=0&&i<10));
 const req=(r,n)=>Array.from({length:10},(_,i)=>r.filter(j=>j===i).length*n);
 const cost=a=>a.some((n,i)=>n>0&&quote(prices[i])===null)?null:a.reduce((v,n,i)=>v+(n>0?n*quote(prices[i]):0),0);
 const rates=new Map();
 for(const r of recovery||[])if(typeof r.name==='string'&&Number.isSafeInteger(r.crushed)&&r.crushed>0&&Array.isArray(r.seedPerBerry)&&r.seedPerBerry.length===10&&r.seedPerBerry.every(n=>Number.isFinite(n)&&n>=0&&n<=100))rates.set(r.name.toLowerCase(),r);
 const tool=quote(toolCost),rows=[];
 function push(strategy,recipe,need,source,quantity,outputs,sourceCost,sourceHours,sample,plantingNeed=Array(10).fill(0),nonSeedCost=sourceCost){
  const deficit=need.map((n,i)=>Math.max(0,n-outputs[i])),excess=need.map((n,i)=>Math.max(0,outputs[i]-n)),buy=cost(deficit);
  rows.push({strategy,recipe,need,source,quantity,outputs,deficit,excess,sourceCost,plantingNeed,nonSeedCost,buy,total:sourceCost===null||buy===null?null:sourceCost+buy,sourceHours,sample,expected:true});
 }
 for(const recipe of recipes(target)){
  const need=req(recipe,plots);push('buy-seeds',recipe,need,null,0,Array(10).fill(0),0,0,null);
  if(tool===null)continue;
  for(const b of berries){
   const r=rates.get(String(b.name).toLowerCase());if(!r)continue;
   const counts=[...new Set(need.map((n,i)=>n>0&&r.seedPerBerry[i]>0?Math.ceil(n/r.seedPerBerry[i]):0).filter(n=>n>0&&n<=100000))];
   if(!counts.length)continue;
   const price=quote(sales[b.name]),out=n=>r.seedPerBerry.map(v=>Math.floor(v*n+1e-9));
   if(price!==null)for(const n of counts)push('buy-and-crush',recipe,need,b.name,n,out(n),n*(price+tool),0,r.crushed);
   if(!sourcePlots||!Number.isFinite(b.min)||!Number.isFinite(b.max)||!Number.isFinite(b.hours)||b.min<0||b.max<b.min||b.hours<=0)continue;
   const y=(b.min+b.max)/2;if(y<=0)continue;
   const best=recipes(b).map(r=>({recipe:r,cost:cost(req(r,1))})).filter(v=>v.cost!==null).sort((a,b)=>a.cost-b.cost)[0];if(best===undefined)continue;
   for(const n of new Set([sourcePlots,...counts.map(n=>Math.min(sourcePlots,Math.ceil(n/y)))])){const crushed=Math.floor(n*y);if(crushed>0)push('grow-and-crush',recipe,need,b.name,n,out(crushed),n*best.cost+crushed*tool,n*b.hours,r.crushed,req(best.recipe,n),crushed*tool)}
  }
 }
 return rows.sort((a,b)=>Number(a.total===null)-Number(b.total===null)||(a.total??0)-(b.total??0)||a.sourceHours-b.sourceHours||a.quantity-b.quantity);
}

// Bounded two-source allocations. Source crops are assumed to grow concurrently on
// distinct plots before target planting. No calendar feasibility or recurrence inferred.
function mixedSeedSupply(target,berries,input){
 const baseline=seedSupply(target,berries,input),cap=input.sourcePlots??0,rows=[],seen=new Set();
 const money=a=>a.some((v,i)=>v>0&&quote(input.prices[i])===null)?null:a.reduce((n,v,i)=>n+(v>0?v*quote(input.prices[i]):0),0);
 const price=quote(input.sales?.[target.name]),fee=quote(input.fee??0);
 if(fee===null||fee>100)throw Error('Invalid sales fee');
 const yieldMid=Number.isFinite(target.min)&&Number.isFinite(target.max)&&target.min>=0&&target.max>=target.min?(target.min+target.max)/2:null;
 const targetGrowth=Number.isFinite(target.hours)&&target.hours>0?target.hours:null;
 const revenue=price===null||yieldMid===null?null:yieldMid*input.plots*price*(1-fee/100);
 const enrich=(recipe,need,parts)=>{
  const plots=parts.reduce((n,p)=>n+(p.strategy==='grow-and-crush'?p.quantity:0),0);
  if(plots>cap)return;
  const key=JSON.stringify([recipe,parts.map(p=>[p.strategy,p.source,p.quantity]).sort()]);
  if(seen.has(key))return;seen.add(key);
  const outputs=need.map((_,i)=>parts.reduce((n,p)=>n+p.outputs[i],0)),deficit=need.map((n,i)=>Math.max(0,n-outputs[i])),excess=need.map((n,i)=>Math.max(0,outputs[i]-n));
  const sourceCost=parts.reduce((n,p)=>n+p.sourceCost,0),buy=money(deficit),total=buy===null?null:sourceCost+buy;
  const sourceHours=parts.reduce((n,p)=>n+p.sourceHours,0),leadHours=Math.max(0,...parts.map(p=>p.strategy==='grow-and-crush'?p.sourceHours/p.quantity:0));
  const net=total===null||revenue===null?null:revenue-total,elapsedHours=targetGrowth===null?null:leadHours+targetGrowth;
  rows.push({recipe,need,parts,plots,outputs,deficit,excess,sourceCost,buy,total,sourceHours,leadHours,revenue,net,elapsedHours,netPerDay:net===null||!elapsedHours?null:net*24/elapsedHours});
 };
 for(const r of baseline)enrich(r.recipe,r.need,r.strategy==='buy-seeds'?[]:[r]);
 // Evaluate split allocations at quarter increments plus single plot. Small caps
 // are exhaustively sampled. Candidate pairs are bounded by per-recipe shortlist.
 const caps=cap<=12?Array.from({length:cap},(_,i)=>i+1):[1,Math.floor(cap/4),Math.floor(cap/2),Math.floor(cap*3/4),cap];
 const groups=new Map(),push=r=>{
  if(r.strategy==='buy-seeds'||r.sourceCost===null||!r.outputs.some((v,i)=>v>0&&r.need[i]>0))return;
  const k=JSON.stringify(r.recipe),g=groups.get(k)||new Map(),id=JSON.stringify([r.strategy,r.source,r.quantity]);g.set(id,r);groups.set(k,g);
 };
 baseline.forEach(push);
 for(const n of new Set(caps))if(n>0&&n!==cap)seedSupply(target,berries,{...input,sourcePlots:n}).forEach(push);
 let evaluated=0,truncated=cap>12;
 for(const g of groups.values()){
  const candidates=[...g.values()];
  // Prioritize contributions to distinct needed flavors, not solely standalone net cost.
  const score=(r,i)=>Math.min(r.need[i],r.outputs[i])/(1+r.sourceCost);
  const selected=new Set();
  for(let i=0;i<10;i++)if(candidates[0]?.need[i]>0)for(const r of candidates.filter(r=>r.outputs[i]>0).sort((a,b)=>score(b,i)-score(a,i)).slice(0,10))selected.add(r);
  for(const r of candidates.slice().sort((a,b)=>(a.total??Infinity)-(b.total??Infinity)).slice(0,16))selected.add(r);
  const shortlist=[...selected].slice(0,48);if(shortlist.length<candidates.length)truncated=true;
  for(let i=0;i<shortlist.length;i++)for(let j=i+1;j<shortlist.length;j++){
   const a=shortlist[i],b=shortlist[j];if(a.source===b.source)continue;
   evaluated++;enrich(a.recipe,a.need,[a,b]);
  }
 }
 rows.sort((a,b)=>Number(a.total===null)-Number(b.total===null)||(a.total??0)-(b.total??0)||a.leadHours-b.leadHours||a.sourceHours-b.sourceHours);
 const shortlist=rows.slice(0,100);for(const r of rows.filter(r=>!r.parts.length))if(!shortlist.includes(r))shortlist.push(r);
 return {rows:shortlist,evaluated,truncated:truncated||shortlist.length<rows.length,totalCandidates:rows.length};
}

// Calendar fitting is a bounded, conditional plan. No changes to actual crops or tasks.

// Optional user-confirmed sites; no inference of map access or travel distance.
// Round-trip overhead for each visit is reserved conservatively, including
// return to a common preparation point. Same site reused after source harvest.
function farmSites(input,settings){
 if(settings.sites==null)return null;
 const clean=(x,kind)=>{
  if(!x||typeof x.region!=='string'||!x.region.trim()||x.region.length>80||typeof x.location!=='string'||!x.location.trim()||x.location.length>120||x.confirmed!==true)throw Error('Confirm access and available plots for the '+kind+' site');
  if(!Number.isSafeInteger(x.capacity)||x.capacity<0||x.capacity>100000||!Number.isSafeInteger(x.travel)||x.travel<0||x.travel>120)throw Error('Enter whole available plots and round-trip travel minutes');
  return {region:x.region.trim(),location:x.location.trim(),capacity:x.capacity,travel:x.travel};
 };
 const target=clean(settings.sites.target,'target'),source=input.sourcePlots>0?clean(settings.sites.source,'source'):null;
 if(input.plots>target.capacity||source&&input.sourcePlots>source.capacity)throw Error('Requested plots exceed confirmed available site capacity');
 const key=x=>JSON.stringify([x.region.toLowerCase(),x.location.toLowerCase()]);
 if(source&&key(source)===key(target)&&(source.capacity!==target.capacity||source.travel!==target.travel))throw Error('Use consistent capacity and travel for the same site');
 return {target,source};
}
function calendarSeedFitter(target,berries,input,settings,overrides={},budget=45){
 const M=60000,H=3600000;
 const start=settings.start,horizon=settings.horizon??7,end=start+horizon*24*H,prep=Number(settings.prepMinutes??15);
 if(!Number.isFinite(start)||start<=0||!Number.isFinite(horizon)||horizon<1||horizon>7||!Number.isInteger(prep)||prep<1||prep>120)throw Error('Check calendar horizon and seed preparation duration');
 const week=A.availability(settings.week),blocked=settings.blocked||[],sites=farmSites(input,settings);
 if(!Array.isArray(blocked)||blocked.length>1900||blocked.some(b=>!Array.isArray(b)||b.length!==2||!b.every(Number.isFinite)||b[0]>=b[1]))throw Error('Invalid reservations');
 const by=new Map(berries.map(b=>[b.name,b]));
 const block=(tasks)=>tasks.map(t=>[t.at,t.at+t.minutes*M]);
 const complete=tasks=>Math.max(...tasks.map(t=>t.at+t.minutes*M));
 let calls=0;
 function crop(b,from,reserved,site=null){
  if(!b||from>=end)return null;
  const opts=Object.hasOwn(overrides,b.name)?[{...overrides[b.name],id:'custom'}]:strategies(b);
  const base=A.visitDurations(settings.duration??10,settings.durations),durations=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v+(site?.travel??0)]));
  if(Object.values(durations).some(v=>v>120))throw Error('Travel plus visit time exceeds the 120-minute visit limit');
  const best=[];
  for(const opt of opts){if(calls>=budget)break;calls++;
   const q=A.plan({...settings,...opt,start:from,horizon:Math.max(1,Math.min(7,(end-from)/(24*H))),growth:b.hours,durations,blocked:reserved,order:'completion',limit:2});
   for(const choice of q.choices){const tasks=A.visitTasks(choice,b.name);if(complete(tasks)<=end&&!A.conflicts(tasks,reserved.map(([start,end])=>({start,end}))))best.push({choice,tasks,finish:complete(tasks),strategy:opt.id});}
  }
  return best.sort((a,b)=>a.finish-b.finish||a.choice.plant-b.choice.plant)[0]||null;
 }
 function prepare(from,reserved,label){
  for(let at=Math.ceil(from/(15*M))*15*M;at+prep*M<=end;at+=15*M){
   const t={name:label,at,minutes:prep};
   if(A.conflicts([t],reserved.map(([start,end])=>({start,end}))))continue;
   let available=true;for(let i=0;i<prep;i++)if(!A.active(at+i*M,week)){available=false;break;}
   if(available)return t;
  }return null;
 }
 function fit(r,from=start,postHarvest=false){
  const sources=r.parts.filter(p=>p.strategy==='grow-and-crush');
  const orders=sources.length===2?[sources,sources.slice().reverse()]:[sources];
  let best=null;
  for(const order of orders){
   let tasks=[],reserved=blocked.slice(),sourceFinish=from,valid=true;
   // Source planting seeds must be obtained before planting; no assumed stock.
   if(order.length){const p=prepare(from,reserved,'Prepare source crop seeds');if(!p)continue;tasks.push(p);reserved.push(...block([p]));sourceFinish=complete([p]);}
   const sourceStart=sourceFinish;
   for(const p of order){
    const q=crop(by.get(p.source),sourceStart,reserved,sites?.source);if(!q){valid=false;break;}
    const visits=q.tasks.map(t=>({...t,name:t.name+' ('+p.quantity+' source plots)'+(sites?.source?' · '+sites.source.region+' / '+sites.source.location+' · includes '+sites.source.travel+' min travel':''),site:sites?.source??null}));tasks.push(...visits);reserved.push(...block(visits));sourceFinish=Math.max(sourceFinish,q.finish);
   }
   if(!valid)continue;
   const p=prepare(sourceFinish,reserved,r.parts.length?'Prepare target seeds / crush / purchase shortages':'Prepare target seeds');if(!p)continue;
   tasks.push(p);reserved.push(...block([p]));
   const q=crop(target,complete([p]),reserved,sites?.target);if(!q)continue;
   tasks.push(...q.tasks.map(t=>({...t,name:t.name+' ('+input.plots+' target plots)'+(sites?.target?' · '+sites.target.region+' / '+sites.target.location+' · includes '+sites.target.travel+' min travel':''),site:sites?.target??null})));
   if(postHarvest){const after=prepare(complete(tasks),[...reserved,...block(q.tasks)],'Process target harvest / extract seeds / prepare sales');if(!after)continue;tasks.push(after);}
   tasks.sort((a,b)=>a.at-b.at);const finish=complete(tasks),elapsed=(finish-from)/H;
   const row={...r,tasks,finish,elapsedHours:elapsed,scheduledNetPerDay:r.net===null?null:r.net*24/elapsed,scheduled:true};
   if(!best||finish<best.finish)best=row;
  }
  return best||{...r,scheduled:false,tasks:[],finish:null,scheduledNetPerDay:null};
 }
 return {fit,get calls(){return calls},end,budget};
}
function scheduledSeedSupply(target,berries,input,settings,overrides={}){
 const result=mixedSeedSupply(target,berries,input),f=calendarSeedFitter(target,berries,input,settings,overrides),priced=result.rows.filter(r=>r.total!==null),direct=priced.find(r=>!r.parts.length),candidates=priced.slice(0,4);
 if(direct&&!candidates.includes(direct))candidates.push(direct);
 const output=candidates.map(r=>f.fit(r));
 output.sort((a,b)=>Number(b.scheduled)-Number(a.scheduled)||(b.scheduledNetPerDay??-Infinity)-(a.scheduledNetPerDay??-Infinity)||a.total-b.total);
 return {rows:output,calls:f.calls,bounded:true,checked:candidates.length,totalCandidates:result.totalCandidates,horizonEnd:f.end};
}

// Repeat a fixed candidate allocation; carry only whole modeled seeds, never real stock.
// Cash flow counts purchases and tools, not the opportunity value of initial or final stock.
function rotationInputs(target,berries,input,{cycles=3,stock=Array(10).fill(0),crushTarget=0}={}){
 if(!Number.isSafeInteger(cycles)||cycles<1||cycles>12||!Array.isArray(stock)||stock.length!==10||stock.some(v=>!Number.isSafeInteger(v)||v<0||v>10000000)||!Number.isSafeInteger(crushTarget)||crushTarget<0)throw Error('Check cycle count, whole starting seeds, and berries reserved for extraction');
 const result=mixedSeedSupply(target,berries,input),fee=quote(input.fee??0),price=quote(input.sales?.[target.name]),tool=quote(input.toolCost);
 const yieldMid=Number.isFinite(target.min)&&Number.isFinite(target.max)&&target.min>=0&&target.max>=target.min?Math.floor((target.min+target.max)/2*input.plots):null;
 if(yieldMid===null||crushTarget>yieldMid)throw Error('Target extraction cannot exceed modeled whole-berry harvest');
 const matches=(input.recovery||[]).filter(r=>typeof r.name==='string'&&r.name.toLowerCase()===target.name.toLowerCase()&&Number.isSafeInteger(r.crushed)&&r.crushed>0&&Array.isArray(r.seedPerBerry)&&r.seedPerBerry.length===10&&r.seedPerBerry.every(v=>Number.isFinite(v)&&v>=0&&v<=100));
 if(crushTarget&&(matches.length!==1||tool===null))throw Error('Target extraction requires one personal recovery estimate and a known tool cost');
 const targetOutputs=crushTarget?matches[0].seedPerBerry.map(v=>Math.floor(v*crushTarget+1e-9)):Array(10).fill(0);
 const targetCost=crushTarget?crushTarget*tool:0,rev=price===null?null:(yieldMid-crushTarget)*price*(1-fee/100);
 return {candidates:result.rows,cycles,stock:stock.slice(),yieldMid,crushTarget,targetOutputs,targetCost,rev,targetSample:crushTarget?matches[0].crushed:null};
}
function rotationStep(candidate,stock,ctx,prices,cycle){
 const inv=stock.slice(),bought=Array(10).fill(0);
 const sourceNeed=Array.from({length:10},(_,i)=>candidate.parts.reduce((n,p)=>n+p.plantingNeed[i],0));
 let cash=candidate.parts.reduce((n,p)=>n+p.nonSeedCost,0)+ctx.targetCost,known=true;
 function consume(need){for(let i=0;i<10;i++){const n=Math.max(0,need[i]-inv[i]);if(n){const p=quote(prices[i]);if(p===null)known=false;else cash+=n*p;bought[i]+=n;}inv[i]=Math.max(0,inv[i]-need[i]);}}
 consume(sourceNeed);for(let i=0;i<10;i++)inv[i]+=candidate.outputs[i];consume(candidate.need);
 for(let i=0;i<10;i++)inv[i]+=ctx.targetOutputs[i];
 return {cycle,before:stock.slice(),bought,after:inv,cash:known?cash:null,harvest:ctx.yieldMid,crushed:ctx.crushTarget,sold:ctx.yieldMid-ctx.crushTarget,revenue:ctx.rev};
}
function recurringSeedSupply(target,berries,input,rotation={}){
 const ctx=rotationInputs(target,berries,input,rotation),{cycles,stock,yieldMid,crushTarget,targetSample,rev}=ctx,rows=[];
 for(const candidate of ctx.candidates){
  let inv=stock.slice(),cash=0,cashKnown=true,used=0,firstPurchase=null,history=[],allBought=Array(10).fill(0);
  for(let k=0;k<cycles;k++){
   const step=rotationStep(candidate,inv,ctx,input.prices,k+1);inv=step.after.slice();history.push(step);
   for(let i=0;i<10;i++)allBought[i]+=step.bought[i];
   const n=step.bought.reduce((a,b)=>a+b,0);if(k===0)firstPurchase=n;used+=n;
   if(step.cash===null)cashKnown=false;else cash+=step.cash;
  }
  const totalCash=cashKnown?cash:null,totalRevenue=rev===null?null:rev*cycles,net=totalCash===null||totalRevenue===null?null:totalRevenue-totalCash,elapsedHours=candidate.elapsedHours===null?null:candidate.elapsedHours*cycles;
  rows.push({...candidate,cycles,history,startingStock:stock.slice(),endingStock:inv.slice(),allBought,totalCash,totalRevenue,netCash:net,elapsedHours,netCashPerDay:net===null||!elapsedHours?null:net*24/elapsedHours,firstPurchase,lastPurchase:history.at(-1).bought.reduce((n,v)=>n+v,0),totalPurchased:used});
 }
 rows.sort((a,b)=>Number(a.totalCash===null)-Number(b.totalCash===null)||(a.totalCash??0)-(b.totalCash??0)||a.elapsedHours-b.elapsedHours);
 const shortlist=rows.slice(0,20),direct=rows.find(r=>!r.parts.length);if(direct&&!shortlist.includes(direct))shortlist.push(direct);
 return {rows:shortlist,checked:rows.length,bounded:true,cycles,targetYield:yieldMid,targetCrushed:crushTarget,targetSample};
}

// Schedule only completed cycles; repeat a fixed allocation with the matching
// inventory history. Each candidate uses an independent calendar search budget.
function scheduledRecurringSeedSupply(target,berries,input,settings,overrides={},rotation={}){
 const sim=recurringSeedSupply(target,berries,input,rotation),priced=sim.rows.filter(r=>r.totalCash!==null),candidates=priced.slice(0,2),direct=priced.find(r=>!r.parts.length);
 if(direct&&!candidates.includes(direct))candidates.push(direct);
 const rows=[];let calls=0;
 for(const r of candidates){
  const fitter=calendarSeedFitter(target,berries,input,settings,overrides,24),history=[],tasks=[];
  let from=settings.start,reason='All requested cycles scheduled',cash=0,revenue=0,knownRevenue=true;
  for(const cycle of r.history){
   if(from>=fitter.end){reason='Calendar horizon reached';break;}
   if(fitter.calls>=fitter.budget){reason='Search budget reached';break;}
   const fit=fitter.fit(r,from,true);
   if(!fit.scheduled){reason=fitter.calls>=fitter.budget?'Search budget reached':'No modeled fit for next complete cycle';break;}
   const visits=fit.tasks.map(t=>({...t,cycle:cycle.cycle}));tasks.push(...visits);history.push({...cycle,tasks:visits,finish:fit.finish});from=fit.finish;
   cash+=cycle.cash;if(cycle.revenue===null)knownRevenue=false;else revenue+=cycle.revenue;
  }
  calls+=fitter.calls;
  const count=history.length,finish=count?from:null,net=knownRevenue?revenue-cash:null,elapsed=finish===null?null:(finish-settings.start)/3600000;
  rows.push({parts:r.parts,recipe:r.recipe,requested:sim.cycles,completed:count,reason,history,tasks,finish,totalCash:cash,totalRevenue:knownRevenue?revenue:null,netCash:net,endingStock:count?history.at(-1).after.slice():r.startingStock.slice(),scheduledNetPerDay:count&&net!==null?net*24/elapsed:null,windowNetPerDay:count&&net!==null?net*24/((fitter.end-settings.start)/3600000):null});
 }
 rows.sort((a,b)=>Number(b.completed>0)-Number(a.completed>0)||(b.windowNetPerDay??-Infinity)-(a.windowNetPerDay??-Infinity)||b.completed-a.completed||a.totalCash-b.totalCash);
 return {rows,calls,bounded:true,checked:candidates.length,requested:sim.cycles};
}

// Two transparent greedy policies. Re-rank the bounded candidate list after
// each modeled harvest; no lookahead, guaranteed recovery or global optimum.
function adaptiveSeedSupply(target,berries,input,rotation={},settings=null,overrides={}){
 const ctx=rotationInputs(target,berries,input,rotation),rows=[];
 let evaluations=0,calls=0;
 for(const policy of ['cash-first','time-first']){
  let inv=ctx.stock.slice(),cash=0,elapsed=0,from=settings?.start??null,history=[],tasks=[],reason='All requested cycles modeled';
  const fitter=settings?calendarSeedFitter(target,berries,input,settings,overrides,30):null;
  for(let k=1;k<=ctx.cycles;k++){
   if(fitter&&(from>=fitter.end||fitter.calls>=fitter.budget)){reason=from>=fitter.end?'Calendar horizon reached':'Search budget reached';break;}
   const options=ctx.candidates.map(candidate=>({candidate,step:rotationStep(candidate,inv,ctx,input.prices,k)})).filter(x=>x.step.cash!==null&&Number.isFinite(x.candidate.elapsedHours)&&x.candidate.elapsedHours>0);
   evaluations+=ctx.candidates.length;
   const rank=(a,b)=>policy==='cash-first'?a.step.cash-b.step.cash||a.candidate.elapsedHours-b.candidate.elapsedHours:a.candidate.elapsedHours-b.candidate.elapsedHours||a.step.cash-b.step.cash;
   options.sort(rank);
   let chosen=null;
   if(!fitter)chosen=options[0]||null;
   else{
    const selected=options.slice(0,3),direct=options.find(x=>!x.candidate.parts.length);if(direct&&!selected.includes(direct))selected.push(direct);
    for(const x of selected){if(fitter.calls>=fitter.budget)break;const fit=fitter.fit(x.candidate,from,true);if(fit.scheduled){chosen={...x,fit};break;}}
   }
   if(!chosen){reason=fitter&&fitter.calls>=fitter.budget?'Search budget reached':fitter?'No modeled fit for next complete cycle':'No fully priced allocation';break;}
   const {candidate,step,fit}=chosen;
   const visits=fit?fit.tasks.map(t=>({...t,cycle:k})):[];
   tasks.push(...visits);inv=step.after.slice();cash+=step.cash;
   if(fit){elapsed=(fit.finish-settings.start)/3600000;from=fit.finish;}else elapsed+=candidate.elapsedHours;
   history.push({...step,parts:candidate.parts,recipe:candidate.recipe,plots:candidate.plots,tasks:visits,finish:fit?.finish??null,elapsedHours:elapsed});
  }
  calls+=fitter?.calls??0;
  const completed=history.length,totalRevenue=ctx.rev===null?null:ctx.rev*completed,netCash=totalRevenue===null?null:totalRevenue-cash;
  const windowHours=fitter?(fitter.end-settings.start)/3600000:elapsed;
  rows.push({policy,completed,requested:ctx.cycles,reason,history,tasks,totalCash:cash,totalRevenue,netCash,startingStock:ctx.stock.slice(),endingStock:inv,elapsedHours:elapsed,netCashPerDay:completed&&netCash!==null&&elapsed>0?netCash*24/elapsed:null,windowNetPerDay:completed&&netCash!==null&&windowHours>0?netCash*24/windowHours:null});
 }
 return {rows,evaluations,calls,bounded:true,scheduled:!!settings};
}
function berryAudit(berries,items){
 if(!Array.isArray(berries)||berries.length>500||items!==undefined&&!Array.isArray(items))throw Error('Invalid berry catalog audit');
 const norm=x=>String(x??'').trim().toLowerCase().replace(/ berry$/,'');
 const refs=new Map();for(const i of items||[])if(typeof i.name==='string'&&/ Berry$/i.test(i.name)&&Number.isSafeInteger(i.id)&&i.id>=0){const k=norm(i.name);refs.set(k,[...(refs.get(k)||[]),i])}
 const names=new Set(berries.map(b=>norm(b.name))),counts={rows:berries.length,invalid:0,missing:0,ambiguous:0,matched:0,conflicts:0,tooltipVerified:0,flavorConflicts:0,growthConflicts:0};
 const rows=berries.map(b=>{
  const matches=refs.get(norm(b.name))||[],valid=Number.isInteger(b.hours)&&b.hours>0&&Number.isInteger(b.min)&&Number.isInteger(b.max)&&b.min>=0&&b.max>=b.min&&Array.isArray(b.degrees)&&b.degrees.length===5&&b.degrees.every(x=>Number.isInteger(x)&&x>=0)&&Array.isArray(b.alternatives)&&b.alternatives.length>0&&b.alternatives.every(a=>{if(!Array.isArray(a)||a.length<2||a.length>3||a.some(i=>!Number.isInteger(i)||i<0||i>9))return false;const d=[0,0,0,0,0];for(const i of a)d[i%5]+=i<5?1:2;return d.every((x,i)=>x===b.degrees[i])});
  if(!valid)counts.invalid++;if(items!==undefined){if(matches.length===1)counts.matched++;else if(matches.length===0)counts.missing++;else counts.ambiguous++}
  const tooltip=berryTooltipEvidence[b.name]||null,verifiedGrowth={Belue:42,Rowap:44}[b.name];const verification=tooltip?{...tooltip,flavor:tooltip.flavor.slice()}:verifiedGrowth===undefined?null:{growth:verifiedGrowth,wiltHours:8,source:'Owner in-game item description screenshots, 2026-11-29',scope:'Displayed growth and wilt times only'};
  if(tooltip)counts.tooltipVerified++;
  const growthConflict=!!verification&&b.hours!==verification.growth;
  // Compare only the displayed qualitative flavor labels, not inferred seed counts.
  const flavorConflict=!!tooltip&&Array.isArray(b.degrees)&&b.degrees.length===5&&b.degrees.some((d,i)=>Math.min(2,d)!==tooltip.flavor[i]);
  if(growthConflict)counts.growthConflicts++;if(flavorConflict)counts.flavorConflicts++;
  const conflict=[growthConflict?'Growth differs from owner tooltip':null,flavorConflict?'Qualitative flavor differs from owner tooltip; review recipe source':null].filter(Boolean).join('; ')||null;
  if(conflict)counts.conflicts++;
  return {name:b.name,valid,itemId:matches.length===1?matches[0].id:null,itemStatus:items===undefined?'Import official items to reconcile':matches.length===1?'Matched':matches.length?'Ambiguous':'Missing from imported items',conflict,verification,growth:b.hours,min:b.min,max:b.max,recipes:b.alternatives?.length||0,wiltHours:8,timingStatus:'Community estimate; verify actual moisture and harvest timing'};
 });
 const extras=[...refs].filter(([k])=>!names.has(k)).flatMap(([,a])=>a.map(i=>({id:i.id,name:i.name})));
 return {source:berryAuditSource,counts,rows,extras,itemsImported:items!==undefined};
}
return {recordedHarvestSales,patchHarvestDecision,farmSites,adaptiveSeedSupply,scheduledRecurringSeedSupply,recurringSeedSupply,scheduledSeedSupply,mixedSeedSupply,seedSupply,berryAudit,berryAuditSource,berryTooltipEvidence,strategies,presets,page,estimate,planBudget,compare};
})(typeof module!=='undefined'&&module.exports?require('./v5-berry-schedule.js'):V5BerrySchedule);
if(typeof module!=='undefined'&&module.exports)module.exports=V5Catalog;
