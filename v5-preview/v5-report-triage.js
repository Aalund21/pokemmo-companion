/* Private intake policy prototype. Caller must authenticate identities, verify bot challenge, rate-limit requests, and transact storage server-side. No network or GitHub credentials. */
'use strict';
const A=require('./v5-context-feedback.js');
const H=3600000,D=24*H;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(v);
const norm=v=>String(v).normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
function blank(){return {next:1,groups:[],receipts:[]}}
// The timer strip represents one shared feature on multiple pages; generic DOM positions are not stable across layouts.
function feature(r){return r.target.kind==='timer'?'playthrough-clock':r.target.feature||null}
function scope(r){const key=feature(r);return key?JSON.stringify([key,r.category]):JSON.stringify([r.target.module,r.target.page,r.target.kind,r.category])}
function symptomKey(r){const key=feature(r);return JSON.stringify([scope(r),key?[]:r.target.path,key?'':norm(r.component),norm(r.description)])}
function fingerprint(r){const key=feature(r);return JSON.stringify([scope(r),r.build,key?[]:r.target.path,key?'':norm(r.component),norm(r.description)])}
// Retain only the latest received observation per build, even for repeated reports.
function observations(...groups){
 const seen=new Map();
 for(const g of groups){
  for(const x of g.reports||[])seen.set(x.report.build,Math.max(seen.get(x.report.build)||0,x.receivedAt));
  for(const x of g.observations||[])seen.set(x.build,Math.max(seen.get(x.build)||0,x.at));
 }
 return [...seen].map(([build,at])=>({build,at}));
}
function verifiedActor(actor){if(!actor||actor.authenticated!==true||actor.botVerified!==true||!id(actor.subject))throw Error('Verified account and anti-bot check required');return actor.subject}
function submit(state,envelope,actor,now=Date.now()){
 const subject=verifiedActor(actor);
 if(!Number.isSafeInteger(now)||now<=0||envelope?.format!=='pokemmo-v5-context-feedback-v1')throw Error('Invalid report envelope');
 const r=A.exportReport(envelope.report).report;
 if(!id(r.id))throw Error('Invalid report identifier');
 const recent=state.receipts.filter(x=>x.at>now-D);
 const previous=recent.find(x=>x.subject===subject&&x.reportId===r.id);
 const sig=fingerprint(r);
 if(previous){if(previous.signature!==sig)throw Error('Conflicting request identifier');return {state,groupId:previous.groupId,status:'replayed'}}
 if(recent.filter(x=>x.subject===subject).length>=15||recent.filter(x=>x.subject===subject&&x.at>now-H).length>=5)throw Error('Report rate limit reached');
 if(recent.length>=5000||recent.filter(x=>x.at>now-H).length>=1000)throw Error('Intake busy; try again later');
 // Exact scoped matches are candidates, not proof of a single bug. Never merge unrelated symptoms automatically.
 let group=state.groups.find(g=>g.fingerprints.includes(sig)&&g.status!=='merged');
 const fresh=!group;
 if(fresh){if(state.groups.length>=5000)throw Error('Review queue capacity reached');group={id:'report-'+state.next,scope:scope(r),fingerprints:[sig],reports:[],reporters:[],builds:[],status:'pending-review',githubIssue:null}}
 const duplicate=group.reporters.includes(subject);
 if(!duplicate&&group.reports.length>=500)throw Error('Group review capacity reached');
 const observed=observations(group,{observations:[{build:r.build,at:now}]});
 const updated={...group,observations:observed,...(duplicate?{}:{reports:[...group.reports,{subject,report:r,receivedAt:now}],reporters:[...group.reporters,subject],builds:[...new Set([...group.builds,r.build])]})};
 const groups=fresh?[...state.groups,updated]:state.groups.map(g=>g.id===updated.id?updated:g);
 return {state:{next:state.next+Number(fresh),groups,receipts:[...recent,{subject,reportId:r.id,signature:sig,groupId:updated.id,at:now}]},groupId:updated.id,status:duplicate?'already-counted':fresh?'new-group':'grouped'};
}
function similar(state,groupId){const g=state.groups.find(x=>x.id===groupId);if(!g)throw Error('Unknown group');return state.groups.filter(x=>x.id!==g.id&&x.status!=='merged'&&x.scope===g.scope).map(x=>({id:x.id,reporters:x.reporters.length,builds:x.builds.slice(),githubIssue:x.githubIssue}))}
function reviewer(actor){if(actor?.authenticated!==true||actor?.reviewer!==true)throw Error('Developer review required')}
function merge(state,keepId,otherId,actor){
 reviewer(actor);const keep=state.groups.find(x=>x.id===keepId),other=state.groups.find(x=>x.id===otherId);
 if(!keep||!other||keep===other||keep.status==='merged'||other.status==='merged'||other.githubIssue!==null||keep.scope!==other.scope)throw Error('Review compatible unlinked duplicate groups');
 const reporters=[...new Set([...keep.reporters,...other.reporters])];if(reporters.length>500)throw Error('Group review capacity reached');
 const reports=[...keep.reports,...other.reports.filter(x=>!keep.reports.some(y=>y.subject===x.subject&&y.report.id===x.report.id))];
 if(reports.length>500)throw Error('Group evidence capacity reached');
 const combined={...keep,reporters,builds:[...new Set([...keep.builds,...other.builds])],fingerprints:[...new Set([...keep.fingerprints,...other.fingerprints])],reports,observations:observations(keep,other)};
 const groups=state.groups.map(x=>x.id===keepId?combined:x.id===otherId?{...x,status:'merged',mergedInto:keepId,reports:[],reporters:[],fingerprints:[]}:x);
 return {...state,groups,receipts:state.receipts.map(x=>x.groupId===otherId?{...x,groupId:keepId}:x)};
}
function issueDraft(state,groupId,input,actor){
 reviewer(actor);const g=state.groups.find(x=>x.id===groupId);
 if(!g||g.status==='merged')throw Error('Choose an active report group');
 if(g.githubIssue!==null)return {existingIssue:g.githubIssue};
 if(input?.approved!==true||typeof input.title!=='string'||!input.title.trim()||input.title.length>100||/[\x00-\x1f\x7f]/.test(input.title)||typeof input.summary!=='string'||!input.summary.trim()||input.summary.length>4000)throw Error('Approve a redacted developer summary before publication');
 // Only reviewer-written public text and aggregate counts. Never publish original reports or identity.
 return {title:'[Bug] '+input.title.trim(),body:input.summary.trim()+'\n\n---\nTriage group: '+g.id+'\nDistinct verified submitters: '+g.reporters.length+'\nAffected builds: '+g.builds.length+'\nStatus: pending developer verification',groupId:g.id,labels:['bug']};
}
function linkIssue(state,groupId,number,actor){
 reviewer(actor);if(!Number.isSafeInteger(number)||number<=0)throw Error('Invalid GitHub issue number');
 const g=state.groups.find(x=>x.id===groupId);
 if(!g||g.status==='merged'||(g.githubIssue!==null&&g.githubIssue!==number)||state.groups.some(x=>x.id!==groupId&&x.githubIssue===number))throw Error('Issue link conflict');
 return {...state,groups:state.groups.map(x=>x.id===groupId?{...x,githubIssue:number,status:'linked'}:x)};
}
module.exports={blank,submit,similar,merge,issueDraft,linkIssue,symptomKey,observations};
