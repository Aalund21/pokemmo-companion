/* Trusted-service policy prototype. Never run approval on client-submitted "verified" flags.
 * Inputs are independently reviewed evidence records, not player-entered fields.
 * No screenshot authenticity, game export authenticity or identity is established here. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5AlphaRankEvidence=a})(globalThis,function(){
'use strict';
const token=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const stats=['hp','atk','def','spa','spd','spe'];
const locKeys=['region','areaId','gridId','revision','floor','col','row','channel'];
function sameLocation(a,b){return !!a&&!!b&&locKeys.every(k=>a[k]!==undefined&&a[k]===b[k])}
function evaluate(event,entry,sighting,encounter,proof,now=Date.now()){
 const reasons=[],need=(ok,msg)=>{if(!ok)reasons.push(msg)};
 need(['alpha-catch','alpha-best'].includes(event?.kind)&&token(event.id)&&int(event.version,1,1000000),'Exact Alpha competition required');
 need(entry?.status==='verified'&&entry.eventId===event?.id&&entry.version===event?.version&&Array.isArray(entry.members)&&entry.members.includes(proof?.member),'Verified registered member required');
 need(proof?.consent===true,'Explicit competitive evidence consent required');
 need(['reviewed-screenshot','reviewed-official-export'].includes(proof?.source)&&proof?.reviewStatus==='accepted'&&token(proof?.receiptId)&&token(proof?.reviewerId)&&proof.reviewerId!==proof.member,'Independent evidence review required');
 need(proof?.identityVerified===true&&proof?.originalTrainer===true&&proof?.origin==='catch'&&proof?.alpha===true&&token(proof?.captureKey),'Verify original capture, ownership and Alpha flag');
 need(sighting?.kind==='Alpha'&&sighting?.reviewStatus==='accepted'&&token(sighting.id)&&sighting.id===proof?.sightingId&&int(sighting.speciesId,1,649)&&sighting.speciesId===proof?.speciesId,'Exact independently verified Alpha sighting required');
 need(sighting?.firstSeenAt!=null&&int(sighting.firstSeenAt,1,now)&&int(sighting?.activeUntil,sighting.firstSeenAt+1,Number.MAX_SAFE_INTEGER)&&sighting.windowVerified===true,'Verified sighting window required; unknown expiry is not proof');
 need(encounter?.status==='ended'&&encounter.outcome==='caught'&&encounter.id===proof?.encounterId&&encounter.sightingId===sighting?.id&&encounter.speciesId===proof?.speciesId&&encounter.member===proof?.member,'Link actual catch to the same encounter and member');
 const caught=proof?.caughtAt,start=encounter?.startedAt;
 // A verified earlier closure takes precedence over an estimated end.
 const ended=sighting?.endedAt,closureValid=ended==null||sighting?.endVerified===true&&int(ended,sighting.firstSeenAt+1,now);
 const deadline=ended==null?sighting?.activeUntil:Math.min(sighting?.activeUntil,ended);
 need(closureValid,'Earlier sighting closure requires independent review');
 need(int(caught,1,now)&&int(start,1,caught)&&encounter?.endedAt===caught&&start>=sighting?.firstSeenAt&&caught<deadline,'Catch must occur during verified sighting window');
 need(int(event?.start,1,now)&&int(entry?.joinedAt,1,now)&&caught>=Math.max(event?.start,entry?.joinedAt)&& (event?.end===null||int(event?.end,event.start+1,Number.MAX_SAFE_INTEGER)&&caught<event.end),'Catch outside registered leaderboard window');
 const shared=sighting?.scope==='shared'&&sighting.scopeVerified===true&&token(sighting.scopeVersion);
 const reference=shared?{...sighting.location,channel:encounter?.location?.channel}:sighting?.location;
 need(sameLocation(proof?.location,reference)&&sameLocation(encounter?.location,reference)&&int(reference?.channel,1,999),'Verify exact region, area, floor, grid revision, tile and the encounter channel; cross-channel credit requires reviewed shared scope');
 need(proof?.captureLinkVerified===true,'Evidence must link the captured individual to this battle, not just a matching species');
 const ivs=stats.map(k=>proof?.ivs?.[k]);
 if(event?.kind==='alpha-best')need(ivs.every(x=>int(x,0,31))&&proof?.ivsVerified===true,'All six IVs require reviewed screenshot or official export evidence');
 if(event?.nature!=null)need(proof?.natureVerified===true&&proof?.nature===event.nature,'Required nature must be independently evidenced');
 if(event?.gender!=null)need(proof?.genderVerified===true&&proof?.gender===event.gender,'Required gender must be independently evidenced');
 return {eligible:reasons.length===0,reasons,value:reasons.length?null:event.kind==='alpha-best'?ivs.reduce((a,b)=>a+b,0):1};
}
// Call only from a trusted review service, resolving records from private storage.
// A client can propose evidence but cannot create a receipt or approve a score.
function acceptedRow(event,entry,sighting,encounter,proof,existing=[],now=Date.now()){
 const q=evaluate(event,entry,sighting,encounter,proof,now);
 if(!q.eligible)throw Error(q.reasons.join('; '));
 if(existing.some(x=>x.eventId===event.id&&x.version===event.version&&(x.evidenceKey===proof.captureKey||x.receiptId===proof.receiptId||x.member===proof.member&&x.sightingId===sighting.id)))throw Error('Duplicate capture, receipt or same member/sighting');
 return {id:proof.receiptId,eventId:event.id,version:event.version,entryId:entry.entryId,member:proof.member,rosterSize:entry.members.length,achievedAt:proof.caughtAt,evidenceKey:proof.captureKey,sightingId:sighting.id,speciesId:proof.speciesId,nature:proof.natureVerified===true?proof.nature:null,gender:proof.genderVerified===true?proof.gender:null,value:q.value,state:'verified',receiptId:proof.receiptId,verification:'independent-alpha-evidence-v1'};
}
return {evaluate,acceptedRow};
});
