/* Conditional repeat farming loop with explicit PP recovery choices. */
(function(root){
'use strict';
function simulateRecoveryLoop({engine,originId,sites,healers=[],policy,pp,minutesPerTransition,horizon,maxVisits=40}){
 const number=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 const integer=(x,min,max)=>Number.isInteger(x)&&number(x,min,max);
 if(!engine||!Array.isArray(engine.nodes)||typeof engine.plan!=='function'||!Array.isArray(sites)||!sites.length||sites.length>8||!Array.isArray(healers)||healers.length>12||!number(minutesPerTransition,.1,120)||!number(horizon,1,1440)||!integer(maxVisits,1,100))throw Error('Invalid loop inputs');
 if(!['none','centers','field','items'].includes(policy?.mode)||!integer(pp?.max,1,1000)||!integer(pp.current,0,pp.max))throw Error('Choose a recovery policy and actual PP budget');
 const nodes=new Map(engine.nodes.map(n=>[n.id,n])),origin=nodes.get(originId),ids=new Set();
 if(!origin)throw Error('Choose starting area');
 function area(id){const n=nodes.get(id);if(!n||n.region!==origin.region)throw Error('Use exact same-region areas');return n}
 const records=sites.map(s=>{
  area(s.areaId);if(typeof s.id!=='string'||!s.id||ids.has(s.id)||!number(s.ready,0,10080)||!number(s.cooldown,.001,10080)||!number(s.duration,.001,1440)||!integer(s.ppCost,0,pp.max)||s.reviewed!==true)throw Error('Each unique rock needs reviewed timing and PP assumptions');
  ids.add(s.id);return {...s};
 });
 const validHealers=healers.filter(h=>['centers','field'].includes(policy.mode)&&(h.kind==='center'||policy.mode==='field'&&h.kind==='field')&&h.currentAccess===true&&h.repeatable===true&&h.fullPP===true&&h.requiresBattleNow===false&&typeof h.label==='string'&&number(h.duration,.001,120));
 for(const h of validHealers)area(h.areaId);
 let stock=0;
 if(policy.mode==='items'){
  if(policy.effectConfirmed!==true||!integer(policy.stock,0,10000)||!integer(policy.restore,1,1000)||!number(policy.duration,.001,120))throw Error('Confirm allocated owned item quantity, PP effect and use duration');
  stock=policy.stock;
 }
 const memo=new Map(),steps=[],excluded=new Map();let queries=0,time=0,at=originId,remaining=pp.current,visits=0,heals=0,itemUses=0;
 function leg(from,to){
  if(from===to)return {minutes:0,steps:[],walkingTransitions:0};
  const k=JSON.stringify([from,to]);if(memo.has(k))return memo.get(k);
  const q=engine.plan({from,to,landings:[],departureAccess:undefined});queries++;
  const best=q.options.filter(x=>x.status==='available'&&x.method==='walk'&&integer(x.walkingTransitions,0,10000)).sort((a,b)=>a.walkingTransitions-b.walkingTransitions)[0];
  const l=best?{minutes:best.walkingTransitions*minutesPerTransition,steps:best.steps,walkingTransitions:best.walkingTransitions}:null;
  memo.set(k,l);return l;
 }
 function candidate(s){
  const direct=leg(at,s.areaId),choices=[];
  function add(prefix,from,clock,power,used){
   const l=leg(from,s.areaId);if(!l||power<s.ppCost)return;
   const arrive=clock+l.minutes,start=Math.max(arrive,s.ready),finish=start+s.duration;
   if(finish>horizon+1e-9)return;
   choices.push({s,prefix,l,arrive,start,finish,power,used});
  }
  if(direct&&remaining>=s.ppCost)add([],at,time,remaining,0);
  if(remaining<s.ppCost&&policy.mode==='items'){
   const needed=Math.ceil((s.ppCost-remaining)/policy.restore);
   if(needed<=stock)add([{kind:'item',areaId:at,start:time,finish:time+needed*policy.duration,quantity:needed,ppAfter:Math.min(pp.max,remaining+needed*policy.restore)}],at,time+needed*policy.duration,Math.min(pp.max,remaining+needed*policy.restore),needed);
  }
  // A reviewed recovery stop may make an otherwise inaccessible continuation reachable.
  if(remaining<s.ppCost)for(const h of validHealers){
   const l=leg(at,h.areaId);if(!l)continue;const start=time+l.minutes,finish=start+h.duration;
   add([{kind:'heal',areaId:h.areaId,label:h.label,leg:l,start,finish,ppAfter:pp.max}],h.areaId,finish,pp.max,0);
  }
  choices.sort((a,b)=>a.finish-b.finish||a.prefix.length-b.prefix.length||a.used-b.used);
  return choices[0]||null;
 }
 while(visits<maxVisits){
  const choices=records.map(candidate).filter(Boolean).sort((a,b)=>a.finish-b.finish||a.s.id.localeCompare(b.s.id));
  if(!choices.length)break;
  const c=choices[0];for(const p of c.prefix){steps.push(p);if(p.kind==='heal')heals++;else itemUses+=p.quantity}
  stock-=c.used;remaining=c.power-c.s.ppCost;
  steps.push({kind:'visit',id:c.s.id,label:c.s.label,areaId:c.s.areaId,leg:c.l,arrive:c.arrive,start:c.start,finish:c.finish,wait:c.start-c.arrive,ppAfter:remaining});
  // Only simulated restoration: never write real timer state.
  c.s.ready=c.finish+c.s.cooldown;at=c.s.areaId;time=c.finish;visits++;
 }
 for(const s of records)if(!steps.some(x=>x.kind==='visit'&&x.id===s.id))excluded.set(s.id,'No feasible reviewed visit under the selected time and PP budget.');
 return {steps,visits,heals,itemUses,remainingPP:remaining,remainingStock:policy.mode==='items'?stock:null,finish:time,queries,excluded:[...excluded].map(([id,reason])=>({id,reason})),limitReached:visits===maxVisits,notice:'Conditional greedy farming simulation, not globally optimal. One modeled PP pool, no assumed HP/status recovery, no item purchases, no Fly, no guaranteed respawns or rewards. Actual observations and inventory remain unchanged.'};
}
const api={simulateRecoveryLoop};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5RecoveryLoop=api;
})(globalThis);
