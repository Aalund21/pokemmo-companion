/* Private encounter observations, linked to a reviewed sighting.
 * Raw logs, actor names and private individual records are never shared. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5EncounterReview=a})(globalThis,function(){
'use strict';
const natures=['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
const statKeys=['hp','atk','def','spa','spd','spe'],genders=['male','female','genderless'];
const text=(v,n=120)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[\x00-\x1f\x7f]/.test(v);
const time=(at,now)=>{if(!Number.isSafeInteger(at)||at<=0||at>now)throw Error('Invalid reviewed observation time');return at};
const fieldInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const ALPHA_FLEE_MS=120000;
// Official Oct 15/20 2022 changelog: retry after loss; fleeing incurs 2 min,
// not whiteout. Do not equate unspecified escape or ordinary swarm with fleeing.
const alphaRuleSource='https://forums.pokemmo.com/index.php?/topic/150494-changelog-15102022-pokemmos-10th-anniversary-part-3/';
const alphaTarget=(sighting,row)=>sighting.kind==='Alpha'&&row.alphaTarget===true;
function alphaRetry(sighting,rows,now){
 if(sighting.kind!=='Alpha')return null;
 const ended=rows.filter(x=>alphaTarget(sighting,x)&&x.status==='ended'&&Number.isSafeInteger(x.endedAt)&&x.endedAt<=now).sort((a,b)=>b.endedAt-a.endedAt);
 if(ended.some(x=>x.outcome==='caught'))return {state:'alpha-caught',completedAt:ended.find(x=>x.outcome==='caught').endedAt};
 const last=ended[0];if(!last)return null;
 if(last.outcome==='player-fled'){
  const retryAt=last.endedAt+ALPHA_FLEE_MS;
  return {state:now<retryAt?'retry-cooldown':'retry-available',retryAt};
 }
 if(last.outcome==='player-lost')return {state:'retry-available',retryAt:last.endedAt};
 if(last.outcome==='fainted')return {state:'retry-check',retryAt:null};
 return null;
}
function start(rows,sighting,input,species,now=Date.now()){
 if(!Array.isArray(rows)||rows.length>=1000||!sighting?.id||!text(input.id)||input.confirmed!==true||!text(input.evidence)||!Number.isInteger(input.speciesId)||species.filter(x=>x.id===input.speciesId).length!==1)throw Error('Confirm the exact encountered Pokémon and sighting');
 const at=time(input.at,now);
 if(at<sighting.observedAt||sighting.endedAt&&at>=sighting.endedAt||sighting.expiresAt!==null&&sighting.expiresAt!==undefined&&at>=sighting.expiresAt)throw Error('Encounter start is outside the reviewed sighting window');
 if(rows.some(x=>x.status==='active'||x.id===input.id))throw Error('Finish existing encounter or use a new identifier');
 const sameRows=rows.filter(x=>x.sightingId===sighting.id);
 if(sameRows.some(x=>x.endedAt>at))throw Error('Encounter overlaps a later recorded battle');
 const retry=alphaRetry(sighting,sameRows,at);
 if(retry?.state==='alpha-caught'||retry?.state==='retry-cooldown')throw Error('Alpha already captured or retry cooldown not finished');
 if(input.level!==null&&input.level!==undefined&&!fieldInt(input.level,1,100))throw Error('Invalid observed encounter level');
 const exactAlpha=sighting.kind==='Alpha'&&input.alphaTargetConfirmed===true&&String(sighting.label||'').normalize('NFKC').trim().replace(/^Alpha\s+/i,'').toLowerCase()===species.find(x=>x.id===input.speciesId).name.normalize('NFKC').trim().toLowerCase();
 if(sighting.kind==='Alpha'&&input.alphaTargetConfirmed===true&&!exactAlpha)throw Error('Alpha identity does not match sighting');
 return [...rows,{id:input.id,sightingId:sighting.id,alphaTarget:exactAlpha,speciesId:input.speciesId,level:input.level??null,startedAt:at,status:'active',moves:[],outcome:null,endedAt:null,capture:{},source:'reviewed-local-observation',competitiveStatus:'not-verified'}];
}
function update(rows,id,fn){const i=rows.findIndex(x=>x.id===id);if(i<0)throw Error('Unknown encounter');const n=fn(rows[i]);return n===rows[i]?rows:rows.map((x,j)=>j===i?n:x)}
function move(rows,id,input,moves,now=Date.now()){
 return update(rows,id,x=>{
  const at=time(input.at,now);
  if(x.status!=='active'||at<x.startedAt||input.confirmed!==true||input.actorConfirmed!==true||!text(input.evidence)||!Number.isInteger(input.moveId)||moves.filter(m=>m.id===input.moveId).length!==1)throw Error('Confirm move used by this exact encountered Pokémon');
  if(x.moves.some(m=>m.id===input.moveId))return x;
  if(x.moves.length>=64)throw Error('Move observation limit reached');
  return {...x,moves:[...x.moves,{id:input.moveId,at,source:'reviewed-opponent-move'}]};
 });
}
// Battle-only observations. An incomplete transcript cannot establish an
// absolute stage. A reviewed snapshot is exact only at its observation time.
const stageKeys=['atk','def','spa','spd','spe','acc','eva'];
function battleObservation(rows,id,input,now=Date.now()){
 return update(rows,id,x=>{
  const at=time(input.at,now);
  if(x.status!=='active'||x.alphaTarget!==true||at<x.startedAt||input.confirmed!==true||input.actorConfirmed!==true||!text(input.evidence))throw Error('Confirm observation of this exact active Alpha');
  const old=x.battleObservations||[];
  let event={kind:input.kind,at,source:'reviewed-alpha-battle'};
  if(input.kind==='stat-change'){
   if(!Array.isArray(input.stats)||!input.stats.length||input.stats.length>stageKeys.length||new Set(input.stats).size!==input.stats.length||input.stats.some(k=>!stageKeys.includes(k))||!fieldInt(input.delta,-3,3)||input.delta===0)throw Error('Invalid observed stat-stage change');
   event={...event,stats:stageKeys.filter(k=>input.stats.includes(k)),delta:input.delta};
  }else if(input.kind==='stage-snapshot'){
   if(!input.stages||!Object.keys(input.stages).length||Object.entries(input.stages).some(([k,v])=>!stageKeys.includes(k)||!fieldInt(v,-6,6)))throw Error('Only explicitly visible stages between -6 and +6 can be reviewed');
   event={...event,stages:Object.fromEntries(stageKeys.filter(k=>Object.hasOwn(input.stages,k)).map(k=>[k,input.stages[k]]))};
  }else if(!['alpha-wild-might','capture-break-free'].includes(input.kind))throw Error('Unknown Alpha battle observation');
  // Identical text at the same displayed second is conservatively deduplicated.
  if(old.some(v=>JSON.stringify(v)===JSON.stringify(event)))return x;
  if(old.length>=300)throw Error('Battle observation limit reached');
  if(old.some(v=>v.at===at&&v.kind==='stage-snapshot'&&event.kind==='stage-snapshot'&&Object.keys(v.stages).some(k=>Object.hasOwn(event.stages,k)&&v.stages[k]!==event.stages[k])))throw Error('Conflicting stage snapshots');
  return {...x,battleObservations:[...old,event].sort((a,b)=>a.at-b.at)};
 });
}
function battleSummary(x){
 const rows=x.battleObservations||[],reportedChanges=Object.fromEntries(stageKeys.map(k=>[k,0])),lastObserved={};
 for(const q of rows){
  if(q.kind==='stat-change')for(const k of q.stats){reportedChanges[k]+=q.delta;if(lastObserved[k]&&q.at>=lastObserved[k].at)lastObserved[k]={...lastObserved[k],subsequentChange:true};}
  if(q.kind==='stage-snapshot')for(const [k,v] of Object.entries(q.stages))lastObserved[k]={value:v,at:q.at,subsequentChange:rows.some(t=>t.kind==='stat-change'&&t.at>=q.at&&t.stats.includes(k))};
 }
 return {reportedChanges,lastObserved,failedCaptureMessages:rows.filter(q=>q.kind==='capture-break-free').length,wildMightMessages:rows.filter(q=>q.kind==='alpha-wild-might').length,observations:rows.length,currentStagesKnown:false,notice:'Observed messages may be incomplete. Net reported changes are not absolute stages or IVs.'};
}
function finish(rows,id,input,now=Date.now()){
 return update(rows,id,x=>{
  const at=time(input.at,now);
  if(x.status!=='active'||input.confirmed!==true||!text(input.evidence)||!['caught','fainted','escaped','player-lost','player-fled','other-ended'].includes(input.outcome)||at<x.startedAt||x.moves.some(m=>m.at>at)||(x.battleObservations||[]).some(m=>m.at>at))throw Error('Confirm actual battle ending and outcome');
  return {...x,status:'ended',endedAt:at,outcome:input.outcome};
 });
}
function catchCandidate(event,encounter){
 return event?.source==='reviewed-local-log'&&event.kind==='catch'&&String(event.targetId)===String(encounter.speciesId)&&Number.isSafeInteger(event.at)&&event.at>=encounter.startedAt&&encounter.status==='active'?{at:event.at,outcome:'caught',confirmed:false,evidence:'Reviewed catch event; confirm same encounter'}:null;
}
function missing(x){
 if(x.status!=='ended')return [];
 const out=[];if(x.level===null)out.push('level');
 if(x.outcome==='caught'){
  for(const k of ['nature','ability','gender','shiny','alpha'])if(!Object.hasOwn(x.capture,k))out.push(k);
  for(const k of statKeys)if(!Object.hasOwn(x.capture.ivs||{},k))out.push('iv:'+k);
 }
 return out;
}
function details(rows,id,input,now=Date.now()){
 return update(rows,id,x=>{
  if(x.status!=='ended'||input.confirmed!==true||!text(input.evidence))throw Error('Confirm actual post-battle details');
  time(input.at,now);if(input.at<x.endedAt)throw Error('Review must follow battle end');
  const next={...x,competitiveStatus:'not-verified',capture:{...x.capture,ivs:{...x.capture.ivs}},captureDetailsSource:'personal-unranked-notes'};
  if(input.level!==undefined){if(!fieldInt(input.level,1,100)||x.level!==null&&x.level!==input.level)throw Error('Level conflict');next.level=input.level}
  const data=input.capture||{},allowed=['nature','ability','gender','shiny','alpha','ivs'];
  if(Object.keys(data).some(k=>!allowed.includes(k))||Object.keys(data).length&&x.outcome!=='caught')throw Error('Individual details require an actual catch');
  for(const k of allowed.filter(k=>k!=='ivs'&&Object.hasOwn(data,k))){
   const v=data[k];if(k==='nature'&&!natures.includes(v)||k==='ability'&&!text(v)||k==='gender'&&!genders.includes(v)||['shiny','alpha'].includes(k)&&typeof v!=='boolean')throw Error('Invalid '+k);
   if(Object.hasOwn(x.capture,k)&&x.capture[k]!==v)throw Error('Conflicting '+k+' evidence');next.capture[k]=v;
  }
  for(const [k,v] of Object.entries(data.ivs||{})){if(!statKeys.includes(k)||!fieldInt(v,0,31)||Object.hasOwn(next.capture.ivs,k)&&next.capture.ivs[k]!==v)throw Error('Invalid or conflicting IV');next.capture.ivs[k]=v}
  return next;
 });
}
function publicObservation(x,explicitShare){
 if(explicitShare!==true||x.status!=='ended')throw Error('Review and consent required');
 // Species/observed move facts only; never individual nature, IVs, gender, raw logs or private sighting IDs.
 return {speciesId:x.speciesId,observedLevel:x.level,observedMoveIds:x.moves.map(m=>m.id),outcome:x.outcome,observedAt:x.endedAt};
}
// Personal availability is separate from public hunt status and competitive credit.
const personalKinds=['Alpha','Swarm','Phenomenon'];
// Sighting closure is not a recorded battle outcome. Preserve an actual
// ongoing encounter even if the estimated or reviewed spawn window ends.
function encounterWindow(sighting,encounter,now=Date.now()){
 if(!sighting||encounter?.sightingId!==sighting.id||!Number.isSafeInteger(encounter.startedAt)||encounter.startedAt<sighting.observedAt||encounter.startedAt>now)return null;
 const bounds=[sighting.expiresAt,sighting.endedAt].filter(t=>Number.isSafeInteger(t)&&t>0);
 const end=bounds.length?Math.min(...bounds):null;
 const finish=encounter.status==='ended'&&Number.isSafeInteger(encounter.endedAt)&&encounter.endedAt>=encounter.startedAt&&encounter.endedAt<=now?encounter.endedAt:null;
 const startedInWindow=end===null?null:encounter.startedAt<end;
 const afterWindow=end!==null&&(finish??now)>=end;
 return {end,startedInWindow,afterWindow,state:startedInWindow===false?'start-needs-review':encounter.status==='active'?(afterWindow?'battle-open-after-sighting-end':'battle-open'):finish===null?'outcome-needs-review':afterWindow?'finished-after-sighting-end':'finished',rankStatus:'not-verified'};
}
function personalHunt(sighting,encounters=[],records=[],now=Date.now()){
 if(!sighting||!personalKinds.includes(sighting.kind))return null;
 const rows=encounters.filter(x=>x.sightingId===sighting.id&&Number.isSafeInteger(x.startedAt)&&x.startedAt>=sighting.observedAt&&x.startedAt<=now);
 const mark=records.find(x=>x.sightingId===sighting.id&&x.source==='personal-unranked-review'&&Number.isSafeInteger(x.at)&&x.at>=sighting.observedAt&&x.at<=now);
 const catches=rows.filter(x=>x.status==='ended'&&x.outcome==='caught'&&Number.isSafeInteger(x.endedAt)&&x.endedAt<=now).length;
 const retry=alphaRetry(sighting,rows,now),active=rows.find(x=>x.status==='active'),window=active?encounterWindow(sighting,active,now):null;
 const state=retry?.state==='alpha-caught'?'completed':active?(window?.afterWindow?'in-battle-after-end':'in-battle'):mark?.result==='exhausted'?'completed':sighting.endedAt||sighting.expiresAt!=null&&sighting.expiresAt<=now?'hunt-ended':retry?.state|| (mark?.result==='remaining'&&rows.every(x=>!x.endedAt||x.endedAt<=mark.at)?'remaining':rows.some(x=>x.status==='ended')?'check-remaining':'not-recorded');
 return {state,catches,attempts:rows.length,completedAt:state==='completed'?(retry?.completedAt??mark?.at??null):null,retryAt:['retry-available','retry-cooldown'].includes(state)?retry.retryAt:null,waitForNext:state==='completed',competitive:false};
}
function reviewPersonalHunt(records,sighting,encounters,input,now=Date.now()){
 if(!Array.isArray(records)||!sighting||!personalKinds.includes(sighting.kind)||input.confirmed!==true||!['exhausted','remaining'].includes(input.result))throw Error('Confirm your actual remaining encounter opportunities');
 const at=time(input.at,now);
 if(at<sighting.observedAt||encounters.some(x=>x.sightingId===sighting.id&&(x.status==='active'||Number.isSafeInteger(x.endedAt)&&x.endedAt>at)))throw Error('Finish the battle and review the correct hunt first');
 const old=records.find(x=>x.sightingId===sighting.id);
 if(old&&at<old.at)throw Error('Cannot overwrite a newer personal observation');
 if(old&&at===old.at){if(old.result===input.result)return records;throw Error('Conflicting personal observation')}
 if(!old&&records.length>=1000)throw Error('Personal hunt history limit reached');
 return [...records.filter(x=>x.sightingId!==sighting.id),{sightingId:sighting.id,result:input.result,at,source:'personal-unranked-review'}];
}
return {natures,statKeys,genders,start,move,finish,catchCandidate,missing,details,publicObservation,personalHunt,reviewPersonalHunt,alphaRuleSource,battleObservation,battleSummary,stageKeys,encounterWindow};
});
