/* Separate member/move PP pools and shared owned recovery allocations. */
(function(root){
'use strict';
function simulatePartyLoop({engine,originId,sites,pools,healers=[],policy,minutesPerTransition,horizon,maxVisits=40}){
 const number=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max,integer=(x,min,max)=>Number.isInteger(x)&&number(x,min,max),label=x=>typeof x==='string'&&x.trim()&&x.length<=100;
 if(!engine?.plan||!Array.isArray(engine.nodes)||!Array.isArray(pools)||!pools.length||pools.length>24||!Array.isArray(sites)||!sites.length||sites.length>8||!Array.isArray(healers)||healers.length>12||!number(minutesPerTransition,.1,120)||!number(horizon,1,1440)||!integer(maxVisits,1,100)||!['none','centers','field','items'].includes(policy?.mode))throw Error('Invalid party loop settings');
 const nodes=new Map(engine.nodes.map(n=>[n.id,n])),origin=nodes.get(originId);
 if(!origin)throw Error('Choose starting area');
 const area=id=>{if(nodes.get(id)?.region!==origin.region)throw Error('Choose exact same-region areas')};
 const poolIds=new Set(),identities=new Set(),members=new Set(),memberNames=new Map();
 for(const p of pools){const k=JSON.stringify([p.member?.trim().toLowerCase(),p.move?.trim().toLowerCase()]);if(!label(p.id)||!label(p.member)||!label(p.move)||poolIds.has(p.id)||identities.has(k)||!integer(p.max,1,1000)||!integer(p.current,0,p.max))throw Error('Each member/move pool needs unique identity and known PP');const memberKey=p.member.trim().toLowerCase();if(memberNames.has(memberKey)&&memberNames.get(memberKey)!==p.member)throw Error('Use consistent individual member identity');memberNames.set(memberKey,p.member);poolIds.add(p.id);identities.add(k);members.add(p.member)}
 if(members.size>6)throw Error('At most six distinct party members');
 for(const m of members)if(pools.filter(p=>p.member===m).length>4)throw Error('At most four moves per member');
 const ids=new Set(),records=sites.map(s=>{
  area(s.areaId);if(!label(s.id)||ids.has(s.id)||s.reviewed!==true||!number(s.ready,0,10080)||!number(s.cooldown,.001,10080)||!number(s.duration,.001,1440)||!s.costs||Object.keys(s.costs).length!==pools.length||!pools.every(p=>Object.hasOwn(s.costs,p.id)&&integer(s.costs[p.id],0,p.max)))throw Error('Explicit reviewed PP costs (including zero) for every pool required at every site');
  ids.add(s.id);return {...s,needs:pools.map(p=>s.costs[p.id])};
 });
 const hs=healers.filter(h=>['centers','field'].includes(policy.mode)&&(h.kind==='center'||policy.mode==='field'&&h.kind==='field')&&h.currentAccess===true&&h.repeatable===true&&h.fullPartyPP===true&&h.requiresBattleNow===false&&number(h.duration,.001,120));
 hs.forEach(h=>area(h.areaId));
 const items=policy.mode==='items'?policy.items:[],itemIds=new Set(),itemNames=new Set();
 if(!Array.isArray(items)||items.length>4)throw Error('Allocate up to four distinct owned recovery items');
 for(const x of items){const k=String(x.label).trim().toLowerCase();if(!label(x.id)||!label(x.label)||itemIds.has(x.id)||itemNames.has(k)||!['move','member'].includes(x.target)||x.effectConfirmed!==true||!integer(x.stock,0,10000)||!(x.restore==='full'||integer(x.restore,1,1000))||!number(x.duration,.001,120))throw Error('Confirm unique owned item quantity, target, effect and time');itemIds.add(x.id);itemNames.add(k)}
 let power=pools.map(p=>p.current),stock=items.map(x=>x.stock),time=0,at=originId,visits=0,heals=0,itemUses=0,queries=0,searchLimited=false;
 const steps=[],memo=new Map(),snapshot=values=>pools.map((p,i)=>({id:p.id,member:p.member,move:p.move,pp:values[i]}));
 function leg(from,to){
  if(from===to)return {minutes:0,walkingTransitions:0,steps:[]};
  const k=JSON.stringify([from,to]);if(memo.has(k))return memo.get(k);
  const q=engine.plan({from,to,departureAccess:undefined,landings:[]});queries++;
  const best=q.options.filter(x=>x.status==='available'&&x.method==='walk'&&integer(x.walkingTransitions,0,10000)).sort((a,b)=>a.walkingTransitions-b.walkingTransitions)[0];
  const out=best?{minutes:best.walkingTransitions*minutesPerTransition,walkingTransitions:best.walkingTransitions,steps:best.steps}:null;memo.set(k,out);return out;
 }
 const sufficient=(v,s)=>v.every((x,i)=>x>=s.needs[i]);
 // Search only item actions that address at least one immediate deficit. Each action consumes shared stock.
 function recover(s){
  const queue=[{power:[...power],stock:[...stock],elapsed:0,actions:[]}],seen=new Map();let checked=0;
  while(queue.length&&checked<256){
   queue.sort((a,b)=>a.elapsed-b.elapsed||a.actions.length-b.actions.length);
   const q=queue.shift(),key=JSON.stringify([q.power,q.stock]);if(seen.has(key)&&seen.get(key)<=q.elapsed)continue;seen.set(key,q.elapsed);checked++;
   if(sufficient(q.power,s))return q;
   for(const [j,item] of items.entries()){
    if(q.stock[j]<=0)continue;
    const targets=item.target==='move'?pools.map((p,i)=>[i]):[...members].map(m=>pools.map((p,i)=>p.member===m?i:-1).filter(i=>i>=0));
    for(const target of targets){
     if(!target.some(i=>q.power[i]<s.needs[i]))continue;
     const v=[...q.power],st=[...q.stock];st[j]--;
     for(const i of target)v[i]=item.restore==='full'?pools[i].max:Math.min(pools[i].max,v[i]+item.restore);
     const elapsed=q.elapsed+item.duration;if(time+elapsed>horizon)continue;
     const k=JSON.stringify([v,st]);if(seen.has(k)&&seen.get(k)<=elapsed)continue;
     if(queue.length>=1024){searchLimited=true;continue}
     queue.push({power:v,stock:st,elapsed,actions:[...q.actions,{kind:'item',itemId:item.id,label:item.label,quantity:1,areaId:at,targets:target.map(i=>pools[i].id),start:time+q.elapsed,finish:time+elapsed,ppAfter:snapshot(v)}]});
    }
   }
  }
  if(queue.length)searchLimited=true;
  return null;
 }
 function candidate(s){
  const choices=[];
  function add(prefix,from,clock,v,st){
   if(!sufficient(v,s))return;
   const l=leg(from,s.areaId);if(!l)return;
   const arrive=clock+l.minutes,start=Math.max(arrive,s.ready),finish=start+s.duration;
   if(finish>horizon+1e-9)return;
   choices.push({s,prefix,l,arrive,start,finish,v,st});
  }
  if(sufficient(power,s))add([],at,time,power,stock);
  else{
   if(policy.mode==='items'){const q=recover(s);if(q)add(q.actions,at,time+q.elapsed,q.power,q.stock)}
   for(const h of hs){const l=leg(at,h.areaId);if(!l)continue;const start=time+l.minutes,finish=start+h.duration,v=pools.map(p=>p.max);add([{kind:'heal',areaId:h.areaId,label:h.label,leg:l,start,finish,ppAfter:snapshot(v)}],h.areaId,finish,v,stock)}
  }
  return choices.sort((a,b)=>a.finish-b.finish||a.prefix.length-b.prefix.length)[0]||null;
 }
 while(visits<maxVisits){
  const c=records.map(candidate).filter(Boolean).sort((a,b)=>a.finish-b.finish||a.s.id.localeCompare(b.s.id))[0];if(!c)break;
  for(const x of c.prefix){steps.push(x);if(x.kind==='heal')heals++;else itemUses++}
  power=c.v.map((x,i)=>x-c.s.needs[i]);stock=[...c.st];
  steps.push({kind:'visit',id:c.s.id,label:c.s.label,areaId:c.s.areaId,leg:c.l,arrive:c.arrive,start:c.start,finish:c.finish,wait:c.start-c.arrive,ppAfter:snapshot(power)});
  c.s.ready=c.finish+c.s.cooldown;at=c.s.areaId;time=c.finish;visits++;
 }
 return {steps,visits,heals,itemUses,remainingPP:snapshot(power),remainingStock:items.map((x,i)=>({id:x.id,label:x.label,quantity:stock[i]})),finish:time,queries,searchLimited,limitReached:visits===maxVisits,excluded:records.filter(s=>!steps.some(x=>x.kind==='visit'&&x.id===s.id)).map(s=>({id:s.id,reason:'No modeled feasible visit found under the selected route, resource and time limits.'})),notice:'Conditional greedy simulation with bounded immediate-deficit recovery search, not globally optimal. Fixed reviewed move usage only; no HP/status, held-item triggers, purchases or guaranteed respawns. Actual timers and inventory unchanged.'};
}
const api={simulatePartyLoop};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PartyLoop=api;
})(globalThis);
