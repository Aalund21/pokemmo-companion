/* Private profile projection from trusted canonical occurrence links.
 * All link receipts and community summaries must be loaded by a trusted service.
 * No gameplay access, live notification delivery, or leaderboard approval. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-hunt-scope.js'):V5HuntScope,typeof module==='object'&&module.exports?require('./v5-encounter-review.js'):V5EncounterReview);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5HuntPersonalSync=a})(globalThis,function(S,B){
'use strict';
const token=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const timestamp=(v,now)=>Number.isSafeInteger(v)&&v>0&&v<=now;
function effectiveDeadline(hunt,now){
 const end=hunt?.endedAt;
 if(end==null)return hunt?.activeUntil;
 if(hunt.endVerified!==true||!timestamp(end,now)||end<=hunt.firstSeenAt)throw Error('Earlier hunt closure requires independent review');
 return Math.min(hunt.activeUntil,end);
}
function linksFor(profile,hunt,reports,receipts,now=Date.now()){
 if(!token(profile?.id)||!token(hunt?.id)||hunt.reviewStatus!=='accepted'||hunt.windowVerified!==true||!timestamp(hunt.firstSeenAt,now)||!Number.isSafeInteger(hunt.activeUntil)||hunt.activeUntil<=hunt.firstSeenAt)throw Error('Reviewed character and canonical hunt window required');
 const deadline=effectiveDeadline(hunt,now);
 const scope=hunt.scope==='shared'&&hunt.scopeVerified===true&&token(hunt.scopeVersion)?'shared':'unknown',out=[];
 for(const r of reports){
  if(r?.scope!=='private-local'||!token(r.id)||r.kind!==hunt.kind||!timestamp(r.observedAt,now)||r.observedAt<hunt.firstSeenAt||r.observedAt>=deadline)continue;
  const accepted=receipts.filter(q=>q.localId===r.id&&q.profileId===profile.id&&q.reviewStatus==='accepted');
  if(accepted.length!==1)continue;
  const q=accepted[0];
  if(q.huntId!==hunt.id||!token(q.id)||!token(q.reviewerId)||q.reviewerId===profile.id||q.occurrenceVerified!==true||q.alignmentVerified!==true||!timestamp(q.reviewedAt,now)||q.reviewedAt<r.observedAt||q.observedAt!==r.observedAt||q.localMapId!==r.tile?.mapId||q.localRevision!==r.tile?.revision||q.localCol!==r.tile?.col||q.localRow!==r.tile?.row||q.localFloor!==r.tile?.floor||q.localLabel!==r.label||q.localKind!==r.kind||q.location?.channel!==r.channel||q.location?.region!==r.region||!S.sameLocation(q.location,hunt.location,scope))continue;
  if(receipts.filter(x=>x.id===q.id).length!==1||reports.filter(x=>x.id===r.id).length!==1)continue;
  out.push(r.id);
 }
 return out;
}
function projection(profile,hunt,reports,encounters,personal,receipts,now=Date.now()){
 const ids=linksFor(profile,hunt,reports,receipts,now),keys=new Set(ids);
 const deadline=effectiveDeadline(hunt,now);
 const records=personal.filter(x=>keys.has(x.sightingId)&&x.source==='personal-unranked-review'&&['remaining','exhausted'].includes(x.result)&&timestamp(x.at,now)&&x.at>=reports.find(r=>r.id===x.sightingId).observedAt);
 const latest=Math.max(0,...records.map(x=>x.at)),latestRows=records.filter(x=>x.at===latest),conflict=new Set(latestRows.map(x=>x.result)).size>1;
 const observed=encounters.filter(x=>keys.has(x.sightingId)&&timestamp(x.startedAt,now)&&x.startedAt>=reports.find(r=>r.id===x.sightingId).observedAt&&x.startedAt<deadline);
 const duplicate=observed.some((x,i)=>!token(x.id)||observed.findIndex(y=>y.id===x.id)!==i);
 const canonical={id:hunt.id,kind:hunt.kind,observedAt:hunt.firstSeenAt,expiresAt:deadline,endedAt:hunt.endedAt??null};
 const q=B.personalHunt(canonical,observed.map(x=>({...x,sightingId:hunt.id})),conflict?[]:latestRows.slice(0,1).map(x=>({...x,sightingId:hunt.id})),now);
 if(!q)return null;
 const laterBattle=observed.some(x=>x.status==='active'||timestamp(x.endedAt,now)&&x.endedAt>(q.completedAt??latest));
 const needsReview=conflict||duplicate||q.waitForNext&&laterBattle;
 return {...q,profileId:profile.id,huntId:hunt.id,checkedAt:now,progressRevision:profile.progressRevision??null,scopeVersion:hunt.scopeVersion??null,scope:hunt.scope??null,state:needsReview?'identity-review':q.state,waitForNext:needsReview?false:q.waitForNext,linkedReports:ids.length,needsReview,competitive:false};
}
// These are eligibility decisions, not delivery or travel automation.
// All inputs must originate from the trusted service, not a client payload.
const fresh=(at,now)=>timestamp(at,now)&&now-at<=120000;
function activeOpportunity(profile,hunt,personal,access,now){
 if(!token(profile?.id)||!token(profile.progressRevision)||!token(hunt?.id)||hunt.reviewStatus!=='accepted'||hunt.windowVerified!==true||hunt.status!=='independently-reported'||hunt.scopeVerified!==true||!['shared','channel-specific'].includes(hunt.scope)||!token(hunt.scopeVersion)||!timestamp(hunt.firstSeenAt,now)||!fresh(hunt.lastAt,now)||hunt.lastAt<hunt.firstSeenAt||!Number.isSafeInteger(hunt.activeUntil)||hunt.activeUntil<=now||hunt.endedAt!=null)return false;
 if(!personal||personal.profileId!==profile.id||personal.huntId!==hunt.id||personal.progressRevision!==profile.progressRevision||personal.scopeVersion!==hunt.scopeVersion||personal.scope!==hunt.scope||!fresh(personal.checkedAt,now)||personal.checkedAt<hunt.lastAt||personal.waitForNext||personal.needsReview||!['not-recorded','remaining'].includes(personal.state))return false;
 return !!access&&access.profileId===profile.id&&access.progressRevision===profile.progressRevision&&access.huntId===hunt.id&&access.scopeVersion===hunt.scopeVersion&&access.scope===hunt.scope&&access.reviewStatus==='accepted'&&access.available===true&&access.opportunityAvailable===true&&fresh(access.checkedAt,now)&&access.checkedAt>=hunt.lastAt&&S.sameLocation(access.location,hunt.location,hunt.scope);
}
function notificationCandidate(profile,hunt,personal,access,preferences,seen,now=Date.now()){
 if(preferences?.enabled!==true||!Array.isArray(preferences.kinds)||!preferences.kinds.includes(hunt?.kind)||!activeOpportunity(profile,hunt,personal,access,now)||!Array.isArray(seen))return null;
 const key=JSON.stringify([profile.id,hunt.id,'new-hunt']);
 if(seen.some(x=>x?.key===key))return null;
 return {key,profileId:profile.id,huntId:hunt.id,kind:hunt.kind,expiresAt:hunt.activeUntil,source:'reviewed-hunt-notification-candidate'};
}
// Route reviews use the same opportunity gate. ETA is an estimate; no claim
// of guaranteed arrival or spawn persistence is made.
function routeCandidates(profile,hunt,personal,access,routeReviews,now=Date.now(),bufferSeconds=60){
 if(!activeOpportunity(profile,hunt,personal,access,now)||!Array.isArray(routeReviews)||!Number.isSafeInteger(bufferSeconds)||bufferSeconds<0||bufferSeconds>600)return [];
 const counts=new Map();
 for(const r of routeReviews)counts.set(r?.routeId,(counts.get(r?.routeId)||0)+1);
 const result=[];
 for(const r of routeReviews){
  if(!token(r?.routeId)||counts.get(r.routeId)!==1||r.profileId!==profile.id||r.progressRevision!==profile.progressRevision||r.huntId!==hunt.id||r.scopeVersion!==hunt.scopeVersion||r.scope!==hunt.scope||r.reviewStatus!=='accepted'||r.pathVerified!==true||r.accessible!==true||!fresh(r.checkedAt,now)||r.checkedAt<hunt.lastAt||!S.sameLocation(r.destination,access.location,'channel-specific')||!Number.isSafeInteger(r.travelSeconds)||r.travelSeconds<0||r.travelSeconds>86400)continue;
  const estimatedArrival=now+r.travelSeconds*1000,remainingSeconds=Math.floor((hunt.activeUntil-estimatedArrival)/1000);
  if(estimatedArrival+bufferSeconds*1000>=hunt.activeUntil)continue;
  result.push({routeId:r.routeId,profileId:profile.id,huntId:hunt.id,travelSeconds:r.travelSeconds,estimatedArrival,remainingSeconds,bufferSeconds,channel:r.destination.channel,source:'reviewed-optional-hunt-route',guaranteed:false});
 }
 return result.sort((a,b)=>a.travelSeconds-b.travelSeconds||a.routeId.localeCompare(b.routeId));
}
return {linksFor,projection,notificationCandidate,routeCandidates};
});
