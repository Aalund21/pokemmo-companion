/* Time-window itinerary on confirmed directional legs, with user-provided timing assumptions. */
(function(root){
'use strict';
function planTimedTrip({engine,originId,activities,minutesPerTransition,flyMinutes,departureAccess,landings=[]}){
 if(!engine||!Array.isArray(engine.nodes)||typeof engine.plan!=='function'||!Array.isArray(activities)||activities.length<1||activities.length>8||!Array.isArray(landings)||landings.length>12)throw Error('Choose one to eight activities and a valid area planner');
 const validNumber=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 if(!validNumber(minutesPerTransition,.1,120)||!validNumber(flyMinutes,0,120))throw Error('Enter manual travel estimates');
 const nodes=new Map(engine.nodes.map(n=>[n.id,n])),origin=nodes.get(originId),seen=new Set();
 if(!origin)throw Error('Choose a starting area');
 const tasks=activities.map(a=>{
  const node=nodes.get(a?.areaId);
  if(!node||node.region!==origin.region||typeof a.id!=='string'||!a.id||seen.has(a.id)||typeof a.label!=='string'||!a.label.trim()||a.label.length>120)throw Error('Choose exact same-region activity areas and unique labels/IDs');
  seen.add(a.id);
  if(!validNumber(a.duration,0,1440)||!validNumber(a.ready,0,10080)||a.deadline!==null&&(!validNumber(a.deadline,0,10080)||a.deadline<a.ready))throw Error('Invalid duration or time window');
  return {...a,node,required:a.required===true};
 });
 const memo=new Map();let queries=0;
 function leg(from,to,initial){
  const k=JSON.stringify([from,to,initial]);if(memo.has(k))return memo.get(k);
  if(from===to){const z={best:{method:'walk',walkingTransitions:0,steps:[],minutes:0},reasons:[]};memo.set(k,z);return z}
  const q=engine.plan({from,to,departureAccess:initial?departureAccess:undefined,landings:initial&&departureAccess===true?landings:[]});queries++;
  const candidates=q.options.filter(x=>x.status==='available'&&Number.isInteger(x.walkingTransitions)&&x.walkingTransitions>=0&&(x.method==='walk'||initial&&departureAccess===true&&x.method==='fly')).map(x=>({...x,minutes:x.walkingTransitions*minutesPerTransition+(x.method==='fly'?flyMinutes:0)}));
  candidates.sort((a,b)=>a.minutes-b.minutes||a.walkingTransitions-b.walkingTransitions||Number(a.method==='fly')-Number(b.method==='fly'));
  const z={best:candidates[0]||null,reasons:[...new Set(q.options.flatMap(x=>x.reasons?.map(r=>r.reason)||[]))].slice(0,6)};memo.set(k,z);return z;
 }
 const seed={mask:0,last:-1,finish:0,visits:[],required:0},dp=new Map([['0:-1',seed]]),n=tasks.length;
 const earlier=(a,b)=>!b||a.finish<b.finish;
 function transition(s,j){
  const t=tasks[j],from=s.last<0?originId:tasks[s.last].node.id,l=leg(from,t.node.id,s.last<0);
  if(!l.best)return {reason:l.reasons.length?l.reasons.join(' / '):'No confirmed directed route found.'};
  const arrive=s.finish+l.best.minutes,start=Math.max(arrive,t.ready),finish=start+t.duration;
  if(t.deadline!==null&&finish>t.deadline+1e-9)return {reason:'Estimated finish exceeds activity deadline.'};
  return {next:{mask:s.mask|(1<<j),last:j,finish,required:s.required+Number(t.required),visits:[...s.visits,{...t,leg:l.best,arrive,start,finish,wait:start-arrive}]}};
 }
 for(let mask=0;mask<(1<<n);mask++)for(let last=-1;last<n;last++){
  const s=dp.get(mask+':'+last);if(!s)continue;
  for(let j=0;j<n;j++)if(!(mask&(1<<j))){const {next}=transition(s,j);if(!next)continue;const k=next.mask+':'+j;if(earlier(next,dp.get(k)))dp.set(k,next)}
 }
 let best=seed;
 for(const s of dp.values())if(s.required>best.required||s.required===best.required&&(s.visits.length>best.visits.length||s.visits.length===best.visits.length&&earlier(s,best)))best=s;
 const skipped=tasks.filter((t,j)=>!(best.mask&(1<<j))).map(t=>{
  const j=tasks.indexOf(t),r=transition(best,j);return {...t,reason:r.reason||'Not included in the selected bounded itinerary.'};
 });
 return {visits:best.visits,skipped,finish:best.finish,requiredIncluded:best.required,requiredTotal:tasks.filter(t=>t.required).length,queries,complete:skipped.length===0,notice:'Estimated minutes from trip start, using your manual per-transition and Fly allowances. Prioritizes required activities, then number of activities, then earliest modeled finish. Readiness and deadlines are entered estimates; no spawn, harvest, cooldown, healing or resource effect is guaranteed. Story access remains fixed.'};
}
const api={planTimedTrip};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5TimedTrip=api;
})(globalThis);
