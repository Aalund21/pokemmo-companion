/* Local, hypothetical activity itinerary. No game actions or progress writes. */
const V5ActivityPlan=(function(){
'use strict';
const M=60000,H=60*M;
const num=(x,min,max)=>{if(x===''||x==null||!Number.isFinite(+x)||+x<min||+x>max)throw Error('Invalid numeric value');return +x};
function rewardEstimate(input){
 const base=num(input.reward,0,1e9),cost=num(input.cost,0,1e9),eligible=num(input.eligibleReward??0,0,base),bonus=num(input.bonusPercent??0,0,1000),boostCost=num(input.boostCost??0,0,1e9);
 const extra=Math.floor(eligible*bonus/100);
 return {base,extra,reward:base+extra,cost:cost+boostCost,boostCost,net:base+extra-cost-boostCost,incremental:extra-boostCost};
}
function combinedIncome(activity,flows,start,end){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!Array.isArray(flows)||flows.length>20000||!Number.isFinite(activity?.net))throw Error('Invalid income window');
 let sales=0,seedCost=0,extractionCost=0,events=0;
 for(const f of flows){if(!Number.isFinite(f.at)||![f.sales,f.seedCost,f.extractionCost].every(x=>Number.isFinite(x)&&x>=0))throw Error('Invalid farming cash event');if(f.at<start||f.at>=end)continue;sales+=f.sales;seedCost+=f.seedCost;extractionCost+=f.extractionCost;events++}
 const farming=sales-seedCost-extractionCost;
 return {activity:activity.net,sales,seedCost,extractionCost,farming,total:activity.net+farming,events};
}
function plan({start,hours,week,candidates,records,eligibleIds,completedRegions,blocked=[]},R,S){
 start=num(start,1,8e15);hours=num(hours,1,24);const end=start+hours*H,w=S.availability(week);
 if(!Array.isArray(candidates)||candidates.length>200||new Set(candidates.map(x=>x.id)).size!==candidates.length)throw Error('Invalid or duplicate activity candidates');
 if(!Array.isArray(blocked)||blocked.length>500||blocked.some(x=>!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start>=x.end))throw Error('Invalid reserved time');
 const pool=candidates.map(x=>{if(typeof x.id!=='string'||!x.id||typeof x.name!=='string')throw Error('Invalid activity');let minutes=num(x.minutes,1,720),reward=num(x.reward,0,1e9),cost=num(x.cost,0,1e9);if(!Number.isInteger(minutes))throw Error('Enter whole minutes');const maxRuns=num(x.maxRuns??1,1,20);if(!Number.isInteger(maxRuns))throw Error('Use whole run limits');if(maxRuns>1&&!R.kind(x.id)&&x.repeatable!==true)throw Error('Activity is not confirmed repeatable');const adjusted=rewardEstimate(x);return {...x,minutes,reward:adjusted.reward,cost:adjusted.cost,maxRuns,net:adjusted.net,bonus:adjusted.extra,boostCost:adjusted.boostCost}});
 const copied=Object.fromEntries(Object.entries(records||{}).map(([k,v])=>[k,{...v}])),used=new Map(),rows=[];
 function eligible(x,t){if(R.kind(x.id))return R.evaluate(x,copied,eligibleIds,completedRegions,t).ready;return x.manual===true&&Number.isFinite(x.readyAt)&&x.readyAt<=t}
 function fits(x,t){let until=t+x.minutes*M;if(until>end||blocked.some(b=>t<b.end&&until>b.start))return false;for(let a=t;a<until;a+=M)if(!S.active(a,w))return false;return true}
 let t=Math.ceil(start/M)*M;
 while(t<end){
  const ready=pool.filter(x=>(used.get(x.id)||0)<x.maxRuns&&x.net>0&&eligible(x,t)&&fits(x,t)).sort((a,b)=>b.net/b.minutes-a.net/a.minutes||b.net-a.net||a.id.localeCompare(b.id));
  if(!ready.length){t+=M;continue}
  const x=ready[0],finish=t+x.minutes*M;rows.push({id:x.id,name:x.name,region:x.region||'',start:t,end:finish,minutes:x.minutes,reward:x.reward,cost:x.cost,net:x.net,bonus:x.bonus,boostCost:x.boostCost,individual:!!R.kind(x.id)});
  used.set(x.id,(used.get(x.id)||0)+1);if(R.kind(x.id))copied[x.id]={...copied[x.id],last:finish,override:0};t=finish;
 }
 const minutes=rows.reduce((a,b)=>a+b.minutes,0),net=rows.reduce((a,b)=>a+b.net,0);
 const omitted=pool.filter(x=>(used.get(x.id)||0)<x.maxRuns).map(x=>({id:x.id,name:x.name,scheduled:used.get(x.id)||0,requested:x.maxRuns,reason:x.net<=0?'Nonpositive estimated net':R.kind(x.id)&&R.evaluate(x,copied,eligibleIds,completedRegions,end).locked?'Regional unlock unconfirmed':R.kind(x.id)&&!R.evaluate(x,copied,eligibleIds,completedRegions,end).ready?'Recorded rematch gate or cooldown not satisfied':!R.kind(x.id)&&(!x.manual||x.readyAt>end)?'Manual availability not confirmed':'No suitable free slot in this heuristic itinerary'}));
 return {rows,omitted,minutes,net,perHour:minutes?net*60/minutes:0};
}
function record(input,now=Date.now()){
 if(typeof input?.activityId!=='string'||!input.activityId.trim()||input.activityId.length>200||typeof input.id!=='string'||!input.id.trim()||input.id.length>200)throw Error('Invalid activity record identity');
 const at=num(input.at,1,now),minutes=num(input.minutes,1,720),reward=num(input.reward,0,1e9),cost=num(input.cost,0,1e9);
 if(!Number.isInteger(minutes)||!Number.isInteger(reward)||!Number.isInteger(cost))throw Error('Use whole minutes and Pokéyen');
 return {id:input.id,activityId:input.activityId,at,minutes,reward,cost};
}
function historySummary(records,{now=Date.now(),days=30,activityId=null}={}){
 days=num(days,1,365);if(!Array.isArray(records)||records.length>2000)throw Error('Maximum 2,000 earnings records');
 const seen=new Set(),groups=new Map();let total={count:0,minutes:0,reward:0,cost:0,net:0};
 for(const raw of records){const x=record(raw,now);if(seen.has(x.id))throw Error('Duplicate earnings record');seen.add(x.id);if(x.at<now-days*24*H||activityId!==null&&x.activityId!==activityId)continue;
 let g=groups.get(x.activityId);if(!g){g={activityId:x.activityId,count:0,minutes:0,reward:0,cost:0,net:0};groups.set(x.activityId,g)}
 for(const a of [total,g]){a.count++;a.minutes+=x.minutes;a.reward+=x.reward;a.cost+=x.cost;a.net+=x.reward-x.cost}}
 function finish(g){return {...g,perHour:g.minutes?g.net*60/g.minutes:0,estimate:g.count?{minutes:Math.max(1,Math.ceil(g.minutes/g.count)),reward:Math.floor(g.reward/g.count),cost:Math.ceil(g.cost/g.count)}:null}}
 return {total:finish(total),groups:[...groups.values()].map(finish).sort((a,b)=>b.perHour-a.perHour||a.activityId.localeCompare(b.activityId)),days};
}
function forecastBlocks({visits,duration,start,end}){
 duration=num(duration,1,120);if(!Array.isArray(visits)||visits.length>2000||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw Error('Invalid rotation reservation');
 return visits.map(v=>{if(!Number.isFinite(v.at)||typeof v.crop!=='string'||typeof v.kind!=='string')throw Error('Invalid forecast visit');return {start:v.at,end:v.at+duration*M,name:v.kind+' '+v.crop+' (forecast)'}}).filter(v=>v.start<end&&v.end>start);
}
return {plan,record,historySummary,forecastBlocks,rewardEstimate,combinedIncome};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5ActivityPlan;
