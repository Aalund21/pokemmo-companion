/* Private review/publication state machine. Persist every transition transactionally before external actions. */
'use strict';
const T=require('./v5-report-triage.js');
const allowed={received:['investigating','rejected'],investigating:['confirmed','not-reproducible','rejected'],confirmed:['fix-proposed','investigating'], 'fix-proposed':['verified','investigating'],verified:['released','investigating'],released:['investigating'],'not-reproducible':['investigating'],rejected:[]};
function reviewer(actor){if(actor?.authenticated!==true||actor?.reviewer!==true)throw Error('Developer review required')}
function group(state,id){const g=state.groups.find(x=>x.id===id);if(!g||g.status==='merged')throw Error('Unknown active group');return g}
function init(){return {reviews:{},outbox:{}}}
function safeInt(n){return Number.isSafeInteger(n)&&n>0}
function clean(v,max){if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v))throw Error('Review note required');return v.trim()}
function review(state,book,id,input,actor,now=Date.now()){
 reviewer(actor);group(state,id);
 const old=book.reviews[id]||{status:'received',history:[]};
 if(!safeInt(now)||!allowed[old.status]?.includes(input.status))throw Error('Invalid review transition');
 if(old.history.length>=100)throw Error('Review history limit reached');
 if(input.status==='fix-proposed'&&!safeInt(input.pr))throw Error('Link corrective pull request');
 if(input.status==='verified'&&(!safeInt(old.pr)||input.testsPassed!==true))throw Error('Verify corrective PR and tests');
 if(input.status==='released'&&(!safeInt(old.pr)||typeof input.build!=='string'||!/^\d+(?:\.\d+){1,3}$/.test(input.build)))throw Error('Confirm actual release build');
 const note=clean(input.note,1000),row={status:input.status,at:now,note,...(input.status==='fix-proposed'?{pr:input.pr}:['verified','released'].includes(input.status)?{pr:old.pr}:{}),...(input.status==='released'?{build:input.build}:{})};
 const next={...old,status:input.status,history:[...old.history,row]};
 if(input.status==='investigating'){delete next.pr;delete next.build}
 if(input.status==='fix-proposed')next.pr=input.pr;
 if(input.status==='released')next.build=input.build;
 return {...book,reviews:{...book.reviews,[id]:next}};
}
function buildCompare(a,b){
 const parts=v=>typeof v==='string'&&/^\d{1,9}(?:\.\d{1,9}){1,3}$/.test(v)?v.split('.').map(Number):null;
 const x=parts(a),y=parts(b);if(!x||!y)return null;
 for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return Math.sign(d)}
 return 0;
}
function afterRelease(observations,review){
 if(review?.status!=='released')return false;
 const at=review.history.findLast(x=>x.status==='released')?.at;
 return safeInt(at)&&observations.some(x=>{const order=buildCompare(x.build,review.build);return x.at>at&&order!==null&&order>=0});
}
function recurrence(g,book){return afterRelease(T.observations(g),book.reviews[g.id])}
function queue(state,book,actor){
 reviewer(actor);
 const rank=['recurrence-review','confirmed','investigating','received','fix-proposed','verified','not-reproducible','released','rejected'];
 const active=state.groups.filter(g=>g.status!=='merged'),released=new Map();
 for(const g of active)if(book.reviews[g.id]?.status==='released')for(const key of new Set((g.reports||[]).map(x=>T.symptomKey(x.report)))){
  const rows=released.get(key)||[];rows.push(g.id);released.set(key,rows);
 }
 return active.map(g=>{
  const observed=T.observations(g),base=book.reviews[g.id]?.status||'received',related=[];
  if(['received','investigating'].includes(base)){
   const keys=new Set((g.reports||[]).map(x=>T.symptomKey(x.report)));
   for(const key of keys)for(const id of released.get(key)||[])if(id!==g.id&&!related.includes(id)&&afterRelease(observed,book.reviews[id]))related.push(id);
  }
  return {id:g.id,status:recurrence(g,book)||related.length?'recurrence-review':base,count:g.reporters.length,buildCount:g.builds.length,issue:g.githubIssue,publication:book.outbox[g.id]?.phase||'none',...(related.length?{possibleRecurrenceOf:related}: {})};
 }).sort((a,b)=>rank.indexOf(a.status)-rank.indexOf(b.status)||b.count-a.count||a.id.localeCompare(b.id));
}
function playerStatus(state,book,id,actor){
 if(actor?.authenticated!==true||typeof actor.subject!=='string')throw Error('Authentication required');
 let g=state.groups.find(x=>x.id===id),seen=new Set();
 while(g?.status==='merged'){if(seen.has(g.id))throw Error('Invalid group chain');seen.add(g.id);g=state.groups.find(x=>x.id===g.mergedInto)}
 if(!g||!g.reporters.includes(actor.subject))throw Error('Report not found');
 const r=book.reviews[g.id]||{status:'received'};
 return {groupId:g.id,status:recurrence(g,book)?'recurrence-review':r.status,issue:g.githubIssue,...(r.status==='released'?{build:r.build}:{})};
}
// Coordinate grouping with review and publication in the same storage transaction.
function mergeGroups(state,book,keepId,otherId,actor){
 reviewer(actor);group(state,keepId);group(state,otherId);
 const keep=book.outbox[keepId],other=book.outbox[otherId];
 if(other||keep&&keep.phase!=='linked')throw Error('Resolve publication reservations before merging');
 if(book.reviews[otherId]&&book.reviews[otherId].status!=='received')throw Error('Resolve duplicate review history before merging');
 return {state:T.merge(state,keepId,otherId,actor),book};
}
function reserve(state,book,id,input,actor){
 reviewer(actor);const g=group(state,id);
 if(g.githubIssue!==null||book.outbox[id])throw Error('Existing publication reservation or issue');
 if(book.reviews[id]?.status!=='confirmed')throw Error('Confirm problem before issue publication');
 const draft=T.issueDraft(state,id,input,actor);
 const item={phase:'reserved',marker:'<!-- v5-report-group:'+id+' -->',title:draft.title,body:draft.body+'\n\n<!-- v5-report-group:'+id+' -->'};
 return {...book,outbox:{...book.outbox,[id]:item}};
}
function begin(book,id,actor){
 reviewer(actor);const x=book.outbox[id];if(x?.phase!=='reserved')throw Error('Do not repeat an attempted publication');
 return {...book,outbox:{...book.outbox,[id]:{...x,phase:'attempted'}}};
}
function reconcile(state,book,id,result,actor){
 reviewer(actor);group(state,id);const x=book.outbox[id];
 if(x?.phase!=='attempted'&&x?.phase!=='uncertain')throw Error('No attempted publication to reconcile');
 if(result?.marker!==x.marker||!safeInt(result.issue)||result.verified!==true)throw Error('Require verified GitHub issue marker; do not retry blindly');
 const nextState=T.linkIssue(state,id,result.issue,actor);
 return {state:nextState,book:{...book,outbox:{...book.outbox,[id]:{...x,phase:'linked',issue:result.issue}}}};
}
function uncertain(book,id,actor){
 reviewer(actor);const x=book.outbox[id];if(x?.phase!=='attempted')throw Error('No attempted publication');
 return {...book,outbox:{...book.outbox,[id]:{...x,phase:'uncertain'}}};
}
module.exports={init,review,queue,playerStatus,mergeGroups,reserve,begin,reconcile,uncertain};
