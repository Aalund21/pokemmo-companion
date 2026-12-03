/* Historical sightings are descriptive evidence, not spawn probabilities.
 * Trusted canonical records and local notes are kept in separate projections.
 * No automatic hunt, live game access, or assumed game schedule. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5HuntHistoryAnalysis=a})(globalThis,function(){
'use strict';
const day=86400000;
const token=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const str=v=>typeof v==='string'&&v.trim()&&v.length<=160;
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const normalize=v=>v.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
function canonicalHistory(records,registry,now=Date.now()){
 if(!Array.isArray(records)||!Array.isArray(registry))throw Error('Reviewed history and grid registry required');
 const byId=new Map(),byOccurrence=new Map();let rejected=0;
 for(const r of records){
  const l=r?.location;
  const ended=r?.endedAt;
  const closureValid=ended==null||r?.endVerified===true&&integer(ended,r.firstSeenAt+1,now);
  const effectiveEnd=ended==null?r?.activeUntil:Math.min(r?.activeUntil,ended);
  const matches=registry.filter(g=>g.approved===true&&g.id===l?.gridId&&g.revision===l?.revision&&g.areaId===l?.areaId&&g.region===l?.region&&g.floor===l?.floor);
  if(r?.reviewStatus!=='accepted'||r.occurrenceVerified!==true||r.windowVerified!==true||r.scopeVerified!==true||!['shared','channel-specific'].includes(r.scope)||!token(r.scopeVersion)||!token(r.id)||!token(r.occurrenceKey)||!token(r.rulesVersion)||!['Alpha','Swarm','Phenomenon','Raid','Safari','Seasonal','Other'].includes(r.kind)||!integer(r.speciesId,1,649)||!integer(r.firstSeenAt,1,now)||!integer(r.activeUntil,r.firstSeenAt+1,Number.MAX_SAFE_INTEGER)||!closureValid||!integer(effectiveEnd,r.firstSeenAt+1,now)||matches.length!==1||!integer(l.col,0,matches[0].cols-1)||!integer(l.row,0,matches[0].rows-1)||!integer(l.channel,1,999)){rejected++;continue}
  // Channel is retained in identity only for independently reviewed channel-local hunts.
  const point={region:l.region,areaId:l.areaId,gridId:l.gridId,revision:l.revision,floor:l.floor,col:l.col,row:l.row,channel:r.scope==='shared'?null:l.channel};
  const item={id:r.id,occurrenceKey:r.occurrenceKey,kind:r.kind,speciesId:r.speciesId,rulesVersion:r.rulesVersion,scope:r.scope,scopeVersion:r.scopeVersion,firstSeenAt:r.firstSeenAt,activeUntil:effectiveEnd,reportedActiveUntil:r.activeUntil,endedAt:ended??null,point};
  const a=byId.get(r.id)||[];a.push(item);byId.set(r.id,a);
  const b=byOccurrence.get(r.occurrenceKey)||[];b.push(item);byOccurrence.set(r.occurrenceKey,b);
 }
 const bad=new Set(),conflicts=new Set();
 for(const a of byId.values())if(a.some(x=>JSON.stringify(x)!==JSON.stringify(a[0]))){a.forEach(x=>bad.add(x.occurrenceKey));conflicts.add('id:'+a[0].id)}
 const rows=[];
 for(const [key,a] of byOccurrence){
  // Aliases for the same canonical occurrence may differ in ID but never in reviewed facts.
  const signature=x=>JSON.stringify({...x,id:null});
  if(bad.has(key)||a.some(x=>signature(x)!==signature(a[0]))){conflicts.add('occurrence:'+key);continue}
  rows.push(a[0]);
 }
 return {rows:rows.sort((a,b)=>b.firstSeenAt-a.firstSeenAt||a.occurrenceKey.localeCompare(b.occurrenceKey)),rejected,conflicts:conflicts.size};
}
function historicalLocations(history,query={},now=Date.now()){
 const days=integer(query.days,1,365)?query.days:90;
 const selected=history.rows.filter(r=>r.firstSeenAt>=now-days*day&&r.firstSeenAt<=now&&(!query.kind||r.kind===query.kind)&&(!query.speciesId||r.speciesId===query.speciesId)&&(!query.rulesVersion||r.rulesVersion===query.rulesVersion));
 const groups=new Map();
 for(const r of selected){
  // Never mix different rules, reviewed scopes or grid revisions.
  const key=JSON.stringify([r.kind,r.speciesId,r.rulesVersion,r.scope,r.scopeVersion,r.point]);
  const old=groups.get(key)||{key,kind:r.kind,speciesId:r.speciesId,rulesVersion:r.rulesVersion,scope:r.scope,scopeVersion:r.scopeVersion,point:r.point,occurrences:0,lastSeenAt:0};
  old.occurrences++;old.lastSeenAt=Math.max(old.lastSeenAt,r.firstSeenAt);groups.set(key,old);
 }
 return {days,totalReviewedOccurrences:selected.length,locations:[...groups.values()].sort((a,b)=>b.occurrences-a.occurrences||b.lastSeenAt-a.lastSeenAt||a.key.localeCompare(b.key)),coverage:'historical reviewed sightings only; missing sightings and reporting bias unknown',prediction:false};
}
// Compare only route-engine-confirmed accessible locations. Scores measure
// observations per estimated travel minute, NOT probability of a future spawn.
function scoutingOptions(analysis,routeReviews,profileId,now=Date.now()){
 if(!token(profileId))throw Error('Character required');
 const result=[];
 for(const x of analysis.locations){
  const hits=routeReviews.filter(r=>r.locationKey===x.key&&r.profileId===profileId&&r.reviewStatus==='accepted');
  if(hits.length!==1)continue;const r=hits[0];
  if(r.accessible!==true||r.pathVerified!==true||r.gridRevision!==x.point.revision||!integer(r.checkedAt,1,now)||now-r.checkedAt>120000||!integer(r.travelSeconds,0,86400)||!token(r.routeId))continue;
  result.push({location:x,routeId:r.routeId,travelSeconds:r.travelSeconds,observationsPerTravelMinute:x.occurrences/Math.max(1,r.travelSeconds/60),purpose:'optional historical scouting; no active hunt implied'});
 }
 return result.sort((a,b)=>b.observationsPerTravelMinute-a.observationsPerTravelMinute||a.travelSeconds-b.travelSeconds||a.location.key.localeCompare(b.location.key));
}
// First-seen times are not exact spawn times. Observed intervals may contain
// unreported occurrences. Keep timing descriptive until coverage can be audited.
function timingSummary(history,query,now=Date.now()){
 if(!query||!str(query.kind)||!token(query.rulesVersion)||!token(query.scopeVersion)||!['shared','channel-specific'].includes(query.scope))throw Error('Choose one reviewed event, rules version and scope');
 if(query.scope==='channel-specific'&&!integer(query.channel,1,999))throw Error('Choose the reviewed channel');
 const days=integer(query.days,1,365)?query.days:90;
 const rows=history.rows.filter(r=>r.kind===query.kind&&r.rulesVersion===query.rulesVersion&&r.scope===query.scope&&r.scopeVersion===query.scopeVersion&&(query.scope==='shared'||r.point.channel===query.channel)&&r.firstSeenAt>=now-days*day&&r.firstSeenAt<=now&&(!query.speciesId||r.speciesId===query.speciesId)).sort((a,b)=>a.firstSeenAt-b.firstSeenAt);
 const hoursUTC=Array(24).fill(0),gaps=[];
 for(let i=0;i<rows.length;i++){
  hoursUTC[new Date(rows[i].firstSeenAt).getUTCHours()]++;
  if(i>0)gaps.push(rows[i].firstSeenAt-rows[i-1].firstSeenAt);
 }
 gaps.sort((a,b)=>a-b);
 const median=gaps.length?(gaps[Math.floor((gaps.length-1)/2)]+gaps[Math.floor(gaps.length/2)])/2:null;
 return {sampleSize:rows.length,days,hoursUTC,firstSeenGapCount:gaps.length,medianFirstSeenGapMs:median,minFirstSeenGapMs:gaps[0]??null,maxFirstSeenGapMs:gaps.at(-1)??null,lastFirstSeenAt:rows.at(-1)?.firstSeenAt??null,coverage:'unknown completeness; first-seen times only',prediction:false,nextSpawnAt:null};
}
function localLocations(reports,query={},now=Date.now()){
 const days=integer(query.days,1,365)?query.days:90,kind=query.kind||'all',region=query.region||'all',term=typeof query.term==='string'?normalize(query.term).slice(0,100):'';
 const grouped=new Map(),ids=new Set(),seenIds=new Map();
 for(const r of reports)seenIds.set(r?.id,(seenIds.get(r?.id)||0)+1);
 for(const r of reports){
  const t=r?.tile;
  if(r?.scope!=='private-local'||!token(r.id)||seenIds.get(r.id)!==1||!str(r.label)||!str(r.area)||!str(r.region)||!str(r.kind)||!str(t?.mapId)||!str(t?.revision)||!integer(t?.col,0,199)||!integer(t?.row,0,199)||!integer(r.observedAt,Math.max(1,now-days*day),now)||kind!=='all'&&r.kind!==kind||region!=='all'&&r.region!==region||term&&![r.label,r.area,t.floor].some(v=>typeof v==='string'&&normalize(v).includes(term)))continue;
  const key=JSON.stringify([r.kind,normalize(r.label),r.region,r.area,t.mapId,t.revision,t.floor,t.col,t.row,r.channel]);
  const old=grouped.get(key)||{key,kind:r.kind,label:r.label,region:r.region,area:r.area,mapId:t.mapId,revision:t.revision,floor:t.floor,col:t.col,row:t.row,channel:r.channel,reports:0,lastSeenAt:0};
  old.reports++;old.lastSeenAt=Math.max(old.lastSeenAt,r.observedAt);grouped.set(key,old);ids.add(r.id);
 }
 return {days,totalReports:ids.size,locations:[...grouped.values()].sort((a,b)=>b.reports-a.reports||b.lastSeenAt-a.lastSeenAt||a.key.localeCompare(b.key)),coverage:'private reports; duplicates across channels or map revisions may remain',prediction:false};
}
return {canonicalHistory,historicalLocations,scoutingOptions,localLocations,timingSummary};
});
