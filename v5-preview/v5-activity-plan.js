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
function assertTravelCompatible(candidates,enabled){
 if(enabled&&candidates.some(x=>x.includesHistoricalTravel===true))throw Error('Historical amounts include travel; replace those estimates with travel-adjusted amounts or disable separate regional transfers');
}
function travelPolicy(raw){
 if(!raw)return null;
 if(typeof raw.origin!=='string'||!raw.origin.trim()||raw.origin.length>80)throw Error('Choose a starting region');
 const sameMinutes=num(raw.sameMinutes,0,120),crossMinutes=num(raw.crossMinutes,0,240),sameCost=num(raw.sameCost,0,1e9),crossCost=num(raw.crossCost,0,1e9);
 if(![sameMinutes,crossMinutes].every(Number.isInteger))throw Error('Use whole travel minutes');
 return {origin:raw.origin,sameMinutes,crossMinutes,sameCost,crossCost};
}
function transition(policy,previous,x){
 if(!policy)return {minutes:0,cost:0};
 if(typeof x.region!=='string'||!x.region.trim())return null;
 if(previous.id===x.id)return {minutes:0,cost:0};
 return previous.region===x.region?{minutes:policy.sameMinutes,cost:policy.sameCost}:{minutes:policy.crossMinutes,cost:policy.crossCost};
}

function recurrence(raw){
 if(raw==null||raw.mode==='none')return null;
 if(!['rolling','daily','weekly','monthly'].includes(raw.mode)||raw.confirmed!==true)throw Error('Confirm the entered reset rule; no automatic game verification');
 if(raw.mode==='rolling'){const hours=num(raw.hours,.25,8760);return {mode:'rolling',hours,confirmed:true}}
 return {mode:raw.mode,confirmed:true};
}
function resetAfter(rule,t){
 if(!Number.isFinite(t)||t<=0)throw Error('Invalid reset time');
 if(rule.mode==='rolling')return t+rule.hours*H;
 const d=new Date(t),day=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
 if(rule.mode==='daily')return day+24*H;
 if(rule.mode==='weekly')return day+((8-d.getUTCDay())%7||7)*24*H;
 if(rule.mode==='monthly')return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
 throw Error('Unknown reset rule');
}
function calendarTasks(result,tasks,{now=Date.now(),idFactory}={}){
 if(!Array.isArray(result?.rows)||result.rows.length>4000||!Array.isArray(tasks)||typeof idFactory!=='function')throw Error('Invalid itinerary task export');
 const keys=new Set(tasks.map(t=>t.activityPlanKey).filter(Boolean)),ids=new Set(tasks.map(t=>t.id)),created=[],skipped={past:0,duplicate:0,conflict:0};
 const reserved=tasks.filter(t=>!t.done&&Number.isFinite(t.at)&&t.at>0).map(t=>({start:t.at,end:t.at+(Number.isFinite(t.minutes)&&t.minutes>=1&&t.minutes<=120?t.minutes:15)*M}));
 for(const r of result.rows){
  if(typeof r.id!=='string'||typeof r.name!=='string'||!Number.isFinite(r.start)||!Number.isFinite(r.end)||r.end<=r.start||!Number.isInteger((r.end-r.start)/M)||r.end-r.start>960*M)throw Error('Invalid planned activity');
  const root=JSON.stringify([r.id,r.start,r.end]);if(r.start<now){skipped.past++;continue}
  const chunks=[];for(let at=r.start,i=0;at<r.end;at+=120*M,i++)chunks.push({at,minutes:Math.min(120,(r.end-at)/M),key:root+':'+i});
  if(chunks.some(x=>keys.has(x.key))){skipped.duplicate++;continue}
  if(reserved.some(x=>r.start<x.end&&r.end>x.start)){skipped.conflict++;continue}
  for(const [i,x] of chunks.entries()){
   const id=idFactory();if(typeof id!=='string'||!id||ids.has(id))throw Error('Duplicate task identity');ids.add(id);
   created.push({id,name:'Planned: '+r.name+(chunks.length>1?' ('+(i+1)+'/'+chunks.length+')':''),cat:'Personal',at:x.at,minutes:x.minutes,done:false,activityPlanKey:x.key});keys.add(x.key);
  }reserved.push({start:r.start,end:r.end});
 }
 return {tasks:[...tasks,...created],created,skipped};
}

// Build a local union of half-open reserved intervals. Touching intervals can
// merge safely; fractional timestamps are preserved, not rounded to minutes.
function reservationIndex(blocked){
 const sorted=blocked.map(b=>({start:b.start,end:b.end})).sort((a,b)=>a.start-b.start),merged=[];
 for(const b of sorted){const last=merged[merged.length-1];if(last&&b.start<=last.end)last.end=Math.max(last.end,b.end);else merged.push(b);}
 return (start,end)=>{
  let lo=0,hi=merged.length;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(merged[mid].end<=start)lo=mid+1;else hi=mid;}
  return lo<merged.length&&merged[lo].start<end;
 };
}
function plan({start,hours,week,candidates,records,eligibleIds,completedRegions,blocked=[],travel=null},R,S){
 start=num(start,1,8e15);hours=num(hours,1,168);const end=start+hours*H,w=S.availability(week),policy=travelPolicy(travel);
 if(!Array.isArray(candidates)||candidates.length>200||new Set(candidates.map(x=>x.id)).size!==candidates.length)throw Error('Invalid or duplicate activity candidates');
 assertTravelCompatible(candidates,!!policy);
 if(!Array.isArray(blocked)||blocked.length>2500||blocked.some(x=>!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start>=x.end))throw Error('Invalid reserved time');
 const pool=candidates.map(x=>{if(typeof x.id!=='string'||!x.id||typeof x.name!=='string')throw Error('Invalid activity');let minutes=num(x.minutes,1,720),reward=num(x.reward,0,1e9),cost=num(x.cost,0,1e9);if(!Number.isInteger(minutes))throw Error('Enter whole minutes');const maxRuns=num(x.maxRuns??1,1,20);if(!Number.isInteger(maxRuns))throw Error('Use whole run limits');const rule=recurrence(x.recurrence);if(rule&&R.kind(x.id))throw Error('Individual rematches use recorded rules, not custom resets');if(maxRuns>1&&!R.kind(x.id)&&x.repeatable!==true&&!rule)throw Error('Activity is not confirmed repeatable');const adjusted=rewardEstimate(x);return {...x,priority:x.priority===true,recurrence:rule,minutes,reward:adjusted.reward,cost:adjusted.cost,maxRuns,net:adjusted.net,bonus:adjusted.extra,boostCost:adjusted.boostCost}});
 const copied=Object.fromEntries(Object.entries(records||{}).map(([k,v])=>[k,{...v}])),used=new Map(),nextReady=new Map(),rows=[];let previous={region:policy?.origin||'',id:null};
 function eligible(x,t){if(R.kind(x.id))return R.evaluate(x,copied,eligibleIds,completedRegions,t).ready;return x.manual===true&&Number.isFinite(x.readyAt)&&(nextReady.get(x.id)??x.readyAt)<=t}
 const overlapsReservation=reservationIndex(blocked);
 function fits(minutes,t){let until=t+minutes*M;if(until>end||overlapsReservation(t,until))return false;for(let a=t;a<until;a+=M)if(!S.active(a,w))return false;return true}
 // Stop scanning time slots once every requested run is scheduled (including an empty pool).
 let remaining=pool.reduce((n,x)=>n+x.maxRuns,0),t=Math.ceil(start/M)*M;
 while(t<end&&remaining>0){
  if(!S.active(t,w)){t+=M;continue}
  const ready=pool.filter(x=>(used.get(x.id)||0)<x.maxRuns).flatMap(x=>{const leg=transition(policy,previous,x);if(!leg)return [];const minutes=x.minutes+leg.minutes,net=x.net-leg.cost,battleStart=t+leg.minutes*M;if(net<=0&&!x.priority||!eligible(x,battleStart)||!fits(minutes,t))return [];return [{x,leg,minutes,net,battleStart}]}).sort((a,b)=>Number(b.x.priority)-Number(a.x.priority)||b.net/b.minutes-a.net/a.minutes||b.net-a.net||a.x.id.localeCompare(b.x.id));
  if(!ready.length){t+=M;continue}
  const {x,leg,minutes,net,battleStart}=ready[0],finish=t+minutes*M;rows.push({id:x.id,name:x.name,region:x.region||'',fromRegion:previous.region,start:t,activityStart:battleStart,end:finish,minutes,activityMinutes:x.minutes,travelMinutes:leg.minutes,travelCost:leg.cost,reward:x.reward,cost:x.cost+leg.cost,net,bonus:x.bonus,boostCost:x.boostCost,individual:!!R.kind(x.id),priority:x.priority});previous={id:x.id,region:x.region||''};
  remaining--;used.set(x.id,(used.get(x.id)||0)+1);if(R.kind(x.id))copied[x.id]={...copied[x.id],last:finish,override:0};else if(x.recurrence)nextReady.set(x.id,resetAfter(x.recurrence,finish));t=finish;
 }
 const minutes=rows.reduce((a,b)=>a+b.minutes,0),net=rows.reduce((a,b)=>a+b.net,0);
 const omitted=pool.filter(x=>(used.get(x.id)||0)<x.maxRuns).map(x=>({id:x.id,name:x.name,scheduled:used.get(x.id)||0,requested:x.maxRuns,reason:policy&&!x.region?'Region missing — set activity region':x.net<=0&&!x.priority?'Nonpositive estimated net':R.kind(x.id)&&R.evaluate(x,copied,eligibleIds,completedRegions,end).locked?'Regional unlock unconfirmed':R.kind(x.id)&&!R.evaluate(x,copied,eligibleIds,completedRegions,end).ready?'Recorded rematch gate or cooldown not satisfied':!R.kind(x.id)&&(!x.manual||x.readyAt>end)?'Manual availability not confirmed':x.recurrence&&nextReady.get(x.id)>=end?'Next modeled reset outside planning window':'No suitable free slot in this heuristic itinerary'}));
 return {rows,omitted,minutes,net,start,end,travelMinutes:rows.reduce((a,b)=>a+b.travelMinutes,0),travelCost:rows.reduce((a,b)=>a+b.travelCost,0),perHour:minutes?net*60/minutes:0};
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
 return visits.map(v=>{if(!Number.isFinite(v.at)||typeof v.crop!=='string'||typeof v.kind!=='string')throw Error('Invalid forecast visit');return {start:v.at,end:v.at+num(v.minutes??duration,1,120)*M,name:v.kind+' '+v.crop+' (forecast)'}}).filter(v=>v.start<end&&v.end>start);
}
function compareEfficiency(candidates,rotation=null){
 if(!Array.isArray(candidates)||candidates.length>200)throw Error('Invalid income candidates');
 const rows=candidates.map(x=>{const minutes=num(x.minutes,1,720),v=rewardEstimate(x);return {id:x.id,name:x.name,minutes,net:v.net,perHour:v.net*60/minutes,kind:'Activity estimate'}});
 if(rotation&&rotation.reason===null&&Number.isFinite(rotation.netPerActiveHour))rows.push({id:'farm-rotation',name:'Farming rotation',minutes:rotation.activeMinutes,net:rotation.net,perHour:rotation.netPerActiveHour,cashPerHour:rotation.cashPerActiveHour,kind:'Farm forecast including seed stock change'});
 return rows.sort((a,b)=>b.perHour-a.perHour||String(a.id).localeCompare(String(b.id)));
}
function dailySummary(result){
 if(!Number.isFinite(result.start)||!Number.isFinite(result.end)||result.end<=result.start||result.end-result.start>168*H||!Array.isArray(result.rows))throw Error('Invalid itinerary window');
 const out=[];let t=result.start;while(t<result.end){const d=new Date(t),next=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime();if(!Number.isFinite(next)||next<=t)throw Error('Invalid local day');const end=Math.min(next,result.end);out.push({start:t,end,minutes:0,net:0,completed:0,travelMinutes:0});t=end}
 for(const r of result.rows){for(const d of out){const overlap=Math.max(0,Math.min(r.end,d.end)-Math.max(r.start,d.start))/M;if(overlap){d.minutes+=overlap;d.travelMinutes+=Math.max(0,Math.min(r.activityStart,d.end)-Math.max(r.start,d.start))/M}if(r.end>d.start&&r.end<=d.end){d.completed++;d.net+=r.net}}}return out;
}
function historyEstimate(id,average,old=null,{travelEnabled=false}={}){
 if(travelEnabled)throw Error('Historical amounts include travel; disable separate regional transfers or enter a travel-adjusted estimate manually');
 if(typeof id!=='string'||!id||!average)throw Error('No recent earnings for this activity');
 const minutes=num(average.minutes,1,720),reward=num(average.reward,0,1e9),cost=num(average.cost,0,1e9);
 if(![minutes,reward,cost].every(Number.isInteger))throw Error('Use whole historical minutes and Pokéyen');
 const next={id,minutes,reward,cost,includesHistoricalTravel:true,manual:old?.manual===true,maxRuns:old?.maxRuns??1,region:old?.region||'',priority:old?.priority===true};
 const rule=recurrence(old?.recurrence);if(rule)next.recurrence=rule;
 return next;
}
return {historyEstimate,assertTravelCompatible,recurrence,resetAfter,calendarTasks,dailySummary,plan,record,historySummary,forecastBlocks,rewardEstimate,combinedIncome,travelPolicy,compareEfficiency};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5ActivityPlan;
