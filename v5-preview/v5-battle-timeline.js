/* Temporal review only. No automatic attribution or battle state mutation. */
const V5BattleTimeline=(function(){
'use strict';
const norm=x=>typeof x==='string'?x.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' '):'';
function window(input){
 const recordingRef=norm(input?.recordingRef),gameVersion=norm(input?.gameVersion),before=input?.before,after=input?.after;
 if(!recordingRef||recordingRef.length>100||!gameVersion||gameVersion.length>160||!Number.isFinite(before)||before<0||!Number.isFinite(after)||after<=before||after-before>120)throw Error('Use exact recording reference and version, and ordered endpoints within 120 seconds');
 return {recordingRef,gameVersion,before,after};
}
function correlate(input,messages){
 const w=window(input);
 if(!Array.isArray(messages)||messages.length>300)throw Error('Invalid reviewed messages');
 const matches=messages.filter(m=>m?.method==='Manually confirmed visible battle message'&&m.recordingRef===w.recordingRef&&m.gameVersion===w.gameVersion&&Number.isFinite(m.seconds)&&m.seconds>=w.before&&m.seconds<=w.after).sort((a,b)=>a.seconds-b.seconds);
 const moves=matches.filter(m=>m.event?.kind==='move'&&Number.isInteger(m.event.move?.id)),hazards=matches.filter(m=>!['move','critical','super-effective','not-very-effective'].includes(m.event?.kind));
 const reasons=[];
 if(moves.length!==1)reasons.push(moves.length?'Multiple move-message records; repeated display or distinct attacks cannot be resolved automatically':'No reviewed move message within endpoints');
 if(hazards.length)reasons.push('Other battle messages may indicate additional HP changes, failure or changed combat conditions');
 if(matches.filter(m=>m.event?.kind==='critical').length>1)reasons.push('Multiple critical messages require review');
 if(matches.some(m=>m.event?.kind==='super-effective')&&matches.some(m=>m.event?.kind==='not-very-effective'))reasons.push('Conflicting effectiveness messages');
 if(moves.length===1&&matches.some(m=>['critical','super-effective','not-very-effective'].includes(m.event?.kind)&&m.seconds<=moves[0].seconds))reasons.push('Modifier message is not strictly after the move message');
 if(Number.isInteger(input.moveId)&&moves.length===1&&moves[0].event.move.id!==input.moveId)reasons.push('Move reference conflicts with selected observation');
 if(input.critical==='no'&&matches.some(m=>m.event?.kind==='critical'))reasons.push('Critical message conflicts with recorded noncritical observation');
 if(input.result!=='hit')reasons.push('Recorded outcome is not a confirmed successful hit');

 return {window:w,matches,moves:moves.length,hazards:hazards.map(m=>m.event?.kind||'unknown'),candidate:reasons.length===0,reasons,notice:'Timestamp association only. Missing messages, repeated display, actors, target, switches, multi-hit attacks and other events require full footage review. No automatic attribution or changes to saved observations.'};
}
function confirmLink(input,messages){
 const q=correlate(input,messages);
 if(!q.candidate||input.confirmed!==true||!Number.isInteger(input.moveId)||input.moveId<0||input.isolated!==true)throw Error('Require one matching move message, no recorded conflicts, and explicit review of the same opponent, actor, target and isolated attack');
 const actor=norm(input.actor),target=norm(input.target);
 if(!actor||actor.length>100||!target||target.length>100)throw Error('Record reviewed actor and target labels');
 if(actor!==norm(q.matches.find(m=>m.event.kind==='move').event.actor))throw Error('Actor label must match the reviewed move message exactly');

 return {schema:1,...q.window,moveId:input.moveId,actor,target,messages:q.matches.map(m=>({seconds:m.seconds,text:m.text,event:m.event})),method:'Manually reviewed temporal association'};
}
return {window,correlate,confirmLink};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleTimeline;
