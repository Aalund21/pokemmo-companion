/* Local, hypothetical activity itinerary. No game actions or progress writes. */
const V5ActivityPlan=(function(){
'use strict';
const M=60000,H=60*M;
const num=(x,min,max)=>{if(x===''||x==null||!Number.isFinite(+x)||+x<min||+x>max)throw Error('Invalid numeric value');return +x};
function plan({start,hours,week,candidates,records,eligibleIds,completedRegions,blocked=[]},R,S){
 start=num(start,1,8e15);hours=num(hours,1,24);const end=start+hours*H,w=S.availability(week);
 if(!Array.isArray(candidates)||candidates.length>200||new Set(candidates.map(x=>x.id)).size!==candidates.length)throw Error('Invalid or duplicate activity candidates');
 if(!Array.isArray(blocked)||blocked.length>500||blocked.some(x=>!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start>=x.end))throw Error('Invalid reserved time');
 const pool=candidates.map(x=>{if(typeof x.id!=='string'||!x.id||typeof x.name!=='string')throw Error('Invalid activity');let minutes=num(x.minutes,1,720),reward=num(x.reward,0,1e9),cost=num(x.cost,0,1e9);if(!Number.isInteger(minutes))throw Error('Enter whole minutes');return {...x,minutes,reward,cost,net:reward-cost}});
 const copied=Object.fromEntries(Object.entries(records||{}).map(([k,v])=>[k,{...v}])),used=new Set(),rows=[];
 function eligible(x,t){if(R.kind(x.id))return R.evaluate(x,copied,eligibleIds,completedRegions,t).ready;return x.manual===true&&Number.isFinite(x.readyAt)&&x.readyAt<=t}
 function fits(x,t){let until=t+x.minutes*M;if(until>end||blocked.some(b=>t<b.end&&until>b.start))return false;for(let a=t;a<until;a+=M)if(!S.active(a,w))return false;return true}
 let t=Math.ceil(start/M)*M;
 while(t<end){
  const ready=pool.filter(x=>!used.has(x.id)&&x.net>0&&eligible(x,t)&&fits(x,t)).sort((a,b)=>b.net/b.minutes-a.net/a.minutes||b.net-a.net||a.id.localeCompare(b.id));
  if(!ready.length){t+=M;continue}
  const x=ready[0],finish=t+x.minutes*M;rows.push({id:x.id,name:x.name,region:x.region||'',start:t,end:finish,minutes:x.minutes,reward:x.reward,cost:x.cost,net:x.net,individual:!!R.kind(x.id)});
  used.add(x.id);if(R.kind(x.id))copied[x.id]={...copied[x.id],last:finish,override:0};t=finish;
 }
 const minutes=rows.reduce((a,b)=>a+b.minutes,0),net=rows.reduce((a,b)=>a+b.net,0);
 const omitted=pool.filter(x=>!used.has(x.id)).map(x=>({id:x.id,name:x.name,reason:x.net<=0?'Nonpositive estimated net':R.kind(x.id)&&R.evaluate(x,copied,eligibleIds,completedRegions,end).locked?'Regional unlock unconfirmed':R.kind(x.id)&&!R.evaluate(x,copied,eligibleIds,completedRegions,end).ready?'Recorded rematch gate or cooldown not satisfied':!R.kind(x.id)&&(!x.manual||x.readyAt>end)?'Manual availability not confirmed':'No suitable free slot in this heuristic itinerary'}));
 return {rows,omitted,minutes,net,perHour:minutes?net*60/minutes:0};
}
return {plan};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5ActivityPlan;
