/* Exact dialogue matching for reviewed offline observations. No built-in invented dialogue. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5StoryDialogue=api})(globalThis,function(){
'use strict';
const phases=['instruction','battle-start','action-complete','repeat','unknown'];
const safe=(s,n=240)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s);
const normalize=s=>s.normalize('NFC').replace(/\s+/gu,' ').trim();
function rule(input){
 if(input?.reviewed!==true||!['official-export','reviewed-observation'].includes(input.sourceKind)||!phases.includes(input.phase)||!['story-action','trainer-victory','item-collected'].includes(input.kind))throw Error('Review dialogue source and phase');
 for(const k of ['id','areaId','speakerId','locale','stringId','objective','sourceRef'])if(!safe(input[k],k==='objective'?500:240))throw Error('Exact dialogue identity required');
 if(!safe(input.text,2000))throw Error('Exact dialogue text required');
 return {id:input.id,areaId:input.areaId,speakerId:input.speakerId,locale:input.locale,stringId:input.stringId,objective:input.objective,sourceRef:input.sourceRef,sourceKind:input.sourceKind,kind:input.kind,phase:input.phase,text:normalize(input.text),reviewed:true};
}
function match(rules,obs){
 if(!Array.isArray(rules)||rules.length>20000||!safe(obs?.text,2000)||!safe(obs.areaId)||!safe(obs.speakerId)||!safe(obs.locale)||!safe(obs.stringId))return {status:'unresolved',matches:[]};
 const hits=rules.map(rule).filter(r=>r.areaId===obs.areaId&&r.speakerId===obs.speakerId&&r.locale===obs.locale&&r.stringId===obs.stringId&&r.text===normalize(obs.text));
 if(hits.length!==1)return {status:hits.length?'ambiguous':'unresolved',matches:hits.map(x=>x.id)};
 const hit=hits[0];
 return {status:hit.phase==='action-complete'?'completion-candidate':'context-only',matches:[hit.id],phase:hit.phase,objective:hit.objective,kind:hit.kind};
}
function candidate(rules,obs,input,run,now=Date.now()){
 const q=match(rules,obs);
 if(q.status!=='completion-candidate'||q.kind!=='story-action'||input?.confirmed!==true||input.actionCompleted!==true||!Number.isSafeInteger(obs.at)||obs.at<run?.startedAt||obs.at>now)throw Error('Dialogue does not establish a reviewed completed story action');
 // Record only a short rule identifier, not the original private text or transcript.
 return {kind:'story-action',objective:q.objective,at:obs.at,confirmed:true,actionCompleted:true,evidence:'Reviewed dialogue rule '+q.matches[0]};
}
return {rule,match,candidate};
});
