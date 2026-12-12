/* Explicitly reviewed events; no game access or remote publishing. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Events=a})(globalThis,function(){
'use strict';
const H=3600000,REGIONS=['Kanto','Johto','Hoenn','Sinnoh','Unova'],TYPES=['Alpha','Swarm','Phenomenon','Safari','Seasonal','Other'];
const text=(v,max)=>{const s=String(v??'').trim();if(!s||s.length>max)throw Error('Enter a valid label');return s};
function time(v,now){const t=typeof v==='number'?v:Date.parse(v);if(!Number.isFinite(t)||t<=0||t>now)throw Error('Observed time must be in the past or now');return t}
function optional(v,min,max){if(v===null||v===undefined||String(v).trim()==='')return null;const n=Number(v);if(!Number.isFinite(n)||n<min||n>max)throw Error('Invalid interval');return n}
function victory(records,activities,events,input,now=Date.now()){
 if(input.confirmed!==true)throw Error('Confirm your own completed victory');const a=activities.find(x=>x.id===input.id);if(!a||!a.eligible||!(/^(npc:|gym:)/.test(a.id))||['gym:Unova:0','gym:Kanto:7'].includes(a.id))throw Error('Select a registered individual opponent');
 const at=time(input.at,now),last=Number(records[a.id]?.last)||0;if(at<=last)return {records,events,applied:false,reason:'Existing victory is at the same or a later time; no timer changed'};
 if(events.length>=2000)throw Error('Event limit reached');
 const next={...records,[a.id]:{...records[a.id],last:at}};return {records:next,events:[...events,{kind:'victory',id:a.id,at,source:'reviewed personal event'}],applied:true,reason:'Recorded individual victory'};}
function report(input,now=Date.now()){
 if(input.confirmed!==true||!TYPES.includes(input.kind)||!REGIONS.includes(input.region))throw Error('Confirm the sighting type and region');
 const observedAt=time(input.observedAt,now),spawnAt=input.spawnAt?time(input.spawnAt,now):null;if(spawnAt!==null&&spawnAt>observedAt)throw Error('Spawn cannot be after observation');
 const durationMinutes=optional(input.durationMinutes,1,1440);if(durationMinutes!==null&&spawnAt===null)throw Error('A duration requires a known spawn time');
 const channel=optional(input.channel,1,999);if(channel!==null&&!Number.isInteger(channel))throw Error('Channel must be a whole number');
 const label=text(input.label,100),area=text(input.area,120);const expiresAt=spawnAt!==null&&durationMinutes!==null?spawnAt+durationMinutes*60000:null;
 if(expiresAt!==null&&expiresAt<observedAt)throw Error('Estimated expiry precedes observation');
 return {kind:input.kind,region:input.region,label,area,channel,observedAt,spawnAt,durationMinutes,expiresAt,endedAt:null,source:'local player report'};}
// Only explicit identical spawn and known channel can be reconciled automatically.
function addReport(rows,input,now=Date.now()){
 const r=report(input,now);
 const same=x=>x.kind===r.kind&&x.region===r.region&&x.area===r.area&&x.label===r.label&&x.channel===r.channel;
 if(['Alpha','Swarm','Phenomenon'].includes(r.kind)&&r.spawnAt!==null&&r.channel!==null){
  const hits=rows.filter(x=>same(x)&&x.spawnAt===r.spawnAt);
  if(hits.length>1)throw Error('Multiple matching spawn records; review existing sightings');
  if(hits.length===1){
   const prior=hits[0];
   if(prior.durationMinutes!==r.durationMinutes||prior.expiresAt!==r.expiresAt)throw Error('Conflicting timing for the same reported spawn; review existing sighting');
   if(prior.endedAt&&r.observedAt>=prior.endedAt)throw Error('Reported spawn already ended; review the existing sighting');
   if(r.observedAt<=prior.observedAt)return rows;
   if(prior.endedAt)throw Error('Reported spawn already ended; review the existing sighting');
   return rows.map(x=>x===prior?{...x,firstObservedAt:x.firstObservedAt??x.observedAt,observedAt:r.observedAt}:x);
  }
 }
 if(rows.some(x=>same(x)&&x.observedAt===r.observedAt))return rows;
 if(rows.length>=500)throw Error('Report limit reached');
 return [...rows,{...r,id:JSON.stringify([r.kind,r.region,r.area,r.label,r.channel,r.observedAt])}];
}
// Atlas reports have a directly entered expiry, not an inferred spawn or duration.
function addAtlasReport(rows,input,id,now=Date.now()){
 if(!Array.isArray(rows)||typeof id!=='string'||!/^[A-Za-z0-9:_-]{1,120}$/.test(id)||!['Alpha','Swarm','Phenomenon'].includes(input?.kind)||input.spawnAt!=null||input.durationMinutes!=null)throw Error('Choose a confirmed private atlas observation');
 const r=report(input,now),expiry=input.explicitExpiryAt??null;
 if(expiry!==null&&(!Number.isSafeInteger(expiry)||expiry<r.observedAt))throw Error('Invalid directly reported expiry');
 const key='atlas-observation:'+id;
 if(rows.some(x=>x.id===key)||rows.length>=500)throw Error('Duplicate sighting identity or local report limit');
 return {rows:[...rows,{...r,id:key,expiresAt:expiry,expirySource:expiry===null?'unknown':'directly-entered',source:'local atlas observation'}],id:key};
}
function endReport(rows,id,now=Date.now()){if(!rows.some(r=>r.id===id))throw Error('Unknown report');return rows.map(r=>r.id===id&&!r.endedAt?{...r,endedAt:now}:r)}
// Personal completion is independent of the reported event's availability.
function completeReport(rows,id,now=Date.now()){
 if(!Number.isFinite(now)||now<=0)throw Error('Invalid completion time');
 const r=rows.find(x=>x.id===id);
 if(!r||!['Alpha','Swarm','Phenomenon'].includes(r.kind)||now<r.observedAt)throw Error('Select a local sighting');
 return rows.map(x=>x.id===id?{...x,completedAt:x.completedAt?null:now}:x);
}
function status(r,now=Date.now()){return r.endedAt?'Reported ended':r.expiresAt===null?'Expiry unknown':r.expiresAt<=now?(r.expirySource==='directly-entered'?'Past reported expiry':'Past estimated expiry'):(r.expirySource==='directly-entered'?'Within reported window':'Within estimated window')}
function raid(input,now=Date.now()){if(input.confirmed!==true||!REGIONS.includes(input.region))throw Error('Confirm the raid outcome');const at=time(input.at,now),rewardHours=optional(input.rewardHours,.25,8760),captureHours=optional(input.captureHours,.25,8760);return {boss:text(input.boss,100),region:input.region,area:text(input.area,120),at,rewardHours,captureHours,rewardAt:rewardHours===null?null:at+rewardHours*H,captureAt:captureHours===null?null:at+captureHours*H,source:'user-entered outcome and intervals'}}
function addRaid(rows,input,now=Date.now()){const r=raid(input,now);if(rows.some(x=>x.boss===r.boss&&x.region===r.region&&x.area===r.area&&x.at===r.at))throw Error('Raid outcome already recorded');if(rows.length>=500)throw Error('Raid history limit reached');return [...rows,r]}
function raidReminders(rows){const latest=new Map();for(const r of rows){const k=JSON.stringify([r.boss,r.region,r.area]);if(!latest.has(k)||latest.get(k).at<r.at)latest.set(k,r)}return [...latest.entries()].flatMap(([k,r])=>[['rewardAt','Reward eligibility'],['captureAt','Capture eligibility']].filter(([f])=>Number.isFinite(r[f])).map(([f,label])=>({id:'reviewed-raid:'+k+':'+f+':'+r[f],name:r.boss+' — '+label+' (check in game)',at:r[f],cat:'Raids',boss:r.boss,area:r.area,region:r.region,eligibility:f})))}

function alphaCycle(reports,now=Date.now()){
 if(!Number.isFinite(now)||now<=0||!Array.isArray(reports)||reports.length>500)throw Error('Invalid Alpha cycle input');
 const span=6*H,duration=75*60000,start=Math.floor(now/span)*span,end=start+span,latestStart=end-duration;
 const recent=reports.filter(r=>r.kind==='Alpha'&&Number.isFinite(r.observedAt)&&r.observedAt<=now&&r.observedAt>=start).sort((a,b)=>b.observedAt-a.observedAt);
 const known=reports.filter(r=>r.kind==='Alpha'&&Number.isFinite(r.spawnAt)&&r.spawnAt>=start&&r.spawnAt<=now&&r.spawnAt<end);
 const identities=new Map();for(const r of known){const key=JSON.stringify([r.region,r.area,r.label,r.spawnAt]);if(!identities.has(key))identities.set(key,r)}
 const conflict=identities.size>1;
 return {start,end,latestStart,nextCycle:end,phase:now<=latestStart?'Historical possible spawn-start interval':'Historical late-cycle interval',observations:recent.length,knownSpawnReports:known.length,distinctKnownSpawns:identities.size,conflict,latest:recent[0]||null,source:'Historical six-hour UTC cycle and 75-minute duration; not verified live',notice:'A possible start window is not a scheduled spawn. Local observations may be delayed, inaccurate or incomplete; absence of a report never proves no Alpha has spawned. No alerts are generated from this model.'};
}

return {alphaCycle,REGIONS,TYPES,victory,report,addReport,addAtlasReport,endReport,completeReport,status,raid,addRaid,raidReminders};
});
