/* Reviewed local tile reports and a pure, server-side community confirmation policy.
 * No network, game access, private map export, or live ingestion. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-events.js'):V5Events,typeof module==='object'&&module.exports?require('./v5-hunt-scope.js'):V5HuntScope);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5TileCallouts=a})(globalThis,function(E,S){
'use strict';
const valid=(v,n=120)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(v);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const clock=(v,now)=>{if(!Number.isSafeInteger(v)||v<=0||v>now)throw Error('Invalid observation time');return v};
function grid(g,p){
 if(!g||!Number.isInteger(g.cols)||!Number.isInteger(g.rows)||g.cols<1||g.rows<1||g.cols>200||g.rows>200||g.cols*g.rows>20000||!Number.isInteger(p?.col)||!Number.isInteger(p?.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows)throw Error('Choose an exact tile inside a reviewed grid');
 return {col:p.col,row:p.row};
}
function localReport(map,point,input,now=Date.now()){
 if(!map||!valid(map.id)||!valid(map.tileGrid?.revision)||input.confirmed!==true||!valid(input.label,100)||!id(input.id))throw Error('Confirm a sighting on a versioned local grid');
 const p=grid(map.tileGrid,point),r=E.report({...input,region:map.region,area:map.title},now);
 return {...r,id:input.id,tile:{mapId:map.id,revision:map.tileGrid.revision,floor:map.floor||'',...p},scope:'private-local'};
}
function canonical(report,binding,registry,now=Date.now()){
 if(!report||report.scope!=='private-local'||!binding||binding.reviewed!==true||binding.mapId!==report.tile?.mapId||binding.localRevision!==report.tile.revision)throw Error('Local map must be aligned to a reviewed canonical grid');
 const maps=registry.filter(x=>x.id===binding.gridId&&x.revision===binding.gridRevision&&x.approved===true);
 const m=maps[0];if(maps.length!==1||!id(m.id)||!id(m.revision)||!id(m.areaId)||m.region!==report.region||!valid(m.floor)||!Number.isInteger(binding.offsetCol)||!Number.isInteger(binding.offsetRow))throw Error('Canonical grid alignment is unresolved');
 const p=grid(m,{col:report.tile.col+binding.offsetCol,row:report.tile.row+binding.offsetRow});
 return publicReport({id:report.id,kind:report.kind,region:m.region,areaId:m.areaId,gridId:m.id,revision:m.revision,floor:m.floor,...p,label:report.label,channel:report.channel,observedAt:report.observedAt,expiresAt:report.expiresAt},registry,now);
}
function publicReport(r,registry,now=Date.now()){
 const fields=['id','kind','region','areaId','gridId','revision','floor','col','row','label','channel','observedAt','expiresAt'];
 if(!r||Object.keys(r).length!==fields.length||fields.some(k=>!Object.hasOwn(r,k))||!id(r.id)||!E.TYPES.includes(r.kind)||!E.REGIONS.includes(r.region)||!valid(r.label,100)||!Number.isInteger(r.channel)||r.channel<1||r.channel>999)throw Error('A shared sighting requires exact identity and known channel');
 const matches=registry.filter(x=>x.approved===true&&x.id===r.gridId&&x.revision===r.revision&&x.areaId===r.areaId&&x.region===r.region&&x.floor===r.floor);
 if(matches.length!==1)throw Error('Unknown canonical grid or revision');
 grid(matches[0],r);clock(r.observedAt,now);
 if(now-r.observedAt>30*60000||r.expiresAt!==null&&(!Number.isSafeInteger(r.expiresAt)||r.expiresAt<=now||r.expiresAt<r.observedAt))throw Error('Sighting stale or expired');
 return Object.fromEntries(fields.map(k=>[k,k==='label'?r[k].trim():r[k]]));
}
const locationKey=(r,scope='unknown')=>S.eventKey(r,scope);
// Service-owned policy; these defaults are product choices, not game rules.
const defaultPolicy=Object.freeze({goneThreshold:7,presentThreshold:2,freshMs:15*60000});
function policy(p=defaultPolicy){
 if(!Number.isInteger(p.goneThreshold)||p.goneThreshold<4||p.goneThreshold>20||!Number.isInteger(p.presentThreshold)||p.presentThreshold<2||p.presentThreshold>20||!Number.isSafeInteger(p.freshMs)||p.freshMs<60000||p.freshMs>30*60000)throw Error('Invalid trusted hunt policy');
 return p;
}
// The service must resolve this context from its private reviewed-evidence store.
// Never populate records from the client body. Selecting a map tile is not presence.
function requirePresence(context,actor,report,actionId,groupId,result,at,registry,now){
 const rows=Array.isArray(context?.records)?context.records:[],hits=rows.filter(x=>x.id===context?.receiptId);
 const q=hits[0];
 if(hits.length!==1||!id(q.id)||q.status!=='accepted'||!['reviewed-screenshot','reviewed-official-export','reviewed-authorized-observation'].includes(q.source)||!id(q.reviewerId)||q.reviewerId===actor.subject||q.subject!==actor.subject||q.actionId!==actionId||q.groupId!==groupId||q.result!==result||q.observedAt!==at||!Number.isSafeInteger(q.reviewedAt)||q.reviewedAt<at||q.reviewedAt>now||now-at>120000||q.identityVerified!==true||q.targetTileChecked!==true)throw Error('Fresh independently reviewed in-zone evidence required');
 if(result==='absent'&&q.personalOpportunityAvailable!==true)throw Error('A completed, exhausted or inaccessible personal encounter cannot establish hunt disappearance');
 const keys=['region','areaId','gridId','revision','floor','channel'];
 if(!q.position||!keys.every(k=>q.position[k]===report[k])||!q.target||locationKey(q.target)!==locationKey(report))throw Error('Presence evidence must match the exact area, floor, channel, grid revision and sighting tile');
 const m=registry.filter(x=>x.approved===true&&x.id===report.gridId&&x.revision===report.revision&&x.areaId===report.areaId&&x.region===report.region&&x.floor===report.floor);
 if(m.length!==1)throw Error('Unknown reviewed zone');grid(m[0],q.position);
 return q.id;
}
function votes(g){return g.votes||[...g.subjects.map(subject=>({subject,result:'present',at:g.lastAt})),...g.absent.map(subject=>({subject,result:'absent',at:g.lastAt}))]}
function withVote(g,subject,result,at,p=defaultPolicy,now=at,channel=null){
 p=policy(p);const old=votes(g),prior=old.find(v=>v.subject===subject);
 if(prior&&at<prior.at)throw Error('Cannot replace a newer observation with an older one');
 if(prior&&at===prior.at&&prior.result!==result)throw Error('Conflicting observation at same time');
 const next=[...old.filter(v=>v.subject!==subject),{subject,result,at,channel}],lastAt=result==='present'?Math.max(g.lastAt,at):g.lastAt;
 // Absences must be recent and at or after the latest positive sighting.
 const gone=next.filter(v=>v.result==='absent'&&v.at>=lastAt&&v.at>=now-p.freshMs);
 const endedAt=gone.length>=p.goneThreshold?Math.max(...gone.map(v=>v.at)):null;
 return {...g,votes:next,lastAt,everConfirmed:g.everConfirmed===true||next.filter(v=>v.result==='present'&&v.at>=now-p.freshMs).length>=p.presentThreshold,subjects:next.filter(v=>v.result==='present').map(v=>v.subject),absent:next.filter(v=>v.result==='absent').map(v=>v.subject),endedAt,endedReason:endedAt?'community-not-found':null};
}
const blank=()=>({groups:[],receipts:[]});
function submit(state,input,actor,registry,now=Date.now(),p=defaultPolicy,presence=null){
 policy(p);
 if(actor?.authenticated!==true||actor.botVerified!==true||!id(actor.subject))throw Error('Verified independent account required');
 const r=publicReport(input,registry,now),recent=state.receipts.filter(x=>now-x.at<86400000),subject=actor.subject,signature=JSON.stringify(r);
 const old=recent.find(x=>x.subject===subject&&x.id===r.id);
 if(old){if(old.signature!==signature)throw Error('Conflicting replay');return {state,groupId:old.groupId,replayed:true}}
 if(recent.filter(x=>x.subject===subject&&now-x.at<3600000).length>=10||recent.filter(x=>x.subject===subject).length>=40||recent.length>=10000)throw Error('Sighting rate limit reached');
 const receiptId=requirePresence(presence,actor,r,r.id,null,'present',r.observedAt,registry,now);
 if(recent.some(x=>x.presenceReceiptId===receiptId))throw Error('Presence receipt already used');
 const scope=S.scopeFor(r,registry),key=locationKey(r,scope.scope);
 const receipt=presence.records.find(x=>x.id===receiptId);
 // A shared channel scope establishes spatial equivalence, not spawn identity.
 // Do not infer a new occurrence just because the previous sighting became stale.
 const candidates=state.groups.filter(g=>g.key===key&&g.scope===scope.scope&&g.scopeVersion===scope.version&&!g.endedAt&&(g.report.expiresAt===null||g.report.expiresAt>r.observedAt));
 const linked=receipt.occurrenceLinkVerified===true&&id(receipt.sameOccurrenceGroupId);
 const target=linked?candidates.find(g=>g.id===receipt.sameOccurrenceGroupId):null;
 if(linked&&(!target||r.observedAt<target.firstAt||now-target.lastAt>p.freshMs))throw Error('Same occurrence link is unresolved or stale; review before merging');
 if(!target&&candidates.length)throw Error('Matching open hunt exists; confirm the same occurrence or review its end before creating another');
 if(target&&candidates.length!==1)throw Error('Ambiguous matching hunt records require independent reconciliation');
 if(state.groups.some(g=>g.key===key&&g.scope===scope.scope&&g.scopeVersion===scope.version&&(g.firstAt>r.observedAt||g.endedAt&&g.endedAt>r.observedAt)))throw Error('Observation predates a later hunt or its confirmed end');
 if(!target&&state.groups.length>=5000)throw Error('Community group limit');
 const groupId=target?.id||'tile-'+(state.groups.length+1);
 const next=target?withVote(target,subject,'present',r.observedAt,p,now,r.channel):{id:groupId,key,scope:scope.scope,scopeVersion:scope.version,report:r,firstAt:r.observedAt,lastAt:r.observedAt,subjects:[subject],absent:[],votes:[{subject,result:'present',at:r.observedAt,channel:r.channel}],endedAt:null,endedReason:null};
 return {state:{groups:target?state.groups.map(g=>g===target?next:g):[...state.groups,next],receipts:[...recent,{subject,id:r.id,signature,at:now,groupId,presenceReceiptId:receiptId}]},groupId,replayed:false};
}
function confirm(state,groupId,input,actor,registry,now=Date.now(),p=defaultPolicy,presence=null){
 policy(p);
 if(actor?.authenticated!==true||actor.botVerified!==true||!id(actor.subject)||input.confirmed!==true||!['present','absent'].includes(input.result)||!id(input.id))throw Error('Independent reviewed confirmation required');
 const g=state.groups.find(x=>x.id===groupId);if(!g)throw Error('Unknown sighting');
 const at=clock(input.observedAt,now);if(at<g.firstAt||now-at>p.freshMs||now-g.lastAt>p.freshMs||g.report.expiresAt!==null&&g.report.expiresAt<=now)throw Error('Sighting needs a new observation');
 const scope=S.scopeFor(g.report,registry);
 if((g.scope??'unknown')!==scope.scope||(g.scopeVersion??null)!==scope.version)throw Error('Hunt scope changed; review new sighting');
 const expected=publicReport({...g.report,id:input.id,observedAt:at,channel:scope.scope==='shared'?input.location?.channel:g.report.channel},registry,now);
 if(!input.location||locationKey(input.location,scope.scope)!==locationKey(expected,scope.scope)||input.location.channel!==expected.channel)throw Error('Confirm the same event, tile and reviewed channel scope');
 const recent=state.receipts.filter(x=>now-x.at<86400000),subject=actor.subject,signature=JSON.stringify([groupId,input.result,at,locationKey(expected)]);
 const prior=recent.find(x=>x.subject===subject&&x.id===input.id);
 if(prior){if(prior.signature!==signature)throw Error('Conflicting replay');return state}
 if(recent.filter(x=>x.subject===subject&&now-x.at<3600000).length>=10||recent.filter(x=>x.subject===subject).length>=40||recent.length>=10000)throw Error('Confirmation rate limit reached');
 if(g.endedAt)throw Error('Hunt ended; report a new sighting instead');
 const receiptId=requirePresence(presence,actor,expected,input.id,groupId,input.result,at,registry,now);
 if(recent.some(x=>x.presenceReceiptId===receiptId))throw Error('Presence receipt already used');
 const n=withVote(g,subject,input.result,at,p,now,expected.channel);
 return {groups:state.groups.map(x=>x===g?n:x),receipts:[...recent,{subject,id:input.id,signature,at:now,groupId,presenceReceiptId:receiptId}]};
}
function summary(g,now=Date.now(),p=defaultPolicy){
 p=policy(p);
 const recent=votes(g).filter(v=>v.at<=now&&now-v.at<=p.freshMs),present=recent.filter(v=>v.result==='present'),absent=recent.filter(v=>v.result==='absent'&&v.at>=g.lastAt);
 const expired=g.report.expiresAt!==null&&g.report.expiresAt<=now,stale=now-g.lastAt>p.freshMs||expired;
 return {id:g.id,report:g.report,scope:g.scope??'unknown',scopeVersion:g.scopeVersion??null,firstAt:g.firstAt,lastAt:g.lastAt,endedAt:g.endedAt??null,observedChannels:[...new Set(present.map(v=>v.channel).filter(Number.isInteger))].sort((a,b)=>a-b),confirmations:present.length,notFound:absent.length,goneThreshold:p.goneThreshold,status:g.endedAt?(g.scope==='shared'?'inactive':g.scope==='channel-specific'?'inactive-on-channel':'inactive-on-reported-channel-scope-unverified'):stale?'stale':absent.length?'conflicting-observations':present.length>=p.presentThreshold?'independently-reported':'single-report'};
}
// Retain the most recent independently confirmed Alpha until another one is
// independently confirmed. Other event types can have multiple concurrent slots.
function huntSlots(groups,now=Date.now(),p=defaultPolicy){
 const slots=new Map();
 for(const g of groups){
  const r=g.report,key=r.kind==='Alpha'&&g.scope==='shared'?'Alpha':JSON.stringify([r.kind,r.kind==='Alpha'?null:r.region,r.kind==='Alpha'?null:r.areaId,r.kind==='Alpha'?null:r.floor,g.scope==='shared'?null:r.channel,r.kind==='Alpha'?null:r.label.toLowerCase()]);
  const a=slots.get(key)||[];a.push(g);slots.set(key,a);
 }
 return [...slots].map(([slot,a])=>{
  a.sort((x,y)=>y.firstAt-x.firstAt||y.id.localeCompare(x.id));
  // A previously confirmed hunt remains a valid historical card after votes age.
  const confirmed=a.filter(g=>g.everConfirmed===true||!g.votes&&votes(g).filter(v=>v.result==='present').length>=p.presentThreshold);
  const current=confirmed[0]||a[0];
  return {slot,current:summary(current,now,p),pending:a.filter(g=>g.firstAt>=current.firstAt&&g!==current).map(g=>summary(g,now,p)),historyCount:a.length-1};
 });
}
// One source of truth for Callouts, Sightings and Rotating encounters.
// Local observations are private, never counted as independent community votes.
function localStatus(r,result,now=Date.now()){
 if(r.scope!=='private-local'||!['present','absent'].includes(result)||!Number.isSafeInteger(now)||now<r.observedAt||now<(r.localCheckedAt??r.observedAt))throw Error('Confirm actual local observation');
 if(r.endedAt||r.expiresAt!==null&&r.expiresAt<=now)throw Error('Ended or expired sighting requires a new report');
 return {...r,localCheckedAt:now,localResult:result,endedAt:result==='absent'?now:null};
}
// A repeated local observation is not a new spawn. Never infer a reset
// from a time gap, a channel change, or matching species alone.
function localIdentity(r){
 const t=r?.tile;if(!t||r.scope!=='private-local'||!valid(r.label,100))return null;
 return JSON.stringify([r.kind,r.region,r.area,t.mapId,t.revision,t.floor,t.col,t.row,r.channel,r.label.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')]);
}
function localMatches(rows,candidate){
 const key=localIdentity(candidate);
 return key===null?[]:rows.filter(r=>localIdentity(r)===key&&r.observedAt<=candidate.observedAt);
}
function saveLocalSighting(rows,candidate,input,now=Date.now()){
 if(!Array.isArray(rows)||!id(candidate?.id)||localIdentity(candidate)===null||input?.confirmed!==true||!['same','new'].includes(input.occurrence))throw Error('Confirm whether this is the same hunt or a genuinely new occurrence');
 clock(candidate.observedAt,now);
 const matches=localMatches(rows,candidate);
 if(input.occurrence==='same'){
  const hits=matches.filter(r=>r.id===input.previousId),r=hits[0];
  if(hits.length!==1||r.endedAt||r.expiresAt!=null&&candidate.observedAt>=r.expiresAt)throw Error('Choose the same open hunt with matching tile, grid, species and channel');
  if(candidate.observedAt<(r.localCheckedAt??r.observedAt))throw Error('Observation predates the latest check');
  return {rows:rows.map(x=>x===r?localStatus(r,'present',candidate.observedAt):x),sightingId:r.id,reused:true};
 }
 if(rows.some(r=>r.id===candidate.id)||rows.length>=500)throw Error('Duplicate sighting ID or local report limit');
 if(rows.some(r=>localIdentity(r)===localIdentity(candidate)&&(r.observedAt>candidate.observedAt||Math.max(r.endedAt??0,r.localCheckedAt??0)>candidate.observedAt||(!r.endedAt&&(r.expiresAt==null||r.expiresAt>candidate.observedAt)))))throw Error('An open or later matching hunt already exists. Recheck it or review its end before recording a new occurrence');
 return {rows:[...rows,candidate],sightingId:candidate.id,reused:false};
}
function localSlots(rows,now=Date.now()){
 const current=new Map();
 for(const x of rotationRows(rows,now)){
  const r=x.report,k=r.kind==='Alpha'?'Alpha':JSON.stringify([r.kind,r.region,r.area,r.tile.floor,r.channel,r.label.toLowerCase()]);
  if(!current.has(k))current.set(k,x);
 }
 return [...current.values()];
}
function rotationRows(rows,now=Date.now()){
 return rows.filter(r=>r.scope==='private-local'&&Number.isSafeInteger(r.observedAt)&&r.observedAt<=now).slice().sort((a,b)=>b.observedAt-a.observedAt).map(r=>({report:r,status:r.endedAt?'ended':r.expiresAt!==null&&r.expiresAt<=now?'expired':now-(r.localCheckedAt??r.observedAt)>15*60000?'stale':r.expiresAt===null?'recent-sighting-expiry-unknown':'within-reported-window'}));
}
// Bounded, searchable historical sightings; do not infer that a replaced report ended.
function localHistory(rows,query={},now=Date.now()){
 const current=new Set(localSlots(rows,now).map(x=>x.report.id)),kind=query.kind||'all',region=query.region||'all';
 const term=typeof query.term==='string'?query.term.normalize('NFKC').trim().toLowerCase().slice(0,100):'';
 const filtered=rotationRows(rows,now).filter(x=>{
  const r=x.report;return !current.has(r.id)&&(kind==='all'||r.kind===kind)&&(region==='all'||r.region===region)&&(!term||[r.label,r.area,r.tile?.floor].some(v=>typeof v==='string'&&v.normalize('NFKC').toLowerCase().includes(term)));
 });
 const pageSize=20,pageCount=Math.max(1,Math.ceil(filtered.length/pageSize)),page=Math.max(0,Math.min(pageCount-1,Number.isInteger(query.page)?query.page:0));
 return {rows:filtered.slice(page*pageSize,(page+1)*pageSize),total:filtered.length,page,pageCount};
}
function chatText(r,now=Date.now()){
 const row=rotationRows([r],now)[0];
 if(!row||!['recent-sighting-expiry-unknown','within-reported-window'].includes(row.status)||!valid(r.label,100)||!valid(r.area)||!E.TYPES.includes(r.kind)||!E.REGIONS.includes(r.region)||r.tile.floor&&!valid(r.tile.floor))throw Error('Review a fresh sighting before copying');
 if(r.channel!==null&&(!Number.isInteger(r.channel)||r.channel<1||r.channel>999))throw Error('Invalid channel');
 // Private crop coordinates are not globally comparable. Use human-readable area/floor.
 return [r.kind+': '+r.label,r.region+' - '+r.area+(r.tile.floor?' ('+r.tile.floor+')':''),r.channel===null?'CH unknown':'CH '+r.channel,'Seen '+new Date(r.localCheckedAt??r.observedAt).toISOString().slice(11,16)+' UTC',r.expiresAt===null?'Expiry unknown':'Est. ends '+new Date(r.expiresAt).toISOString().slice(11,16)+' UTC'].join(' | ');
}
return {localReport,canonical,publicReport,locationKey,blank,submit,confirm,summary,rotationRows,chatText,defaultPolicy,huntSlots,localStatus,localSlots,localMatches,saveLocalSighting,localHistory};
});
