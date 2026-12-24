/* Run-scoped story evidence. No live reading or inferred NPC/battle completion. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5StoryEvidence=api})(globalThis,function(){
'use strict';
const label=v=>typeof v==='string'&&v.trim()&&v.length<=240&&!/[\x00-\x1f\x7f]/.test(v);
const date=(v,now)=>{const n=typeof v==='number'?v:Date.parse(v);if(!Number.isSafeInteger(n)||n<=0||n>now)throw Error('Confirm actual observation time');return n};
function rows(history,run){if(!Array.isArray(history)||!label(run?.id))throw Error('Select a challenge run');return history.filter(x=>x.runId===run.id)}
function checks(history,run){return Object.fromEntries(rows(history,run).filter(x=>['trainer-victory','item-collected'].includes(x.kind)).map(x=>[x.objective,true]))}
// Only exact manual marks in this run can be undone here. League attempts,
// character-wide checklists, and other runs have their own review flows.
function manualMark(history,run,route,key){
 const matches=rows(history,run).filter(x=>x.areaId===route.id&&x.objective===key);
 const mark=matches.length===1?matches[0]:null;
 if(!mark||mark.source!=='manual-reviewed-observation'||!Number.isSafeInteger(mark.at)||mark.at<run.startedAt||leagueCheckpoint(route,key))return null;
 let fields;try{fields=JSON.parse(key)}catch{return null}
 if(!Array.isArray(fields)||fields.length!==3||fields[0]!==route.id||!label(fields[2])||JSON.stringify(fields)!==key)return null;
 const kind={items:'item-collected',trainers:'trainer-victory',story:'story-action','guide-action':'story-action'}[fields[1]];
 return kind&&mark.kind===kind?mark:null;
}
function undoMark(history,run,route,key,at){
 const mark=manualMark(history,run,route,key);
 if(!mark||mark.at!==at)throw Error('This completion changed. Review the current Guide step.');
 return history.filter(x=>x!==mark);
}
function storyKind(C,route,key){return C.sourceNotes?.(route)?.objectives?.find(x=>JSON.stringify([route.id,'story',x.id])===key)?.kind||'story-action'}
function league(){return typeof V5LeagueAttempts!=='undefined'?V5LeagueAttempts:typeof module==='object'&&module.exports?require('./v5-league-attempts.js'):null}
function leagueCheckpoint(route,key){
 const d=league()?.definition(route);
 if(d?.status!=='reviewed-roster')return false;
 return [...d.elite,...(d.champion?[d.champion]:[])].some(id=>key===JSON.stringify([route.id,'trainers',id]));
}
function recordLeagueCompletion(history,attemptHistory,run,route,now=Date.now()){
 const a=league()?.completed(attemptHistory,run,route,now);
 if(!a||a.endedAt>now)throw Error('Complete one consecutive reviewed league attempt first');
 const old=rows(history,run),marker=JSON.stringify([route.id,'league-attempt',a.id]);
 if(old.some(x=>x.objective===marker))return history;
 const additions=a.wins.map(w=>{
  const t=route.trainers.find(x=>x.id===w.id);
  return {runId:run.id,areaId:route.id,objective:JSON.stringify([route.id,'trainers',w.id]),kind:'trainer-victory',name:t.name,at:w.at,evidence:'Completed league attempt '+a.id,source:'reviewed-league-attempt'};
 });
 if(history.length+additions.length+1>10000)throw Error('Story evidence history limit reached');
 return [...history,...additions,{runId:run.id,areaId:route.id,objective:marker,kind:'league-attempt',name:'Consecutive league attempt',at:a.endedAt,evidence:'Completed league attempt '+a.id,source:'reviewed-league-attempt'}];
}
function record(history,run,route,tools,C,input,now=Date.now()){
 const old=rows(history,run),at=date(input.at,now);
 if(at<date(run.startedAt,now)||input.confirmed!==true||!label(input.evidence)||!['trainer-victory','item-collected','story-action'].includes(input.kind))throw Error('Confirm the actual completed action during this run');
 const key=input.objective;
 const guideTarget=C.guideActionTarget?.(route,key);
 if(input.result==='starter-selected'&&(input.kind!=='story-action'||guideTarget?.result!=='starter-selected'))throw Error('Starter selection requires the exact advisory starter objective');
 if(['delivery-completed','dialogue-completed','transport-arranged','obstruction-cleared','scene-completed','disguise-obtained','sequence-completed','passwords-obtained','signal-disabled','guide-battle-won','story-stone-received'].includes(input.result)&&(input.kind!=='story-action'||guideTarget?.result!==input.result))throw Error('Choose the exact advisory story action and matching outcome');
 if(leagueCheckpoint(route,key))throw Error('Use consecutive league attempt tracking for this opponent');
 let name,scope;
 if(input.kind==='story-action'){
  const guide=guideTarget;
  if(guide){
   if(input.actionCompleted!==true||input.result!==guide.result)throw Error('Confirm the exact completed walkthrough action, not arrival or an unrelated event');
   const timing=C.guideActionTiming(run,route,guide,now);
   if(!timing.ready||at<timing.from)throw Error('Confirm the actual later story visit before recording this action');
   name=guide.name;scope=guide.scope;
  }else{
  const hit=C.areaObjectives(run,route,checks(history,run),tools,null).rows.find(x=>x.kind==='story'&&x.key===key);
  if(!hit||input.actionCompleted!==true)throw Error('Dialogue alone does not prove a completed story action');
  const kind=storyKind(C,route,key);
  if(['battle','battle-all'].includes(kind)&&(input.result!=='victory'||input.stage!=='story'))throw Error('Confirm actual required story victory, not dialogue alone');
  if(kind==='temporary-capture'&&input.result!=='capture')throw Error('Confirm actual temporary story capture, not dialogue alone');
  name=hit.name;scope=hit.scope;
  }
 }else{
  const hit=tools.checkpoint([route],key),kind=input.kind==='trainer-victory'?'trainers':'items';
  if(!hit||hit.kind!==kind||hit.route.id!==route.id||hit.entry.identityUnknown||hit.entry.stageUnresolved||hit.entry.repeat||hit.entry.reportedUnavailable===true)throw Error('Confirm exact reviewed one-time checkpoint and battle stage');
  if(kind==='trainers'&&(input.result!=='victory'||input.stage!=='story'))throw Error('Battle start, loss or rematch is not story victory');
  if(kind==='items'&&input.actionCompleted!==true)throw Error('Confirm actual item collection');
  const visit=C.storyGuideTarget?.(run,route,kind,hit.entry.id,now);
  if(visit&& (visit.state!=='active'||at<visit.at))throw Error('Confirm the actual later story visit before recording this checkpoint');
  name=hit.entry.name;
  const prior=tools.completion(route,kind,hit.entry,checks(history,run));
  if(prior.conflict||prior.excluded)throw Error('Conflicting mutually exclusive objective');
 }
 const existing=old.find(x=>x.objective===key);
 if(existing){
  if(existing.kind===input.kind&&existing.at===at&&existing.evidence===input.evidence.trim()&&existing.scope===scope)return history;
  // Re-review is explicit, scoped, and preserves the original observation chronology.
  if(input.kind==='story-action'&&existing.kind==='story-action'&&existing.areaId===route.id&&existing.scope!==scope&&typeof scope==='string'&&input.replaceScope===true&&at>=existing.at&&old.filter(x=>x.objective===key).length===1){
   return history.map(x=>x===existing?{...x,name,at,evidence:input.evidence.trim(),scope,source:'manual-reviewed-observation'}:x);
  }
  throw Error('Objective already recorded; review original evidence');
 }
 if(history.length>=10000)throw Error('Story evidence history limit reached');
 return [...history,{runId:run.id,areaId:route.id,objective:key,kind:input.kind,name,at,evidence:input.evidence.trim(),...(scope!==undefined?{scope}:{}),source:'manual-reviewed-observation'}];
}
function reviewedRun(history,run){
 const story=rows(history,run).filter(x=>x.kind==='story-action'&&!String(x.objective).startsWith(JSON.stringify([x.areaId,'guide-action']).slice(0,-1)+',')).map(x=>({key:x.objective,at:x.at,confirmed:true,evidence:x.evidence,...(typeof x.scope==='string'?{scope:x.scope}:{})}));
 const storyVisitEvidence=rows(history,run).filter(x=>['trainer-victory','item-collected'].includes(x.kind)&&['manual-reviewed-observation','reviewed-league-attempt'].includes(x.source)&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&label(x.evidence)).map(x=>({key:x.objective,at:x.at}));
 return {...run,storyReviews:story,storyVisitEvidence};
}
// Shared challenge/atlas view: character-wide checkmarks are not run evidence.
// Exit permission still depends on the existing objective, encounter and access gates.
function routingContext(history,run,route,now=Date.now()){
 const S=typeof V5StorySequences!=='undefined'?V5StorySequences:typeof module==='object'&&module.exports?require('./v5-story-sequences.js'):null;
 const sequences=S?S.areaStatus(history,run,route):[];
 const d=league()?.definition(route),leagueReady=!d||(d.status==='reviewed-roster'&&rows(history,run).some(x=>x.areaId===route.id&&x.kind==='league-attempt'&&x.source==='reviewed-league-attempt'));
 const exitBlock=!leagueReady?'Complete one reviewed consecutive League attempt (or verify the missing roster)':sequences.some(x=>!x.ready)?'Review required story sequence before routing to the exit':null;
 const A=typeof V5StoryAvailability!=='undefined'?V5StoryAvailability:typeof module==='object'&&module.exports?require('./v5-story-availability.js'):null;
 const availability=A?A.status(history,run,route,now):[],blockedObjectives=[...(S?S.blockedObjectives(history,run,route):[]),...(A?A.blocked(history,run,route,now):[])];
 return {run:reviewedRun(history,run),checks:checks(history,run),sequences,leagueReady,exitBlock,blockedObjectives,availability};
}
// Temporary wins determine navigation only. Permanent completion checks stay unchanged.
function leagueNavigation(attemptHistory,run,route){
 const L=league(),d=L?.definition(route);if(!d)return null;
 if(d.status!=='reviewed-roster')return {status:'League roster requires review',targets:[],attemptId:null,wins:0};
 const reviewed=L.reviewedAttempts(attemptHistory,run,route);
 if(!reviewed)return {status:'League history requires review',targets:[],attemptId:null,wins:0};
 const a=reviewed.at(-1);
 if(a?.status==='complete'&&L.completed(attemptHistory,run,route))return null;
 if(a?.status!=='active')return {status:a?.status==='failed'?'Start a new reviewed League attempt; earlier wins do not carry over':'Start a reviewed League attempt',targets:[],attemptId:a?.id??null,wins:0};
 const targets=L.nextOpponents(d,a).map(id=>({key:JSON.stringify([route.id,'trainers',id]),name:route.trainers.find(t=>t.id===id).name}));
 return {status:targets.length?'Choose next eligible League opponent':'Review current League attempt',targets,attemptId:a.id,wins:a.wins.length};
}
function leaguePath(nav,route,checks,maps,links,position,access,tools,T,settings={},now=Date.now()){
 if(!nav)return null;
 const out={status:nav.status,route:null,target:null,missingMarkers:[],unreachable:[]};
 if(!nav.targets.length)return out;
 const start=tools.manualNavigationStatus(position,maps,T);
 if(!start.current)return {...out,status:'Confirm current position before routing to the next League opponent'};
 const linked=tools.mappedObjectives([route],maps,checks),targets=[];
 for(const row of nav.targets){
  const hits=linked.filter(x=>x.key===row.key&&x.valid&&x.routeAllowed);
  const hit=hits.length===1?hits[0]:null,m=hit&&maps.find(x=>x.id===hit.mapId),marker=m?.markers[hit?.index];
  if(!m?.tileGrid||!marker){out.missingMarkers.push(row);continue}
  try{targets.push({id:row.key,label:row.name,point:{mapId:m.id,...T.cellAt(m.tileGrid,marker)}})}catch{out.missingMarkers.push(row)}
 }
 if(!targets.length)return {...out,status:'Next League opponent has no reviewed interaction marker'};
 const q=T.multiFindBatch(maps.filter(m=>m.tileGrid),links,start.point,targets,access??[],settings.avoid===true,settings.avoidEncounters===true,now);
 out.unreachable=q.rows.filter(x=>x.steps===null);
 if(!q.best)return {...out,status:'No reviewed path to an eligible League opponent'};
 return {...out,target:targets.find(x=>x.id===q.best.id),route:q.best.result,status:'Next eligible League opponent — confirm actual victory before continuing'};
}
function readiness(history,run,route,collection,dex,tools,C,access,now=Date.now()){
 const ctx=routingContext(history,run,route,now),effective=ctx.run,o=C.areaObjectives(effective,route,ctx.checks,tools,access),g=C.areaGate(effective,route,collection,dex),summary=C.progressSummary(effective,o,g);
 const team=C.reviewedTeam(effective,now),{sequences,leagueReady}=ctx;
 // Progression permission with deferrals/waivers is not full area completion.
 const future=o.rows.filter(x=>x.state==='future-stage');
 const ready=!future.length&&!ctx.exitBlock&&summary.total>0&&summary.remaining===0&&o.selected.length===0&&o.unresolved.length===0&&g.allowed&&team.allowed;
 return {ready,summary,sequences,leagueReady,future:future.length,pending:[...o.rows,...g.rows].filter(x=>!['done','repeatable','alternative-excluded','skipped-optional'].includes(x.state)),teamAllowed:team.allowed,status:ready?'Listed run requirements satisfied — verify reference coverage and actual story exit':future.length?'Later story visits remain; full area completion is not yet certified':'Listed run requirements still pending'};
}
// Explicit completion review is separate from ordinary readiness. The resulting
// proposal is suitable for the timing engine, not an automatic story unlock.
function completionCandidate(history,run,route,collection,dex,tools,C,access,input,now=Date.now()){
 const at=date(input.at,now),start=date(run.startedAt,now);
 if(at<=start||input.confirmed!==true||input.coverageConfirmed!==true||input.storyExitConfirmed!==true||!label(input.evidence))throw Error('Confirm actual area completion, reference coverage and required story exit');
 const area=rows(history,run).filter(x=>x.areaId===route.id);
 if(area.some(x=>x.at>at))throw Error('Completion predates recorded area evidence');
 if((run.catches||[]).some(x=>x.routeId===route.id&&x.at>at))throw Error('Completion predates recorded catch evidence');
 if(run.party?.at>at&&['team','both'].includes(run.rules?.shinyMode))throw Error('Completion predates reviewed team evidence');
 const q=readiness(history,run,route,collection,dex,tools,C,access,now);
 if(!q.ready)throw Error('Listed run requirements are not all complete');
 return {kind:'area',targetId:route.id,at,confirmed:true,confirmOpen:input.confirmOpen===true,evidence:input.evidence.trim()};
}
return {rows,checks,record,manualMark,undoMark,reviewedRun,readiness,completionCandidate,storyKind,leagueCheckpoint,recordLeagueCompletion,routingContext,leagueNavigation,leaguePath};
});
