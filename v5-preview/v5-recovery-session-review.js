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
 function reviewWindow(draft){const r=reviews.get(draft);return r?{at:r.at,expires:r.at+ttl}:null;}
 return {confirm,valid,invalidate,reviewWindow};
}
function snapshot(draft,context,records,healers,patch){
 const selected=new Set((draft.sites||[]).map(s=>s.id));
 return {draft,context:{character:context.character,checks:context.checks,status:context.status,zones:context.zones,storyReview:context.storyReview},rocks:(records||[]).filter(r=>selected.has(r.id)),healers,patch};
}
function expireVisible(doc,now,onExpire){
 for(const node of doc.querySelectorAll('[data-recovery-review-kind]')){
  const at=Number(node.dataset.recoveryReviewedAt),expires=Number(node.dataset.recoveryExpires);
  if(Number.isFinite(now)&&Number.isFinite(at)&&Number.isFinite(expires)&&now>=at&&now<expires)continue;
  const notice=doc.createElement('p');notice.setAttribute('role','status');
  notice.textContent='Recovery confirmation expired. Reconfirm current resources and simulate again; saved draft retained.';
  onExpire(node.dataset.recoveryReviewKind);node.replaceWith(notice);
 }
}
const api={createReview,snapshot,expireVisible};if(typeof module==='object'&&module.exports)module.exports=api;else root.V5RecoverySessionReview=api;
})(globalThis);
