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
function compare(berries,settings,prices,sales,fee=0,overrides={}){
 if(!Array.isArray(berries)||berries.length>500)throw Error('Invalid berry catalog');let cache=new Map(),out=[];
 for(const b of berries){const custom=Object.hasOwn(overrides,b.name)?overrides[b.name]:null;const opts=custom?[{id:'custom',growth:b.hours,...custom}]:strategies(b);let best=null,count=0,err=null;
 for(const opt of opts){try{const cfg={...settings,...opt,growth:b.hours,limit:1},key=JSON.stringify([cfg.growth,cfg.water,cfg.initial,cfg.maxGap,cfg.wilt]);if(!cache.has(key))cache.set(key,A.plan(cfg));const r=cache.get(key);count+=r.feasible;const x=r.choices[0];if(x&&(!best||x.harvestDelayMinutes<best.harvestDelayMinutes||x.harvestDelayMinutes===best.harvestDelayMinutes&&(x.visits<best.visits||x.visits===best.visits&&x.plant<best.plant)))best={...x,strategy:opt.id,timing:{growth:b.hours,water:opt.water,initial:opt.initial,maxGap:opt.maxGap,wilt:opt.wilt}}}catch(e){err=e.message}}
 const money=estimate(b,prices,sales[b.name],fee);const scheduleDaily=best&&money.profit!==null?money.profit*24/((best.harvest+(settings.duration??10)*60000-settings.start)/3600000):null;
 out.push({...b,...money,best,feasible:count,timingStatus:err?'Check timing settings: '+err:!opts.length?'Timing not configured':best?'Fits modeled schedule':'No matching schedule',scheduleDaily});
 }
 return out.sort((a,b)=>Number(!!b.best)-Number(!!a.best)||Number(b.scheduleDaily!==null)-Number(a.scheduleDaily!==null)||(a.scheduleDaily!==null&&b.scheduleDaily!==null?b.scheduleDaily-a.scheduleDaily:0)||a.name.localeCompare(b.name));
}
return {strategies,presets,page,estimate,compare};
})(typeof module!=='undefined'&&module.exports?require('./v5-berry-schedule.js'):V5BerrySchedule);
if(typeof module!=='undefined'&&module.exports)module.exports=V5Catalog;
