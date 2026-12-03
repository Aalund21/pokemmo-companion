/* Trusted-service projection of reviewed encounter evidence.
 * Not a client scoring API. Never accept review flags from a browser.
 * Only aggregate facts are returned, not receipts, identities or individual IVs. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-hunt-scope.js'):V5HuntScope);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5HuntStatistics=a})(globalThis,function(S){
'use strict';
const token=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const outcomes=['caught','fainted','escaped','player-lost','player-fled','other-ended'];
function summarize(hunt,records,moveIds,now=Date.now()){
 if(!hunt||hunt.reviewStatus!=='accepted'||!token(hunt.id)||!int(hunt.speciesId,1,649)||hunt.windowVerified!==true||!int(hunt.firstSeenAt,1,now)||!int(hunt.activeUntil,hunt.firstSeenAt+1,Number.MAX_SAFE_INTEGER))throw Error('A reviewed hunt identity and sighting window are required');
 const scope=hunt.scope==='shared'&&hunt.scopeVerified===true&&token(hunt.scopeVersion)?'shared':'unknown';
 const end=hunt.endedAt==null?hunt.activeUntil:Math.min(hunt.activeUntil,hunt.endedAt);
 if(hunt.endedAt!=null&&(hunt.endVerified!==true||!int(hunt.endedAt,hunt.firstSeenAt+1,now)))throw Error('Earlier closure requires independent review');
 const groups=new Map(),receipts=new Map(),knownMoves=new Set(moveIds);
 let rejected=0;
 for(const x of records){
  if(x?.sightingId!==hunt.id)continue;
  if(x.reviewStatus!=='accepted'||!token(x.encounterKey)||!token(x.receiptId)||!token(x.member)||!token(x.reviewerId)||x.member===x.reviewerId||x.identityVerified!==true||x.encounterLinkVerified!==true||x.shareAggregate!==true||x.speciesId!==hunt.speciesId||!S.sameLocation(x.location,hunt.location,scope)||!int(x.startedAt,hunt.firstSeenAt,Math.min(now,end-1))||!int(x.endedAt,x.startedAt,now)||(x.endedAt>=end&&x.continuityVerified!==true)||!outcomes.includes(x.outcome)){rejected++;continue}
  const level=x.levelVerified===true&&int(x.level,1,100)?x.level:null;
  const moves=x.movesVerified===true&&Array.isArray(x.moveIds)?[...new Set(x.moveIds.filter(v=>knownMoves.has(v)))].sort((a,b)=>a-b):[];
  const capture=x.outcome==='caught'&&x.captureVerified===true&&x.originalTrainer===true&&token(x.captureKey)&&(hunt.kind!=='Alpha'||x.alpha===true)?x.captureKey:null;
  const value={member:x.member,startedAt:x.startedAt,endedAt:x.endedAt,outcome:x.outcome,afterWindow:x.endedAt>=end,channel:x.location.channel,level,moves,capture};
  const a=groups.get(x.encounterKey)||[];a.push(value);groups.set(x.encounterKey,a);
  const keys=receipts.get(x.receiptId)||new Set();keys.add(x.encounterKey);receipts.set(x.receiptId,keys);
 }
 const accepted=[],conflicted=[];
 const reused=new Set([...receipts.values()].filter(keys=>keys.size>1).flatMap(keys=>[...keys]));
 for(const [key,a] of groups){
  const first=a[0],signature=JSON.stringify(first);
  if(reused.has(key)||a.some(x=>JSON.stringify(x)!==signature)){conflicted.push(a);continue}
  accepted.push(first);
 }
 // A captured individual cannot appear in multiple distinct battle records.
 const captures=new Map();
 for(const x of accepted)if(x.capture){const a=captures.get(x.capture)||[];a.push(x);captures.set(x.capture,a)}
 const validCaptures=[...captures.values()].filter(a=>a.length===1).length;
 const levels=[...new Set(accepted.map(x=>x.level).filter(x=>x!==null))].sort((a,b)=>a-b);
 const moves=[...new Set(accepted.flatMap(x=>x.moves))].sort((a,b)=>a-b);
 return {sightingId:hunt.id,speciesId:hunt.speciesId,reviewedEncounters:accepted.length,distinctParticipants:new Set(accepted.map(x=>x.member)).size,verifiedCaptures:validCaptures,reviewedLateEncounters:accepted.filter(x=>x.afterWindow).length,verifiedLateCaptures:[...captures.values()].filter(a=>a.length===1&&a[0].afterWindow).length,observedLevels:levels,observedMoveIds:moves,observedChannels:[...new Set(accepted.map(x=>x.channel))].sort((a,b)=>a-b),conflictingRecords:conflicted.length+[...captures.values()].filter(a=>a.length>1).length,rejectedRecords:rejected,coverage:'reviewed submissions only; not all game encounters',rankEligible:false};
}
return {summarize};
});
