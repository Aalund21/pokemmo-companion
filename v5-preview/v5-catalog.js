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
// Community reference audit performed 2026-11-29 against ShoutWiki revision 69923.
// Numeric catalog entries are community reference facts, not measured current client behavior.
const berryAuditSource={url:'https://pokemmo.shoutwiki.com/w/index.php?title=Berry&oldid=69923',checked:'2026-11-29',wiltHours:8,secondary:'https://www.pikammo.fr/Pokemmo/en/money/berries',forum:'https://forums.pokemmo.com/index.php?/topic/62262-the-berry-farming-guide/'};
function berryAudit(berries,items){
 if(!Array.isArray(berries)||berries.length>500||items!==undefined&&!Array.isArray(items))throw Error('Invalid berry catalog audit');
 const norm=x=>String(x??'').trim().toLowerCase().replace(/ berry$/,'');
 const refs=new Map();for(const i of items||[])if(typeof i.name==='string'&&/ Berry$/i.test(i.name)&&Number.isSafeInteger(i.id)&&i.id>=0){const k=norm(i.name);refs.set(k,[...(refs.get(k)||[]),i])}
 const names=new Set(berries.map(b=>norm(b.name))),counts={rows:berries.length,invalid:0,missing:0,ambiguous:0,matched:0,conflicts:0};
 const rows=berries.map(b=>{
  const matches=refs.get(norm(b.name))||[],valid=Number.isInteger(b.hours)&&b.hours>0&&Number.isInteger(b.min)&&Number.isInteger(b.max)&&b.min>=0&&b.max>=b.min&&Array.isArray(b.degrees)&&b.degrees.length===5&&b.degrees.every(x=>Number.isInteger(x)&&x>=0)&&Array.isArray(b.alternatives)&&b.alternatives.length>0&&b.alternatives.every(a=>{if(!Array.isArray(a)||a.length<2||a.length>3||a.some(i=>!Number.isInteger(i)||i<0||i>9))return false;const d=[0,0,0,0,0];for(const i of a)d[i%5]+=i<5?1:2;return d.every((x,i)=>x===b.degrees[i])});
  if(!valid)counts.invalid++;if(items!==undefined){if(matches.length===1)counts.matched++;else if(matches.length===0)counts.missing++;else counts.ambiguous++}
  const verifiedGrowth={Belue:42,Rowap:44}[b.name];const verification=verifiedGrowth===undefined?null:{growth:verifiedGrowth,wiltHours:8,source:'Owner in-game item description screenshots, 2026-11-29',scope:'Displayed growth and wilt times only'};const conflict=verification&&b.hours!==verifiedGrowth?'Catalog differs from owner-verified game description':null;
  if(conflict)counts.conflicts++;
  return {name:b.name,valid,itemId:matches.length===1?matches[0].id:null,itemStatus:items===undefined?'Import official items to reconcile':matches.length===1?'Matched':matches.length?'Ambiguous':'Missing from imported items',conflict,verification,growth:b.hours,min:b.min,max:b.max,recipes:b.alternatives?.length||0,wiltHours:8,timingStatus:'Community estimate; verify actual moisture and harvest timing'};
 });
 const extras=[...refs].filter(([k])=>!names.has(k)).flatMap(([,a])=>a.map(i=>({id:i.id,name:i.name})));
 return {source:berryAuditSource,counts,rows,extras,itemsImported:items!==undefined};
}
return {berryAudit,berryAuditSource,strategies,presets,page,estimate,compare};
})(typeof module!=='undefined'&&module.exports?require('./v5-berry-schedule.js'):V5BerrySchedule);
if(typeof module!=='undefined'&&module.exports)module.exports=V5Catalog;
