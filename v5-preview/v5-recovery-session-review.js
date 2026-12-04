/* Ephemeral review of a conditional farming session; never persist confirmation. */
(function(root){
'use strict';
function createReview({ttl=300000}={}){
 if(!Number.isFinite(ttl)||ttl<=0)throw Error('Invalid review interval');
 const reviews=new WeakMap();
 function signature(input){return JSON.stringify(input);}
 function confirm(draft,input,now=Date.now()){
  if(!draft||typeof draft!=='object'||!Number.isFinite(now))throw Error('Invalid review context');
  reviews.set(draft,{signature:signature(input),at:now});
 }
 function valid(draft,input,now=Date.now()){
  const r=reviews.get(draft);
  if(!r||!Number.isFinite(now)||now<r.at||now-r.at>=ttl||r.signature!==signature(input)){reviews.delete(draft);return false;}
  return true;
 }
 function invalidate(draft){reviews.delete(draft);}
 return {confirm,valid,invalidate};
}
function snapshot(draft,context,records,healers,patch){
 const selected=new Set((draft.sites||[]).map(s=>s.id));
 return {draft,context:{character:context.character,checks:context.checks,status:context.status,zones:context.zones,storyReview:context.storyReview},rocks:(records||[]).filter(r=>selected.has(r.id)),healers,patch};
}
const api={createReview,snapshot};if(typeof module==='object'&&module.exports)module.exports=api;else root.V5RecoverySessionReview=api;
})(globalThis);
