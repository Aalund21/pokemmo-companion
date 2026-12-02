/* Explicit support and target-redirection evidence for retained doubles actions. */
const V5DoublesInteractions=(function(){
'use strict';
const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().replace(/\s+/g,' '):'';
const same=(a,b)=>a?.recordingRef===b?.recordingRef&&a?.gameVersion===b?.gameVersion;
const kinds=['redirection','partner-boost','partner-protection','partner-ability','other'];
function identity(action){return JSON.stringify([action.recordingRef,action.gameVersion,action.before,action.after,action.actorSlot,action.actor,action.move,action.messageKey,action.targets])}
function review(input,action,slotEvents,D){
 const w=D.scope(input),kind=input.kind,seconds=input.seconds,note=norm(input.note),name=norm(input.name);
 if(input.confirmed!==true||!action||action.method!=='Manually reviewed doubles action'||!same(action,w)||input.actionKey!==identity(action)||!kinds.includes(kind)||!Number.isFinite(seconds)||seconds<0||seconds>action.after||!name||name.length>120||!note||note.length>500)throw Error('Confirm exact retained action, observed interaction, name and evidence note');
 if(kind==='redirection'&&seconds<action.before)throw Error('Redirection observation must occur within reviewed action interval');
 if(kind!=='redirection'&&seconds>action.before)throw Error('Support observation must precede or coincide with action start; later effects need separate review');
 const h=D.history(w,slotEvents),at=D.at(h,seconds),start=D.at(h,action.before);
 if(h.issues.some(x=>x.seconds<=action.after))throw Error('Resolve slot reconstruction issues first');
 const sourceSlot=input.sourceSlot,recipientSlot=input.recipientSlot;
 if(!D.slots.includes(sourceSlot)||!D.slots.includes(recipientSlot))throw Error('Select source and recipient slots');
 function stable(slot){const m=at[slot],a=start[slot];if(m.state!=='active'||a.state!=='active'||m.individual!==a.individual||m.label!==a.label||m.since!==a.since||slotEvents.some(x=>same(x,w)&&x.slot===slot&&x.seconds>=Math.min(seconds,action.before)&&x.seconds<=action.after))throw Error('Interaction slot identity not continuously established across reviewed interval');return {slot,individual:m.individual,label:m.label}}
 const source=stable(sourceSlot),recipient=stable(recipientSlot),actor=stable(action.actorSlot);
 if(actor.individual!==action.actor.individual||actor.label!==action.actor.label)throw Error('Action actor no longer matches slot history');
 let intended=null;
 if(kind==='redirection'){
  if(action.targets.length!==1||!action.targets.some(t=>t.slot===recipientSlot&&t.individual===recipient.individual&&t.label===recipient.label)||sourceSlot!==recipientSlot||recipientSlot===action.actorSlot||!D.slots.includes(input.intendedSlot)||input.intendedSlot===recipientSlot||input.intendedSlot===action.actorSlot)throw Error('Redirection requires a single actual non-actor target, distinct reviewed original target and redirecting recipient');
  intended=stable(input.intendedSlot);
 }else{
  if(input.intendedSlot)throw Error('Original target applies only to redirection');
  if(sourceSlot===recipientSlot||sourceSlot.split('-')[0]!==recipientSlot.split('-')[0])throw Error('Support requires two distinct allied slots');
  if(recipientSlot!==action.actorSlot&&!action.targets.some(t=>t.slot===recipientSlot&&t.individual===recipient.individual&&t.label===recipient.label))throw Error('Recipient must be reviewed actor or actual target');
 }
 return {schema:1,...w,actionKey:identity(action),kind,seconds,name,source,recipient,intended,note,method:'Manually reviewed doubles interaction',notice:'Observed interaction only; no automatic duration, ability activation, target legality, or numerical modifier inferred.'};
}
function status(record,action,slotEvents,D){
 try{const q=review({...record,sourceSlot:record.source.slot,recipientSlot:record.recipient.slot,intendedSlot:record.intended?.slot??null,confirmed:record.method==='Manually reviewed doubles interaction'},action,slotEvents,D);return JSON.stringify(q)===JSON.stringify(record)?'Source retained':'Interaction source changed'}catch(e){return 'Needs review: '+e.message}
}
function forAction(action,records,slotEvents,D){
 if(!Array.isArray(records)||records.length>200)throw Error('Invalid interaction collection');
 return records.filter(r=>same(r,action)&&r.actionKey===identity(action)).map(record=>({record,status:status(record,action,slotEvents,D)}));
}
// Only explicitly reviewed, action-scoped reference cases; no activation inferred.
function damageGate(action,records,slotEvents,D,context=null,targetSlot=null){
 const matches=forAction(action,records,slotEvents,D),blocking=[],modifiers=[],seen=new Set();
 const current=context?[{slot:action.actorSlot,individual:context.actor},...context.targets,...context.otherSlots]:[];
 const active=slot=>current.find(x=>x.slot===slot)?.individual;
 for(const x of matches){
  const r=x.record,name=norm(r.name).toLowerCase();let key=null,reason=null;
  if(x.status!=='Source retained'||!context||!targetSlot)reason='Current interaction and target context required';
  else if(r.kind==='partner-boost'&&name==='helping hand'&&r.recipient.slot===action.actorSlot)key='helping hand';
  else if(r.kind==='partner-ability'&&name==='friend guard'&&action.targets.some(t=>t.slot===r.recipient.slot)){
   const source=active(r.source.slot),ability=norm(source?.conditions?.ability?.value).toLowerCase();
   if(source?.state!=='active'||source.individual!==r.source.individual||ability!=='friend guard'||source.conditions.suppression?.value!=='not suppressed')reason='Friend Guard requires independently reviewed active source ability and explicit unsuppressed state';
   else if(['mold breaker','teravolt','turboblaze'].includes(norm(context.actor?.conditions?.ability?.value).toLowerCase()))reason='Ability bypass interaction not modeled';
   else key='friend guard';
  }else reason='Interaction outside supported numerical reference cases';
  const token=key?key+':'+r.recipient.slot:null;
  if(token&&seen.has(token))reason='Duplicate modifier evidence; review one observation per recipient and action';
  if(token)seen.add(token);
  if(reason){blocking.push({...x,reason});continue}
  if(key==='helping hand'||r.recipient.slot===targetSlot)modifiers.push({name:key,source:r.source,recipient:r.recipient,seconds:r.seconds});
 }
 return {matches,blocking,modifiers,notice:'Only explicitly reviewed Helping Hand and Friend Guard reference modifiers are supported. Other interactions, stale records and ambiguous duplicates block calculation; no automatic effect or game-specific factor inferred.'};
}
return {kinds,identity,review,status,forAction,damageGate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5DoublesInteractions;
