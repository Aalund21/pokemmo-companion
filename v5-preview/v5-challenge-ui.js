(function(){
'use strict';
const C=V5Challenge, R=V5RouteTools;
// A map entrance is only a reference to a player-selected Guide handoff.
// Keep it in this tab across a reload, not in saved/exported progress or sync.
// Profile, run creation time and area must all match before reuse.
const guideArrivalStorage='mmo-companion-guide-arrival-v1';
let guideArrivalHint=null;
try{guideArrivalHint=JSON.parse(sessionStorage.getItem(guideArrivalStorage)||'null')}catch{}
function setGuideArrivalHint(hint,run){
 guideArrivalHint=hint?{profile:state.current,startedAt:run.startedAt,hint}:null;
 try{if(guideArrivalHint)sessionStorage.setItem(guideArrivalStorage,JSON.stringify(guideArrivalHint));else sessionStorage.removeItem(guideArrivalStorage)}catch{}
}
function currentGuideArrivalHint(run,r){
 const h=guideArrivalHint;
 return h?.profile===state.current&&h.startedAt===run.startedAt&&h.hint?.runId===run.id&&h.hint.area===r.id?h.hint:null;
}
window.v5ClearGuideArrivalHint=()=>setGuideArrivalHint(null);
const store=()=>V().drafts.challengeV5??={run:null,area:''};
const route=()=>V5Routes.find(r=>r.id===store().area);
const reviewed=(run,r)=>typeof V5StoryEvidence!=='undefined'?V5StoryEvidence.routingContext(V().drafts.storyEvidenceV5||[],run,r):{run,checks:V().routeChecksV5||{},exitBlock:null};
const access=()=>{const f=V().drafts.atlasRegionalAccessV5;return f?.enabled?V5TilePath.regionalAccess(f.records||[],p().checks||{},f.flyMaps||[]):null};
function collectionReader(){return V5Locations.createAreaCollectionReader(V5Routes,v5Data('species')||[],V().drafts.areaEncounterLinksV5||[],p().dex||{},V().routeChecksV5||{},R)}
function collection(r){return collectionReader()(r)}
const ck=(k,l,v=false)=>'<label class="check"><input type="checkbox" name="'+k+'" '+(v?'checked':'')+'>'+esc(l)+'</label>';
const formC=(k,b,l)=>'<form data-challenge="'+k+'">'+b+'<button type="submit">'+esc(l)+'</button></form>';
const timestamp=()=>field('at','Actual local time',dt(Date.now()),'datetime-local','step="1" required');
const evidence=()=>field('evidence','Source or non-private verification note','','text','required maxlength="240"')+ck('confirmed','I verified this exact information');
const option=(k,l,opts,v)=>select(k,l,opts,v);
function rulesPanel(run){
 const f=run?.rules||C.rules();
 const mode=option('mode','Playthrough style',[['rush','Rush progression'],['story','Story only'],['completion','Full completion'],['collector','Collect everything, required battles'],['battles','Battle everyone, required items'],['custom','Custom']],f.mode);
 const options=grid(option('trainers','Custom trainer selection',['required','all'],f.trainers)+option('items','Custom item selection',['required','all'],f.items)+option('catchMode','Catch requirement',[['off','None'],['area','Actual catch in each area during this run'],['global-ot','Global original-trainer Pokédex credit']],f.catchMode)+option('shinyMode','Shiny requirement',[['off','None'],['area','Shiny catch in each area'],['team','Shiny-only team'],['both','Both']],f.shinyMode)+option('progression','Progression policy',[['strict','Strict — finish everything selected before leaving'],['return-later','Return later — verified deferrals only'],['flexible','Flexible — explicit deferrals and exceptions']],run?C.policy(run):'flexible'))+ck('avoid','Custom: avoid recorded trainer sight lines',f.avoid)+ck('starterException','Allow verified starter exception',f.starterException)+ck('allowTrade','Allow traded members',f.allowTrade)+ck('allowEvolution','Allow evolved members',f.allowEvolution);
 const basics=run?'':field('name','Run name','My playthrough','text','required maxlength="120"');
 return formC(run?'rules':'new',basics+mode+(run?options:details('More rules and start time',timestamp()+options,'v5-run-create-options')),run?'Save rules without resetting progress':'Start challenge run');
}

function partyPanel(run){
 const q=C.reviewedTeam(run),prior=run.party?.members||[],opts=[['','Empty slot'],...names.map((name,i)=>[String(i+1),name])];
 let rows='';
 for(let i=0;i<6;i++){const m=prior[i];rows+='<details '+(i<Math.max(1,prior.length)?'open':'')+'><summary>Party slot '+(i+1)+(m?' · '+esc(m.name):'')+'</summary>'+grid(option('species'+i,'Species',opts,m?.speciesId??'')+option('variant'+i,'Verified variant',['unknown','shiny','normal'],m?.variant||'unknown')+option('origin'+i,'Origin',['unknown','caught','starter','trade'],m?.origin||'unknown')+option('stage'+i,'Evolution status',['unknown','original','evolved'],m?.stage||'unknown'))+'</details>'}
 return card('Shiny team eligibility','<p>'+esc(q.allowed?'Last reviewed party meets current rules':'Party review or eligibility pending')+(run.party?' · '+esc(timeText(run.party.at)):'')+'. Snapshot only, not live party data. Review again after every party change. Only one verified starter exception is permitted. Unknown origin, variant or evolution status does not qualify.</p>'+q.rows.map(x=>'<p>Slot '+esc(x.id)+' · '+esc(prior[Number(x.id)-1]?.name||'Unknown')+' · '+esc(x.eligible?'Eligible':'Does not qualify')+'</p>').join('')+formC('party',rows+timestamp()+ck('confirmed','I verified every occupied slot, including actual individual variant, acquisition and evolution history'),'Save reviewed whole party'));
}
function methodPanel(q){
 const opts=q.pokemon.filter(p=>Number.isInteger(p.id)).flatMap(p=>p.rows.map(r=>[JSON.stringify([p.id,C.rowKey(r)]),[p.name,r.location,r.method,r.season, r.conditions?.map(x=>x.key+': '+JSON.stringify(x.value)).join(', ')].filter(Boolean).join(' · ')]));
 return card('Encounter method and shiny availability','<p>Review an exact location, method and its listed conditions before routing. Shiny availability is independent of ordinary encounters; unknown is not a shiny lock. Availability is a historical observation, recheck weather, lure, time, season and story state before hunting.</p>'+(opts.length?formC('method',grid(option('methodRef','Exact encounter record',[['','Choose species and method'],...opts],'')+option('status','Reviewed current availability',['unknown','available','deferred','unobtainable'],'unknown')+option('shiny','Shiny eligibility',['unknown','available','locked'],'unknown')+timestamp())+evidence(),'Save encounter method review'):'<p>No resolved encounter methods.</p>'));
}


function catchEvidencePanel(run,r,q){
 const rows=(V().drafts.appliedLogTrackerEventsV5||[]).filter(x=>x.kind==='catch'&&x.source==='reviewed-local-log'&&x.at>=run.startedAt&&!run.catches.some(c=>c.evidenceKey===x.key)&&q.pokemon.some(p=>p.id===Number(x.targetId)&&p.name===x.name)).sort((a,b)=>b.at-a.at).slice(0,100);
 return details('Apply reviewed log catches to this area','<p>Catch logs alone do not prove area, method or shiny status. Confirm where each actual catch occurred. A catch cannot count in multiple areas.</p>'+(rows.length?formC('linkCatch',grid(option('eventKey','Previously reviewed catch',[['','Choose catch'],...rows.map(e=>[e.key,e.name+' · '+timeText(e.at)])],'')+option('method','Actual listed encounter method',[['','Choose method'],...[...new Set(q.pokemon.flatMap(p=>p.rows.map(x=>x.method).filter(Boolean))) ]],''))+ck('shiny','Verified actual shiny catch')+ck('confirmed','I personally caught this Pokémon in this exact area using the selected method'),'Apply catch to challenge'):'<p>No unassigned matching catches since this run started.</p>'),'v5challenge-log-catches');
}
function storyGuideReturnPanel(run,r){
 const rows=C.storyGuideReturns(run,V5Routes,V().drafts.storyEvidenceV5||[],r.id);
 const labels={'review-return':'Earlier guide evidence recorded — review return','waiting-evidence':'Waiting for prior story evidence','waiting-earlier-visit':'Earlier visit still pending','visit-review':'Saved visit needs review'};
 return details('Storyline return visits','<p>Previously observed areas with a later story visit. Guide order is advisory; recorded earlier actions do not establish current physical access. Gym checklist marks alone are not run evidence.</p>'+(rows.length?rows.map(x=>'<div class="vrow"><div><b>'+esc(x.area+' · '+x.label)+'</b><small>'+esc(x.region+' · '+labels[x.state])+'</small>'+x.previous.map(y=>'<small>'+esc(y.id.replace(/-/g,' ')+' · '+(y.observed?'Observed':'Needs evidence'))+'</small>').join('')+x.requirements.map(y=>'<small>'+esc(y)+'</small>').join('')+'</div><button type="button" data-challenge-return-open="'+esc(x.areaId)+'">Review area</button></div>').join(''):'<p>No later visits identified from recorded areas in this run.</p>'),'v5challenge-story-returns');
}
function returnPanel(run,r,q,o,g,collect){
 const opts=C.policy(run)==='strict'?[]:[...o.rows.filter(x=>x.classification==='optional'&&x.state==='access-review'&&x.access==='Listed field access missing'),...g.rows.filter(x=>x.key.startsWith('species:')&&x.state==='review'&&x.detail==='deferred')];
 const rows=C.returnQueue(reviewed(run,r).run,V5Routes,collect,reviewed(run,r).checks,R,access(),p().dex||{},r.id);
 return details('Return later — unfinished obligations','<p>Only verified optional access-blocked stops and explicitly deferred species can be postponed. Required story stops cannot be deferred. Postponement is not completion; when access or availability changes the requirement becomes active again. Revisit these areas manually and reconfirm the conditions. Travel suggestions are source-listed area chains from the selected area, not verified live position or a guarantee of passage.</p><p>'+rows.filter(x=>x.state==='ready').length+' ready for review · '+rows.filter(x=>x.state==='waiting').length+' waiting for access or availability.</p>'+(C.policy(run)==='strict'?'<p>Strict mode does not allow postponement; saved deferrals remain recorded but do not satisfy progression.</p>':'')+
 (opts.length?formC('defer',option('key','Eligible pending objective',[['','Choose objective'],...opts.map(x=>[x.key,x.name])],'')+field('reason','Why unavailable now','','text','required maxlength="240"')+field('trigger','Return condition (HM, season, story, etc.)','','text','required maxlength="240"')+timestamp()+ck('confirmed','I verified this is a return-later obligation, not a completed objective'),'Add return-later objective'):'<p>No currently eligible new deferrals.</p>')+
 rows.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc([x.region,x.area||x.routeId,x.state,x.trigger,x.reason].filter(Boolean).join(' · '))+'</small>'+(x.travel?'<small>'+esc(x.travel.status+(x.travel.steps.length?' · '+x.travel.steps.length+' area links':'')+(x.travel.unknownRequirements?' · Requirements unresolved':''))+'</small>':'')+'</div><button type="button" data-challenge-return-open="'+esc(x.routeId)+'">View area</button><button type="button" data-challenge-revisit="'+esc(JSON.stringify([x.routeId,x.key]))+'">Remove deferral / reopen</button></div>').join(''),'v5challenge-return')+storyGuideReturnPanel(run,r);
}


function sourcedPanel(run,r,o){
 const q=C.sourceNotes(r),choice=o.rows.filter(x=>['choice-review','choice-pending','selected','access-review'].includes(x.state)&&x.choiceGroup),story=o.rows.filter(x=>x.state==='story-review');
 const links=x=>x.sources.map(y=>L(y.url,y.type)).join(' · ');
 return details('Sourced story requirements and encounter caveats',
 (q.objectives.length?q.objectives.map(x=>'<p><b>'+esc(x.classification+' · '+x.kind)+'</b><br>'+esc(x.note)+'<br>'+links(x)+'</p>').join(''):'<p>No sourced challenge classification in this reference batch; unknown does not mean optional.</p>')+
 (choice.length?formC('choice',option('key','Plan one alternative pickup',[['','Choose desired alternative'],...choice.map(x=>[x.key,x.name+' · '+x.state])],'')+ck('confirmed','Plan this alternative, without marking it collected'),'Plan choice'):'')+
 (story.length&&typeof V5StoryEvidence!=='undefined'?'<p>Use Reviewed story progression below to record the actual story action or battle outcome.</p>':story.length?formC('story',option('key','Unlinked required story action',[['','Choose actual completed action'],...story.map(x=>[x.key,x.name])],'')+timestamp()+evidence(),'Confirm completed story action'):'')+
 '<h3>Encounter reference limitations</h3>'+(q.encounters.length?q.encounters.map(x=>'<p>'+esc(x.scope+' · '+x.state+' · '+x.note)+'<br>'+links(x)+'</p>').join(''):'<p>No additional dated encounter caveat in this batch. This is not proof of complete coverage.</p>')+
 '<details><summary>Shiny provenance reference notes</summary>'+q.shiny.map(x=>'<p>'+esc(x.note)+'<br>'+links(x)+'</p>').join('')+'</details>','v5challenge-source');
}

function regionalReadiness(r,run,h,summary){
 let finale=null,fieldAccess=null;
 try{fieldAccess=access()}catch{}
 try{if(typeof V5RegionalFinale!=='undefined'&&typeof V5LeagueAttempts!=='undefined')finale=V5RegionalFinale.status(h,V().drafts.leagueAttemptsV5||[],run,V5Routes,r.region,V5LeagueAttempts)}catch{}
 return C.regionalGuideReadiness(r.region,summary,V5HMReference,fieldAccess,V5Travel,V().drafts.travelGateV5,V().drafts.regionalCapsV5?.[r.region],finale);
}
function regionalReadinessCard(r,q){
 const names={'confirmed-available':'Field use confirmed','confirmation-pending':'Confirmation pending','not-reviewed':'Not reviewed'};
 const fields=q.field.map(x=>'<div class="vrow"><span><b>'+esc(x.ability)+'</b><small>'+esc([x.location,x.badgeName?'Reported badge: '+x.badgeName:null,x.referenceStatus].filter(Boolean).join(' · '))+'</small><small>'+esc([names[x.state],...x.missing,x.note].filter(Boolean).join(' · '))+'</small><small>'+x.sources.map(url=>L(url,'Reference')).join(' · ')+'</small></span></div>').join('');
 const destinations=q.destinations.map(id=>V5Routes.find(a=>a.id===id&&a.region===r.region)).filter(Boolean);
 return details('Field moves, travel and finale readiness','<h3>Field moves</h3>'+fields+'<p>Badge ownership and acquisition references alone do not confirm field use. Review regional access in the atlas.</p>'+btn('go','Map atlas','Adventure|Map atlas')+'<h3>Travel</h3><p>'+esc(q.port||'Port reference unavailable')+' · '+esc(q.firstTravelBadgeThreshold==='four-recorded'?'Four or more badges recorded':q.firstTravelBadgeThreshold==='unknown'?'Badge count unknown':'Fewer than four badges recorded')+'. The four-badge threshold applies to first travel only.</p>'+(q.plan?'<p>Saved travel plan: '+esc(q.plan.state+' · '+(q.plan.method||'No confirmed method'))+'</p>'+q.plan.steps.map(x=>'<p>'+esc(x)+'</p>').join(''):'<p>No saved travel plan for this region.</p>')+(q.cap?'<p>Obedience cap: '+esc(q.cap.cap===null?q.cap.source:'Lv '+q.cap.cap+' · '+q.cap.source)+'</p>':'')+(q.badgeMismatch?'<p>Saved cap badge count differs from the character checklist. Review both records.</p>':'')+btn('go','Regional travel','Adventure|Regional travel')+'<h3>Regional finale</h3>'+(q.finale?q.finale.rows.map(x=>'<p>'+esc(x.name+' · '+x.state)+'</p>').join(''):'<p>Run-scoped finale evidence requires review.</p>')+'<p>Eight badges do not establish League completion. Use the reviewed finale workflow.</p>'+destinations.map(a=>'<button type="button" data-challenge-area-open="'+esc(a.id)+'">'+esc(a.name)+'</button>').join(' '),'v5challenge-readiness');
}
function optionalCollectionGuide(r,run){
 const notes=run.rules.items==='all'&&V5ChallengeReference.collectionGuides?.[r.id];
 if(!notes?.length)return '';
 return details('Optional collection route','<p>Source-listed landmarks, not verified map pins. These notes do not add required objectives.</p>'+notes.map(([label,note])=>'<h3>'+esc(label)+'</h3><p>'+esc(note)+'</p>').join(''),'v5challenge-collection');
}
function storyReferencePanel(r,run){
 const h=V().drafts.storyEvidenceV5||[],visit=C.storyGuideVisit(run,r),summary=C.regionalGuideProgress(run,r.region,V5Routes,h,regionData[r.region],p().checks||{}),readiness=regionalReadiness(r,run,h,summary);
 const rows=C.storySequenceEvidence(run,r.region,V5Routes,h,summary,readiness),local=rows.filter(x=>x.areaId===r.id),other=rows.filter(x=>x.areaId!==r.id);
 const gymNames=new Map(summary.gyms.map(x=>[x.id,x]));
 const regionalCard='<p><b>'+summary.observed+'/'+summary.total+' advisory references observed in this run</b> · '+summary.counts['partly-observed']+' partial · '+summary.counts['awaiting-observation']+' awaiting action · '+summary.counts['later-visit']+' later visit · '+(summary.counts['reference-review']+summary.counts['visit-review'])+' need review.</p><p><b>'+summary.badges+'/'+summary.gyms.length+' badges recorded on character checklist</b> · separate from run evidence.</p>'+summary.gyms.map(x=>'<div class="vrow"><span>'+esc(x.name)+'<small>'+esc(x.recorded?'Character badge recorded':'Not recorded on checklist')+'</small></span>'+(x.available?'<button type="button" data-challenge-area-open="'+esc(x.areaId)+'">Open area</button>':'')+'</div>').join('')+'<p>These counts are guide coverage and observations, not proof of full regional completion.</p>';
 const labels={'visit-review':'Review saved visit history','later-visit':'Later visit — not active yet','reference-review':'Needs exact reference review','observed':'All listed actions observed','partly-observed':'Some listed actions observed','awaiting-observation':'Awaiting reviewed action','needs-evidence':'Needs run evidence','character-badge-recorded':'Character badge recorded — separate from run evidence'};
 const visitCard=visit.stages.length>1?'<p><b>'+esc(visit.current.label)+'</b> · Advisory story visit; does not change required objectives.</p>'+(!visit.valid?'<p>Saved visit history requires review.</p>':visit.next?formC('guide-visit',option('stage','Next actual story visit',[[visit.next.id,visit.next.label]],visit.next.id)+timestamp()+evidence(),'Record actual visit'):'<p>All listed visits recorded.</p>'):'';
 const entry=x=>'<div class="vrow"><div><b>'+esc(gymNames.get(x.id)?.name||x.id.replace(/-/g,' '))+'</b><small>'+esc(x.area+' · '+(x.kind==='review'?'Needs requirement review':x.kind==='gym'?'Badge reference':'Existing sourced checkpoint')+(x.sequenceStatus==='unsequenced'?' · Order not documented':x.sequenceStatus==='order-review'?' · Guide order needs review':'')+(x.missing?' · '+x.missing+' unresolved targets':'')+(x.evidenceState?' · '+labels[x.evidenceState]:''))+'</small><p>'+esc(x.note)+'</p>'+(x.visitStage?'<small>'+esc('Later visit: '+x.visitStage.label)+'</small>':'')+(x.previous.length?'<small>'+esc('Earlier guide references: '+x.previous.map(y=>y.id.replace(/-/g,' ')+': '+labels[y.state]).join(' · '))+'</small>':'')+(x.requirementStates.length?'<small>'+esc(x.requirementStates.map(y=>y.note+' — '+(y.state==='recorded'?'Prerequisite evidence recorded':'Prerequisite needs review')).join(' · '))+'</small>':'')+'<small>'+x.sources.map(y=>L(y.url,y.type)).join(' · ')+'</small></div>'+(x.available&&x.areaId!==r.id?'<button type="button" data-challenge-area-open="'+esc(x.areaId)+'">Open area</button>':'')+'</div>';
 return details('Regional story guide — '+r.region,'<p>'+rows.length+' references · '+rows.filter(x=>x.kind==='review').length+' awaiting requirement review. Linked milestones are displayed in guide order, with unsequenced references last. Independent branches may have alternate orders. Guide order and candidate requirements are advisory only; no additional completion or access credit is granted.</p>' +regionalCard+regionalReadinessCard(r,readiness)+visitCard+(local.length?local.map(entry).join(''):'<p>No additional guide records for this area.</p>')+'<details><summary>Other regional milestones ('+other.length+')</summary>'+other.map(entry).join('')+'</details>','v5challenge-story-guide');
}
const homeAreas={Kanto:'kanto:pallet-town',Johto:'johto:new-bark-town',Hoenn:'hoenn:littleroot-town',Sinnoh:'sinnoh:twinleaf-town',Unova:'unova:nuvema-town'};
let menuProfile=null,runView='menu',objectiveContext=null;
function view(){
 if(menuProfile!==p()){menuProfile=p();runView='menu';objectiveContext=null}
 return runView;
}
const action=(key,label,attrs='')=>'<button type="button" data-playthrough-menu="'+key+'" '+attrs+'>'+label+'</button>';
function guideTools(){
 const other=Object.entries(state.profiles).filter(([name,profile])=>name!==state.current&&profile.v4?.drafts?.challengeV5?.run);
 const saves=other.length?'<h3>Other saved games</h3>'+other.map(([name,profile])=>{
  const saved=profile.v4.drafts.challengeV5,r=V5Routes.find(r=>r.id===saved.area);
  return '<button type="button" data-playthrough-save="'+esc(name)+'">'+esc(name+' · '+(r?.name||saved.run.name))+'</button>';
 }).join(''):'';
 return details('Guide tools','<div class="flex vactions">'+btn('go','Regional progress','Adventure|Regions')+action('advanced','Advanced run setup')+'</div>'+saves,'v5-guide-tools');
}
function startQuick(region){
 setGuideArrivalHint(null);
 const home=Object.hasOwn(homeAreas,region)&&V5Routes.find(r=>r.id===homeAreas[region]&&r.region===region);
 if(!home)return;
 const next=C.newRun({id:uid(),name:region+' playthrough',at:Date.now()});
 if(store().run){
  const label=region+' run';
  let name=label,n=2;
  while(Object.hasOwn(state.profiles,name))name=label+' '+n++;
  state.profiles[name]=blank();
  state.current=name;
  Object.assign(V().ui,{currentModule:'Adventure',sub:'Playthrough',tab:'V4'});
 }
 view();
 Object.assign(store(),{run:next,area:home.id,quickStart:true});
 runView='active';
 save();rerender();
 document.querySelector('[data-playthrough-menu="menu"]')?.focus({preventScroll:true});
}
// Review files contain only tile bindings and rules. Keep them session-local
// and scoped to the profile, run and area that opened the file chooser.
let walkingReview=null;
const reviewScope=(r,run)=>JSON.stringify([state.current,run.id,run.startedAt,r.id]);
function walkReviewTools(r,run){
 const loaded=walkingReview?.scope===reviewScope(r,run);
 return details('Reviewed walking routes','<p>Uses your calibrated Map atlas floors, linked checkpoints and recorded position. Optional area reviews last until reload.</p>'+
  (loaded?'<button type="button" data-guide-clear-review>Clear walking review</button>':'<label>Load local area review <input type="file" accept=".json" data-guide-review></label>'),'v5-guide-walk-tools');
}
document.addEventListener('change',async e=>{
 if(!e.target.matches?.('[data-guide-review]'))return;
 const file=e.target.files?.[0],r=route(),run=store().run;
 if(!file||!r||!run)return;
 const scope=reviewScope(r,run);
 try{
  if(file.size>1024*1024)throw Error('Area review exceeds 1 MB.');
  const data=V5GuideWalk.readReview(JSON.parse(await file.text()),r);
  if(!route()||!store().run||reviewScope(route(),store().run)!==scope||!e.target.isConnected)return;
  walkingReview={scope,data};rerender();
 }catch{e.target.value='';alert('Check the area ID, reviewed tiles and passage rules in this file.')}
});
document.addEventListener('click',e=>{
 if(e.target.closest('[data-guide-clear-review]')){walkingReview=null;rerender()}
});
let guidePage=null,guideScope='';
function guideRegionalLeagueSteps(r,run){
 const L=V5LeagueAttempts,summary=L.overview(V().drafts.leagueAttemptsV5||[],run,r);
 const note=r.region==='Johto'?'First-story Johto League: defeat Will, Koga, Bruno, Karen and Champion Lance consecutively in one attempt. A loss resets the attempt.':r.region==='Unova'?'First-story Elite Four: win all four in one attempt, in any order. Alder is not part of this story clear.':r.region==='Sinnoh'?'First-story Sinnoh League: defeat Aaron, Bertha, Flint, Lucian and Champion Cynthia consecutively in one attempt. A loss resets the attempt.':r.region==='Hoenn'?'First-story Hoenn League: defeat Sidney, Phoebe, Glacia, Drake and Champion Wallace consecutively in one attempt. A loss resets the attempt.':'First-story Kanto League: defeat Lorelei, Bruno, Agatha, Lance and Champion Gary consecutively in one attempt. A loss resets the attempt.';
 if(!summary||['reference-review','history-review'].includes(summary.state))return [{title:'Review the Elite Four reference',note,done:false,keys:[]}];
 if(['not-started','restart-required'].includes(summary.state))return [{title:'Start Elite Four attempt',note:note+(summary.state==='restart-required'?' Earlier failed-attempt wins do not carry over.':''),done:false,keys:[],leagueEvent:{kind:'start',opponent:null}}];
 return summary.rows.map(x=>({title:x.name,note:note+' · '+summary.done+'/'+summary.total+' wins in the current attempt.',done:x.state==='won',keys:[JSON.stringify([r.id,'trainers',x.id])],leagueEvent:x.state==='next'?{kind:'victory',opponent:x.id}:null}));
}
function guideLeagueButtons(step,r,run){
 if(!step?.leagueEvent)return '';
 const {kind,opponent}=step.leagueEvent,button=(action,label,primary=false)=>'<button type="button" '+(primary?'class="primary" ':'')+'data-guide-league-event="'+esc(JSON.stringify([run.id,r.id,action,action==='abandon'?null:opponent]))+'">'+esc(label)+'</button>';
 return button(kind,kind==='start'?'Start attempt':'Mark done',true)+(kind==='victory'?button('loss','Record loss'):'');
}
function guideSteps(r,run,o,ctx,q,g){
 const h=V().drafts.storyEvidenceV5||[],refs=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates];
 const plan=C.storySequenceEvidence(run,r.region,V5Routes,h,null,null);
 const finale=['unova:pokemon-league','unova:n-s-castle','unova:nuvema-town','kanto:indigo-plateau','johto:indigo-plateau','hoenn:ever-grande-city','sinnoh:pokemon-league'].includes(r.id)?V5RegionalFinale.status(h,V().drafts.leagueAttemptsV5||[],run,V5Routes,r.region,V5LeagueAttempts):null;
 const options=new Map(C.guideActionOptions(r).map(x=>[x.id,x]));
 const objectives=new Map(o.rows.map(x=>[x.key,x])),blocked=new Set((ctx.blockedObjectives||[]).map(x=>x.key));
 const used=new Set(),steps=[],storyOnly=['story','rush'].includes(run.rules.mode),collector=run.rules.mode==='collector';
 if(r.id==='unova:pokemon-league')used.add(JSON.stringify([r.id,'trainers','npc:unova:pokemon-league:champion-alder']));
 const visit=r.id==='unova:striaton-city'?C.storyGuideVisit(run,r):null;
 const observed=new Set(plan.filter(x=>x.evidenceState==='observed').map(x=>x.id));
 const openingSuperseded={
 "dragonspiral-entry-stair":["dragonspiral-plasma-4f","dragonspiral-plasma-6f","dragonspiral-n"],
 "dragonspiral-pillar-stair":["dragonspiral-plasma-4f","dragonspiral-plasma-6f","dragonspiral-n"],
 "dragonspiral-jump-room":["dragonspiral-plasma-4f","dragonspiral-plasma-6f","dragonspiral-n"],
 "dragonspiral-ring-room":["dragonspiral-plasma-6f","dragonspiral-n"],
 "dragonspiral-summit-stair":["dragonspiral-n"],
 "relic-story-west-stair":["relic-plasma-b1f","relic-plasma-b2f","relic-plasma-b3f","relic-plasma-b4f","relic-castle-confrontation"],
 "castle-main-entrance":["castle-n-battle","castle-ghetsis-battle","nuvema-looker-dialogue"],
 "castle-main-stair-1":["castle-n-battle","castle-ghetsis-battle","nuvema-looker-dialogue"],
 "castle-main-stair-2":["castle-n-battle","castle-ghetsis-battle","nuvema-looker-dialogue"],
 "castle-main-stair-3":["castle-n-battle","castle-ghetsis-battle","nuvema-looker-dialogue"],
 "castle-throne-door":["castle-n-battle","castle-ghetsis-battle","nuvema-looker-dialogue"],
 "johto-radio-first-up-1":["radio-petrel","johto-basement-key","radio-archer"],
 "johto-radio-first-up-2":["radio-petrel","johto-basement-key","radio-archer"],
 "johto-radio-first-up-3":["radio-petrel","johto-basement-key","radio-archer"],
 "johto-radio-first-up-4":["radio-petrel","johto-basement-key","radio-archer"],
 "johto-tunnel-basement-stairs":["johto-tunnel-rival","johto-tunnel-card","radio-archer"],
 "johto-tunnel-warehouse-door":["johto-tunnel-card","radio-archer"],
 "johto-radio-return-up-1":["johto-radio-proton","johto-radio-ariana","radio-archer"],
 "johto-radio-return-up-2":["johto-radio-proton","johto-radio-ariana","radio-archer"],
 "johto-radio-return-east":["johto-radio-proton","johto-radio-ariana","radio-archer"],
 "johto-radio-east-up-5":["johto-radio-ariana","radio-archer"],
 "johto-ice-first-ladder":["johto-ice-kimono","johto-clair-win"],
 "johto-ice-boulder-ladder":["johto-ice-kimono","johto-clair-win"],
 "johto-ice-center-ladder":["johto-ice-kimono","johto-clair-win"],
 "johto-ice-east-ladder":["johto-ice-kimono","johto-clair-win"],
 "johto-ice-return-b1":["johto-ice-kimono","johto-clair-win"],
 "johto-ice-final-ladder":["johto-ice-kimono","johto-clair-win"],
 "hoenn-vr-first-ladder":["hoenn-victory-cross","hoenn-first-elite-four"],
 "hoenn-vr-second-ladder":["hoenn-victory-cross","hoenn-first-elite-four"],
 "hoenn-vr-waterfall-room":["hoenn-victory-cross","hoenn-first-elite-four"],
 "hoenn-vr-final-ladder":["hoenn-victory-cross","hoenn-first-elite-four"],
 "sinnoh-vr-first-stairs":["sinnoh-victory-cross","sinnoh-first-elite-four"],
 "sinnoh-vr-boulder-stairs":["sinnoh-victory-cross","sinnoh-first-elite-four"],
 "sinnoh-vr-basement-room":["sinnoh-victory-cross","sinnoh-first-elite-four"],
 "sinnoh-vr-waterfall-stairs":["sinnoh-victory-cross","sinnoh-first-elite-four"],

 "unova-vr-first-stair":["victory-road-ascent","unova-first-elite-four"],
 "unova-vr-east-cave-stair":["victory-road-ascent","unova-first-elite-four"],
 "unova-vr-dwayne-stair":["victory-road-ascent","unova-first-elite-four"],
 "unova-vr-west-cave-stair":["victory-road-ascent","unova-first-elite-four"],
 "unova-vr-doctor-stair":["victory-road-ascent","unova-first-elite-four"],
 "unova-vr-fifth-floor":["victory-road-ascent","unova-first-elite-four"],
 "unova-vr-sixth-floor":["victory-road-ascent","unova-first-elite-four"],
 "unova-vr-final-stair":["victory-road-ascent","unova-first-elite-four"],

 "mansion-main-stairs":["mansion-secret-key","kanto-blaine-win"],
 "mansion-north-stairs":["mansion-secret-key","kanto-blaine-win"],
 "mansion-west-drop":["mansion-secret-key","kanto-blaine-win"],
 "mansion-basement-stairs":["mansion-secret-key","kanto-blaine-win"],
 "victory-road-first-ladder":["kanto-victory-road-cross","kanto-first-elite-four"],
 "victory-road-second-ladder":["kanto-victory-road-cross","kanto-first-elite-four"],
 "victory-road-boulder-drop":["kanto-victory-road-cross","kanto-first-elite-four"],
 "victory-road-return-ladder":["kanto-victory-road-cross","kanto-first-elite-four"],
 "victory-road-final-ladder":["kanto-victory-road-cross","kanto-first-elite-four"],
 "silph-card-panel-out":["silph-card-key","silph-gary","silph-giovanni"],
 "silph-card-panel-back":["silph-card-key","silph-gary","silph-giovanni"],
 "silph-card-exit-panel":["silph-gary","silph-giovanni"],
 "silph-card-return-panel":["silph-gary","silph-giovanni"],
 "silph-rival-panel":["silph-gary","silph-giovanni"],
 "silph-boardroom-panel":["silph-giovanni"],
 "magma-hideout-first-door":["hoenn-magma-approach","magma-maxie"],
 "magma-hideout-second-door":["hoenn-magma-approach","magma-maxie"],
 "magma-hideout-maxie-door":["hoenn-magma-approach","magma-maxie"],
 "warehouse-east-stairs":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "warehouse-up-b1f":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "warehouse-west-panel":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "warehouse-next-panel":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "warehouse-up-1f":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "warehouse-2f-west-panel":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "warehouse-down-2f":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "warehouse-down-to-key":["sinnoh-galactic-key","sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "hq-enter-2f":["sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "hq-meeting-panel":["sinnoh-hq-looker","sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "hq-hall-west-panel":["sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "hq-rest-room-stairs":["sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "hq-3f-west-panel":["sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "hq-cyrus-stairs":["sinnoh-hq-cyrus","sinnoh-hq-saturn"],
 "hq-lab-panel":["sinnoh-hq-saturn"],
 "hq-control-room-door":["sinnoh-hq-saturn"],
 "aqua-hideout-down-1f":["hoenn-aqua-approach","aqua-matt"],
 "aqua-hideout-left-panel":["hoenn-aqua-approach","aqua-matt"],
 "aqua-hideout-southeast-panel":["hoenn-aqua-approach","aqua-matt"],
 "aqua-hideout-down-central":["hoenn-aqua-approach","aqua-matt"],
 "aqua-hideout-northeast-panel":["hoenn-aqua-approach","aqua-matt"],
 "aqua-hideout-up-west":["hoenn-aqua-approach","aqua-matt"],
 "aqua-hideout-down-west":["hoenn-aqua-approach","aqua-matt"],
 "aqua-hideout-dock-panel":["hoenn-aqua-approach","aqua-matt"],
 "sky-pillar-exit-cave":["sky-pillar-rayquaza"],
 "sky-pillar-enter-tower":["sky-pillar-rayquaza"],
 "sky-pillar-up-1f":["sky-pillar-rayquaza"],
 "sky-pillar-up-2f":["sky-pillar-rayquaza"],
 "sky-pillar-first-up-3f":["sky-pillar-rayquaza"],
 "sky-pillar-drop-4f":["sky-pillar-rayquaza"],
 "sky-pillar-second-up-3f":["sky-pillar-rayquaza"],
 "sky-pillar-up-4f":["sky-pillar-rayquaza"],
 "sky-pillar-up-5f":["sky-pillar-rayquaza"],
 "seafloor-enter-room1":["hoenn-seafloor-approach","seafloor-archie"],
 "seafloor-rock-smash-room1":["hoenn-seafloor-approach","seafloor-archie"],
 "seafloor-strength-room2":["hoenn-seafloor-approach","seafloor-archie"],
 "seafloor-current-room6":["hoenn-seafloor-approach","seafloor-archie"],
 "seafloor-north-room3":["hoenn-seafloor-approach","seafloor-archie"],
 "bell-tower-up-1f":["bell-tower-ho-oh"],
 "bell-tower-up-2f":["bell-tower-ho-oh"],
 "bell-tower-up-3f":["bell-tower-ho-oh"],
 "bell-tower-up-4f":["bell-tower-ho-oh"],
 "bell-tower-up-5f":["bell-tower-ho-oh"],
 "bell-tower-up-6f":["bell-tower-ho-oh"],
 "bell-tower-up-7f":["bell-tower-ho-oh"],
 "bell-tower-8f-south-panel":["bell-tower-ho-oh"],
 "bell-tower-9f-west-panel":["bell-tower-ho-oh"],
 "bell-tower-8f-central-panel":["bell-tower-ho-oh"],
 "bell-tower-up-9f":["bell-tower-ho-oh"],
 "bell-tower-up-10f":["bell-tower-ho-oh"],
 'cold-storage-container-door':['cold-storage-plasma'],
 "dragonspiral-plasma-4f":["dragonspiral-n"],
 "dragonspiral-plasma-6f":["dragonspiral-n"],
 "relic-plasma-b1f":["relic-castle-confrontation"],
 "relic-plasma-b2f":["relic-castle-confrontation"],
 "relic-plasma-b3f":["relic-castle-confrontation"],
 "relic-plasma-b4f":["relic-castle-confrontation"],
 'kanto-rock-tunnel-cross':['celadon-tea','hideout-scope','tower-fuji-flute'], 'kanto-hideout-guard':['hideout-lift-key','hideout-scope'], 'kanto-hideout-poster':['hideout-lift-key','hideout-scope'],
 'johto-rage-boss':['rage-lance'],'johto-hq-petrel':['hq-signal','hq-whirlpool'],'johto-hq-ariana':['hq-signal','hq-whirlpool'],
 'elm-starter':['route-30-egg','elm-egg-delivery'],'elm-pokegear':['route-30-egg','elm-egg-delivery'],'cherrygrove-tour':['route-30-egg','elm-egg-delivery'],'cherrygrove-shoes':['route-30-egg','elm-egg-delivery'],'johto-cherrygrove-map':['route-30-egg','elm-egg-delivery'],'johto-route29-rival':['elm-egg-delivery'],
 'pallet-starter':['viridian-parcel','pallet-dex'],'pallet-first-rival':['viridian-parcel','pallet-dex'], 'kanto-mtmoon-fossil-nerd':['mt-moon-fossil-choice'],
 'nuvema-xtransceiver':['nuvema-dex','accumula-n'],'nuvema-bianca-house':['nuvema-dex','accumula-n'],'nuvema-cheren-lab':['nuvema-dex','accumula-n'],
 'nuvema-town-map':['accumula-n','route2-bianca'],'route1-juniper-balls':['accumula-n','route2-bianca'],'route1-bianca-check':['accumula-n','route2-bianca'],
 'accumula-center':['accumula-n'],'route2-running-shoes':['route2-bianca']};
 const superseded=id=>!observed.has(id)&&(openingSuperseded[id]||[]).some(x=>observed.has(x));
 const localPrerequisiteMissing=row=>row.previous.some(q=>q.areaId===r.id&&q.state!=='observed'&&!superseded(q.id)&&
  !(row.id==='victory-road-ascent'&&r.id==='unova:victory-road'&&q.id.startsWith('unova-vr-'))&&
  !(row.id==='hoenn-victory-cross'&&r.id==='hoenn:victory-road'&&q.id.startsWith('hoenn-vr-'))&&
  !(row.id==='sinnoh-victory-cross'&&r.id==='sinnoh:victory-road'&&q.id.startsWith('sinnoh-vr-'))&&
  !(row.id==='striaton-cut'&&q.id==='unova-gym0'&&visit?.valid&&visit.current.order>=1)&&
  !((row.id==='castelia-bianca'&&q.id==='unova-gym2'&&observed.has('castelia-insect-badge'))||
    (row.id==='driftveil-bianca'&&q.id==='unova-gym4'&&observed.has('driftveil-quake-badge'))||
    (row.id==='opelucid-master-ball'&&q.id==='unova-gym7'&&observed.has('opelucid-legend-badge'))||
    (row.id==='cerulean-rocket'&&q.id==='kanto-gym1'&&observed.has('kanto-misty-win'))||
    (row.id==='azalea-silver'&&q.id==='johto-gym1'&&observed.has('johto-bugsy-win'))||
    ((row.id==='route210-charm'&&q.id==='route-210-psyduck'&&observed.has('sinnoh-psyduck-clear'))||(row.id==='sinnoh-byron-win'&&q.id==='sinnoh-gym5'&&observed.has('iron-island-strength'))||(row.id==='canalave-library-meeting'&&q.id==='sinnoh-gym5'&&observed.has('sinnoh-byron-win'))||(row.id==='sunyshore-waterfall'&&q.id==='sinnoh-gym7'&&observed.has('sinnoh-volkner-win'))||(row.id==='sinnoh-distortion-puzzle'&&q.id==='spear-commanders'&&observed.has('sinnoh-commander-pair'))||(row.id==='sinnoh-jupiter-win'&&q.id==='sinnoh-gym1'&&observed.has('sinnoh-gardenia-win'))||(row.id==='eterna-bicycle'&&q.id==='eterna-cycle-shop-rescue'&&observed.has('sinnoh-jupiter-win'))||(row.id==='sinnoh-marsh-incident'&&q.id==='sinnoh-gym4'&&observed.has('sinnoh-wake-win'))||(row.id==='veilstone-dex-rescue'&&q.id==='sinnoh-gym3'&&observed.has('sinnoh-maylene-win'))||false)||
    (row.id==='petalburg-surf'&&q.id==='hoenn-gym4'&&observed.has('hoenn-norman-win')&&observed.has('hoenn-norman-facade'))||
    (row.id==='mossdeep-dive'&&q.id==='hoenn-gym6'&&observed.has('hoenn-tate-liza')&&observed.has('hoenn-space-center'))||
    (row.id==='goldenrod-squirt'&&q.id==='johto-gym2'&&observed.has('johto-whitney-badge'))||
    (row.id==='ecruteak-clear-bell'&&q.id==='ecruteak-kimono'&&observed.has('johto-kimono-sequence'))||
    (row.id==='ecruteak-clear-bell'&&q.id==='johto-kimono-sequence'&&observed.has('ecruteak-kimono'))));
 for(const row of plan){
  if(row.areaId!==r.id||row.kind==='gym'||['later-visit','visit-review'].includes(row.evidenceState))continue;
  if(row.id==='nacrene-dark-stone'&&row.previous.some(q=>q.state!=='observed'))continue;
  if(row.id==='mistralton-jet-badge'&&!observed.has('celestial-bell'))continue;
  if(row.id==='opelucid-legend-badge'&&!observed.has('opelucid-dialogue'))continue;
  if(row.id==='opelucid-master-ball'&&!observed.has('opelucid-legend-badge'))continue;
  if(row.id==='icirrus-freeze-badge'&&!observed.has('twist-surf'))continue;
  // Bill and Misty can be completed in either order; the burglarized-house Rocket stop follows both in this walkthrough.
  if(row.id==='cerulean-rocket'&&!observed.has('cerulean-rocket')&&(!observed.has('bill-ticket')||!observed.has('kanto-misty-win'))){used.add(JSON.stringify([r.id,'trainers','npc:kanto:cerulean-city:team-rocket-grunt']));continue}
  if(row.id==='kanto-surge-win'&&!observed.has('kanto-surge-win')&&(!observed.has('ss-anne-cut')||!observed.has('kanto-misty-win'))){used.add(JSON.stringify([r.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge']));continue}
  if(storyOnly&&r.region==='Kanto'&&row.classification==='optional')continue;
  if(storyOnly&&((r.id==='unova:dreamyard'&&(row.classification==='optional'||row.id==='dreamyard-joey'))||row.id==='striaton-cgear'))continue;
  const ref=refs.find(x=>x.id===row.id),guide=options.get(row.id);
  const keys=guide?[guide.key]:ref?.targets.length?ref.targets.map(([k,id])=>JSON.stringify([r.id,k,id])):ref?.classification==='mandatory'?[JSON.stringify([r.id,'story',ref.id])]:[];
  for(const key of keys)used.add(key);
  if(collector&&(row.classification==='optional'||row.proposedClassification==='optional')&&keys.some(key=>objectives.get(key)?.kind==='trainers'))continue;
  if(superseded(row.id))continue;
  // Older Castle runs already inside the finale do not gain retroactive hallway marks.
  if(row.id.startsWith('castle-main-')||row.id==='castle-throne-door'){
   if(finale?.rows[1]?.state==='done'||finale?.rows[2]?.state==='done'||finale?.rows[3]?.state==='done'||finale?.rows[0]?.state!=='done')continue;
  }
  if(!observed.has(row.id)&&((row.id==='dragonspiral-entry-stair'&&!observed.has('icirrus-freeze-badge'))||(row.id==='relic-story-west-stair'&&!observed.has('dragonspiral-n'))))continue;
  if(r.region==='Sinnoh'){
   const prerequisites={
    'sinnoh-running-shoes':['sinnoh-initial-rival'],
    'verity-mars':['valor-saturn'],
    'route-210-psyduck':['sinnoh-marsh-incident'],
    'sinnoh-grunt-chase':['sinnoh-marsh-incident'],
    'sinnoh-lakefront-grunt':['sinnoh-grunt-chase'],
    'sinnoh-secret-potion':['sinnoh-lakefront-grunt'],
    'sinnoh-psyduck-clear':['sinnoh-secret-potion'],
    'route210-charm':['sinnoh-psyduck-clear'],
    'celestic-grunt':['route210-charm'],
    'sinnoh-canalave-barry':['celestic-surf'],
    'iron-island-strength':['sinnoh-canalave-barry'],
    'sinnoh-byron-win':['iron-island-strength'],
    'canalave-library-meeting':['sinnoh-byron-win'],
    'valor-saturn':['canalave-library-meeting'],
    'sinnoh-north-coronet-cross':['verity-mars'],
    'route217-rock-climb':['sinnoh-north-coronet-cross'],
    'sinnoh-candice-win':['route217-rock-climb'],
    'acuity-barry':['sinnoh-candice-win'],
    'sinnoh-hq-storage-key':['acuity-barry'],
    "warehouse-east-stairs":["sinnoh-hq-storage-key"],
    "warehouse-up-b1f":["sinnoh-hq-storage-key"],
    "warehouse-west-panel":["sinnoh-hq-storage-key"],
    "warehouse-next-panel":["sinnoh-hq-storage-key"],
    "warehouse-up-1f":["sinnoh-hq-storage-key"],
    "warehouse-2f-west-panel":["sinnoh-hq-storage-key"],
    "warehouse-down-2f":["sinnoh-hq-storage-key"],
    "warehouse-down-to-key":["sinnoh-hq-storage-key"],
    'sinnoh-galactic-key':['sinnoh-hq-storage-key'],
    "hq-enter-2f":["sinnoh-galactic-key"],
    "hq-meeting-panel":["sinnoh-galactic-key"],
    'sinnoh-hq-looker':['sinnoh-galactic-key'],
    "hq-hall-west-panel":["sinnoh-hq-looker"],
    "hq-rest-room-stairs":["sinnoh-hq-looker"],
    "hq-3f-west-panel":["sinnoh-hq-looker"],
    "hq-cyrus-stairs":["sinnoh-hq-looker"],
    'sinnoh-hq-cyrus':['sinnoh-hq-looker'],
    "hq-lab-panel":["sinnoh-hq-cyrus"],
    "hq-control-room-door":["sinnoh-hq-cyrus"],
    'sinnoh-hq-saturn':['sinnoh-hq-cyrus'],
    'sinnoh-coronet-summit':['sinnoh-hq-saturn'],
    'spear-grunts':['sinnoh-coronet-summit'],
    'sinnoh-commander-pair':['spear-grunts'],
    'sinnoh-distortion-puzzle':['sinnoh-commander-pair'],
    'distortion-cyrus':['sinnoh-distortion-puzzle'],
    'distortion-giratina':['distortion-cyrus'],
    'sinnoh-rowan-return':['distortion-giratina'],
    'sunyshore-lighthouse-volkner':['sinnoh-rowan-return'],
    'sinnoh-volkner-win':['sunyshore-lighthouse-volkner'],
    'sunyshore-waterfall':['sinnoh-volkner-win'],
    'sinnoh-victory-cross':['sunyshore-waterfall'],
    'sinnoh-league-barry':['sinnoh-victory-cross'],
    'sinnoh-first-elite-four':['sinnoh-league-barry'],
    'veilstone-hq-resolution':['acuity-barry'],
    'sinnoh-parcel':['rowan-dex'],
    'sinnoh-school-parcel':['sinnoh-parcel'],
    'sinnoh-roark-win':['oreburgh-mine-roark'],
    'jubilife-galactic':['sinnoh-roark-win'],
    'sinnoh-windworks-guard':['sinnoh-little-girl'],
    'sinnoh-windworks-door':['floaroma-meadow-works-key'],
    'sinnoh-windworks-grunt-2':['sinnoh-windworks-door'],
    'sinnoh-windworks-grunt-3':['sinnoh-windworks-grunt-2'],
    'windworks-mars':['sinnoh-windworks-grunt-3'],
    'sinnoh-forest-cross':['windworks-mars'],
    'sinnoh-eterna-statue':['sinnoh-forest-cross'],
    'sinnoh-gardenia-win':['eterna-cut'],
    'sinnoh-jupiter-win':['sinnoh-gardenia-win'],
    'eterna-bicycle':['sinnoh-jupiter-win'],
    'sinnoh-hearthome-contest':['eterna-bicycle'],
    'sinnoh-fantina-win':['sinnoh-hearthome-contest'],
    'sinnoh-route209-rival':['sinnoh-fantina-win'],
    'sinnoh-maylene-win':['sinnoh-defog'],
    'veilstone-dex-rescue':['sinnoh-maylene-win'],
    'sinnoh-warehouse-fly':['veilstone-dex-rescue'],
    'sinnoh-pastoria-barry':['sinnoh-warehouse-fly'],
    'sinnoh-wake-win':['sinnoh-pastoria-barry'],
    'sinnoh-marsh-incident':['sinnoh-wake-win']};
   if(['eterna-cycle-shop-rescue','route-210-psyduck','veilstone-hq-resolution','spear-commanders'].includes(row.id))continue;
   if(!observed.has(row.id)&&(prerequisites[row.id]||[]).some(x=>!observed.has(x)))continue;
   if(storyOnly&&(row.classification==='optional'||row.proposedClassification==='optional'))continue;
  }
  if(r.region==='Hoenn'){
   const prerequisites={
    'hoenn-neighbor':['hoenn-home-clock'],
    'birch-dex':['route103-rival'],
    'hoenn-birch-balls':['birch-dex'],
    'hoenn-running-shoes':['birch-dex'],
    'hoenn-petalburg-father':['birch-dex'],
    'hoenn-rustboro-cut':['petalburg-woods-aqua'],
    'hoenn-roxanne-win':['hoenn-rustboro-cut'],
    'rusturf-aqua-grunt':['hoenn-roxanne-win'],
    'rusturf-devon-goods':['rusturf-aqua-grunt'],
    'briney-transport':['devon-letter','hoenn-devon-ball','hoenn-devon-pokenav'],
    'hoenn-brawly-win':['briney-transport'],
    'hoenn-granite-flash':['hoenn-brawly-win'],
    'granite-letter':['hoenn-granite-flash','devon-letter'],
    'hoenn-slateport-boat':['granite-letter'],
    'hoenn-shipyard':['hoenn-slateport-boat'],
    'slateport-aqua':['hoenn-shipyard'],
    'slateport-goods':['slateport-aqua'],
    'hoenn-route110-rival':['slateport-goods'],
    'hoenn-itemfinder':['hoenn-route110-rival'],
    'mauville-rock-smash':['hoenn-route110-rival'],
    'hoenn-wally-win':['mauville-rock-smash'],
    'hoenn-wattson-win':['hoenn-wally-win'],
    'hoenn-fiery-cross':['hoenn-wattson-win'],
    'hoenn-meteor-falls-scene':['hoenn-fiery-cross'],
    'hoenn-rusturf-strength':['hoenn-meteor-falls-scene'],
    'hoenn-cable-car':['hoenn-rusturf-strength','hoenn-meteor-falls-scene'],
    'hoenn-chimney-1':['hoenn-cable-car'],
    'hoenn-chimney-2':['hoenn-chimney-1'],
    'hoenn-chimney-3':['hoenn-chimney-2'],
    'chimney-maxie':['hoenn-chimney-3'],
    'chimney-meteorite':['chimney-maxie'],
    'hoenn-flannery-win':['chimney-meteorite'],
    'hoenn-go-goggles':['hoenn-flannery-win'],
    'hoenn-norman-win':['hoenn-go-goggles'],
    'hoenn-norman-facade':['hoenn-norman-win'],
    'petalburg-surf':['hoenn-norman-win','hoenn-norman-facade'],
    'weather-shelly':['petalburg-surf'],
    'route119-rival':['weather-shelly'],
    'hoenn-route119-fly':['route119-rival'],
    'route120-scope':['hoenn-route119-fly'],
    'fortree-gym-blocker':['route120-scope'],
    'hoenn-winona-win':['fortree-gym-blocker'],
    'hoenn-lilycove-center':['hoenn-winona-win'],
    'hoenn-pyre-aqua':['hoenn-lilycove-center'],
    'pyre-magma-emblem':['hoenn-pyre-aqua'],
    "magma-hideout-first-door":["pyre-magma-emblem"],
    "magma-hideout-second-door":["pyre-magma-emblem"],
    "magma-hideout-maxie-door":["pyre-magma-emblem"],
    'hoenn-magma-approach':['pyre-magma-emblem'],
    'magma-maxie':['hoenn-magma-approach'],
    'hoenn-slateport-theft':['magma-maxie'],
    "aqua-hideout-down-1f":["hoenn-slateport-theft"],
    "aqua-hideout-left-panel":["hoenn-slateport-theft"],
    "aqua-hideout-southeast-panel":["hoenn-slateport-theft"],
    "aqua-hideout-down-central":["hoenn-slateport-theft"],
    "aqua-hideout-northeast-panel":["hoenn-slateport-theft"],
    "aqua-hideout-up-west":["hoenn-slateport-theft"],
    "aqua-hideout-down-west":["hoenn-slateport-theft"],
    "aqua-hideout-dock-panel":["hoenn-slateport-theft"],
    'hoenn-aqua-approach':['hoenn-slateport-theft'],
    'aqua-matt':['hoenn-aqua-approach'],
    'hoenn-tate-liza':['aqua-matt'],
    'hoenn-space-center':['hoenn-tate-liza'],
    'mossdeep-dive':['hoenn-space-center'],
    "seafloor-enter-room1":["mossdeep-dive"],
    "seafloor-rock-smash-room1":["mossdeep-dive"],
    "seafloor-strength-room2":["mossdeep-dive"],
    "seafloor-current-room6":["mossdeep-dive"],
    "seafloor-north-room3":["mossdeep-dive"],
    'hoenn-seafloor-approach':['mossdeep-dive'],
    'seafloor-archie':['hoenn-seafloor-approach'],
    'hoenn-pacifidlog-center':['seafloor-archie'],
    'hoenn-sootopolis-steven':['hoenn-pacifidlog-center'],
    'origin-wallace':['hoenn-sootopolis-steven'],
    "sky-pillar-exit-cave":["origin-wallace"],
    "sky-pillar-enter-tower":["origin-wallace"],
    "sky-pillar-up-1f":["origin-wallace"],
    "sky-pillar-up-2f":["origin-wallace"],
    "sky-pillar-first-up-3f":["origin-wallace"],
    "sky-pillar-drop-4f":["origin-wallace"],
    "sky-pillar-second-up-3f":["origin-wallace"],
    "sky-pillar-up-4f":["origin-wallace"],
    "sky-pillar-up-5f":["origin-wallace"],
    'sky-pillar-rayquaza':['origin-wallace'],
    'sootopolis-resolution':['sky-pillar-rayquaza'],
    'hoenn-waterfall':['sootopolis-resolution'],
    'hoenn-juan-win':['hoenn-waterfall'],
    'hoenn-victory-wally':['hoenn-juan-win'],
    'hoenn-victory-cross':['hoenn-victory-wally'],
    'hoenn-first-elite-four':['hoenn-victory-cross']};
   if(!observed.has(row.id)&&(prerequisites[row.id]||[]).some(x=>!observed.has(x)))continue;
   if(storyOnly&&(row.classification==='optional'||row.proposedClassification==='optional'))continue;
  }
  if(r.region==='Johto'){
   const prerequisites={
    'johto-route29-rival':['route-30-egg'],
    'elm-egg-delivery':['route-30-egg','johto-route29-rival'],
    'johto-falkner-win':['sprout-elder','sprout-flash'],
    'johto-violet-egg':['johto-falkner-win'],
    'johto-bugsy-win':['slowpoke-rocket'],
    'azalea-silver':['slowpoke-rocket','johto-bugsy-win'],
    'johto-radio-card':['ilex-cut'],
    'johto-whitney-win':['johto-radio-card'],
    'johto-whitney-badge':['johto-whitney-win'],
    'goldenrod-squirt':['johto-whitney-badge'],
    'route-36-sudowoodo':['goldenrod-squirt'],
    'johto-morty-win':['burned-tower-beasts','ecruteak-surf'],
    'cianwood-medicine':['lighthouse-jasmine'],
    'johto-chuck-win':['cianwood-medicine'],
    'johto-fly':['johto-chuck-win'],
    'johto-jasmine-win':['lighthouse-medicine-delivery'],
    'rage-lance':['johto-rage-boss'],
    'johto-hq-petrel':['hq-passwords'],
    'johto-hq-ariana':['johto-hq-petrel'],
    'hq-signal':['johto-hq-petrel','johto-hq-ariana'],
    'johto-pryce-win':['hq-signal','hq-whirlpool'],
    "johto-radio-first-up-1":["radio-disguise"],
    "johto-tunnel-basement-stairs":["johto-basement-key"],
    "johto-tunnel-warehouse-door":["johto-tunnel-rival"],
    "johto-radio-return-up-1":["johto-tunnel-card"],
    "johto-radio-east-up-5":["johto-radio-proton"],
    "johto-ice-first-ladder":["johto-waterfall"],
    "johto-radio-first-up-2":["radio-disguise"],
    "johto-radio-first-up-3":["radio-disguise"],
    "johto-radio-first-up-4":["radio-disguise"],
    "johto-radio-return-up-2":["johto-tunnel-card"],
    "johto-radio-return-east":["johto-tunnel-card"],
    "johto-ice-boulder-ladder":["johto-waterfall"],
    "johto-ice-center-ladder":["johto-waterfall"],
    "johto-ice-east-ladder":["johto-waterfall"],
    "johto-ice-return-b1":["johto-waterfall"],
    "johto-ice-final-ladder":["johto-waterfall"],
    'radio-petrel':['radio-disguise'],
    'johto-basement-key':['radio-petrel'],
    'johto-tunnel-rival':['johto-basement-key'],
    'johto-tunnel-card':['johto-tunnel-rival'],
    'johto-radio-proton':['johto-tunnel-card'],
    'johto-radio-ariana':['johto-radio-proton'],
    'radio-archer':['johto-radio-ariana'],
    'johto-rainbow-wing':['radio-archer'],
    'johto-clair-win':['johto-ice-kimono'],
    'dragon-den-trial':['johto-clair-win'],
    'johto-rising-badge':['dragon-den-trial'],
    'johto-elm-master':['johto-rising-badge'],
    'johto-kimono-sequence':['johto-elm-master','johto-rainbow-wing'],
    "bell-tower-up-1f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-2f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-3f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-4f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-5f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-6f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-7f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-8f-south-panel":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-9f-west-panel":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-8f-central-panel":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-9f":['ecruteak-clear-bell','johto-rainbow-wing'],
    "bell-tower-up-10f":['ecruteak-clear-bell','johto-rainbow-wing'],
    'bell-tower-ho-oh':['ecruteak-clear-bell','johto-rainbow-wing'],
    'johto-tohjo-cross':['bell-tower-ho-oh']};
   if(!observed.has(row.id)&&(prerequisites[row.id]||[]).some(x=>!observed.has(x)))continue;
   if(row.id==='ecruteak-kimono')continue;
   if(row.id==='johto-kimono-sequence'&&observed.has('ecruteak-kimono'))continue;
   if(row.id==='ecruteak-clear-bell'&&!observed.has('johto-kimono-sequence')&&!observed.has('ecruteak-kimono')&&!observed.has(row.id))continue;
   if(row.id==='route-30-joey'&&!observed.has(row.id)&&(storyOnly||!observed.has('elm-egg-delivery')))continue;
  }

  if(row.id==='kanto-blaine-win'&&!observed.has('mansion-secret-key')&&!observed.has(row.id))continue;
  if(row.id==='kanto-giovanni-win'&&!['kanto-brock-win','kanto-misty-win','kanto-surge-win','kanto-erika-win','kanto-koga-win','kanto-sabrina-win','kanto-blaine-win'].every(x=>observed.has(x))&&!observed.has(row.id))continue;
  if(row.id==='kanto-route22-rival'&&!observed.has('kanto-giovanni-win')&&!observed.has(row.id))continue;

  if(row.id==='kanto-route12-snorlax'&&!observed.has('tower-fuji-flute')&&!observed.has(row.id))continue;
  if(row.id==='fuchsia-strength'&&!observed.has('safari-teeth')&&!observed.has(row.id))continue;
  if(row.id==='kanto-route8-tea'&&(!observed.has('celadon-tea')||!observed.has('tower-fuji-flute'))&&!observed.has(row.id))continue;
  if(row.id==='kanto-sabrina-win'&&!observed.has('silph-giovanni')&&!observed.has(row.id))continue;
  if(row.id==='kanto-silph-master-ball'&&!observed.has('silph-giovanni')&&!observed.has(row.id))continue;

  if(row.id==='tower-fuji-flute'&&!observed.has('tower-rocket-rescue')&&!observed.has('tower-fuji-flute'))continue;
  if(['tower-ghost','tower-rocket-rescue'].includes(row.id)&&!observed.has('hideout-scope')&&!observed.has(row.id))continue;

  if(row.id==='sinnoh-first-champion'&&r.id==='sinnoh:pokemon-league'||row.id==='kanto-first-champion'&&r.id==='kanto:indigo-plateau'||row.id==='johto-first-champion'&&r.id==='johto:indigo-plateau'||row.id==='hoenn-first-champion'&&r.id==='hoenn:ever-grande-city')continue;
  if(row.id==='sinnoh-first-elite-four'&&r.id==='sinnoh:pokemon-league'||row.id==='unova-first-elite-four'&&r.id==='unova:pokemon-league'||row.id==='kanto-first-elite-four'&&r.id==='kanto:indigo-plateau'||row.id==='johto-first-elite-four'&&r.id==='johto:indigo-plateau'||row.id==='hoenn-first-elite-four'&&r.id==='hoenn:ever-grande-city'){
   steps.push(...guideRegionalLeagueSteps(r,run));continue;
  }
  if(row.id==='nuvema-looker-dialogue'&&finale?.rows[3]?.state!=='done')continue;
  if(row.id==='n-castle-story-zekrom'){
   const done=finale?.rows[1]?.state==='done';
   steps.push({title:'Catch Zekrom (temporary story capture)',note:row.note+' If you run out of Poké Balls, finish the encounter to return to the Pokémon Center and speak to the Plasma Grunt for the documented return option. Do not assume earlier battle credit survives a reset.',done,action:!done&&finale?.rows[0]?.state==='done'&&!localPrerequisiteMissing(row)?{key:keys[0],kind:'story-capture'}:null,keys});continue;
  }
  if(row.id==='castle-n-battle'&&finale?.rows[1]?.state!=='done'||row.id==='castle-ghetsis-battle'&&finale?.rows[2]?.state!=='done')continue;
  // The first Driftveil visit points to Cold Storage, not the return-visit gym.
  if(r.id==='unova:driftveil-city'&&['driftveil-quake-badge','driftveil-bianca','driftveil-fly'].includes(row.id)&&!observed.has('cold-storage-plasma'))continue;
  if(['mt-moon-fossil-choice','saffron-dojo-optional-choice'].includes(row.id)&&keys.length===2&&keys.every(key=>objectives.has(key))){
   const done=row.evidenceState==='observed',ready=!done&&row.evidenceState==='needs-evidence'&&!localPrerequisiteMissing(row)&&(row.id!=='saffron-dojo-optional-choice'||objectives.get(JSON.stringify([r.id,'trainers','npc:kanto:saffron-city:dojo-koichi']))?.state==='done');
   const choices=ready?keys.filter(k=>!blocked.has(k)&&!['identity-review','choice-conflict','future-stage','visit-review','visit-evidence-review','alternative-excluded','reported-unavailable'].includes(objectives.get(k).state)).map(key=>({key,label:objectives.get(key).name})): [];
   steps.push({title:row.id==='saffron-dojo-optional-choice'?'Choose one Dojo reward':'Choose one fossil',note:row.note,done,keys,choiceActions:choices});continue;
  }
  if(['dreamyard-story-grunts','tower-rocket-rescue','slowpoke-rocket','slateport-aqua','jubilife-galactic','floaroma-meadow-grunts','veilstone-dex-rescue','spear-grunts','saffron-dojo-optional-battles'].includes(row.id)&&keys.length>1&&keys.every(key=>objectives.has(key))){
   const ready=!localPrerequisiteMissing(row);
   for(const [i,key] of keys.entries()){
    const trainer=objectives.get(key),done=trainer.state==='done';
    const action=!done&&ready&&!blocked.has(key)&&!['identity-review','future-stage','visit-review'].includes(trainer.state)?{key,kind:'trainers'}:null;
    steps.push({title:row.id==='saffron-dojo-optional-battles'?trainer.name:row.id==='slowpoke-rocket'?(i===keys.length-1?'Proton':'Team Rocket Grunt '+(i+1)):row.id==='tower-rocket-rescue'?'Team Rocket Grunt '+(i+1):row.id==='slateport-aqua'?'Team Aqua Grunt '+(i+1):['jubilife-galactic','floaroma-meadow-grunts','veilstone-dex-rescue','spear-grunts'].includes(row.id)?'Galactic Grunt '+(i+1):'Team Plasma Grunt '+(i+1),note:row.id==='saffron-dojo-optional-battles'?'Fight the optional Dojo trainers and defeat Koichi before choosing one reward.':row.id==='slowpoke-rocket'?'Clear the well’s Rocket occupation; confirm each actual battle separately.':row.id==='tower-rocket-rescue'?row.note+' Defeat all three Rocket Grunts on the top floor, then speak to Mr. Fuji. His flute is a separate receipt in Lavender.':row.id==='slateport-aqua'?'Defeat both Aqua Grunts on the museum upper floor before delivering the goods to Stern.':['jubilife-galactic','floaroma-meadow-grunts','veilstone-dex-rescue','spear-grunts'].includes(row.id)?row.note:'Use Cut to reach the ruins and defeat both Grunts to rescue Munna.',done,action,keys:[key]});
   }
   continue;
  }
  if(row.id==='castle-throne-door'){
   // Before entering the throne room, show the time-limited optional sweep in
   // Full Completion mode. Each pickup is still an exact manual mark.
   if((run.rules.mode==='completion'||collector)&&finale?.rows[1]?.state!=='done'){
    for(const item of r.items||[]){
     const k=JSON.stringify([r.id,'items',item.id]),entry=objectives.get(k);if(!entry||item.repeat||item.identityUnknown||item.stageUnresolved||collector&&(!entry.wanted||!['selected','done'].includes(entry.state)))continue;
     used.add(k);const done=entry.state==='done';
     steps.push({title:item.name,note:C.guideObjectiveNote(item,'items'),done,action:done||blocked.has(k)?null:{key:k,kind:'items'},keys:[k]});
    }
   }
  }
  const pending=keys.filter(k=>objectives.get(k)?.state!=='done');
  const key=guide?.key??(pending.length===1?pending[0]:null),item=objectives.get(key);
  const done=row.id==='nuvema-looker-dialogue'?finale?.rows[4]?.state==='done':row.evidenceState==='observed';
  const action=done||blocked.has(key)||localPrerequisiteMissing(row)?null:guide&&row.evidenceState==='awaiting-observation'?{key,kind:'guide'}:item&&['awaiting-observation','partly-observed','needs-evidence'].includes(row.evidenceState)&&!['identity-review','choice-conflict','future-stage','visit-review','visit-evidence-review','reported-unavailable'].includes(item.state)&&['items','trainers'].includes(item.kind)&&!V5StoryEvidence.leagueCheckpoint(r,key)&&!item.choiceGroup?{key,kind:item.kind}:null;
  const named=item??(keys.length===1?objectives.get(keys[0]):null);
  steps.push({title:row.id==='nuvema-looker-dialogue'?'Looker · Super Rod':named?.name||guide?.name.replace(/ \(walkthrough only\)$/,'')||row.id.replace(/-/g,' '),note:row.note+(row.id==='nuvema-looker-dialogue'&&!done&&row.evidenceState==='observed'?' This gift was recorded before the finale. Undo that mark and confirm it here.':''),done,action,keys});
 }
 const rescueReturn=C.guideStriatonReturnVisit(run,r,h);if(rescueReturn)steps.push({title:'Return upstairs to Fennel',note:'Return to Fennel after rescuing Munna for the documented C-Gear visit. Confirm your visit here; the gift is not a verified access requirement and is tracked separately.',done:false,keys:[],visit:rescueReturn.id});
 if(run.rules.mode==='completion'||collector){
  const available=access()??[];
  const actionable=C.areaObjectives(ctx.run,r,ctx.checks,R,available);
  steps.push(...C.guideCompletionSteps(run,r,actionable,R,used,blocked));
 }else for(const x of o.selected){
  if(used.has(x.key)||!['items','trainers'].includes(x.kind))continue;
  const entry=R.checkpoint([r],x.key)?.entry;
  steps.push({title:x.name,note:C.guideObjectiveNote(entry,x.kind),done:x.state==='done',action:null,keys:[x.key]});
 }
 const sinnohVisit=C.guideSinnohReturnVisit(run,r,plan);
 if(sinnohVisit)steps.push({title:sinnohVisit.label,note:'Confirm the actual story return; this does not record a battle or gift.',done:false,keys:[],sinnohVisit:sinnohVisit.id});
 const hoennVisit=C.guideHoennReturnVisit(run,r,plan);
 if(hoennVisit)steps.push({title:hoennVisit.id==='after-norman'?'Confirm the Balance Badge':hoennVisit.id==='after-space-center'?'Return to Mossdeep after the Space Center':'Return to Devon after the rescue',note:hoennVisit.id==='after-norman'?'Confirm Norman’s completed gym battle before talking to Wally’s family for Surf.':hoennVisit.id==='after-space-center'?'Confirm the actual return to Mossdeep after the Space Center; speak to Steven in his house for Dive.':'Confirm that you have returned to Rustboro with the recovered goods. Returning does not record the separate letter and gifts.',done:false,keys:[],hoennVisit:hoennVisit.id});
 const johtoVisit=C.guideJohtoReturnVisit(run,r,plan);
 if(johtoVisit)steps.push({title:johtoVisit.id==='medicine-return'?'Return to Jasmine with the SecretPotion':johtoVisit.id==='rocket-takeover'?'Return to Goldenrod during the Rocket takeover':'Return to Ecruteak for the Kimono Girl challenge',note:'Confirm the actual return visit; this does not record the separate story action as complete.',done:false,keys:[],johtoVisit:johtoVisit.id});
 const parcelVisit=C.guidePalletParcelVisit(run,r,plan);
 if(parcelVisit)steps.push({title:'Return to Oak with the parcel',note:'After obtaining Oak’s Parcel in Viridian, return to the laboratory in Pallet and confirm this visit. The Pokédex is a separate reward.',done:false,keys:[],parcelVisit:parcelVisit.id});
 const stage=C.guideStriatonGymVisit(run,r,plan);
 if(stage)steps.push({title:'Win the Striaton Gym badge',note:(plan.find(x=>x.id==='unova-gym0')?.note||'Win the gym battle.')+' Confirm the badge here so the Guide can take you to Fennel for Cut.',done:false,keys:[],visit:stage.id});
 steps.push(...C.guideEncounterSteps(q,g));
 const next=C.guideStoryHandoff(run,r,V5Routes,plan,ctx.exitBlock);
 if(r.id==='sinnoh:pokemon-league'&&observed.has('sinnoh-victory-cross')&&finale?.ready)steps.push({title:'Sinnoh storyline complete',note:'All four Elite Four battles and Champion Cynthia are confirmed in one attempt. Optional postgame goals remain separate.',done:true,keys:[]});
 if(r.id==='hoenn:ever-grande-city'&&observed.has('hoenn-victory-cross')&&finale?.ready)steps.push({title:'Hoenn storyline complete',note:'All four Elite Four battles and Champion Wallace are confirmed in a single attempt. Optional Battle Frontier and postgame goals remain separate.',done:true,keys:[]});
 if(r.id==='johto:indigo-plateau'&&finale?.ready)steps.push({title:'Johto storyline complete',note:'All four Elite Four battles and Champion Lance are confirmed in a single attempt. Optional postgame goals remain separate.',done:true,keys:[]});
 if(r.id==='kanto:indigo-plateau'&&finale?.ready)steps.push({title:'Kanto storyline complete',note:'All four Elite Four battles and Champion Gary are confirmed in a single attempt. Optional Sevii Island and postgame goals remain separate.',done:true,keys:[]});
 if(r.id==='unova:nuvema-town'&&finale?.ready)steps.push({title:'Unova storyline complete',note:'The first Elite Four, Zekrom, N, Ghetsis, and Looker dialogue are confirmed in this run. Optional postgame, catch and collection goals are separate.',done:true,keys:[]});
 // These finale transitions must also pass the actual reviewed attempt and
 // chronological evidence, not merely the advisory reference sequence.
 if(r.id==='unova:pokemon-league'&&finale?.rows[0]?.state!=='done'||r.id==='unova:n-s-castle'&&finale?.rows[3]?.state!=='done')return steps;
 if(next)steps.push({title:'Go to '+next.area.name,note:next.note,done:false,action:null,keys:[],handoff:next.area,advisoryHandoff:next.advisory,travelHandoff:next.travel,scriptedHandoff:next.scriptedHandoff});
 return steps;
}
// Reserve the actual space above the fixed phone navigation. Keep the
// full-width map large unless the clock, current note and page controls
// need room; long instructions scroll inside their existing step card.
let guideFitFrame=0;
function scheduleGuideFit(){
 if(guideFitFrame||typeof requestAnimationFrame!=='function')return;
 guideFitFrame=requestAnimationFrame(()=>{
  guideFitFrame=0;const guide=document.querySelector('.guide-play'),nav=document.querySelector('#nav');
  if(!guide||!nav)return;
  const clear=()=>{delete guide.dataset.guideFit;for(const key of ['--guide-available','--guide-map-cap','--guide-step-min'])guide.style.removeProperty(key)};
  if(innerWidth>600){clear();return}
  const height=Math.min(innerHeight,window.visualViewport?.height||innerHeight),top=guide.getBoundingClientRect().top+scrollY;
  const available=Math.floor(height-top-nav.getBoundingClientRect().height-4),style=getComputedStyle(guide),minimum=height<700?48:64;
  const fixed=['header','.guide-next','.guide-pages'].reduce((sum,s)=>sum+(guide.querySelector(s)?.getBoundingClientRect().height||0),0)
   +4*(parseFloat(style.rowGap)||0)+(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0);
  const mapCap=Math.floor(available-fixed-minimum);
  if(mapCap<112){clear();return} // On unusually short screens keep the ordinary document scroll.
  guide.dataset.guideFit='1';guide.style.setProperty('--guide-available',available+'px');
  guide.style.setProperty('--guide-map-cap',mapCap+'px');guide.style.setProperty('--guide-step-min',minimum+'px');
 });
}
if(typeof window!=='undefined'){
 window.addEventListener('resize',scheduleGuideFit);
 window.visualViewport?.addEventListener('resize',scheduleGuideFit);
}
function activeGuide(r,run,o,ctx,q,g){
 const scope=JSON.stringify([state.current,run.id,r.id]);
 if(guideScope!==scope){guideScope=scope;guidePage=null}
 const steps=guideSteps(r,run,o,ctx,q,g),first=steps.findIndex(x=>!x.done);
 const page=Math.min(Math.max(0,steps.length-1),guidePage??(first<0?Math.max(0,steps.length-1):first)),step=steps[page];
 // A completed Fennel visit is the latest actual position even when
 // optional collection pages remain. On the selected Route 3 handoff,
 // show that departure without marking or suppressing optional objectives.
 const firstTarget=first>=0?steps[first]:null;
 const selectedFennelExit=step?.handoff&&C.guideStriatonReturnMapPrior(run,r,step,V().drafts.storyEvidenceV5||[]);
 const selectedFennelReturn=r.id==='unova:dreamyard'&&step?.handoff?.id==='unova:striaton-city'&&!step.travelHandoff&&C.guideStriatonReturnVisit(run,step.handoff,V().drafts.storyEvidenceV5||[]);
 const caveReturn=C.guideWellspringReturn(run,r,step,V().drafts.storyEvidenceV5||[]),caveArrival=caveReturn&&r.id==='unova:route-3'?C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r)):null;
 const selectedCaveReturn=caveReturn&&(r.id==='unova:wellspring-cave'||caveArrival?.fromArea==='Wellspring Cave'&&caveArrival.key===JSON.stringify(['unova:wellspring-cave','exits','handoff:unova:route-3']));
 const selectedBridgeHandoff=step?.handoff&&!step.travelHandoff&&C.guidePinwheelBridgeHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+step.handoff.id]));
 const selectedDrawbridgeHandoff=step?.handoff&&!step.travelHandoff&&C.guideDriftveilBridgeHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+step.handoff.id]));
 const selectedDriftveilHandoff=step?.handoff&&!step.travelHandoff&&C.guideDriftveilCityHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id]));
 const selectedDragonspiralReturn=step?.handoff&&C.guideDragonspiralReturnCue(run,r,step,V().drafts.storyEvidenceV5||[]);
 const selectedUnovaCastle=step?.handoff&&V5LeagueAttempts.guideUnovaCastleDeparture(V().drafts.leagueAttemptsV5||[],run,r,step);
 const selectedUnovaLeague=step?.leagueEvent?.kind==='victory'&&V5LeagueAttempts.guideUnovaSelectedOpponent(V().drafts.leagueAttemptsV5||[],run,r,step.leagueEvent.opponent);
 const selectedLateUnovaRoad=step?.handoff&&C.guideLateUnovaRoadCue(run,r,step,V5Routes,V().drafts.storyEvidenceV5||[]);
 const selectedRelicReturn=step?.handoff&&C.guideRelicReturnCue(run,r,step,V().drafts.storyEvidenceV5||[]);
 const selectedRelicApproach=step?.handoff&&C.guideRelicApproachCue(run,r,step,V5Routes,V().drafts.storyEvidenceV5||[]);
 const selectedBrycenDeparture=step?.handoff&&C.guideBrycenDepartureCue(run,r,step,V().drafts.storyEvidenceV5||[]);
 const selectedTwistDeparture=step?.handoff&&C.guideTwistDepartureCue(run,r,step,V().drafts.storyEvidenceV5||[]);
 const selectedSkylaDeparture=step?.handoff&&C.guideSkylaDepartureCue(run,r,step,V().drafts.storyEvidenceV5||[]);
 const selectedCelestialReturn=step?.handoff&&!step.travelHandoff&&C.guideCelestialReturnHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+step.handoff.id]));
 const selectedChargestoneExit=step?.handoff&&!step.travelHandoff&&C.guideChargestoneExitHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+step.handoff.id]));
 const selectedDriftveilRoad=step?.handoff&&!step.travelHandoff&&C.guideDriftveilRoadHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id]));
 const selectedColdStorageReturn=C.guideColdStorageReturnCue(run,r,step,V().drafts.storyEvidenceV5||[]);
 const selectedNacreneExit=C.guideNacreneWestHandoff(run,r,step,V().drafts.storyEvidenceV5||[]);
 const target=selectedFennelExit||selectedFennelReturn||selectedCaveReturn||selectedBridgeHandoff||selectedDrawbridgeHandoff||selectedDriftveilHandoff||selectedDriftveilRoad||selectedChargestoneExit||selectedCelestialReturn||selectedSkylaDeparture||selectedTwistDeparture||selectedBrycenDeparture||selectedDragonspiralReturn||selectedRelicApproach||selectedRelicReturn||selectedLateUnovaRoad||selectedUnovaLeague||selectedUnovaCastle||selectedColdStorageReturn||selectedNacreneExit?step:firstTarget;
 const completedKeys=new Set(steps.filter(x=>x.done).flatMap(x=>x.keys));
 const {prior,hasPrior}=C.guideMapProgressContext(run,r,V().drafts.storyEvidenceV5||[],completedKeys);
 const walkTarget=target?.keys.length===1?target.keys[0]:target?.handoff&&!target.advisoryHandoff&&!target.travelHandoff?{exit:target.handoff.id}:null;
 const review=walkingReview?.scope===reviewScope(r,run)?walkingReview.data:null;
 const leg=walkTarget?window.v5GuideReviewedLeg?.(r,walkTarget,prior,{...ctx,walkPosition:V().drafts.manualNavigationV5?.position},review):null;
 const subject=step?.keys.length===1?R.checkpoint([r],step.keys[0]):null;
 const look=(subject?.kind==='trainers'&&(step!==target||!leg?.markup)&&(!step.done))?window.v5GuideNpcAppearance?.(r,subject.entry):'';
 const appearance=look?'<div class="flex" aria-label="Reviewed overworld appearance">'+look+'<small>'+esc(leg?.moving&&step===target?'Look for '+subject.entry.name:subject.entry.name+' · Overworld appearance')+'</small></div>':'';
 const mapQuery=new URLSearchParams({region:r.region,area:r.id==='unova:shopping-mall-nine'?'Shopping Mall':r.name,guide:'1'});
 // Only an actionable, single canonical objective may request a map marker.
 // Prior is the actual last recorded objective, not the previous display row.
 const arrivalHint=['kanto:vermilion-city','kanto:cerulean-city','kanto:route-9','kanto:route-10','kanto:route-13','kanto:saffron-city','kanto:route-19','kanto:route-20','kanto:cinnabar-island','kanto:route-21','kanto:pallet-town','kanto:route-1','kanto:viridian-city','kanto:route-22','kanto:route-23','kanto:victory-road','kanto:indigo-plateau'].includes(r.id)?C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r)):null;
 const ticketKey=!hasPrior&&!prior.length?C.guideVermilionTicketKey(r,target,arrivalHint):null;
 const eastKey=!prior.length?C.guideCeruleanEastKey(r,target,arrivalHint):null;
 const route9Key=!hasPrior&&!prior.length?C.guideRoute9EastKey(r,target,arrivalHint):null;
 const rockKey=!hasPrior&&!prior.length?C.guideRoute10RockKey(r,target,arrivalHint):null;
 const rockSouthKey=!prior.length?C.guideRoute10SouthKey(run,r,target,arrivalHint,V().drafts.storyEvidenceV5||[]):null;
 const coastNorthKey=!hasPrior&&!prior.length?C.guideRoute13NorthReturnKey(r,target,arrivalHint):null;
 const saffronSilphKey=!hasPrior&&!prior.length?C.guideSaffronSilphKey(run,r,target,arrivalHint,V().drafts.storyEvidenceV5||[]):null;
 const seaKey=C.guideSabrinaSeaKey(r,target,arrivalHint);
 const mapLocation=seaKey||saffronSilphKey||ticketKey||eastKey||route9Key||rockKey||rockSouthKey||coastNorthKey?{area:r.name,goal:seaKey||saffronSilphKey||ticketKey||eastKey||route9Key||rockKey||rockSouthKey||coastNorthKey,crossArea:false}:C.guideMapStepLocation(r,target),mapGoal=mapLocation?.goal;
 if(mapGoal){
  mapQuery.set('goal',mapGoal);
  if(mapLocation.crossArea){mapQuery.set('area',mapLocation.area);mapQuery.set('originArea',r.name);mapQuery.set('hasPrior','1');}
  // Saved progress without an exact last objective must not masquerade
  // as a first arrival through the documented room entrance.
  if(hasPrior)mapQuery.set('hasPrior','1');
  const leaguePrior=target?.leagueEvent?.kind==='victory'?V5LeagueAttempts.guideReferencePrior(V().drafts.leagueAttemptsV5||[],run,r,target.leagueEvent.opponent):null;
  const leagueScoped=target?.leagueEvent?.kind==='victory'&&['hoenn:ever-grande-city','kanto:indigo-plateau','sinnoh:pokemon-league','unova:pokemon-league'].includes(r.id);
  const mappedPriorScene=!leagueScoped&&prior.length===1?C.guideMapPriorLocation(r,prior[0]):null;
  const visitPrior=C.guideStriatonGymMapPrior(run,r,mapGoal,V().drafts.storyEvidenceV5||[])||C.guideHoennNormanMapPrior(run,r,mapGoal,V().drafts.storyEvidenceV5||[])||C.guideSinnohMayleneMapPrior(run,r,mapGoal,V().drafts.storyEvidenceV5||[]);
  const mapPrior=leagueScoped?leaguePrior:visitPrior|| (prior.length===1?(mappedPriorScene?.goal||C.guideMapObjectiveKey(r,prior[0])):null);
  const wardenDeparture=mapGoal===JSON.stringify(['kanto:fuchsia-city','exits','handoff:kanto:route-15'])&&mapPrior===JSON.stringify(['kanto:fuchsia-city','items','strength']);
  if(mapPrior&&(!wardenDeparture||V5StoryEvidence.manualMark(V().drafts.storyEvidenceV5||[],run,r,mapPrior))){
   mapQuery.set('fromGoal',mapPrior);mapQuery.set('hasPrior','1');
   // The source is the prior completed scene's physical map, not the
   // current logical Guide area. If both objectives use the same alias,
   // resolve both against that one map instead of falling back to town.
   if(mappedPriorScene){if(mappedPriorScene.area===mapLocation.area)mapQuery.delete('originArea');else mapQuery.set('originArea',mappedPriorScene.area);}
  }
  if(!mapPrior&&!mapLocation.crossArea&&target?.leagueEvent?.kind==='victory'&&V5LeagueAttempts.guideReferenceEntry(V().drafts.leagueAttemptsV5||[],run,r,target.leagueEvent.opponent))mapQuery.set('leagueEntry','1');
  if(!mapPrior&&!mapLocation.crossArea){
   const arrival=arrivalHint||C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r));
   // This is a selected map entrance after the latest rescue, not an
   // assertion that older Striaton objectives are incomplete.
   if(target?.visit==='after-dreamyard'&&mapGoal===JSON.stringify([r.id,'items','fennel-cgear'])&&arrival?.fromArea==='Dreamyard'&&arrival.navigationOnly===true&&arrival.key===JSON.stringify(['unova:dreamyard','exits','handoff:'+r.id])&&C.guideStriatonReturnVisit(run,r,V().drafts.storyEvidenceV5||[]))mapQuery.delete('hasPrior');
   // Hoenn's exact, latest selected map entrance supersedes older
   // local objectives for reference presentation only. The source hint
   // has already been validated against the current run, route, latest
   // mark and visit boundary. Never delete progress or infer traversal.
   if(r.region==='Hoenn'&&arrival?.navigationOnly===true&&arrival.fromArea!==r.name&&typeof arrival.key==='string')mapQuery.delete('hasPrior');
   // Exact early Sinnoh selected handoffs are newer than completed
   // objectives from past visits to the same outdoor map. Keep the saved
   // progress, but present the latest selected original arrival cue.
   const sinnohEarlyArrival=r.id==='sinnoh:twinleaf-town'&&mapGoal===JSON.stringify([r.id,'items','running-shoes'])&&arrival?.fromArea==='Route 201'&&arrival.key===JSON.stringify(['sinnoh:route-201','exits','handoff:'+r.id])||
    r.id==='sinnoh:route-201'&&['twinleaf-town','verity-lakefront','sandgem-town'].some(n=>mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:'+n]))&&[['Twinleaf Town','twinleaf-town'],['Verity Lakefront','verity-lakefront'],['Sandgem Town','sandgem-town']].some(([name,id])=>arrival?.fromArea===name&&arrival.key===JSON.stringify(['sinnoh:'+id,'exits','handoff:'+r.id]))||
    r.id==='sinnoh:sandgem-town'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:route-202'])&&arrival?.fromArea==='Route 201'&&arrival.key===JSON.stringify(['sinnoh:route-201','exits','handoff:'+r.id]);
   if(arrival?.navigationOnly===true&&sinnohEarlyArrival)mapQuery.delete('hasPrior');
   const oreburghMineApproach=r.id==='sinnoh:oreburgh-city'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:oreburgh-mine'])&&arrival?.fromArea==='Oreburgh Gate'&&arrival.key===JSON.stringify(['sinnoh:oreburgh-gate','exits','handoff:'+r.id]);
   if(oreburghMineApproach){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   const oreburghReturn=r.id==='sinnoh:oreburgh-gate'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:route-203'])&&arrival?.fromArea==='Oreburgh City'&&arrival.key===JSON.stringify(['sinnoh:oreburgh-city','exits','handoff:'+r.id])||
    r.id==='sinnoh:route-203'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:jubilife-city'])&&arrival?.fromArea==='Oreburgh Gate'&&arrival.key===JSON.stringify(['sinnoh:oreburgh-gate','exits','handoff:'+r.id]);
   if(oreburghReturn){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   const ravagedArrival=r.id==='sinnoh:ravaged-path'&&mapGoal===JSON.stringify([r.id,'exits','sinnoh-ravaged-cross'])&&arrival?.fromArea==='Route 204'&&arrival.key===JSON.stringify(['sinnoh:route-204','exits','handoff:'+r.id])||
    r.id==='sinnoh:route-204'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:floaroma-town'])&&arrival?.fromArea==='Ravaged Path'&&arrival.key===JSON.stringify(['sinnoh:ravaged-path','exits','handoff:'+r.id]);
   if(ravagedArrival&&arrival?.navigationOnly===true){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   const forestArrival=r.id==='sinnoh:eterna-forest'&&mapGoal===JSON.stringify([r.id,'exits','sinnoh-forest-cross'])&&arrival?.fromArea==='Route 205'&&arrival.key===JSON.stringify(['sinnoh:route-205','exits','handoff:'+r.id])||
    r.id==='sinnoh:route-205'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:eterna-city'])&&arrival?.fromArea==='Eterna Forest'&&[JSON.stringify(['sinnoh:eterna-forest','exits','handoff:'+r.id]),JSON.stringify(['sinnoh:eterna-forest','exits','sinnoh-forest-cross'])].includes(arrival.key);
   if(forestArrival&&(arrival?.navigationOnly===true||arrival?.key===JSON.stringify(['sinnoh:eterna-forest','exits','sinnoh-forest-cross']))){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   const coronetArrival=r.id==='sinnoh:mt-coronet'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:route-208'])&&arrival?.fromArea==='Route 207'&&arrival.key===JSON.stringify(['sinnoh:route-207','exits','handoff:'+r.id])||
    r.id==='sinnoh:route-208'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:hearthome-city'])&&arrival?.fromArea==='Mt. Coronet'&&arrival.key===JSON.stringify(['sinnoh:mt-coronet','exits','handoff:'+r.id]);
   if(coronetArrival){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   const northCoronetArrival=r.id==='sinnoh:route-216'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:route-217'])&&arrival?.fromArea==='Mt. Coronet'&&[JSON.stringify(['sinnoh:mt-coronet','exits','handoff:'+r.id]),JSON.stringify(['sinnoh:mt-coronet','exits','sinnoh-north-coronet-cross'])].includes(arrival.key);
   if(northCoronetArrival){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   if(r.id==='sinnoh:pokemon-league'&&mapGoal===JSON.stringify([r.id,'rooms','league-barry-scene'])&&arrival?.fromArea==='Victory Road'&&arrival.key===JSON.stringify(['sinnoh:victory-road','exits','sinnoh-victory-cross'])){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   if(r.id==='sinnoh:valor-lakefront'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:route-222'])&&arrival?.navigationOnly===true&&arrival.fromArea==='Route 214'&&arrival.key===JSON.stringify(['sinnoh:route-214','exits','handoff:'+r.id])){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   if(r.id==='sinnoh:mt-coronet'&&mapGoal===JSON.stringify([r.id,'rooms','sinnoh-coronet-summit'])&&arrival?.navigationOnly===true&&arrival.fromArea==='Route 207'&&arrival.key===JSON.stringify(['sinnoh:route-207','exits','handoff:'+r.id])){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   if(r.id==='sinnoh:veilstone-city'&&mapGoal===JSON.stringify([r.id,'exits','handoff:sinnoh:team-galactic-hq'])&&arrival?.navigationOnly===true&&arrival.fromArea==='Galactic Warehouse'&&arrival.key===JSON.stringify(['sinnoh:galactic-warehouse','exits','handoff:'+r.id])){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}
   if(r.id==='sinnoh:lake-verity'&&mapGoal===JSON.stringify([r.id,'trainers','npc:sinnoh:lake-verity:commander-mars-area'])&&arrival?.navigationOnly===true&&arrival.fromArea==='Verity Lakefront'&&arrival.key===JSON.stringify(['sinnoh:verity-lakefront','exits','handoff:'+r.id])){mapQuery.delete('hasPrior');mapQuery.set('navigationArrival','1');}






   // A later explicit west-gate map selection replaces the older local
   // Morty context for the eastbound reference only; it is not travel evidence.
   if(r.id==='johto:ecruteak-city'&&mapGoal===JSON.stringify([r.id,'exits','handoff:johto:route-42'])&&target.advisoryHandoff===true&&target.handoff?.id==='johto:route-42'&&arrival?.fromArea==='Route 38'&&arrival.navigationOnly===true&&arrival.key===JSON.stringify(['johto:route-38','exits','handoff:'+r.id]))mapQuery.delete('hasPrior');
   if(r.id==='johto:goldenrod-city'&&target.advisoryHandoff===true&&arrival?.navigationOnly===true&&((mapGoal===JSON.stringify([r.id,'exits','handoff:johto:goldenrod-tunnel'])&&arrival.fromArea==='Goldenrod Radio Tower'&&arrival.key===JSON.stringify(['johto:goldenrod-radio-tower','exits','handoff:'+r.id]))||(mapGoal===JSON.stringify([r.id,'exits','handoff:johto:goldenrod-radio-tower'])&&arrival.fromArea==='Goldenrod Tunnel'&&arrival.key===JSON.stringify(['johto:goldenrod-tunnel','exits','handoff:'+r.id]))))mapQuery.delete('hasPrior');
   if(r.id==='johto:mahogany-town'&&mapGoal===JSON.stringify([r.id,'trainers','npc:johto:mahogany-town:gym-leader-pryce'])&&arrival?.fromArea==='Team Rocket HQ'&&arrival.navigationOnly===true&&arrival.key===JSON.stringify(['johto:team-rocket-hq','exits','handoff:'+r.id]))mapQuery.delete('hasPrior');
   if(arrival){mapQuery.set('arrivalFrom',arrival.fromArea);mapQuery.set('arrivalGoal',arrival.key);if(arrival.navigationOnly)mapQuery.set('navigationArrival','1');if(ticketKey&&arrival.vermilionArrival)mapQuery.set('arrivalChain','route6-tunnel');if(arrival.dragonspiralArrival)mapQuery.set('arrivalChain','icirrus-dragonspiral');if(arrival.relicCastleArrival)mapQuery.set('arrivalChain','desert-relic-castle');if(arrival.lateUnovaArrival)mapQuery.set('arrivalChain','late-'+arrival.lateUnovaArrival);if(arrival.shipBoarding)mapQuery.set('arrivalChain','vermilion-dock');if(arrival.shipGymArrival)mapQuery.set('arrivalChain','ship-return');if(arrival.vermilionNorth)mapQuery.set('arrivalChain','surge-north');if(eastKey&&arrival.ceruleanEastReturn)mapQuery.set('arrivalChain','route5-return');if(route9Key&&arrival.route9Arrival)mapQuery.set('arrivalChain','cerulean-east');if(rockKey&&arrival.route10Arrival)mapQuery.set('arrivalChain','route9-east');if(rockSouthKey)mapQuery.set('arrivalChain','rock-south');if(arrival.lavenderArrival)mapQuery.set('arrivalChain','rock-lavender');if(arrival.route8Arrival)mapQuery.set('arrivalChain','lavender-west');if(arrival.celadonArrival)mapQuery.set('arrivalChain','route7-return');if(arrival.route7EastArrival)mapQuery.set('arrivalChain','hideout-celadon-east');if(arrival.lavenderTowerArrival)mapQuery.set('arrivalChain','hideout-route8-east');if(arrival.towerFujiArrival)mapQuery.set('arrivalChain','tower-fuji-rescue');if(arrival.fujiSouthArrival)mapQuery.set('arrivalChain','fuji-route12-south');if(arrival.route13SouthArrival)mapQuery.set('arrivalChain','snorlax-route13-south');if(arrival.route14WestArrival)mapQuery.set('arrivalChain','snorlax-route14-west');if(arrival.route15WestArrival)mapQuery.set('arrivalChain','snorlax-route15-west');if(arrival.fuchsiaArrival)mapQuery.set('arrivalChain','snorlax-fuchsia-east');if(arrival.safariArrival)mapQuery.set('arrivalChain','koga-safari-admission-reference');if(arrival.safariReturn)mapQuery.set('arrivalChain','safari-warden-return');if(arrival.wardenEastArrival)mapQuery.set('arrivalChain','warden-route15-east');if(arrival.route14EastReturn)mapQuery.set('arrivalChain','warden-route14-east');if(arrival.route13NorthReturn)mapQuery.set('arrivalChain','warden-route13-north');if(arrival.route12NorthReturn)mapQuery.set('arrivalChain','warden-route12-north');if(arrival.lavenderCoastReturn)mapQuery.set('arrivalChain','warden-lavender-west');if(arrival.route8TeaArrival)mapQuery.set('arrivalChain','warden-route8-tea');if(arrival.saffronTeaArrival)mapQuery.set('arrivalChain','tea-saffron');if(arrival.silphSaffronArrival)mapQuery.set('arrivalChain','saffron-silph');if(arrival.silphExitArrival)mapQuery.set('arrivalChain','silph-saffron-exit');if(arrival.sabrinaRoute8Arrival)mapQuery.set('arrivalChain','sabrina-route8-east');if(arrival.sabrinaLavenderArrival)mapQuery.set('arrivalChain','sabrina-lavender-south');if(arrival.sabrinaCoastArrival)mapQuery.set('arrivalChain','sabrina-coast-'+arrival.coastIndex);if(arrival.sabrinaSeaArrival)mapQuery.set('arrivalChain','sabrina-sea-'+arrival.seaIndex);if(arrival.seafoamWestArrival)mapQuery.set('arrivalChain','seafoam-west');if(arrival.seafoamCinnabarArrival)mapQuery.set('arrivalChain','seafoam-cinnabar');if(arrival.mansionKeyExitArrival)mapQuery.set('arrivalChain','mansion-key-exit');if(arrival.blaineRoute21Arrival)mapQuery.set('arrivalChain','blaine-route21');if(arrival.skyarrowCasteliaArrival)mapQuery.set('arrivalChain','skyarrow-castelia');if(arrival.driftveilCityArrival)mapQuery.set('arrivalChain','driftveil-city');if(arrival.driftveilRoadArrival)mapQuery.set('arrivalChain','driftveil-road-'+arrival.driftveilRoadArrival);}
  }
  if(r.id==='hoenn:mossdeep-space-center'&&mapLocation.crossArea&&mapLocation.area==='Mossdeep City'&&mapGoal===JSON.stringify(['hoenn:mossdeep-city','npcs','interaction:hoenn:mossdeep-city:steven-space-center'])&&!mapPrior&&!hasPrior){
   const arrival=C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r));
   if(arrival?.navigationOnly===true&&arrival.fromArea==='Mossdeep City'&&arrival.key===JSON.stringify(['hoenn:mossdeep-city','exits','handoff:hoenn:mossdeep-space-center'])){mapQuery.delete('originArea');mapQuery.delete('hasPrior');mapQuery.set('hoennSpaceArrival','1');}
  }
  if(r.id==='hoenn:mossdeep-city'&&mapGoal===JSON.stringify([r.id,'items','dive'])&&!mapLocation.crossArea&&!mapPrior&&C.guideHoennSpaceReturnArrival(run,r,mapGoal,V().drafts.storyEvidenceV5||[])){
   mapQuery.delete('hasPrior');mapQuery.delete('originArea');mapQuery.set('arrivalFrom','Mossdeep Space Center');mapQuery.set('arrivalGoal',JSON.stringify(['hoenn:mossdeep-space-center','exits','handoff:hoenn:mossdeep-city']));mapQuery.set('navigationArrival','1');
  }
  if(r.id==='sinnoh:hearthome-city'&&mapLocation.crossArea&&mapLocation.area==='Contest Hall'&&mapGoal===JSON.stringify([r.id,'npcs','interaction:sinnoh:hearthome-city:fantina-contest'])&&!mapPrior&&!hasPrior){
   const arrival=C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r));if(arrival?.fromArea==='Route 208'&&arrival.key===JSON.stringify(['sinnoh:route-208','exits','handoff:'+r.id])){mapQuery.delete('originArea');mapQuery.delete('hasPrior');mapQuery.set('arrivalFrom','Route 208');mapQuery.set('arrivalGoal',arrival.key);mapQuery.set('navigationArrival','1');}
  }
  if(r.id==='sinnoh:twinleaf-town'&&mapGoal===JSON.stringify([r.id,'rooms','sinnoh-parcel'])&&!mapLocation.crossArea&&!mapPrior&&C.guideSinnohParcelReturnArrival(run,r,mapGoal,V().drafts.storyEvidenceV5||[])){mapQuery.delete('hasPrior');mapQuery.delete('originArea');mapQuery.set('arrivalFrom','Route 201');mapQuery.set('arrivalGoal',JSON.stringify(['sinnoh:route-201','exits','handoff:sinnoh:twinleaf-town']));mapQuery.set('navigationArrival','1');}
  if(r.id==='sinnoh:twinleaf-town'&&mapGoal===JSON.stringify([r.id,'npcs','interaction:sinnoh:twinleaf-town:barry-home'])&&!hasPrior&&!mapPrior&&!mapLocation.crossArea&&!mapQuery.has('arrivalFrom'))mapQuery.set('storyScene','sinnoh-opening');
  if(r.id==='kanto:pallet-town'&&mapGoal===JSON.stringify([r.id,'npcs','interaction:kanto:pallet-town:oak-starter-approach'])&&!hasPrior&&!mapPrior&&!mapLocation.crossArea&&!mapQuery.has('arrivalFrom'))mapQuery.set('storyScene','kanto-opening');
  if(r.id==='johto:new-bark-town'&&mapGoal===JSON.stringify([r.id,'npcs','interaction:johto:new-bark-town:elm-starter-machine'])&&!hasPrior&&!mapPrior&&!mapLocation.crossArea&&!mapQuery.has('arrivalFrom'))mapQuery.set('storyScene','johto-opening');
 }

 // A selected late-story return supersedes ancient local Pallet marks,
 // without deleting them or asserting a physical arrival.
 if(arrivalHint?.route23IndigoArrival&&r.id==='kanto:indigo-plateau'&&target?.leagueEvent?.kind==='start'&&!mapLocation?.crossArea){mapQuery.set('goal',JSON.stringify([r.id,'exits','handoff:kanto-league-lobby']));mapQuery.delete('fromGoal');mapQuery.set('arrivalFrom',arrivalHint.fromArea);mapQuery.set('arrivalGoal',arrivalHint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain','route23-indigo');}
 if(arrivalHint?.victoryRoute23Arrival&&r.id==='kanto:route-23'&&target?.handoff?.id==='kanto:indigo-plateau'&&target.advisoryHandoff===true&&!mapLocation?.crossArea){mapQuery.set('goal',JSON.stringify([r.id,'exits','handoff:kanto:indigo-plateau']));mapQuery.delete('fromGoal');mapQuery.set('arrivalFrom',arrivalHint.fromArea);mapQuery.set('arrivalGoal',arrivalHint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain','victory-route23-north');}
 if(arrivalHint?.route23VictoryArrival&&mapGoal===JSON.stringify(['kanto:victory-road','exits','victory-road-first-ladder'])&&!mapLocation?.crossArea){mapQuery.delete('fromGoal');mapQuery.set('arrivalFrom',arrivalHint.fromArea);mapQuery.set('arrivalGoal',arrivalHint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain','route23-victory-road');}
 if(arrivalHint?.receptionRoute23Arrival&&r.id==='kanto:route-23'&&target?.handoff?.id==='kanto:victory-road'&&target.advisoryHandoff===true&&!mapLocation?.crossArea){mapQuery.set('goal',JSON.stringify([r.id,'exits','handoff:kanto:victory-road']));mapQuery.delete('fromGoal');mapQuery.set('arrivalFrom',arrivalHint.fromArea);mapQuery.set('arrivalGoal',arrivalHint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain','reception-route23');}
 if(arrivalHint?.giovanniRoute22Arrival&&mapGoal===JSON.stringify(['kanto:route-22','trainers','npc:kanto:route-22:gary-late'])&&!mapLocation?.crossArea){mapQuery.delete('fromGoal');mapQuery.set('arrivalFrom',arrivalHint.fromArea);mapQuery.set('arrivalGoal',arrivalHint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain','giovanni-route22');}
 if(arrivalHint?.blaineViridianArrival&&mapGoal===JSON.stringify(['kanto:viridian-city','trainers','npc:kanto:viridian-city:gym-leader-giovanni'])&&!mapLocation?.crossArea){mapQuery.delete('fromGoal');mapQuery.set('arrivalFrom',arrivalHint.fromArea);mapQuery.set('arrivalGoal',arrivalHint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain','blaine-viridian');}
 if(seaKey&&(arrivalHint?.blainePalletArrival||arrivalHint?.blaineRoute1Arrival)){mapQuery.set('goal',seaKey);mapQuery.delete('fromGoal');mapQuery.set('arrivalFrom',arrivalHint.fromArea);mapQuery.set('arrivalGoal',arrivalHint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain',arrivalHint.blainePalletArrival?'blaine-pallet':'blaine-route1');}
 if(C.guideKantoSilphReturnTransfer(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','silph-return-lift');
 if(C.guideKantoSilphRivalApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','silph-rival-approach');
 if(C.guideKantoSilphGaryApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','silph-gary-approach');
 if(C.guideKantoSilphBoardroomDeparture(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','silph-boardroom-departure');
 if(C.guideKantoSilphGiovanniApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','silph-giovanni-approach');
 if(C.guideKantoSilphPresidentApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','silph-president-approach');
 if(C.guideKantoVictoryFinalApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','victory-final-approach');
 if(C.guideKantoVictoryReturnApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','victory-return-approach');
 if(C.guideKantoVictoryDropApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','victory-drop-approach');
 if(C.guideKantoVictorySecondApproach(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys))mapQuery.set('storyScene','victory-second-approach');
 const receptionDeparture=C.guideKantoReceptionDeparture(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
 if(receptionDeparture){mapQuery.set('goal',receptionDeparture.goal);mapQuery.set('fromGoal',receptionDeparture.prior);mapQuery.set('hasPrior','1');mapQuery.set('storyScene','reception-departure');}
 const giovanniDeparture=C.guideKantoGiovanniDeparture(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
 if(giovanniDeparture){mapQuery.set('goal',giovanniDeparture.goal);mapQuery.set('fromGoal',giovanniDeparture.prior);mapQuery.set('hasPrior','1');mapQuery.set('storyScene','giovanni-departure');}
 const blaineDeparture=C.guideKantoBlaineDeparture(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
 if(blaineDeparture){mapQuery.set('goal',blaineDeparture.goal);mapQuery.set('fromGoal',blaineDeparture.prior);mapQuery.set('hasPrior','1');mapQuery.set('storyScene','blaine-departure');}
 const sabrinaDeparture=C.guideKantoSabrinaDeparture(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
 if(sabrinaDeparture){mapQuery.set('goal',sabrinaDeparture.goal);mapQuery.set('fromGoal',sabrinaDeparture.prior);mapQuery.set('hasPrior','1');mapQuery.set('storyScene','sabrina-departure');}
 const silphDeparture=C.guideKantoSilphExit(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
 if(silphDeparture){mapQuery.set('goal',silphDeparture.goal);mapQuery.set('fromGoal',silphDeparture.prior);mapQuery.set('hasPrior','1');mapQuery.set('storyScene','silph-exit');}
 const teaDeparture=C.guideKantoTeaDeparture(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
 if(teaDeparture&&!mapGoal){mapQuery.set('goal',teaDeparture.goal);mapQuery.set('fromGoal',teaDeparture.prior);mapQuery.set('hasPrior','1');}
 const safariDeparture=C.guideKantoSafariDeparture(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
 if(safariDeparture&&!mapGoal){mapQuery.set('goal',safariDeparture.goal);mapQuery.set('fromGoal',safariDeparture.prior);mapQuery.set('hasPrior','1');}
 let starterMapCue=false;
 // Room hints locate the event without asserting a player position or a walk.
 if(r.id==='unova:nuvema-town'&&typeof walkTarget==='string'){
  const event=C.guideActionTarget(r,walkTarget)||V5ChallengeReference.storyReviewCandidates.find(x=>
   x.areaId===r.id&&x.targets.some(([kind,id])=>JSON.stringify([r.id,kind,id])===walkTarget));
  if(['nuvema-starter','nuvema-bianca','nuvema-cheren'].includes(event?.id))mapQuery.set('room','bedroom');
  starterMapCue=event?.id==='nuvema-starter';if(starterMapCue)mapQuery.set('storyScene','nuvema-opening');
  if(event?.id==='nuvema-xtransceiver'){mapQuery.set('room','bedroom');mapQuery.set('approach','mom');}
  if(event?.id==='nuvema-looker-dialogue'){
   const returned=V5RegionalFinale.homeReturnPending(V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],run,V5Routes,V5LeagueAttempts);
   mapQuery.set('room',returned?'bedroom':'downstairs');
   if(returned)mapQuery.set('approach','looker');
  }
  if(event?.id==='nuvema-dex')mapQuery.set('room','lab');
  if(['nuvema-bianca-house','nuvema-cheren-lab'].includes(event?.id))mapQuery.set('approach',event.id==='nuvema-bianca-house'?'bianca-house':'lab');
 }
 const casteliaDeparture=prior.length===1?C.guideCasteliaGateDeparture(r,target,prior[0]):null,nimbasaDeparture=prior.length===1?C.guideNimbasaGateDeparture(r,target,prior[0]):null,westDeparture=prior.length===1?C.guideNimbasaWestDeparture(r,target,prior[0]):null,advisoryDeparture=casteliaDeparture||nimbasaDeparture||westDeparture;
 if(advisoryDeparture){
  mapQuery.set('area',advisoryDeparture.area);mapQuery.set('nextExit',advisoryDeparture.exit);
  mapQuery.set('departureGoal',advisoryDeparture.goal);mapQuery.set('hasPrior','1');mapQuery.set('advisoryGateDeparture',casteliaDeparture?'1':nimbasaDeparture?'nimbasa':'nimbasa-west');
 }
 if(selectedRelicReturn){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Desert Resort');mapQuery.set('departureGoal',JSON.stringify([r.id,'npcs','interaction:unova:relic-castle:ghetsis-story-clue']));mapQuery.set('hasPrior','1');}
 if(selectedUnovaCastle){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit',target.handoff.name);mapQuery.set('departureGoal',selectedUnovaCastle);mapQuery.set('hasPrior','1');}
 if(selectedLateUnovaRoad){for(const k of ['goal','fromGoal','hasPrior','arrivalFrom','arrivalGoal','navigationArrival','arrivalChain','originArea'])mapQuery.delete(k);mapQuery.set('nextExit',target.handoff.name);mapQuery.set('lateUnovaRoad',selectedLateUnovaRoad);}
 if(selectedRelicApproach){for(const k of ['goal','fromGoal','hasPrior','arrivalFrom','arrivalGoal','navigationArrival','arrivalChain','originArea'])mapQuery.delete(k);mapQuery.set('nextExit',target.handoff.name);mapQuery.set('relicApproach',selectedRelicApproach);}
 if(selectedDragonspiralReturn){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Icirrus City');mapQuery.set('departureGoal',JSON.stringify([r.id,'npcs','interaction:unova:dragonspiral-tower:n-roof-dialogue']));mapQuery.set('hasPrior','1');}
 if(selectedBrycenDeparture){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Dragonspiral Tower');mapQuery.set('departureGoal',JSON.stringify([r.id,'trainers','npc:unova:icirrus-city:leader-brycen']));mapQuery.set('hasPrior','1');}
 if(selectedTwistDeparture){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Icirrus City');mapQuery.set('departureGoal',JSON.stringify([r.id,'items','surf']));mapQuery.set('hasPrior','1');}
 if(selectedSkylaDeparture){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Route 7');mapQuery.set('departureGoal',JSON.stringify([r.id,'trainers','npc:unova:mistralton-city:gym-leader-skyla']));mapQuery.set('hasPrior','1');}
 if(selectedCelestialReturn){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Route 7');mapQuery.set('departureGoal',JSON.stringify([r.id,'npcs','interaction:unova:celestial-tower:skyla-rooftop-bell']));mapQuery.set('hasPrior','1');}
 if(selectedChargestoneExit){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Mistralton City');mapQuery.set('departureGoal',JSON.stringify([r.id,'trainers','npc:unova:chargestone-cave:n-fourth']));mapQuery.set('hasPrior','1');}
 if(selectedColdStorageReturn){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Driftveil City');mapQuery.set('departureGoal',JSON.stringify([r.id,'npcs','interaction:unova:cold-storage:cheren-container']));mapQuery.set('hasPrior','1');mapQuery.set('advisoryGateDeparture','cold-storage-return');}
 if(selectedDriftveilRoad?.driftveilRoadArrival==='route6'){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Route 6');mapQuery.set('departureGoal',JSON.stringify([r.id,'items','fly']));mapQuery.set('hasPrior','1');mapQuery.set('advisoryGateDeparture','driftveil-west');}
 if(selectedDrawbridgeHandoff){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.set('nextExit','Driftveil Drawbridge');mapQuery.set('departureGoal',JSON.stringify([r.id,'npcs','interaction:unova:route-5:elesa-drawbridge']));mapQuery.set('hasPrior','1');mapQuery.set('advisoryGateDeparture','drawbridge');}
 const driftveilArrival=r.id==='unova:driftveil-city'&&target?.handoff?.id==='unova:cold-storage'?C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r)):null;
 if(driftveilArrival?.driftveilCityArrival){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.delete('hasPrior');mapQuery.set('arrivalFrom','Driftveil Drawbridge');mapQuery.set('arrivalGoal',driftveilArrival.key);mapQuery.set('drawbridgeCityArrival','1');}
 if(selectedDriftveilHandoff){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.delete('hasPrior');mapQuery.set('nextExit','Driftveil City');mapQuery.set('arrivalFrom','Route 5');mapQuery.set('arrivalGoal',selectedDriftveilHandoff.via.key);mapQuery.set('drawbridgeJourney','1');}
 if(r.region==='Unova'&&target?.handoff&&!target.advisoryHandoff&&!selectedRelicApproach){
  mapQuery.set('nextExit',target.handoff.name);
  if(selectedCaveReturn&&caveArrival){mapQuery.set('arrivalFrom','Wellspring Cave');mapQuery.set('arrivalGoal',caveArrival.key);}
  const departure=C.guideMapDepartureReference(run,r,target,V().drafts.storyEvidenceV5||[],completedKeys);
  if(departure){mapQuery.set('fromGoal',departure);mapQuery.set('hasPrior','1');}
  else if(!target.travelHandoff&&prior.length===1){
   const scene=C.guideMapDeparturePriorLocation(r,prior[0]),origin=scene?.goal||C.guideMapObjectiveKey(r,prior[0]);
   if(origin){mapQuery.set('departureGoal',origin);mapQuery.set('hasPrior','1');if(scene)mapQuery.set('departureArea',scene.area);}
  }
  else {const visitOrigin=C.guideStriatonReturnMapPrior(run,r,target,V().drafts.storyEvidenceV5||[]);if(visitOrigin){mapQuery.set('departureGoal',visitOrigin);mapQuery.set('hasPrior','1');}}
 }
 if(r.id==='unova:route-7'&&target?.handoff?.id==='unova:celestial-tower'&&!target.travelHandoff){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.delete('hasPrior');mapQuery.set('nextExit','Celestial Tower');mapQuery.set('celestialEntrance','1');}
 const towerReturn=r.id==='unova:route-7'&&target?.handoff?.id==='unova:mistralton-city'?C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r)):null;
 if(towerReturn?.celestialReturnArrival){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.delete('hasPrior');mapQuery.set('nextExit','Mistralton City');mapQuery.set('celestialReturn','1');mapQuery.set('arrivalFrom','Celestial Tower');mapQuery.set('arrivalGoal',towerReturn.key);}
 const mistraltonArrival=r.id==='unova:mistralton-city'&&target?.handoff?.id==='unova:route-7'?C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r)):null;
 if(mistraltonArrival?.chargestoneExitArrival){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.delete('hasPrior');mapQuery.set('mistraltonCaveArrival','1');mapQuery.set('arrivalFrom','Chargestone Cave');mapQuery.set('arrivalGoal',mistraltonArrival.key);mapQuery.set('nextExit','Route 7');}
 const road6Arrival=r.id==='unova:route-6'&&mapLocation?.crossArea&&mapLocation.area==='Chargestone Cave'&&mapGoal===JSON.stringify(['unova:chargestone-cave','npcs','interaction:unova:chargestone-cave:clay-web-clearance'])?C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r)):null;
 const caveReference=road6Arrival?.driftveilRoadArrival==='route6'?'./unova-local-review.html?'+mapQuery:null;
 if(caveReference){mapQuery.delete('goal');mapQuery.delete('fromGoal');mapQuery.delete('hasPrior');mapQuery.delete('originArea');mapQuery.set('area','Route 6');mapQuery.set('route6RoadReference','1');mapQuery.set('arrivalFrom','Driftveil City');mapQuery.set('arrivalGoal',road6Arrival.key);}
 if(r.id==='unova:n-s-castle'&&!hasPrior&&!prior.length&&mapGoal===JSON.stringify([r.id,'exits','castle-main-entrance'])){
  const hint=currentGuideArrivalHint(run,r),league=V5Routes.find(x=>x.id==='unova:pokemon-league');
  if(hint?.unovaCastleArrival===true&&hint.navigationOnly===true&&hint.source===league?.id&&V5LeagueAttempts.guideUnovaCastleArrivalHint(V().drafts.leagueAttemptsV5||[],run,league,r,hint.key,hint.at)){mapQuery.set('arrivalFrom','Pokémon League');mapQuery.set('arrivalGoal',hint.key);mapQuery.set('navigationArrival','1');mapQuery.set('arrivalChain','league-castle');}
 }
 // The selected Sunyshore gate is newer than historical city marks;
 // retain that map reference through the separately named lighthouse alias.
 if(r.id==='sinnoh:sunyshore-city'&&mapGoal===JSON.stringify([r.id,'npcs','interaction:sinnoh:sunyshore-city:volkner-lighthouse'])&&mapLocation?.area==='Vista Lighthouse'){
  const arrival=C.guideMapArrivalReference(run,r,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r));
  if(arrival?.navigationOnly===true&&arrival.fromArea==='Route 222'&&arrival.key===JSON.stringify(['sinnoh:route-222','exits','handoff:'+r.id])){for(const k of ['fromGoal','hasPrior','originArea'])mapQuery.delete(k);mapQuery.set('arrivalFrom','Route 222');mapQuery.set('arrivalGoal',arrival.key);mapQuery.set('navigationArrival','1');}
 }
 const lateVeilstoneReference=!!mapGoal&&C.guideSinnohLateVeilstoneReference(run,r,mapGoal,V().drafts.storyEvidenceV5||[]);
 if(lateVeilstoneReference){for(const k of ['fromGoal','hasPrior','originArea','arrivalFrom','arrivalGoal','navigationArrival'])mapQuery.delete(k);mapQuery.set('lateVeilstoneReference','1');}
 const rowanReturnReference=!!mapGoal&&C.guideSinnohRowanReturnReference(run,r,mapGoal,V().drafts.storyEvidenceV5||[]);
 if(rowanReturnReference){for(const k of ['fromGoal','hasPrior','originArea','arrivalFrom','arrivalGoal','navigationArrival'])mapQuery.delete(k);mapQuery.set('rowanReturnReference','1');}
 const ironReturnReference=!!mapGoal&&C.guideSinnohIronReturnReference(run,r,mapGoal,V().drafts.storyEvidenceV5||[]);
 if(ironReturnReference){for(const k of ['fromGoal','hasPrior','originArea','arrivalFrom','arrivalGoal','navigationArrival'])mapQuery.delete(k);mapQuery.set('ironReturnReference','1');}
 const url='./unova-local-review.html?'+mapQuery;
 const map=(!lateVeilstoneReference&&!rowanReturnReference&&!ironReturnReference&&!mapLocation?.crossArea&&leg?.markup)||'<iframe title="'+esc((caveReference?'Route 6':advisoryDeparture?.area||mapLocation?.area||r.name)+' area map')+'" src="'+esc(url)+'"></iframe>'+(caveReference?'<button type="button" data-guide-cave-reference="'+esc(caveReference)+'" data-guide-road-reference="'+esc(url)+'">View Chargestone entrance</button>':'');
 const label=target?'Next: '+target.title:steps.length?'Listed steps complete':'No reviewed steps listed';
 // A flexible collection run can page past an unfinished optional stop.
 // Opening a map does not clear any objective or change the highlighted target.
 const optionalKantoOrder=r.id==='kanto:cerulean-city'&&step?.handoff?.id==='kanto:route-24'||r.id==='kanto:pallet-town'&&step?.handoff?.id==='kanto:route-1';
 const exitPrior=prior.length===1?C.guideMapObjectiveKey(r,prior[0]):null;
 const billHandoff=r.id==='kanto:route-25'&&step?.handoff?.id==='kanto:route-24'&&prior.length===1&&prior[0]===JSON.stringify([r.id,'items','ss-ticket'])&&C.guideMapStepKey(r,step)===JSON.stringify([r.id,'exits','handoff:kanto:route-24']);
 const ceruleanHandoff=step===target&&step?.handoff?.id==='kanto:cerulean-city'&&r.id==='kanto:route-24'&&!step.travelHandoff?C.guideMapCeruleanReturnHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),C.guideMapStepKey(r,step)):null;
 const shipHandoff=step===target&&ticketKey?C.guideMapShipBoardingHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),ticketKey):null;
 const route9Handoff=step===target&&eastKey?C.guideMapRoute9ArrivalHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),eastKey):null;
 const route10Handoff=step===target&&route9Key?C.guideMapRoute10ArrivalHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),route9Key):null;
 const lavenderHandoff=step===target&&rockSouthKey?C.guideMapLavenderArrivalHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),rockSouthKey):null;
 const route14Handoff=step===target&&r.id==='kanto:route-13'&&step?.handoff?.id==='kanto:route-14'&&!step.travelHandoff?C.guideMapRoute14WestArrivalHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),C.guideMapStepKey(r,step)):null;
 const safariHandoff=step===target&&safariDeparture?C.guideMapSafariArrivalHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],safariDeparture.goal):null;
 const safariReturnHandoff=step===target&&step?.handoff&&!step.advisoryHandoff&&!step.travelHandoff?C.guideMapSafariReturnHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],C.guideMapStepKey(r,step)):null;
 const northReturnHandoff=step===target&&coastNorthKey?C.guideMapRoute12NorthReturnHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),coastNorthKey):null;
 const teaHandoff=step===target&&teaDeparture?C.guideMapSaffronTeaArrivalHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],teaDeparture.goal):null;
 const silphHandoff=step===target&&saffronSilphKey?C.guideMapSilphSaffronArrivalHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),saffronSilphKey):null;
 const silphExitHandoff=step===target&&silphDeparture?C.guideMapSilphExitHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],silphDeparture.goal):null;
 const sabrinaExitHandoff=step===target&&sabrinaDeparture?C.guideMapSabrinaRoute8Hint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],sabrinaDeparture.goal):null;
 const sabrinaLavenderHandoff=step===target&&step?.handoff?.id==='kanto:lavender-town'&&r.id==='kanto:route-8'?C.guideMapSabrinaLavenderHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),C.guideMapStepKey(r,step)):null;
 const sabrinaCoastHandoff=step===target&&step?.handoff?C.guideMapSabrinaCoastHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const sabrinaSeaHandoff=step===target&&step?.handoff?C.guideMapSabrinaSeaHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const seafoamWestHandoff=step===target&&step?.handoff?C.guideMapSeafoamWestHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const seafoamCinnabarHandoff=step===target&&step?.handoff?C.guideMapSeafoamCinnabarHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const mansionKeyExitHandoff=step===target&&step?.handoff?C.guideMapMansionKeyExitHint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const blaineExitHandoff=step===target&&blaineDeparture?C.guideMapBlaineRoute21Hint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],blaineDeparture.goal):null;
 const blainePalletHandoff=step===target&&step?.handoff?C.guideMapBlainePalletHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const blaineRoute1Handoff=step===target&&step?.handoff?C.guideMapBlaineRoute1Hint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const blaineViridianHandoff=step===target&&step?.handoff?C.guideMapBlaineViridianHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const giovanniExitHandoff=step===target&&giovanniDeparture?C.guideMapGiovanniRoute22Hint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],giovanniDeparture.goal):null;
 const receptionExitHandoff=step===target&&receptionDeparture?C.guideMapReceptionRoute23Hint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],receptionDeparture.goal):null;
 const route23VictoryHandoff=step===target&&step?.handoff?C.guideMapRoute23VictoryHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const victoryExitHandoff=step===target&&step?.handoff?C.guideMapVictoryRoute23Hint(run,r,step.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const indigoHandoff=step===target&&step?.handoff?C.guideMapRoute23IndigoHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const skyarrowArrivalHandoff=step===target&&step?.handoff?C.guideSkyarrowCasteliaHint(run,r,step.handoff,V5Routes,V().drafts.storyEvidenceV5||[],currentGuideArrivalHint(run,r),JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null;
 const handoffEntry=(selectedUnovaCastle&&V5LeagueAttempts.guideUnovaCastleArrivalHint(V().drafts.leagueAttemptsV5||[],run,r,target.handoff,JSON.stringify([r.id,'exits','handoff:'+target.handoff.id])))||(selectedLateUnovaRoad&&C.guideLateUnovaArrivalHint(run,r,target.handoff,V5Routes,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+target.handoff.id])))||(selectedRelicApproach==='desert'&&C.guideRelicCastleArrivalHint(run,r,target.handoff,V5Routes,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+target.handoff.id])))||(selectedBrycenDeparture&&C.guideDragonspiralArrivalHint(run,r,target.handoff,V().drafts.storyEvidenceV5||[],JSON.stringify([r.id,'exits','handoff:'+target.handoff.id])))||selectedCelestialReturn||selectedChargestoneExit||selectedBridgeHandoff||selectedDrawbridgeHandoff||selectedDriftveilHandoff||selectedDriftveilRoad||skyarrowArrivalHandoff||indigoHandoff||victoryExitHandoff||route23VictoryHandoff||receptionExitHandoff||giovanniExitHandoff||blaineViridianHandoff||blaineRoute1Handoff||blainePalletHandoff||blaineExitHandoff||mansionKeyExitHandoff||seafoamCinnabarHandoff||seafoamWestHandoff||sabrinaSeaHandoff||sabrinaCoastHandoff||sabrinaLavenderHandoff||sabrinaExitHandoff||silphExitHandoff||silphHandoff||teaHandoff||northReturnHandoff||safariReturnHandoff||safariHandoff||route14Handoff||lavenderHandoff||route10Handoff||route9Handoff||shipHandoff||ceruleanHandoff||(step===target&&step?.handoff&&(!step.advisoryHandoff||advisoryDeparture||billHandoff||(['Johto','Hoenn','Sinnoh'].includes(r.region)&&C.guideMapStepKey(r,step)===JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])))&&!step.travelHandoff?
  C.guideMapArrivalHint(run,r,step.handoff,exitPrior)||C.guideMapArrivalHint(run,r,step.handoff,C.guideMapStepKey(r,step))||
  C.guideMapNavigationHint(run,r,step.handoff,JSON.stringify([r.id,'exits','handoff:'+step.handoff.id])):null);
 const nextArea=step?.handoff&&(step===target||['completion','collector'].includes(run.rules.mode)||optionalKantoOrder)?' <button type="button" class="primary" data-playthrough-open-area="'+esc(step.handoff.id)+'"'+(handoffEntry?' data-guide-arrival="'+esc(handoffEntry.key)+'"':'')+'>Open '+esc(step.handoff.name)+'</button>':'';
 const undo=step?.keys.map(key=>V5StoryEvidence.manualMark(V().drafts.storyEvidenceV5||[],run,r,key)).reduce((last,mark)=>mark&&(!last||mark.at>=last.at)?mark:last,null);
 const undoButton=undo?' <button type="button" data-guide-undo="'+esc(JSON.stringify([run.id,r.id,undo.objective,undo.at]))+'">'+(step.keys.length>1?'Undo last mark':'Undo done')+'</button>':'';
 const choiceButtons=step?.choiceActions?.map(x=>'<button type="button" class="primary" aria-label="'+esc(x.label)+'" data-guide-confirm="'+esc(JSON.stringify([run.id,r.id,'items',x.key]))+'">'+esc(x.label.replace(' Fossil',''))+'</button>').join(' ')||'';
 const button=step?.leagueEvent?guideLeagueButtons(step,r,run):step?.sinnohVisit?'<button type="button" class="primary" data-guide-sinnoh-visit="'+esc(run.id)+'">Confirm return</button>':step?.hoennVisit?'<button type="button" class="primary" data-guide-hoenn-visit="'+esc(run.id)+'">'+(step.hoennVisit==='after-norman'?'Confirm badge':'Confirm return')+'</button>':step?.johtoVisit?'<button type="button" class="primary" data-guide-johto-visit="'+esc(run.id)+'">Confirm return</button>':step?.parcelVisit?'<button type="button" class="primary" data-guide-parcel-visit="'+esc(run.id)+'">Confirm return</button>':choiceButtons?choiceButtons:step?.visit?'<button type="button" class="primary" data-guide-gym-visit="'+esc(run.id)+'">'+(step.visit==='after-dreamyard'?'Confirm return':'Confirm badge')+'</button>':step?.review?'<button type="button" data-guide-encounters-open>Encounter tools</button>':step?.action?'<button type="button" class="primary" data-guide-confirm="'+esc(JSON.stringify([run.id,r.id,step.action.kind,step.action.key]))+'">Mark done</button>':'';
 // Clicking the step card activates its existing, exact completion control.
 // Keep choices, review tools and attempt resets as explicit separate actions.
 const tappable=step&&!step.done&&!step.choiceActions?.length&&!step.review&&!step.handoff&&(step.leagueEvent?.kind==='victory'||!step.leagueEvent&&(step.action||step.visit||step.sinnohVisit||step.hoennVisit||step.johtoVisit||step.parcelVisit));
 const stepMarkup=step?tappable?'<button type="button" class="guide-step-tap" data-guide-step-tap aria-label="'+esc('Mark done: '+step.title)+'"><b>'+esc(step.title)+'</b><span class="guide-step-note">'+esc(step.note)+'</span></button>'+appearance:'<b>'+esc(step.title)+'</b>'+(step.done?' <small>✓ Done</small>':'')+'<p>'+esc(step.note)+'</p>'+appearance:'<p>Open run tools for this area’s reference.</p>';
 // Report only public catalog context for the objective the map is showing,
 // not the player, run, private walk review, or iframe URL.
 const reportContext={region:r.region,area:r.name,mapArea:mapQuery.get('area')||mapLocation?.area||r.name,step:target?.title||(steps.length?'Listed steps complete':'No reviewed steps listed'),status:leg?.markup?'local-reference':'unconfirmed'};
 scheduleGuideFit();
 return '<section class="guide-play" aria-label="Active playthrough" data-guide-report-context="'+esc(JSON.stringify(reportContext))+'"><div class="guide-map-frame">'+map+'</div><header><div><small>'+esc(r.region)+'</small><h2 aria-label="Current area: '+esc(r.name)+'">'+esc(r.name)+'</h2></div>'+action('menu','Run menu')+'</header><div class="guide-next" role="status"><b>'+esc(label)+'</b><small data-guide-map-note>'+esc((mapLocation?.crossArea?'Approach '+mapLocation.area+' from '+r.name+'. Follow marked doorways when available; exact walking path unverified.':leg?.note)||(target?.travelHandoff?'Travel to the destination first. No direct map exit.':target?.advisoryHandoff?'Reference map only. Exact exit and walking path not verified.':target?.handoff?(r.id==='unova:nuvema-town'&&target.handoff.id==='unova:route-1'?'After leaving Juniper’s lab, follow the dashed reference route when shown. Exact walking tiles not verified.':'Follow the map pin when available; walking path not verified.'):target?(mapQuery.get('approach')==='mom'?'Follow the line to the stairs, then follow the downstairs line to Mom. Reference route; exact walking tiles not verified.':mapQuery.get('approach')==='looker'?'After the ending, start in the upstairs bedroom. Go downstairs for Looker’s story dialogue. Exact walking tiles not verified.':mapQuery.has('approach')?'Follow the dashed reference route to the highlighted building when shown. Exact walking tiles not verified.':starterMapCue?'Use the gift box on the upstairs table. Exact walking path not verified.':'Exact walking path not verified. Use the landmark below.'):''))+'</small></div><section class="guide-step" aria-label="Current step">'+stepMarkup+'</section><div role="navigation" class="guide-pages" aria-label="Walkthrough pages"><button type="button" data-guide-page="'+(page-1)+'" '+(!page?'disabled':'')+'>Previous</button><span>'+ (steps.length?'Step '+(page+1)+' / '+steps.length:'No steps')+'</span><button type="button" data-guide-page="'+(page+1)+'" '+(page+1>=steps.length?'disabled':'')+'>Next</button>'+button+undoButton+nextArea+'</div></section>';
}
// A rendered dashed reference or destination pin is not gameplay telemetry.
// Accept only the active same-origin map iframe and its exact query; stale,
// nested, foreign, or arbitrary messages cannot modify the Guide or saves.
const guidePresentationNotes=Object.freeze({
 'doorway-walk':'Follow the line to the marked doorway, then tap it to open the next map. Reference walk; actual access unverified.',
 'doorway-pin':'Next doorway marked. Tap it when reached to open the next map. Exact walking segment unavailable.',
 'finale-stair':'The story returns you to the bedroom. Go downstairs; tap the stairs to view the next floor. Exact starting tile and walk unverified.',
 'finale-landing':'Original stair arrival marked. Looker appears during the downstairs story dialogue; exact position unverified.',
 'departure-origin':'Last completed scene map retained. Next doorway or walking segment unavailable. Use the map connections to continue.',
 'navigation-arrival':'Arrival reference marked. The remaining walk to this objective is not verified.',
 walk:'Dashed line: original-map reference walk. Current walking tiles unverified.',
 partial:'Dashed line: supported part of the reference walk. Other segments unavailable.',
 pin:'Destination marked. Exact walking path unavailable.',
 boundary:'Original-map boundary marked. Actual crossing and walking path unverified.',
 'gym-door':'Original Gym doorway marked. Follow the bookshelf clues; actual access and walking path unverified.',
 'same-interaction':'Same interaction reference as the preceding objective. No separate walking segment; current position unverified.',
 landmark:'Original story landmark marked. Exact battle tile and walking path unavailable.',
 scene:'Temporary story NPCs are shown when original scene placement is available. Exact current position and walk unverified.',
 room:'Story reference room shown. Exact objective tile and walking path unavailable.',
 'gate-arrival':'Gate arrival marked. Mom’s exact location and walking path are unverified.',
 'cave-arrival':'Cave entrance marked. Cheren’s exact location and walking path are unverified.',
 'bridge-preview':'Skyarrow Bridge terrain preview only. Exact arrival and walking tiles unavailable; cross the bridge in game.',
 'city-gate':'City-side gate shown after the bridge. Take the marked exit into Castelia; the exact walking route is unavailable.',
 'castle-approach':'Original castle approach and doorway reference. The central hall story transition is not tile-verified.',
 'castle-hall':'Original castle hallway and next staircase. Actual traversal unverified.',
 'unova-league-lobby':'Original central hall reference. Target room entry anchor unavailable; select the room after reaching it.',
 'unova-league-return':'Original return doorway to central hall. Exact landing and walking tiles unavailable.',
 'unova-victory-exterior':'Original cliff exterior preview; actual slide, entry and walking tiles unverified.',
 'unova-victory-door':'Original next staircase or exterior door marked. Exact walking tiles unavailable.',
 'unova-victory-walk':'Original source candidate staircase segment. Actual traversal unverified.',
 'opelucid-arrival':'Original west gate and Drayden house approach. Actual path and access unverified.',
 'late-unova-road':'Original seasonal gate or bridge handoff. Exact walking tiles and current access unverified.',
 'relic-entry':'Original entrance and western staircase reference. Exact sand-pit traversal unverified.',
 'relic-b1f':'Original western staircase landing; quicksand drop tile unverified.',
 'relic-return':'Original ascending staircase reference. Exact walking and current access unverified.',
 'relic-approach':'Original map doorway or road handoff. Exact walking tiles and current access unverified.',
 'dragonspiral-descent':'Original descending doorway. If the scene has returned you outside, select the exterior instead; exact location unverified.',
 'dragonspiral-descent-four':'Original downward anchor unavailable; select 4F when reached in game.',
 'dragonspiral-descent-two':'Original downward anchor unavailable; select 2F when reached in game.',
 'dragonspiral-return-road':'Original seasonal road south to Icirrus. Actual access and walking route unverified.',
 'dragonspiral-phase-pillars':'Original stair landing and next staircase. Exact walking tiles and access unverified.',
 'dragonspiral-phase-jump-door':'Original pillar-room west passage. Jumping-room landing unverified.',
 'dragonspiral-select-four':'Select 4F after reaching 4F in game; original upward doorway anchor unavailable.',
 'dragonspiral-phase-ring-door':'Original north passage toward the ring chamber. Exact landing unverified.',
 'dragonspiral-select-six':'Select 6F after reaching 6F in game; original upward doorway anchor unavailable.',
 'dragonspiral-phase-summit':'Original summit staircase after the upper Plasma group. Exact walking tiles unverified.',
 'dragonspiral-winter-arrival':'Winter road crossing shown; select the standard exterior for the original tower entrance reference.',
 'dragonspiral-entrance':'Original road arrival and tower entrance. Exact outdoor walking tiles and current access unverified.',
 'dragonspiral-stair':'Original first inner staircase. Exact walking tiles unverified.',
 'icirrus-winter-gym':'Winter source lacks the Gym entrance. Select the standard city map for the original door reference.',
 'brycen-gym-door':'Original standard-season Gym door; exact walking and winter entrance unverified.',
 'brycen-gym-leader':'Original Brycen appearance. Follow the ice-puzzle directions; exact walking tiles unverified.',
 'brycen-gym-exit':'Original Gym exit after the Freeze Badge; exact ice movement unverified.',
 'icirrus-tower-road':'Original seasonal north road to Dragonspiral Tower; exact walking and access unverified.',
 'twist-entrance':'Original first tunnel entrance. Enter after Surf; exact outdoor walk unverified.',
 'twist-tunnel-walk':'Original first tunnel corridor. Meet Clay and leave through the marked door; courtyard arrival unverified.',
 'twist-tunnel':'Original first tunnel exit; exact walking and courtyard arrival tiles unverified.',
 'twist-exit-walk':'Original corridor toward Icirrus. Pass Cheren’s dialogue; exact gameplay movement unverified.',
 'twist-exit':'Original standard-season Icirrus doorway; exact walking tiles and access unverified.',
 'twist-winter':'Original winter map reference; use only if that season is active. Exact access unverified.',
 'twist-seasonal':'Choose the current season’s directions below. Exact quarry walking tiles are unverified.',
 'skyla-gym-door':'Original Gym entrance. Enter after the rooftop bell; exact route from Route 7 unverified.',
 'skyla-gym-leader':'Original Skyla appearance. Follow the cannon-puzzle instructions below; exact walking tiles unverified.',
 'skyla-gym-exit':'Original Gym exit shown. Return after the Jet Badge; exact cannon-puzzle movement unverified.',
 'skyla-town-return':'Head northeast toward Route 7 after leaving the Gym. Exact crossing and walking route unverified.',
 'mistralton-cave-arrival':'Original cave exit shown. Meet Juniper and Skyla, then head toward Route 7; exact walking route unverified.',
 'chargestone-door':'Original cave entrance. Follow Clay’s clearance dialogue, then enter; exact walking tiles unverified.',
 'chargestone-stair':'Original staircase reference shown. Follow the written cave instructions; exact climbing and walking tiles unverified.',
 'chargestone-floor-walk':'Original B1F stair-to-stair reference. Resolve the required Plasma encounters; exact gameplay movement unverified.',
 'chargestone-exit':'Original Mistralton-side exit, not N’s exact battle tile. Confirm N’s victory before leaving.',
 'celestial-entry':'Original tower entrance. Climb in game; choose the next floor when reached. Exact walking tiles unverified.',
 'celestial-ascent':'Original downstairs stair reference. Continue up in game and choose the next floor; upstairs anchor unverified.',
 'celestial-roof':'Original rooftop Skyla appearance shown. Ring the bell and confirm the actual scene; exact walking tiles unverified.',
 'celestial-roof-walk':'Original staircase-to-Skyla reference. Ring the bell; exact gameplay route unverified.',
 'celestial-descent':'Follow the original downstairs staircase to the next floor; exact landing and walking tiles unverified.',
 'celestial-exit':'Original exit into Route 7. Exact walking route unavailable.',
 'celestial-return':'Original tower exit shown. Return south toward Mistralton; exact city crossing unverified.',
 'route6-road-arrival':'Original eastern Route 6 entrance shown. Head northwest, then view the cave entrance when reached. Exact continuous path unverified.',
 'driftveil-gym-lift':'Return via the mine lifts; select section 98 when you reach the Gym lobby. Exact lift route unverified.',
 'drawbridge-city':'Original bridge arrival and Clay appearance shown. Find Clay and Cheren before heading south; exact path unverified.',
 'cold-storage-landing':'Original container entrance and available story sprites shown. Complete the four required Grunt battles; exact battle positions unverified.',
 'castelia-preview':'City overview is diagnostic. Follow the directions below, then select Gym street · Hideout for the next reference.',
 'castelia-hideout':'Enter the marked Plasma hideout after the outside battle. Exact walking route unavailable.',
 'castelia-inside':'Resolve the hideout dialogue, then leave through the marked door. No gift or story state is inferred.',
 'castelia-gym':'After the hideout scene, enter the marked Gym across the street. Exact walking route unavailable.',
 'castelia-north':'Follow the marked original exit toward the next north street or gate. Exact walking route and some arrival tiles are unavailable.',
 trigger:'Original story trigger highlighted. Current activation tile and walking path unverified.',
 unavailable:'No walking line or destination marker on this map. Use the step below.'
});
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.data?.type!=='pokemmo:guide-map-presentation-v1'||!Object.hasOwn(guidePresentationNotes,e.data.state))return;
 const guide=document.querySelector('.guide-play'),frame=guide?.querySelector('.guide-map-frame iframe'),note=guide?.querySelector('[data-guide-map-note]');
 if(!frame||!note||e.source!==frame.contentWindow)return;
 const url=new URL(frame.src,location.href);
 if(url.origin!==location.origin||!url.pathname.endsWith('/unova-local-review.html')||url.search!==e.data.query)return;
 note.dataset.mapReportStatus=e.data.state;
 if(e.data.state==='unavailable'&&!note.dataset.mapPresentation)return;
 note.dataset.mapPresentation=e.data.state;note.textContent=guidePresentationNotes[e.data.state];
 scheduleGuideFit();
});
window.v5GuideShowNext=()=>{guidePage=null};
document.addEventListener('click',e=>{
 const cave=e.target.closest('[data-guide-cave-reference]');
 if(cave&&currentModule==='Adventure'&&sub==='Playthrough'&&window.v5PlaythroughRunOpen?.()&&cave.closest('.guide-play')===document.querySelector('.guide-play')){
  const guide=cave.closest('.guide-play'),iframe=cave.closest('.guide-map-frame')?.querySelector('iframe');if(!iframe)return;
  const onCave=iframe.getAttribute('src')===cave.dataset.guideCaveReference,next=onCave?cave.dataset.guideRoadReference:cave.dataset.guideCaveReference;
  const data=JSON.parse(guide.dataset.guideReportContext),note=guide.querySelector('[data-guide-map-note]');
  data.mapArea=onCave?'Route 6':'Chargestone Cave';data.status='unconfirmed';guide.dataset.guideReportContext=JSON.stringify(data);
  if(note){delete note.dataset.mapReportStatus;delete note.dataset.mapPresentation;note.textContent='Use the displayed map and step below. Exact walking path unverified.';}
  iframe.dataset.guideReportPending='1';
  iframe.addEventListener('load',()=>{if(iframe.getAttribute('src')===next)try{if(iframe.contentWindow.location.href===new URL(next,location.href).href)delete iframe.dataset.guideReportPending;}catch{}},{once:true});
  iframe.setAttribute('src',next);
  iframe.title=onCave?'Route 6 area map':'Chargestone Cave entrance map';
  cave.textContent=onCave?'View Chargestone entrance':'Back to Route 6 map';return;
 }
 const tap=e.target.closest('[data-guide-step-tap]');
 if(tap&&currentModule==='Adventure'&&sub==='Playthrough'&&window.v5PlaythroughRunOpen?.()){
  const box=tap.closest('.guide-play');
  if(!tap.isConnected||box!==document.querySelector('.guide-play'))return;
  const buttons=box?.querySelectorAll('.guide-pages button.primary:not([disabled])')||[];
  const actions=[...buttons].filter(b=>b.matches('[data-guide-confirm],[data-guide-gym-visit],[data-guide-sinnoh-visit],[data-guide-hoenn-visit],[data-guide-johto-visit],[data-guide-parcel-visit]')||b.hasAttribute('data-guide-league-event')&&JSON.parse(b.dataset.guideLeagueEvent)[2]==='victory');
  if(actions.length===1)actions[0].click();
  return;
 }
 const sinnoh=e.target.closest('[data-guide-sinnoh-visit]');
 if(sinnoh&&currentModule==='Adventure'&&sub==='Playthrough'&&window.v5PlaythroughRunOpen?.()){
  const r=route(),d=store(),run=d.run;if(!run||sinnoh.dataset.guideSinnohVisit!==run.id)return;
  const plan=C.storySequenceEvidence(run,r.region,V5Routes,V().drafts.storyEvidenceV5||[],null,null),stage=C.guideSinnohReturnVisit(run,r,plan);
  if(stage&&store().run===run&&route()?.id===r.id){const at=Date.now();d.run=C.recordStoryGuideVisit(run,r,{stage:stage.id,at,confirmed:true,evidence:'Player confirmed actual return in the area walkthrough.'},at);setGuideArrivalHint(null);guidePage=null;save();rerender()}
  return;
 }
 const hoenn=e.target.closest('[data-guide-hoenn-visit]');
 if(hoenn&&currentModule==='Adventure'&&sub==='Playthrough'&&window.v5PlaythroughRunOpen?.()){
  const r=route(),d=store(),run=d.run;if(!run||hoenn.dataset.guideHoennVisit!==run.id)return;
  const plan=C.storySequenceEvidence(run,r.region,V5Routes,V().drafts.storyEvidenceV5||[],null,null),stage=C.guideHoennReturnVisit(run,r,plan);
  if(stage&&store().run===run&&route()?.id===r.id){const at=Date.now();d.run=C.recordStoryGuideVisit(run,r,{stage:stage.id,at,confirmed:true,evidence:stage.id==='after-norman'?'Player confirmed actual Balance Badge victory.':stage.id==='after-space-center'?'Player confirmed actual return after the Space Center incident.':'Player confirmed actual return after the Rusturf rescue.'},at);setGuideArrivalHint(null);guidePage=null;save();rerender()}
  return;
 }
 const johto=e.target.closest('[data-guide-johto-visit]');
 if(johto&&currentModule==='Adventure'&&sub==='Playthrough'&&window.v5PlaythroughRunOpen?.()){
  const r=route(),d=store(),run=d.run;if(!run||johto.dataset.guideJohtoVisit!==run.id)return;
  const plan=C.storySequenceEvidence(run,r.region,V5Routes,V().drafts.storyEvidenceV5||[],null,null),stage=C.guideJohtoReturnVisit(run,r,plan);
  if(stage&&store().run===run&&route()?.id===r.id){const at=Date.now();d.run=C.recordStoryGuideVisit(run,r,{stage:stage.id,at,confirmed:true,evidence:'Player confirmed actual return in the area walkthrough.'},at);setGuideArrivalHint(null);guidePage=null;save();rerender()}
  return;
 }
 const parcel=e.target.closest('[data-guide-parcel-visit]');
 if(parcel&&currentModule==='Adventure'&&sub==='Playthrough'&&window.v5PlaythroughRunOpen?.()){
  const r=route(),d=store(),run=d.run;if(!run||parcel.dataset.guideParcelVisit!==run.id)return;
  const plan=C.storySequenceEvidence(run,r.region,V5Routes,V().drafts.storyEvidenceV5||[],null,null),stage=C.guidePalletParcelVisit(run,r,plan);
  if(stage&&store().run===run&&route()?.id===r.id){const at=Date.now();d.run=C.recordStoryGuideVisit(run,r,{stage:stage.id,at,confirmed:true,evidence:'Player confirmed return with Oak’s Parcel in the area walkthrough.'},at);setGuideArrivalHint(null);guidePage=null;save();rerender()}
  return;
 }
 const badge=e.target.closest('[data-guide-gym-visit]');
 if(badge&&currentModule==='Adventure'&&sub==='Playthrough'&&window.v5PlaythroughRunOpen?.()){
  const r=route(),d=store(),run=d.run;
  if(!run||badge.dataset.guideGymVisit!==run.id)return;
  const plan=C.storySequenceEvidence(run,r.region,V5Routes,V().drafts.storyEvidenceV5||[],null,null);
  const stage=C.guideStriatonGymVisit(run,r,plan)||C.guideStriatonReturnVisit(run,r,V().drafts.storyEvidenceV5||[]);
  if(stage&&store().run===run&&route()?.id===r.id){
   const at=Date.now();
   d.run=C.recordStoryGuideVisit(run,r,{stage:stage.id,at,confirmed:true,evidence:stage.id==='after-dreamyard'?'Player confirmed return upstairs to Fennel after the Dreamyard rescue.':'Player confirmed the gym badge in the area walkthrough.'},at);
   setGuideArrivalHint(null);guidePage=null;save();rerender();
  }
  return;
 }
 if(e.target.closest('[data-guide-encounters-open]')){
  const tools=content.querySelector('[data-vdetails="v5-guide-run-tools"],[data-guide-context-tools]');
  const encounter=tools?.querySelector('[data-guide-encounter-review]');
  if(encounter){tools.open=true;encounter.focus();encounter.scrollIntoView({block:'start'});}
  return;
 }
 const b=e.target.closest('[data-guide-page]');
 if(!b||currentModule!=='Adventure'||sub!=='Playthrough'||!window.v5PlaythroughRunOpen?.())return;
 const page=Number(b.dataset.guidePage);if(!Number.isInteger(page)||page<0)return;
 const focus=page<(guidePage??Number(document.querySelector('[data-guide-page]').dataset.guidePage)+1)?0:1;
 guidePage=page;
 // Keep the live map and its camera mounted when browsing reference pages.
 const old=document.querySelector('.guide-play'),r=route(),run=store().run,ctx=reviewed(run,r);
 const next=document.createElement('template'),q=collection(r),g=C.areaGate(ctx.run,r,q,p().dex||{});
 next.innerHTML=activeGuide(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,access()),ctx,q,g);
 // Map remains mounted while merely paging references. A scoped actionable
 // return handoff may deliberately select a different route; update only
 // when the map URL or rendering mode actually changes.
 const newGuide=next.content.querySelector('.guide-play');
 const oldMap=old.querySelector('.guide-map-frame'),newMap=newGuide.querySelector('.guide-map-frame');
 const oldFrame=oldMap?.querySelector('iframe'),newFrame=newMap?.querySelector('iframe');
 const changed=oldFrame&&newFrame?oldFrame.getAttribute('src')!==newFrame.getAttribute('src'):Boolean(oldFrame)!==Boolean(newFrame)||(!oldFrame&&!newFrame&&oldMap.innerHTML!==newMap.innerHTML);
 // Private reviewed legs render SVG, not an iframe. A different leg must
 // replace its path even if both maps have the same rendering mode.
 const oldNext=old.querySelector('.guide-next'),newNext=newGuide.querySelector('.guide-next');
 if(changed){oldMap.replaceWith(newMap);oldNext.replaceWith(newNext)}
 else if(!oldFrame&&!newFrame&&oldNext.innerHTML!==newNext.innerHTML)oldNext.replaceWith(newNext);
 else if(oldFrame&&newFrame){const title=oldNext.querySelector('b'),updated=newNext.querySelector('b');if(title.textContent!==updated.textContent)title.replaceWith(updated)}
 // Keep the live map's presentation message when the iframe stays mounted,
 // but always identify the current map objective for problem reports.
 old.dataset.guideReportContext=newGuide.dataset.guideReportContext;
 for(const selector of ['.guide-step','.guide-pages'])old.querySelector(selector).replaceWith(next.content.querySelector(selector));
 const buttons=old.querySelectorAll('[data-guide-page]');
 (buttons[focus].disabled?buttons[1-focus]:buttons[focus]).focus({preventScroll:true});
});
function panel(){
 const run=store().run,stage=view();
 if(stage==='region')return section('New Game','Choose your starting region.')+
  '<div class="flex vactions">'+Object.keys(homeAreas).map(region=>'<button type="button" data-playthrough-region="'+region+'">'+region+'</button>').join('')+'</div>'+action('menu','Back');
 if(stage==='separate'&&run)return section('New run','Your saved run stays with '+esc(state.current)+'. Start another run under a new trainer.')+
  '<div class="flex vactions">'+action('trainer','Create trainer','class="primary"')+action('menu','Back')+'</div>';
 if(stage==='create'&&!run)return section('New run','Pick a style to get started.')+rulesPanel(null)+action('menu','Back');
 if(stage!=='active'||!run)return section('Adventure Guide',run?'Saved: '+esc(route()?.name||run.name):'')+
  '<div class="flex vactions">'+action('new','New Game',run?'':'class="primary"')+action('continue','Continue',run?'class="primary"':'disabled')+'</div>'+guideTools();
 const d=store(),r=route();
 let body=r?'':section(esc(run.name),'Choose an area to start tracking progress.')+action('menu','Run menu');
 const areaPicker=formC('area',option('area','Area',[['','Choose exact area'],...V5Routes.map(r=>[r.id,r.region+' · '+r.name])],d.area),'Open area challenge');
 body+=d.quickStart&&r?details('Jump to an area',areaPicker,'v5-guide-area-picker'):card('Active run',esc(run.name)+' · '+run.catches.length+' reviewed catches · '+run.exceptions.length+' explicit exceptions.<p>'+esc(run.rules.mode)+' · trainers '+esc(run.rules.trainers)+' · items '+esc(run.rules.items)+'</p>'+areaPicker);
 if(['team','both'].includes(run.rules.shinyMode))body+=partyPanel(run);
 body+=details('Run rules',rulesPanel(run),'v5-run-rules');
 if(!r)return body;
 const collect=collectionReader(),ctx=reviewed(run,r),q=collect(r),o=C.areaObjectives(ctx.run,r,ctx.checks,R,access()),g=C.areaGate(ctx.run,r,q,p().dex||{}),entries=o.rows.filter(x=>!['done','alternative-excluded','reported-unavailable'].includes(x.state)),species=q.pokemon.filter(x=>Number.isInteger(x.id)),opts=species.map(x=>[String(x.id),x.name]),methodOpts=[...new Set(species.flatMap(x=>x.rows.map(r=>r.method).filter(x=>typeof x==='string'&&x)))];
 const progress=C.progressSummary(run,o,g);
 body+=card('Challenge completion','<p><b>'+esc(progress.percent===null?'No selected requirements':progress.percent+'% completed')+'</b> · '+progress.done+'/'+progress.total+' actual requirements complete.</p><p>'+progress.deferred+' return later · '+progress.exceptions+' explicit exceptions · '+progress.review+' require review. This is current-visit progress, not full area or game completion. Later visits remain separate.</p>'+(ctx.exitBlock?'<p>'+esc(ctx.exitBlock)+'</p>':'')+(typeof V5StoryEvidence!=='undefined'?'<p>Trainer and item credit uses this run’s reviewed evidence, not prior character-wide checkmarks. Record actual outcomes in Reviewed story progression below.</p>':'')+'');
 const classification=formC('classify',grid(option('key','Exact objective',[['','Choose objective'],...o.rows.filter(x=>['items','trainers'].includes(x.kind)&&!['future-stage','reported-unavailable'].includes(x.state)).map(x=>[x.key,x.kind+' · '+x.name])],'')+option('status','Verified story requirement',['required','optional'],'required'))+evidence(),'Record classification');
 body+='<section data-guide-objectives tabindex="-1">'+card('Area objectives — '+esc(r.name),'<p>'+o.selected.length+' selected · '+o.unresolved.length+' unresolved. Unknown classifications are never assumed optional. Mutually exclusive gifts need a choice. Access is based on confirmed regional settings.</p>'+entries.slice(0,100).map(x=>{
  const entry=x.kind==='items'&&x.state==='access-review'&&x.wanted?R.checkpoint([r],x.key)?.entry:null;
  const context=entry?C.guideObjectiveNote(entry,'items'):'';
  return '<div class="vrow"><span>'+esc(x.name)+'<small>'+esc(x.classification+' · '+(x.state==='future-stage'?'Later visit':x.state)+' · '+(x.visit||x.access))+'</small>'+(context?'<small data-guide-item-review="'+esc(x.key)+'">'+esc(context)+'</small>':'')+'</span></div>';
 }).join('')+(d.quickStart?details('Review objective classifications',classification,'v5-guide-objective-review'):classification)+'<button type="button" data-challenge-area-open="'+esc(r.id)+'">Open complete area reference</button> '+btn('go','Map atlas','Adventure|Map atlas'))+'</section>';
 const encounterPanel=(d.quickStart&&run.rules.catchMode==='off'&&run.rules.shinyMode==='off')?((title,body)=>details(title,body,'v5-guide-encounters')):card;
 body+='<section data-guide-encounter-review tabindex="-1">'+encounterPanel('Encounter challenge gate','<p><b>'+esc(g.allowed?'Encounter rules satisfied':'Encounter progression pending')+'</b> · '+g.missing+' unresolved requirements. This is not a complete story/exit check.</p>'+g.rows.map(x=>'<div class="vrow"><span>'+esc(x.name)+'<small>'+esc(x.detail)+'</small></span><span>'+esc(x.state)+'</span></div>').join('')+
 (!q.imported?'<p>Import official species references first.</p>':formC('coverage',evidence(),'Confirm area encounter coverage'))+
 (opts.length?formC('availability',grid(option('speciesId','Species',[['','Choose species'],...opts],'')+option('status','Actual availability',['available','deferred','unobtainable','unknown'],'unknown'))+evidence(),'Record availability')+formC('catch',grid(option('speciesId','Actually caught species',[['','Choose species'],...opts],'')+option('method','Exact listed encounter method',[['','Choose method'],...methodOpts],'')+timestamp())+ck('shiny','Verified actual shiny catch')+ck('ot','Verified original-trainer credit')+ck('confirmed','I caught this exact species here during this run'),'Record actual catch'):'<p>No resolved species in this area reference.</p>')+
 (C.policy(run)==='flexible'&&g.rows.some(x=>!['done','exception'].includes(x.state))?formC('exception',option('key','Specific pending requirement',[['','Choose requirement'],...g.rows.filter(x=>!['done','exception'].includes(x.state)).map(x=>[x.key,x.name])],'')+field('reason','Explicit exception reason','','text','required maxlength="240"')+timestamp()+ck('confirmed','I explicitly waive this requirement for this area and run'),'Record exception'):'')+
 run.exceptions.filter(x=>x.routeId===r.id).map(x=>'<p>'+esc('Exception: '+x.key+' · '+x.reason+(C.policy(run)==='flexible'?'':' · Not permitted by current policy'))+'</p>').join(''));
 if(run.rules.catchMode!=='off'||['area','both'].includes(run.rules.shinyMode))body+=methodPanel(q)+catchEvidencePanel(run,r,q);
 body+='</section>';
 body+=optionalCollectionGuide(r,run)+(window.v5AreaNonwildPanel?.(r)||'')+sourcedPanel(run,r,o)+storyReferencePanel(r,run)+returnPanel(run,r,q,o,g,collect);
 body+=walkReviewTools(r,run);
 const showObjectives=objectiveContext?.run===run.id&&objectiveContext?.area===r.id;
 const tools=showObjectives?'<details class="card" data-guide-context-tools open><summary>Run tools</summary><div class="detailbody">'+body+'</div></details>':details('Run tools',body,'v5-guide-run-tools');
 return activeGuide(r,run,o,ctx,q,g)+tools;
}
window.v5ResetGuideMenu=()=>{view();runView='menu';objectiveContext=null};
window.v5PlaythroughRunOpen=()=>view()==='active'&&!!store().run;
function openRunArea(id,{objectives=false,arrival=null}={}){
 const d=store();
 if(!d.run||!V5Routes.some(r=>r.id===id))return false;
 view();runView='active';objectiveContext=objectives?{run:d.run.id,area:id}:null;
 if(d.area!==id){const source=route(),dest=V5Routes.find(r=>r.id===id);setGuideArrivalHint(V5LeagueAttempts.guideUnovaCastleArrivalHint(V().drafts.leagueAttemptsV5||[],d.run,source,dest,arrival)||C.guideLateUnovaArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],arrival)||C.guideRelicCastleArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],arrival)||C.guideDragonspiralArrivalHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideCelestialReturnHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideChargestoneExitHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideDriftveilRoadHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideDriftveilBridgeHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideDriftveilCityHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guidePinwheelBridgeHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideSkyarrowCasteliaHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute23IndigoHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapVictoryRoute23Hint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapRoute23VictoryHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapReceptionRoute23Hint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapGiovanniRoute22Hint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapBlaineViridianHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapBlaineRoute1Hint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapBlainePalletHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapBlaineRoute21Hint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapMansionKeyExitHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapSeafoamCinnabarHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapSeafoamWestHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapSabrinaSeaHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapSabrinaCoastHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapSabrinaLavenderHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapSabrinaRoute8Hint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapSilphExitHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapSilphSaffronArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapSaffronTeaArrivalHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapRoute8TeaArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapLavenderCoastReturnHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute12NorthReturnHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute13NorthReturnHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute14EastReturnHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapWardenEastArrivalHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapSafariReturnHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapSafariArrivalHint(d.run,source,dest,V().drafts.storyEvidenceV5||[],arrival)||C.guideMapFuchsiaArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute15WestArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute14WestArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapLavenderTowerArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute7EastArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapCeladonArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute8ArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapLavenderArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute10ArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapRoute9ArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapCeruleanEastHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapShipBoardingHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapVermilionArrivalHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapCeruleanReturnHint(d.run,source,dest,V5Routes,V().drafts.storyEvidenceV5||[],source?currentGuideArrivalHint(d.run,source):null,arrival)||C.guideMapArrivalHint(d.run,source,dest,arrival)||C.guideMapNavigationHint(d.run,source,dest,arrival),d.run);d.area=id;save()}
 go('Adventure','Playthrough');
 if(objectives)document.querySelector('[data-guide-context-tools] [data-guide-objectives]')?.focus();
 return true;
}
window.v5OpenRunArea=openRunArea;
// The reader opens a reference only. The current profile, run and all
// completion marks stay untouched unless the player explicitly chooses to
// view that area; even then no arrival hint or objective is recorded.
window.v5ReviewReaderGuideReference=fragment=>{
 const find=()=>window.V5ReaderAreaHandoff?.guideArea(V5Routes,fragment);
 const r=find();if(!r)return;
 const owner=state.current,saved=p().v4?.drafts?.challengeV5,run=saved?.run;
 // Another open Companion tab may have saved since this reference opened.
 // Never apply a handoff against that changed profile snapshot.
 const snapshot=()=>{try{return localStorage.getItem(key)}catch{return null}};
 const before=snapshot(),stillCurrent=()=>find()&&owner===state.current&&snapshot()===before;
 if(!run){
  if(confirm('Reader reference: '+r.region+' · '+r.name+' (not a verified player position). No active run for this trainer. Open the Guide menu?')&&stillCurrent())go('Adventure','Guide');
  return;
 }
 if(!confirm('Reader reference: '+r.region+' · '+r.name+' (not a verified player position). View this area in '+owner+'’s existing Guide? This does not mark any objective done.'))return;
 if(!stillCurrent()||p().v4?.drafts?.challengeV5?.run!==run)return;
 openRunArea(r.id,{arrival:null});
};
document.addEventListener('click',e=>{
 if(currentModule==='Adventure'&&sub==='Playthrough'){
  const region=e.target.closest('[data-playthrough-region]')?.dataset.playthroughRegion;
  if(region&&view()==='region'){startQuick(region);return}
  const name=e.target.closest('[data-playthrough-save]')?.dataset.playthroughSave;
  if(name&&view()==='menu'&&Object.hasOwn(state.profiles,name)&&state.profiles[name].v4?.drafts?.challengeV5?.run){
   state.current=name;Object.assign(V().ui,{currentModule:'Adventure',sub:'Playthrough',tab:'V4'});
   view();runView='active';rerender();return;
  }
 }
 const areaLink=e.target.closest('[data-playthrough-open-area]');
 if(areaLink){openRunArea(areaLink.dataset.playthroughOpenArea,{objectives:areaLink.hasAttribute('data-playthrough-objectives'),arrival:areaLink.dataset.guideArrival||null});return}
 const key=e.target.closest('[data-playthrough-menu]')?.dataset.playthroughMenu;
 if(!key)return;
 const active=store().run;
 view();
 if(key==='sessions'&&active){
  runView='active';V().ui['detail:v5-run-timing']=true;V().ui['detail:v5playthrough-timing']=true;go('Adventure','Playthrough');
  document.querySelector('[data-vdetails="v5playthrough-timing"] > summary')?.focus();return;
 }
 if(currentModule!=='Adventure'||sub!=='Playthrough')return;
 if(key==='trainer'&&active&&runView==='separate'){
  const old=p();document.getElementById('newProfile')?.click();
  if(p()===old)return;
  view();runView='create';go('Adventure','Playthrough');return;
 }
 if(key==='new')runView='region';
 else if(key==='advanced')runView=active?'separate':'create';
 else if(key==='continue'&&active)runView='active';
 else if(key==='menu'){runView='menu';objectiveContext=null}
 else return;
 rerender();
 document.querySelector('[data-playthrough-region],[data-playthrough-menu]')?.focus({preventScroll:true});
});
if(!moduleTabs.Adventure.includes('Playthrough'))moduleTabs.Adventure.push('Playthrough');renderers.Playthrough=panel;
if(!moduleTabs.Adventure.includes('Walkthrough reference'))moduleTabs.Adventure.push('Walkthrough reference');
window.v5ChallengeContext=()=>{const d=store(),r=route();return d.run&&r?{...reviewed(d.run,r),route:r,collection:collection(r),leagueNav:typeof V5StoryEvidence!=='undefined'?V5StoryEvidence.leagueNavigation(V().drafts.leagueAttemptsV5||[],d.run,r):null}:null};
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-area-open]');if(b&&!window.v5OpenAreaReference?.(b.dataset.challengeAreaOpen))alert('Area reference unavailable')});
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-return-open]');if(!b)return;const d=store(),id=b.dataset.challengeReturnOpen;if(!d.run||(d.run.deferrals||[]).every(x=>x.routeId!==id)||!V5Routes.some(r=>r.id===id))return;setGuideArrivalHint(null);d.area=id;save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-revisit]');if(!b)return;try{const [area,key]=JSON.parse(b.dataset.challengeRevisit),d=store();if(!d.run||(d.run.deferrals||[]).filter(x=>x.routeId===area&&x.key===key).length!==1||!V5Routes.some(r=>r.id===area))throw Error('Return-later reference changed');d.run=C.revisitObjective(d.run,area,key);setGuideArrivalHint(null);d.area=area;save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{const k=e.target.dataset.challenge;if(!k)return;e.preventDefault();try{
 const f=formData(e.target),d=store(),r=route(),run=d.run;
 if(k==='new'){if(run)throw Error('Run already exists');d.run=C.newRun({...f,id:uid()});setGuideArrivalHint(null);runView='active'}
 else if(k==='rules'){d.run=C.updateRules(run,f);window.v5CommunityRulesChanged?.()}
 else if(k==='area'){if(!V5Routes.some(r=>r.id===f.area))throw Error('Choose exact area');setGuideArrivalHint(null);d.area=f.area}
 else if(k==='party'){if(!run)throw Error('Choose active run');const members=Array.from({length:6},(_,i)=>({speciesId:f['species'+i],variant:f['variant'+i],origin:f['origin'+i],stage:f['stage'+i]})).filter(m=>m.speciesId);d.run=C.reviewParty(run,{...f,members},names)}
 else if(!run||!r)throw Error('Choose active run and area');
 else if(k==='guide-visit'){d.run=C.recordStoryGuideVisit(run,r,f);setGuideArrivalHint(null)}
 else if(k==='choice'){d.run=C.chooseObjective(run,r,reviewed(run,r).checks,R,f)}
 else if(k==='story'){if(typeof V5StoryEvidence!=='undefined')throw Error('Record this action in Reviewed story progression');d.run=C.reviewStory(run,r,f)}
 else if(k==='classify'){const x=R.checkpoint([r],f.key);if(!x)throw Error('Choose exact objective');d.run=C.classify(run,r,x.kind,x.entry.id,f)}
 else if(k==='coverage'){const q=collection(r);if(!q.imported)throw Error('Import species reference first');d.run=C.reviewCoverage(run,r,f,q)}
 else if(k==='method'){const [speciesId,rowKey]=JSON.parse(f.methodRef);d.run=C.reviewMethod(run,r,collection(r),{...f,speciesId,rowKey})}
 else if(k==='availability'){d.run=C.reviewAvailability(run,r,collection(r),f)}
 else if(k==='catch'){d.run=C.recordCatch(run,r,collection(r),f)}
 else if(k==='linkCatch'){const e=(V().drafts.appliedLogTrackerEventsV5||[]).find(x=>x.key===f.eventKey);d.run=C.linkReviewedCatch(run,r,collection(r),e,f)}
 else if(k==='defer'){d.run=C.deferObjective(run,r,collection(r),reviewed(run,r).checks,R,access(),{...f,dex:p().dex||{}})}
 else if(k==='exception'){if(!C.areaGate(run,r,collection(r),p().dex||{}).rows.some(x=>x.key===f.key&&!['done','exception'].includes(x.state)))throw Error('Choose a pending requirement');d.run=C.exception(run,r,f)}
 save();rerender();
 }catch(err){alert(err.message)}});
})();
