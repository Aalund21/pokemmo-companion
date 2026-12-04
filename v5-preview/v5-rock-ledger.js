/* Private manual Rock Smash session ledger; no market scraping or live game access. */
const V5RockLedger=(function(){
'use strict';
const clean=(v,max=120)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(v)?v.trim():null;
const int=(v,max=1e9)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
function start(id,zones,now=Date.now()){
 if(!clean(id)||!Array.isArray(zones)||!zones.length||zones.length>100||zones.some(z=>!clean(z))||new Set(zones).size!==zones.length||!Number.isFinite(now)||now<=0)throw Error('Select distinct farming zones');
 return {id,zones:zones.slice(),startedAt:now,endedAt:null,events:[],sales:[],expenses:[]};
}
function time(s,at){if(s.endedAt!==null||!Number.isFinite(at)||at<s.startedAt)throw Error('Use an active session and actual observation time')}
function event(s,input,at=Date.now()){
 time(s,at);const id=clean(input.id),zone=clean(input.zone),species=clean(input.species||''),item=clean(input.item||''),quantity=Number(input.quantity||0);
 if(input.confirmed!==true||!id||!s.zones.includes(zone)||s.events.some(x=>x.id===id)||!['none','encounter','unknown'].includes(input.outcome)||input.outcome!=='encounter'&&species||!int(quantity,999)||Boolean(item)!==Boolean(quantity)||s.events.length>=10000)throw Error('Confirm one actual smash and its observed outcome');
 if(input.outcome==='encounter'&&!species)throw Error('Enter observed Pokémon or select unknown outcome');
 return {...s,events:[...s.events,{id,zone,at,outcome:input.outcome,species,item,quantity}]};
}
function money(s,input,at=Date.now()){
 time(s,at);const id=clean(input.id),item=clean(input.item),amount=Number(input.amount),quantity=Number(input.quantity||0);
 if(input.confirmed!==true||!id||!item||!int(amount)||!['sale','expense'].includes(input.kind)||[...s.sales,...s.expenses].some(x=>x.id===id))throw Error('Confirm actual transaction and amount');
 const key=input.kind==='sale'?'sales':'expenses';
 if(s[key].length>=10000)throw Error('Session transaction limit');
 if(key==='sales'){const earned=s.events.filter(x=>x.item===item).reduce((n,x)=>n+x.quantity,0),sold=s.sales.filter(x=>x.item===item).reduce((n,x)=>n+x.quantity,0);if(!int(quantity,99999)||quantity<1||quantity>earned-sold)throw Error('Sale quantity exceeds recorded unsold loot');}
 return {...s,[key]:[...s[key],{id,item,amount,quantity:key==='sales'?quantity:0,at}]};
}
function end(s,at=Date.now()){time(s,at);if(at<=s.startedAt||[...s.events,...s.sales,...s.expenses].some(x=>x.at>at))throw Error('End time must follow recorded events');return {...s,endedAt:at}}
function summary(s,now=Date.now()){
 const seconds=Math.max(0,((s.endedAt??now)-s.startedAt)/1000),loot=new Map(),species=new Map(),zones=new Map(s.zones.map(z=>[z,{zone:z,smashes:0,encounters:0,unknown:0,loot:0}]));
 for(const e of s.events){const z=zones.get(e.zone);z.smashes++;if(e.outcome==='encounter'){z.encounters++;species.set(e.species,(species.get(e.species)||0)+1)}if(e.outcome==='unknown')z.unknown++;if(e.item){z.loot+=e.quantity;const r=loot.get(e.item)||{item:e.item,quantity:0,sold:0,netSales:0};r.quantity+=e.quantity;loot.set(e.item,r)}}
 for(const e of s.sales){const r=loot.get(e.item);if(r){r.sold+=e.quantity;r.netSales+=e.amount}}
 const revenue=s.sales.reduce((n,x)=>n+x.amount,0),cost=s.expenses.reduce((n,x)=>n+x.amount,0),profit=revenue-cost,encounters=s.events.filter(x=>x.outcome==='encounter').length,known=s.events.filter(x=>x.outcome!=='unknown').length;
 return {seconds,smashes:s.events.length,encounters,unknown:s.events.length-known,observedEncounterRate:known?encounters/known:null,revenue,cost,profit,profitPerHour:seconds>0?profit*3600/seconds:null,loot:[...loot.values()].map(x=>({...x,unsold:x.quantity-x.sold})),species:[...species].map(([name,count])=>({name,count})),zones:[...zones.values()]};
}
return {start,event,money,end,summary};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RockLedger;
