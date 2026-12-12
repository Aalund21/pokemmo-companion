/* Shared private manual farming session ledger; no market scraping or live game access. */
const V5RockLedger=(function(){
'use strict';
const clean=(v,max=120)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(v)?v.trim():null;
const int=(v,max=1e9)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const methods=Object.freeze({'rock-smash':'Rock Smash','held-item':'Held-item hunting (Thief / Covet)','pickup':'Pickup farming','encounter':'Pokémon encounter farming','fishing':'Fishing','horde':'Horde farming'});
const methodOf=s=>s.method||'rock-smash';
function start(id,zones,now=Date.now(),circuitId=null,method='rock-smash',zoneLabels={}){
 if(!Object.hasOwn(methods,method)||circuitId!==null&&method!=='rock-smash')throw Error('Choose a farming method and compatible circuit');
 if(!clean(id)||!Array.isArray(zones)||!zones.length||zones.length>100||zones.some(z=>!clean(z))||new Set(zones).size!==zones.length||!Number.isFinite(now)||now<=0)throw Error('Select distinct farming zones');
 if(circuitId!==null&&!clean(circuitId))throw Error('Invalid circuit identity');
 const labels=Object.fromEntries(zones.flatMap(z=>{const label=Object.hasOwn(zoneLabels,z)?clean(zoneLabels[z],250):null;return label?[[z,label]]:[]}));
 return {id,zones:zones.slice(),zoneLabels:labels,circuitId,method,startedAt:now,endedAt:null,events:[],sales:[],expenses:[]};
}
function time(s,at){if(s.endedAt!==null||!Number.isFinite(at)||at<s.startedAt)throw Error('Use an active session and actual observation time')}
function event(s,input,at=Date.now()){
 time(s,at);const id=clean(input.id),zone=clean(input.zone),species=clean(input.species||''),item=clean(input.item||''),quantity=Number(input.quantity||0);
 if(input.confirmed!==true||!id||!s.zones.includes(zone)||s.events.some(x=>x.id===id)||!['none','encounter','unknown'].includes(input.outcome)||input.outcome!=='encounter'&&species||!int(quantity,999)||Boolean(item)!==Boolean(quantity)||s.events.length>=10000)throw Error('Confirm one actual farming attempt and its observed outcome');
 const method=methodOf(s),pokemonCount=input.outcome==='encounter'?Number(input.pokemonCount??1):0;
 if(input.outcome==='encounter'&&(!int(pokemonCount,5)||pokemonCount<1)||method==='rock-smash'&&pokemonCount>1)throw Error('Enter actual Pokémon count (1–5)');
 if(input.outcome==='encounter'&&!species)throw Error('Enter observed Pokémon or select unknown outcome');
 return {...s,events:[...s.events,{id,zone,at,outcome:input.outcome,species,item,quantity,pokemonCount}]};
}
function money(s,input,at=Date.now()){
 if(s.endedAt!==null&&input.kind==='sale'){if(!Number.isFinite(at)||at<s.endedAt)throw Error('Later sale must follow session closure')}else time(s,at);const id=clean(input.id),item=clean(input.item),amount=Number(input.amount),quantity=Number(input.quantity||0);
 if(input.confirmed!==true||!id||!item||!int(amount)||!['sale','expense'].includes(input.kind)||[...s.sales,...s.expenses].some(x=>x.id===id))throw Error('Confirm actual transaction and amount');
 const key=input.kind==='sale'?'sales':'expenses';
 if(s[key].length>=10000)throw Error('Session transaction limit');
 if(key==='sales'){const earned=s.events.filter(x=>x.item===item).reduce((n,x)=>n+x.quantity,0),sold=s.sales.filter(x=>x.item===item).reduce((n,x)=>n+x.quantity,0);if(!int(quantity,99999)||quantity<1||quantity>earned-sold)throw Error('Sale quantity exceeds recorded unsold loot');}
 return {...s,[key]:[...s[key],{id,item,amount,quantity:key==='sales'?quantity:0,at}]};
}
function end(s,at=Date.now()){time(s,at);if(at<=s.startedAt||[...s.events,...s.sales,...s.expenses].some(x=>x.at>at))throw Error('End time must follow recorded events');return {...s,endedAt:at}}
function summary(s,now=Date.now()){
 const seconds=Math.max(0,((s.endedAt??now)-s.startedAt)/1000),loot=new Map(),species=new Map(),zones=new Map(s.zones.map(z=>[z,{zone:z,attempts:0,smashes:0,pokemon:0,encounters:0,unknown:0,loot:0}]));
 for(const e of s.events){const z=zones.get(e.zone);z.attempts++;if(methodOf(s)==='rock-smash')z.smashes++;if(e.outcome==='encounter'){z.encounters++;z.pokemon+=e.pokemonCount??1;species.set(e.species,(species.get(e.species)||0)+1)}if(e.outcome==='unknown')z.unknown++;if(e.item){z.loot+=e.quantity;const r=loot.get(e.item)||{item:e.item,quantity:0,sold:0,netSales:0};r.quantity+=e.quantity;loot.set(e.item,r)}}
 for(const e of s.sales){const r=loot.get(e.item);if(r){r.sold+=e.quantity;r.netSales+=e.amount}}
 const method=methodOf(s),attempts=s.events.length,pokemon=s.events.reduce((n,x)=>n+(x.outcome==='encounter'?(x.pokemonCount??1):0),0),lootAttempts=s.events.filter(x=>x.item).length;
 const revenue=s.sales.reduce((n,x)=>n+x.amount,0),cost=s.expenses.reduce((n,x)=>n+x.amount,0),profit=revenue-cost,encounters=s.events.filter(x=>x.outcome==='encounter').length,known=s.events.filter(x=>x.outcome!=='unknown').length;
 return {method,seconds,attempts,pokemon,lootAttempts,smashes:method==='rock-smash'?attempts:0,encounters,unknown:s.events.length-known,observedEncounterRate:known?encounters/known:null,revenue,cost,profit,profitPerHour:seconds>0?profit*3600/seconds:null,loot:[...loot.values()].map(x=>({...x,unsold:x.quantity-x.sold})),species:[...species].map(([name,count])=>({name,count})),zones:[...zones.values()]};
}
function compare(sessions){
 const groups=new Map();
 for(const s of sessions.filter(x=>x.endedAt!==null)){
  const method=methodOf(s),key=JSON.stringify([method,s.circuitId||null,[...s.zones].sort()]),g=groups.get(key)||{method,circuitId:s.circuitId||null,zones:[...s.zones].sort(),sessions:0,seconds:0,attempts:0,pokemon:0,lootAttempts:0,smashes:0,encounters:0,unknown:0,revenue:0,cost:0,unsold:0};
  const q=summary(s);g.sessions++;for(const k of ['seconds','attempts','pokemon','lootAttempts','smashes','encounters','unknown','revenue','cost'])g[k]+=q[k];g.unsold+=q.loot.reduce((n,x)=>n+x.unsold,0);groups.set(key,g);
 }
 return [...groups.values()].map(g=>({...g,profit:g.revenue-g.cost,profitPerHour:g.seconds>0?(g.revenue-g.cost)*3600/g.seconds:null,smashesPerHour:g.seconds>0?g.smashes*3600/g.seconds:null,attemptsPerHour:g.seconds>0?g.attempts*3600/g.seconds:null,pokemonPerHour:g.seconds>0?g.pokemon*3600/g.seconds:null,observedEncounterRate:g.attempts>g.unknown?g.encounters/(g.attempts-g.unknown):null})).sort((a,b)=>(b.profitPerHour??-Infinity)-(a.profitPerHour??-Infinity));
}
function recordSale(sessions,sessionId,input,at=Date.now()){
 const hit=sessions.filter(s=>s.id===sessionId);if(hit.length!==1)throw Error('Select exact originating session');
 if(sessions.some(s=>[...s.sales,...s.expenses].some(x=>x.id===input.id)))throw Error('Transaction already recorded');
 return sessions.map(s=>s.id===sessionId?money(s,{...input,kind:'sale'},at):s);
}
return {start,event,money,end,summary,compare,recordSale,methods,methodOf};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RockLedger;
