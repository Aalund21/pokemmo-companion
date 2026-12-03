/* Local self-reported story completion times; not ranked evidence or a gameplay lock. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5PlaythroughTiming=api})(globalThis,function(){
'use strict';
const REGIONS=Object.freeze(['Kanto','Johto','Hoenn','Sinnoh','Unova']);
const GOALS=Object.freeze(['regional-story','custom-challenge']);
function validLabel(v,max=240){return typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)}
function stamp(v,now){const t=typeof v==='number'?v:typeof v==='string'&&v.trim()?Date.parse(v):NaN;if(!Number.isSafeInteger(t)||t<=0||t>now)throw Error('Enter a valid actual past or present timestamp');return t}
function rulesSnapshot(run){const r=run?.rules;if(!r||!validLabel(r.mode,30)||!['all','required'].includes(r.trainers)||!['all','required'].includes(r.items)||!['off','area','global-ot'].includes(r.catchMode)||!['off','area','team','both'].includes(r.shinyMode)||!['strict','return-later','flexible'].includes(r.progression??'flexible'))throw Error('Review the playthrough rules before recording');return {mode:r.mode,trainers:r.trainers,items:r.items,catchMode:r.catchMode,shinyMode:r.shinyMode,progression:r.progression??'flexible',avoid:r.avoid===true,starterException:r.starterException===true,allowTrade:r.allowTrade===true,allowEvolution:r.allowEvolution===true}}
// Sessions belong to the selected character, not to the companion tab or a game process.
function checkedSessions(sessions,now){
 if(!Array.isArray(sessions)||sessions.length>10000)throw Error('Invalid character session history');
 let end=0;
 for(const [i,s] of sessions.entries()){
  const a=stamp(s.loginAt,now);
  if(a<end)throw Error('Character sessions overlap or are out of order');
  if(s.logoutAt===null){if(i!==sessions.length-1)throw Error('Only the last session may be open');end=Infinity;}
  else{const b=stamp(s.logoutAt,now);if(b<=a)throw Error('Logout must follow login');end=b;}
 }
 return sessions;
}
function login(sessions,input,now=Date.now()){
 checkedSessions(sessions,now);
 if(input.confirmed!==true)throw Error('Confirm actual character login');
 const at=stamp(input.at,now),last=sessions.at(-1);
 if(last?.logoutAt===null)throw Error('Close the existing character session first');
 if(last&&at<last.logoutAt)throw Error('Login overlaps a previous session');
 if(sessions.length>=10000)throw Error('Character session history limit reached');
 return [...sessions,{loginAt:at,logoutAt:null,source:'manual character session'}];
}
function logout(sessions,input,now=Date.now()){
 checkedSessions(sessions,now);
 if(input.confirmed!==true)throw Error('Confirm actual character logout');
 const last=sessions.at(-1),at=stamp(input.at,now);
 if(!last||last.logoutAt!==null||at<=last.loginAt)throw Error('Confirm logout after the open session started');
 return [...sessions.slice(0,-1),{...last,logoutAt:at}];
}
// A future approved log adapter may submit explicit, reviewed character boundary events.
 // Ordinary chat is only evidence of activity at that instant; never infer login or logout.
function reviewLogObservation(sessions,input,now=Date.now()){
 checkedSessions(sessions,now);
 if(input.confirmed!==true||!['login','logout','activity'].includes(input.kind)||!validLabel(input.evidence))throw Error('Review the exact character and observed log evidence');
 const at=stamp(input.at,now);
 if(input.kind==='activity')return {sessions,observedAt:at,status:'activity-only'};
 if(input.explicitBoundary!==true)throw Error('An explicit login or logout boundary is required');
 const next=input.kind==='login'?login(sessions,{at,confirmed:true},now):logout(sessions,{at,confirmed:true},now);
 const last=next.at(-1),key=input.kind==='login'?'loginEvidence':'logoutEvidence';
 return {sessions:[...next.slice(0,-1),{...last,[key]:input.evidence.trim()}],observedAt:at,status:'reviewed-boundary'};
}
function sessionTime(sessions,from,to,now=Date.now(),includeOpen=false){
 checkedSessions(sessions,now);
 const a=stamp(from,now),b=stamp(to,now);
 if(b<a)throw Error('End must not precede start');
 let elapsedMs=0,sessionCount=0,finishCovered=false,openPending=false;
 for(const s of sessions){
  const open=s.logoutAt===null,end=open?now:s.logoutAt;
  if(open&&Math.min(end,b)>Math.max(a,s.loginAt)&&!includeOpen){openPending=true;continue;}
  if(b>=s.loginAt&&b<=end)finishCovered=true;
  const overlap=Math.max(0,Math.min(end,b)-Math.max(a,s.loginAt));
  if(overlap>0){elapsedMs+=overlap;sessionCount++;}
 }
 return {elapsedMs,sessionCount,finishCovered,openPending};
}
// Render a confirmed baseline and a provisional open-session anchor. Never save ticking time.
function clock(sessions,from,now=Date.now()){
 const start=stamp(from,now),closed=sessionTime(sessions,start,now,now),last=sessions.at(-1);
 const openAt=last?.logoutAt===null?Math.max(start,last.loginAt):null;
 return {confirmedMs:closed.elapsedMs,openAt,estimatedMs:closed.elapsedMs+(openAt===null?0:Math.max(0,now-openAt)),status:openAt===null?'paused':'provisional'};
}
function clockValue(snapshot,now=Date.now()){
 if(!snapshot||!Number.isSafeInteger(snapshot.confirmedMs)||snapshot.confirmedMs<0||!(snapshot.openAt===null||Number.isSafeInteger(snapshot.openAt)&&snapshot.openAt>0)||!Number.isSafeInteger(now))throw Error('Invalid timer snapshot');
 return snapshot.confirmedMs+(snapshot.openAt===null?0:Math.max(0,now-snapshot.openAt));
}
function record(history,run,input,now=Date.now(),sessions=[]){
 if(!Array.isArray(history)||!validLabel(run?.id)||!validLabel(run?.name)||input.confirmed!==true||!GOALS.includes(input.goal)||!REGIONS.includes(input.region)||!validLabel(input.evidence))throw Error('Confirm a specific regional completion or custom goal and describe the actual milestone');
 const runStarted=stamp(run.startedAt,now),startedAt=stamp(input.startedAt,now),finishedAt=stamp(input.finishedAt,now);
 if(startedAt<runStarted||finishedAt<=startedAt)throw Error('Completion must follow the actual regional start within this run');
 const total=sessionTime(sessions,startedAt,finishedAt,now,input.confirmOpen===true);
 if(total.openPending)throw Error('Confirm continuous login through completion or record actual logout first');
 if(!total.finishCovered||total.elapsedMs<=0)throw Error('Record actual character login sessions covering the completion; offline time is not counted');
 const rules=rulesSnapshot(run),key=JSON.stringify([run.id,input.region,input.goal]),row={key,runId:run.id,runName:run.name,region:input.region,goal:input.goal,runStarted,startedAt,finishedAt,elapsedMs:total.elapsedMs,sessionCount:total.sessionCount,clock:'login-sessions-v1',rules,evidence:input.evidence.trim(),status:'self-reported',ranked:false};
 const prior=history.find(x=>x.key===key);
 if(prior){if(JSON.stringify(prior)===JSON.stringify(row))return history;throw Error('A completion already exists for this run, region and goal; retain the original record')}
 if(history.length>=500)throw Error('Completion history limit reached');
 return [...history,row];
}
function elapsed(ms){if(!Number.isSafeInteger(ms)||ms<0)return 'Unknown';let s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h+'h '+String(m).padStart(2,'0')+'m '+String(s%60).padStart(2,'0')+'s'}
return {REGIONS,GOALS,login,logout,reviewLogObservation,sessionTime,clock,clockValue,record,elapsed};
});
