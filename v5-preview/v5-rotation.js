/* Time-aware multi-crop cash and seed simulation, manual inputs only. */
const V5Rotation=(function farmRotation(){
 const n=10;
 const num=(x,min=0,max=1e9)=>{if(x===''||x===null||x===undefined||!Number.isFinite(+x)||+x<min||+x>max)throw Error('Invalid numeric value');return +x};
 const int=(x,min,max)=>{let y=num(x,min,max);if(!Number.isInteger(y))throw Error('Expected whole number');return y};
 const vector=(v,check)=>{if(!Array.isArray(v)||v.length!==n)throw Error('Ten seed types required');return v.map(check)};
 function simulate({crops,stock,prices,horizonHours,fee=0,tool=0,plotCapacity=156}){
  const horizon=int(horizonHours,1,720),capacity=int(plotCapacity,1,100000);fee=num(fee,0,100);tool=num(tool);
  let seeds=vector(stock,x=>int(x,0,1e9)),costs=vector(prices,x=>num(x)),purchased=Array(n).fill(0),spent=Array(n).fill(0),produced=Array(n).fill(0);
  if(!Array.isArray(crops)||!crops.length||crops.length>20)throw Error('Choose one to twenty crops');
  let rows=crops.map(c=>{let recipe=vector(c.recipe,x=>int(x,0,3));if(![2,3].includes(recipe.reduce((a,b)=>a+b,0)))throw Error('Recipe must use 2 or 3 seeds');let plots=int(c.plots,1,capacity),hours=int(c.hours,1,720),yieldPerPlot=num(c.berryYield,0,100),extract=int(c.extract,0,Math.floor(plots*yieldPerPlot)),start=int(c.start??0,0,horizon),seedYield=vector(c.seedYield,x=>num(x,0,100));if(typeof c.name!=='string'||!c.name.trim())throw Error('Crop name required');return {name:c.name,recipe,plots,hours,yieldPerPlot,extract,start,seedYield,berryPrice:num(c.berryPrice),cycles:0,harvest:0,sold:0}});
  let events=[];for(let i=0;i<rows.length;i++){let r=rows[i];for(let t=r.start;t+r.hours<=horizon;t+=r.hours){events.push({time:t,type:'plant',i},{time:t+r.hours,type:'harvest',i});if(events.length>20000)throw Error('Too many cycles')}}
  events.sort((a,b)=>a.time-b.time||(a.type===b.type?0:a.type==='harvest'?-1:1)||a.i-b.i);
  let active=0,peak=0,cash=0,revenue=0,buyCost=0,toolCost=0,firstShortage=null,history=[];
  for(let e of events){let r=rows[e.i];if(e.type==='harvest'){active-=r.plots;r.cycles++;let berries=Math.floor(r.plots*r.yieldPerPlot);r.harvest+=berries;r.sold+=berries-r.extract;let income=(berries-r.extract)*r.berryPrice*(1-fee/100),cost=r.extract*tool;revenue+=income;toolCost+=cost;cash+=income-cost;for(let i=0;i<n;i++){let v=Math.floor(r.seedYield[i]*r.extract);seeds[i]+=v;produced[i]+=v}}
   else{active+=r.plots;peak=Math.max(peak,active);if(active>capacity)throw Error('Plot capacity exceeded at hour '+e.time);let buy=0;for(let i=0;i<n;i++){let need=r.recipe[i]*r.plots,short=Math.max(0,need-seeds[i]);if(short&&firstShortage===null)firstShortage=e.time;purchased[i]+=short;spent[i]+=need;seeds[i]+=short-need;buy+=short*costs[i]}buyCost+=buy;cash-=buy}
   if(history.length<100)history.push({hour:e.time,crop:r.name,type:e.type,cash,active});
  }
  return {rows,stockEnd:seeds,purchased,spent,produced,firstShortage,peak,cash,revenue,buyCost,toolCost,netSeedValue:seeds.reduce((s,x,i)=>s+(x-stock[i])*costs[i],0),history,historyTruncated:events.length>100,completed:rows.reduce((s,x)=>s+x.cycles,0),noPurchases:purchased.every(x=>x===0)};
 }
 return {simulate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Rotation;
