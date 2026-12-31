/* Reviewed progression handoff for the currently selected character. */
(function(){
'use strict';
const A=V5StoryEvidence,C=V5Challenge,R=V5RouteTools;
const history=()=>V().drafts.storyEvidenceV5??=[];
const run=()=>V().drafts.challengeV5?.run;
function route(){const id=sub==='Route library'?V().ui.routeLibraryV5?.id:V().drafts.challengeV5?.area;return V5Routes.find(r=>r.id===id)}
function collection(r){const species=v5Data('species')||[],assign=V5Locations.encounterAssignments(V5Routes,species,V().drafts.areaEncounterLinksV5||[]);return V5Locations.areaCollection(r,species,p().dex||{},V().routeChecksV5||{},R,assign)}
function access(){const f=V().drafts.atlasRegionalAccessV5;return f?.enabled?V5TilePath.regionalAccess(f.records||[],p().checks||{},f.flyMaps||[]):null}
const leagueHistory=()=>V().drafts.leagueAttemptsV5??=[];
function leaguePanel(r,active){
 const L=V5LeagueAttempts,d=L.definition(r);if(!d)return '';
 if(d.status!=='reviewed-roster')return card('Consecutive League attempt','<p>League roster or battle stage requires reference review. Do not infer completion.</p>');
 const summary=L.overview(leagueHistory(),active,r);
 if(summary.state==='history-review')return card('Consecutive League attempt','<p>Saved attempt history does not match the reviewed sequence. Review the record before granting any completion credit or recording another attempt.</p>');
 const a=L.attempts(leagueHistory(),active,r).at(-1),ongoing=a?.status==='active',choices=L.nextOpponents(d,a);
 const name=id=>r.trainers.find(t=>t.id===id)?.name||id;
 const form=(kind,extra='')=>'<form data-v5-league-event="'+kind+'" data-area="'+esc(r.id)+'">'+extra+field('at','Actual event time',dt(Date.now()),'datetime-local','step="1" required')+field('note','Short non-private observation','','text','required maxlength="120"')+'<label class="check"><input type="checkbox" name="confirmed"> Confirm actual first-story attempt event.</label><button type="submit">'+esc(kind==='start'?'Start new attempt':kind==='abandon'?'Record abandonment':'Record '+kind)+'</button></form>';
 let body='<p>One successful consecutive attempt is required. Earlier failed-attempt wins are historical only. '+(d.champion?'Champion must follow the Elite Four.':'This is the Elite Four segment only; subsequent story actions are separate.')+'</p>';
 if(d.reviewNote)body+='<p>'+esc(d.reviewNote)+'</p>';
 body+='<p>Roster/order requires actual player review before recording. '+(d.ordered?'Listed order: ':'Any order: ')+esc(d.elite.map(name).join(' → '))+'</p>';
 body+='<p><b>'+esc(summary.state==='restart-required'?'Restart required':summary.state)+'</b> · '+summary.done+'/'+summary.total+' wins credited to current attempt.</p>'+summary.rows.map(x=>'<div class="vrow"><span>'+esc(x.name)+'</span><small>'+esc(x.state==='won'?'Won this attempt':x.state==='next'?'Eligible next battle':'Pending')+'</small></div>').join('');
 if(summary.state==='restart-required')body+='<p>Previous wins are historical only. Confirm a new attempt to start from zero.</p>';
 if(summary.recent.length)body+='<details><summary>Attempt history · '+summary.attempts+' attempts · '+summary.failed+' failed</summary>'+summary.recent.map(x=>'<p>'+esc(x.status+' · '+x.wins+' historical wins · '+timeText(x.startedAt))+'</p>').join('')+'</details>';
 if(ongoing)body+=form('victory',select('opponent','Actual defeated opponent',choices.map(id=>[id,name(id)]),choices[0]))+form('loss',select('opponent','Actual opponent',choices.map(id=>[id,name(id)]),choices[0]))+form('abandon');
 else if(a?.status!=='complete')body+=form('start','<label class="check"><input type="checkbox" name="rosterConfirmed"> I verified this roster, order policy and reset behavior for this story attempt.</label>');
 return card('Consecutive League attempt',body);
}
function regionalPanel(r,active){
 const F=V5RegionalFinale;if(!F.leagueAreas[r.region]||![F.leagueAreas[r.region],'unova:n-s-castle',...(r.region==='Unova'?['unova:nuvema-town']:[])].includes(r.id))return '';
 const q=F.status(history(),leagueHistory(),active,V5Routes,r.region,V5LeagueAttempts),T=typeof V5PlaythroughTiming!=='undefined'?V5PlaythroughTiming:null;
 if(r.id==='unova:nuvema-town'&&q.rows[3]?.state!=='done')return '';
 const saved=(V().drafts.playthroughSplitsV5||[]).find(x=>x.runId===active.id&&x.kind==='region'&&x.targetId===r.region);
 let body='<p>'+esc(q.ready?'Finale evidence ready for regional completion review':'Regional finale evidence pending')+'</p>'+q.rows.map(x=>'<div class="vrow"><span>'+esc(x.name)+'</span><small>'+esc(x.state)+'</small></div>').join('');
 body+='<small>Finale readiness is not proof of all optional area, catch or challenge objectives. Review the actual end of the storyline before recording.</small>';
 if(saved)body+='<p>Regional split already recorded'+(T?': '+esc(T.elapsed(saved.elapsedMs)):'')+'</p>';
 else if(q.ready&&T){const open=(V().drafts.playthroughSessionsV5||[]).at(-1)?.logoutAt===null;
 body+='<form data-v5-regional-finale="'+esc(r.region)+'">'+field('at','Actual regional completion time',dt(Date.now()),'datetime-local','step="1" required')+field('evidence','Actual finale confirmation','','text','required maxlength="240"')+'<label class="check"><input type="checkbox" name="storyComplete"> I verified the actual regional storyline is finished, including any remaining mandatory actions.</label><label class="check"><input type="checkbox" name="confirmed"> Confirm this regional completion for the active run.</label>'+(open?'<label class="check"><input type="checkbox" name="confirmOpen"> Confirm continuous login through this completion.</label>':'')+'<button type="submit">Record reviewed regional split</button></form>'}
 return card('Regional storyline finale',body);
}
function splitForm(r,active,q){
 if(!q.ready||typeof V5PlaythroughTiming==='undefined')return '';
 const splits=V().drafts.playthroughSplitsV5||[],old=splits.find(x=>x.runId===active.id&&x.kind==='area'&&x.targetId===r.id);
 if(old)return '<p>Area split already recorded: '+esc(V5PlaythroughTiming.elapsed(old.elapsedMs))+'</p>';
 const open=(V().drafts.playthroughSessionsV5||[]).at(-1)?.logoutAt===null;
 return '<form data-v5-story-split="'+esc(r.id)+'"><h3>Confirm area completion and record split</h3>'+field('at','Actual completion time',dt(Date.now()),'datetime-local','step="1" required')+field('evidence','Actual completion evidence or non-private note','','text','required maxlength="240"')+'<label class="check"><input type="checkbox" name="coverageConfirmed"> I verified the listed requirements cover the actual area objectives for this run.</label><label class="check"><input type="checkbox" name="storyExitConfirmed"> I verified any required story unlock or exit action is complete.</label><label class="check"><input type="checkbox" name="confirmed"> This area is actually complete under my current run rules.</label>'+(open?'<label class="check"><input type="checkbox" name="confirmOpen"> I confirm continuous character login through this completion time.</label>':'')+'<button type="submit">Save reviewed area split</button></form>';
}
function milestonePanel(r,active){
 const F=V5StoryAvailability,region=r.id.split(':')[0],ids=Object.keys(F.facts).filter(id=>id.startsWith(region+'-')),saved=(active.storyAvailabilityFacts||[]).filter(x=>x.runId===active.id&&ids.includes(x.id));
 const pending=ids.filter(id=>!saved.some(x=>x.id===id));
 if(!ids.length)return '';
 return card('Reviewed story milestones','<small>Confirm an actual event in this run. A milestone may establish eligibility for a later reward; it does not mark that reward collected or establish live NPC presence.</small>'+saved.map(x=>'<div class="vrow"><b>'+esc(F.facts[x.id])+'</b><small>'+esc(timeText(x.at))+'</small></div>').join('')+(pending.length?'<form data-v5-story-milestone="'+esc(active.id)+'">'+select('factId','Completed milestone',[['','Choose actual milestone'],...pending.map(id=>[id,F.facts[id]])],'')+field('at','Actual milestone time',dt(Date.now()),'datetime-local','step="1" required')+field('evidence','Short non-private evidence note','','text','required maxlength="240"')+'<label class="check"><input type="checkbox" name="confirmed"> I verified this event occurred in the active challenge run.</label><button type="submit">Record milestone</button></form>':'<p>All listed milestones in this region have been reviewed.</p>'));
}
function returnOpportunities(r,active){
 const A=V5StoryAvailability,all=A.returns(history(),active,V5Routes,r.id);
 const eligible=all.filter(x=>{
  const target=V5Routes.find(y=>y.id===x.areaId),ctx=V5StoryEvidence.routingContext(history(),active,target);
  const o=C.areaObjectives(ctx.run,target,ctx.checks,R,access()).rows.find(y=>y.key===x.key);
  return o&&o.wanted&&!['done','alternative-excluded','skipped-optional','repeatable'].includes(o.state);
 });
 return card('Newly eligible return objectives','<small>Previously recorded areas with documented prerequisites now satisfied. Review actual NPC presence, access and current conditions; this is not a live position or availability guarantee.</small>'+(eligible.length?eligible.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc(x.region+' · '+x.area)+'</small></div><button type="button" data-v5-return-story="'+esc(x.areaId)+'">Review area</button></div>').join(''):'<p>No newly eligible selected return objectives in the current evidence.</p>'));
}
function panel(){
 const r=route(),active=run();if(!active||!r)return '';
 try{
 const q=A.readiness(history(),active,r,collection(r),p().dex||{},R,C,access());
 const o=C.areaObjectives(A.reviewedRun(history(),active),r,A.checks(history(),active),R,access());
 const ctx=A.routingContext(history(),active,r),blocked=new Map(ctx.blockedObjectives.map(x=>[x.key,x]));
 const options=o.rows.filter(x=>['trainers','items','story'].includes(x.kind)&&!A.leagueCheckpoint(r,x.key)&&!['done','repeatable','alternative-excluded','identity-review','choice-conflict','future-stage','visit-review','visit-evidence-review'].includes(x.state)).map(x=>[x.key,x.kind+' · '+x.name]);
 const observed=new Map(C.storyGuideStatus(active,r,history()).map(x=>[x.id,x.state]));
 const pendingGuide=C.guideActionOptions(r).filter(x=>observed.get(x.id)==='awaiting-observation');
 for(const x of pendingGuide)options.push([x.key,x.name]);
 const quickGuide=pendingGuide.length?'<details open><summary>Walkthrough actions to review</summary><small>Just completed an action? Confirm it here without typing a note. Use the full form below for earlier events or detailed observations.</small>'+pendingGuide.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc(x.note)+'</small></div><button type="button" data-v5-guide-now="'+esc(x.key)+'" data-run="'+esc(active.id)+'" data-area="'+esc(r.id)+'">Just completed</button></div>').join('')+'</details>':'';
 const guideOutcomes=[['starter-selected','Selected actual starter'],['delivery-completed','Completed exact story delivery'],['dialogue-completed','Completed exact story dialogue'],['transport-arranged','Arranged actual story transport'],['obstruction-cleared','Resolved exact story obstruction'],['scene-completed','Completed exact story scene'],['disguise-obtained','Obtained story disguise'],['sequence-completed','Completed the entire named story sequence'],['passwords-obtained','Obtained all required story passwords'],['signal-disabled','Confirmed story signal shutdown'],['guide-battle-won','Won the exact named story encounter'],['story-stone-received','Received the museum story stone; identity unresolved']].filter(([id])=>pendingGuide.some(x=>x.result===id)).map(([id,name])=>['guide-'+id,name+' (walkthrough only)']);
 const form=options.length?'<form data-v5-story-evidence="1">'+select('objective','Actual completed objective',[['','Choose exact objective'],...options],'')+select('outcome','Observed result',[['','Choose result'],['victory','Won required story trainer battle'],['item','Actually collected the item'],['story','Completed required NPC/story action'],['story-victory','Won required story battle without a resolved trainer marker'],['story-capture','Completed required temporary story capture'],...guideOutcomes],'')+field('at','Actual completion time',dt(Date.now()),'datetime-local','step="1" required')+field('evidence','Short non-private observation or reviewed evidence','','text','required maxlength="240"')+'<label class="check"><input type="checkbox" name="confirmed"> I verified the exact area, identity, actual outcome and time during this challenge run.</label><button type="submit">Record completed action</button></form>':'<p>No additional resolved listed actions to record here.</p>';
 return (sub==='Playthrough'?((t,b)=>details(t,b,'v5-guide-story-tools')):card)('Reviewed story progression — '+esc(r.name),'<p><b>'+esc(q.status)+'</b></p><p>'+q.summary.done+'/'+q.summary.total+' listed run requirements complete · '+q.summary.remaining+' pending · '+q.summary.deferred+' deferred · '+q.summary.exceptions+' exceptions.</p><small>Battle starts, losses, rematches and conversations alone do not complete story objectives. NPC dialogue must establish the actual required action. Advisory starter, delivery, dialogue, transport, obstruction, scene, disguise, completed sequence and unresolved encounter observations update the walkthrough only, not catches, mandatory objectives or exit permissions. This review does not certify complete NPC coverage, unlock exits or establish competitive eligibility.</small>'+q.sequences.map(x=>'<p>Story sequence '+esc(x.id)+' · '+x.done+'/'+x.total+' stages confirmed'+(x.stages.some(y=>y.orderConflict)?' · Review event order':'')+'</p>').join('')+ctx.availability.filter(x=>x.state==='order-review').map(x=>'<p>'+esc('Review reward chronology · '+x.reason)+'</p>').join('')+q.pending.slice(0,40).map(x=>'<div class="vrow"><span>'+esc(x.name)+'</span><small>'+esc(blocked.has(x.key)?blocked.get(x.key).reason:x.state)+'</small></div>').join('')+(q.pending.length>40?'<p>Additional pending requirements: '+(q.pending.length-40)+'</p>':'')+quickGuide+form+milestonePanel(r,active)+leaguePanel(r,active)+regionalPanel(r,active)+splitForm(r,active,q)+(sub==='Playthrough'?returnOpportunities(r,active):'')+'<details><summary>Recent evidence for this run and area</summary>'+A.rows(history(),active).filter(x=>x.areaId===r.id).slice(-20).reverse().map(x=>'<div class="vrow"><span>'+esc(x.name)+'</span><small>'+esc(x.kind+' · '+timeText(x.at))+'</small></div>').join('')+'</details>');
 }catch(err){return card('Reviewed story progression','<p>'+esc(err.message)+'</p>')}
}
for(const name of ['Playthrough','Route library']){const prev=renderers[name];if(typeof prev==='function')renderers[name]=()=>prev()+(name!=='Playthrough'||window.v5PlaythroughRunOpen?.()?panel():'')}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-v5-guide-now]');if(!b)return;
 try{
  const active=run(),r=route(),key=b.dataset.v5GuideNow,now=Date.now();
  if(!active||!r||active.id!==b.dataset.run||r.id!==b.dataset.area)throw Error('Choose the same area and active run');
  const q=C.guideActionTarget(r,key),status=C.storyGuideStatus(active,r,history(),now).find(x=>x.id===q?.id);
  if(!q||status?.state!=='awaiting-observation')throw Error('This walkthrough action is not pending for the current visit');
  if(!confirm('Confirm you just completed this exact action during this run: '+q.name+'? This records a walkthrough observation only.'))return;
  if(run()!==active||route()?.id!==r.id)throw Error('Choose the same area and active run');
  const at=Date.now(),old=history(),next=A.record(old,active,r,R,C,{kind:'story-action',objective:key,result:q.result,at,confirmed:true,actionCompleted:true,evidence:'Player confirmed this exact walkthrough action just completed.'},at);
  if(next===old)return alert('Already recorded');
  V().drafts.storyEvidenceV5=next;globalThis.v5ClearGuideArrivalHint?.();save();rerender();
 }catch(err){alert(err.message)}
});
function commitEvidence(r,active,input,now,quick=false){
 const old=history(),prior=old.find(x=>x.runId===active.id&&x.objective===input.objective);
 if(input.kind==='story-action'&&prior){
  const row=C.areaObjectives(A.reviewedRun(old,active),r,A.checks(old,active),R,null).rows.find(x=>x.kind==='story'&&x.key===input.objective);
  if(row?.scope!==undefined&&prior.scope!==row.scope){
   if(!confirm('Re-review this exact story action? The saved checkpoint scope no longer matches. Only confirm an actual observed outcome.'))return;
   input.replaceScope=true;
  }
 }
 const next=A.record(old,active,r,R,C,input,now);if(next===old)return alert('Already recorded');
 // Update the existing character-wide checklist only after the exact run-scoped evidence passes validation.
 let nextRun=active,nextChecks=V().routeChecksV5||{};
 if(input.kind==='story-action'){if(!C.guideActionTarget(r,input.objective))nextRun=C.reviewStory(active,r,{key:input.objective,at:input.at,confirmed:true,evidence:input.evidence},now);}
 else {const hit=R.checkpoint([r],input.objective);nextChecks=R.setCompletion(r,hit.kind,hit.entry.id,nextChecks,true)}
 V().drafts.storyEvidenceV5=next;V().drafts.challengeV5.run=nextRun;V().routeChecksV5=nextChecks;globalThis.v5ClearGuideArrivalHint?.();save();if(quick)window.v5GuideShowNext?.();rerender();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-guide-undo]');if(!b||sub!=='Playthrough')return;
 try{
  const [id,area,key,at]=JSON.parse(b.dataset.guideUndo),active=run(),r=route();
  if(!active||active.id!==id||r?.id!==area||!window.v5PlaythroughRunOpen?.())throw Error('This is not the current run and area.');
  const old=history(),mark=A.manualMark(old,active,r,key);
  if(!mark||mark.at!==at)throw Error('This completion changed. Review the current Guide step.');
  if(!confirm('Undo “'+mark.name+'” in this run? Other steps and the character checklist stay unchanged.'))return;
  if(run()!==active||route()?.id!==area||history()!==old)return;
  V().drafts.storyEvidenceV5=A.undoMark(old,active,r,key,at);
  globalThis.v5ClearGuideArrivalHint?.();
  save();window.v5GuideShowNext?.();rerender();
  document.querySelector('.guide-pages [data-guide-confirm], .guide-pages [data-guide-page]:not([disabled])')?.focus({preventScroll:true});
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-guide-confirm]');if(!b||sub!=='Playthrough')return;
 try{
  const [id,area,type,key]=JSON.parse(b.dataset.guideConfirm),r=route(),active=run(),now=Date.now();
  if(!active||active.id!==id||!r||r.id!==area||!window.v5PlaythroughRunOpen?.())throw Error('This is not the current run and area.');
  const guide=type==='guide'?C.guideActionTarget(r,key):null;
  const capture=type==='story-capture'&&r.id==='unova:n-s-castle'&&key===V5RegionalFinale.castleObjectives[0];
  const finale=r.region==='Unova'&&['unova:n-s-castle','unova:nuvema-town'].includes(r.id)?V5RegionalFinale.status(history(),leagueHistory(),active,V5Routes,'Unova',V5LeagueAttempts,now):null;
  if((capture&&finale?.rows[0]?.state!=='done')||key===V5RegionalFinale.castleObjectives[1]&&finale?.rows[1].state!=='done'||key===V5RegionalFinale.castleObjectives[2]&&finale?.rows[2].state!=='done'||key===V5RegionalFinale.lookerObjective&&finale?.rows[3].state!=='done')throw Error('Complete the preceding story action in this run first.');
  const hit=type==='items'||type==='trainers'?R.checkpoint([r],key):null;
  const fossilChoice=type==='items'&&r.id==='kanto:mt-moon'&&hit?.entry?.choiceGroup==='fossil-choice'&&['dome','helix'].includes(hit.entry.id)&&C.storySequenceEvidence(active,r.region,V5Routes,history(),null,null,now).some(x=>x.id==='kanto-mtmoon-fossil-nerd'&&x.evidenceState==='observed');
  if((!guide&&!hit&&!capture)||hit?.entry?.choiceGroup&&!fossilChoice||A.routingContext(history(),active,r).blockedObjectives.some(x=>x.key===key))throw Error('Open run tools to review this step before marking it done.');
  if(!confirm('Did you just '+(type==='trainers'?'win this story battle: ':type==='items'?'collect ': 'complete this action: ')+(guide?.name||(capture?'Catch Zekrom for the story (temporary)':hit.entry.name))+'?'))return;
  if(run()!==active||route()?.id!==r.id)return;
  const at=Date.now();
  commitEvidence(r,active,{objective:key,at,confirmed:true,evidence:'Player confirmed completion in the area walkthrough.',kind:guide||capture?'story-action':type==='trainers'?'trainer-victory':'item-collected',result:guide?.result||(capture?'capture':type==='trainers'?'victory':null),stage:type==='trainers'?'story':null,actionCompleted:true},at,true);
 }catch(err){alert(err.message)}
});
document.addEventListener('submit',e=>{
 if(e.target.dataset.v5StoryEvidence!=='1')return;e.preventDefault();try{
 const f=formData(e.target),r=route(),active=run(),now=Date.now();
 if(!r||!active)throw Error('Choose exact area and active run');
 const input={...f,kind:{victory:'trainer-victory',item:'item-collected',story:'story-action','story-victory':'story-action','story-capture':'story-action','guide-starter':'story-action','guide-starter-selected':'story-action','guide-delivery-completed':'story-action','guide-dialogue-completed':'story-action','guide-transport-arranged':'story-action','guide-obstruction-cleared':'story-action','guide-scene-completed':'story-action','guide-disguise-obtained':'story-action','guide-sequence-completed':'story-action','guide-passwords-obtained':'story-action','guide-signal-disabled':'story-action','guide-guide-battle-won':'story-action','guide-story-stone-received':'story-action'}[f.outcome],result:['victory','story-victory'].includes(f.outcome)?'victory':f.outcome==='story-capture'?'capture':f.outcome==='guide-starter'?'starter-selected':String(f.outcome).startsWith('guide-')?String(f.outcome).slice(6):null,stage:['victory','story-victory'].includes(f.outcome)?'story':null,actionCompleted:['item','story','story-victory','story-capture','guide-starter','guide-starter-selected','guide-delivery-completed','guide-dialogue-completed','guide-transport-arranged','guide-obstruction-cleared','guide-scene-completed','guide-disguise-obtained','guide-sequence-completed','guide-passwords-obtained','guide-signal-disabled','guide-guide-battle-won','guide-story-stone-received'].includes(f.outcome)};
 commitEvidence(r,active,input,now);
 }catch(err){alert(err.message)}
});
document.addEventListener('submit',e=>{
 const area=e.target.dataset.v5StorySplit;if(!area)return;e.preventDefault();try{
 const r=route(),active=run(),now=Date.now();
 if(!r||r.id!==area||!active||typeof V5PlaythroughTiming==='undefined')throw Error('Choose the same area and active run');
 const f=formData(e.target),candidate=A.completionCandidate(history(),active,r,collection(r),p().dex||{},R,C,access(),f,now);
 const old=V().drafts.playthroughSplitsV5||[],next=V5PlaythroughTiming.recordSplit(old,active,V5Routes,candidate,now,V().drafts.playthroughSessionsV5||[]);
 if(next===old)return alert('Already recorded');
 V().drafts.playthroughSplitsV5=next;save();rerender();
 }catch(err){alert(err.message)}
});
function commitLeagueEvent(r,active,f,now,quick=false){
 const L=V5LeagueAttempts,old=leagueHistory(),eventId=crypto.randomUUID?crypto.randomUUID():String(now)+'-'+Math.random().toString(36).slice(2);
 const next=L.apply(old,active,r,{...f,eventId},now);let evidence=history(),nextChecks=V().routeChecksV5||{};
 const completed=L.completed(next,active,r,now);
 if(completed){evidence=A.recordLeagueCompletion(evidence,next,active,r,now);for(const w of completed.wins)nextChecks=R.setCompletion(r,'trainers',w.id,nextChecks,true)}
 V().drafts.leagueAttemptsV5=next;V().drafts.storyEvidenceV5=evidence;V().routeChecksV5=nextChecks;globalThis.v5ClearGuideArrivalHint?.();save();if(quick)window.v5GuideShowNext?.();rerender();
}
document.addEventListener('submit',e=>{
 const kind=e.target.dataset.v5LeagueEvent;if(!kind)return;e.preventDefault();try{
 const r=route(),active=run(),now=Date.now();if(!r||r.id!==e.target.dataset.area||!active)throw Error('Choose the same area and run');
 commitLeagueEvent(r,active,{...formData(e.target),kind},now);
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-guide-league-event]');if(!b||sub!=='Playthrough')return;
 try{
  const [id,area,kind,opponent]=JSON.parse(b.dataset.guideLeagueEvent),r=route(),active=run();
  if(!active||active.id!==id||r?.id!==area||!['unova:pokemon-league','kanto:indigo-plateau','johto:indigo-plateau','hoenn:ever-grande-city','sinnoh:pokemon-league'].includes(area)||!window.v5PlaythroughRunOpen?.())throw Error('Choose the current League run.');
  const name=r.trainers.find(x=>x.id===opponent)?.name;
  const question=kind==='start'?'Start a first-story Elite Four attempt? Confirm you reviewed the opponents and the reset-on-loss rule.':kind==='victory'?'Confirm you defeated '+name+' in this attempt?':kind==='loss'?'Confirm you lost to '+name+'? This attempt ends and the next starts at zero.':'Confirm you abandoned this attempt? The next starts at zero.';
  if(!confirm(question)||run()!==active||route()?.id!==area)return;
  const at=Date.now();
  commitLeagueEvent(r,active,{kind,opponent,at,note:'Player confirmed actual Elite Four event in the Guide.',confirmed:true,rosterConfirmed:kind==='start'},at,true);
 }catch(err){alert(err.message)}
});
document.addEventListener('submit',e=>{
 const region=e.target.dataset.v5RegionalFinale;if(!region)return;e.preventDefault();try{
 const r=route(),active=run(),now=Date.now();
 if(!r||r.region!==region||!active||typeof V5PlaythroughTiming==='undefined')throw Error('Choose same region and active run');
 const input=V5RegionalFinale.candidate(history(),leagueHistory(),active,V5Routes,region,V5LeagueAttempts,formData(e.target),now);
 const old=V().drafts.playthroughSplitsV5||[],next=V5PlaythroughTiming.recordSplit(old,active,V5Routes,input,now,V().drafts.playthroughSessionsV5||[]);
 if(next===old)return alert('Already recorded');
 V().drafts.playthroughSplitsV5=next;save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v5-return-story]');if(!b)return;
 const r=route(),active=run(),id=b.dataset.v5ReturnStory;
 if(!r||!active||!V5StoryAvailability.returns(history(),active,V5Routes,r.id).some(x=>x.areaId===id))return;
 if(!window.v5OpenAreaReference?.(id))alert('Area reference unavailable');
});
document.addEventListener('submit',e=>{
 const runId=e.target.dataset.v5StoryMilestone;if(!runId)return;e.preventDefault();try{
 const active=run(),r=route(),f=formData(e.target);if(!active||active.id!==runId||!r||!String(f.factId).startsWith(r.id.split(':')[0]+'-'))throw Error('Choose a milestone for this region and active run');
 const next=V5StoryAvailability.reviewFact(active,f);
 if(next===active)return alert('Already recorded');
 V().drafts.challengeV5.run=next;save();rerender();
 }catch(err){alert(err.message)}
});
})();
