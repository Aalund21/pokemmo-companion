(function(){
'use strict';
const C=V5Challenge, R=V5RouteTools;
const store=()=>V().drafts.challengeV5??={run:null,area:''};
const route=()=>V5Routes.find(r=>r.id===store().area);
const access=()=>{const f=V().drafts.atlasRegionalAccessV5;return f?.enabled?V5TilePath.regionalAccess(f.records||[],p().checks||{},f.flyMaps||[]):null};
function collection(r){const species=v5Data('species')||[],assign=V5Locations.encounterAssignments(V5Routes,species,V().drafts.areaEncounterLinksV5||[]);return V5Locations.areaCollection(r,species,p().dex||{},V().routeChecksV5||{},R,assign)}
const ck=(k,l,v=false)=>'<label class="check"><input type="checkbox" name="'+k+'" '+(v?'checked':'')+'>'+esc(l)+'</label>';
const formC=(k,b,l)=>'<form data-challenge="'+k+'">'+b+'<button type="submit">'+esc(l)+'</button></form>';
const timestamp=()=>field('at','Actual local time',dt(Date.now()),'datetime-local','step="1" required');
const evidence=()=>field('evidence','Source or non-private verification note','','text','required maxlength="240"')+ck('confirmed','I verified this exact information');
const option=(k,l,opts,v)=>select(k,l,opts,v);
function rulesPanel(run){
 const f=run?.rules||C.rules();
 return formC(run?'rules':'new',(run?'':field('name','Challenge run name','My playthrough','text','required maxlength="120"')+timestamp())+grid(option('mode','Playthrough style',[['rush','Rush progression'],['story','Story only'],['completion','Full completion'],['collector','Collect everything, required battles'],['battles','Battle everyone, required items'],['custom','Custom']],f.mode)+option('trainers','Custom trainer selection',['required','all'],f.trainers)+option('items','Custom item selection',['required','all'],f.items)+option('catchMode','Catch requirement',[['off','None'],['area','Actual catch in each area during this run'],['global-ot','Global original-trainer Pokédex credit']],f.catchMode)+option('shinyMode','Shiny requirement',[['off','None'],['area','Shiny catch in each area'],['team','Shiny-only team'],['both','Both']],f.shinyMode)+option('progression','Progression policy',[['strict','Strict — finish everything selected before leaving'],['return-later','Return later — verified deferrals only'],['flexible','Flexible — explicit deferrals and exceptions']],run?C.policy(run):'flexible'))+ck('avoid','Custom: avoid recorded trainer sight lines',f.avoid)+ck('starterException','Allow verified starter exception',f.starterException)+ck('allowTrade','Allow traded members',f.allowTrade)+ck('allowEvolution','Allow evolved members',f.allowEvolution),run?'Save rules without resetting progress':'Start challenge run');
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
function returnPanel(run,r,q,o,g){
 const opts=C.policy(run)==='strict'?[]:[...o.rows.filter(x=>x.classification==='optional'&&x.state==='access-review'&&x.access==='Listed field access missing'),...g.rows.filter(x=>x.key.startsWith('species:')&&x.state==='review'&&x.detail==='deferred')];
 const rows=C.returnQueue(run,V5Routes,collection,V().routeChecksV5||{},R,access(),p().dex||{},r.id);
 return details('Return later — unfinished obligations','<p>Only verified optional access-blocked stops and explicitly deferred species can be postponed. Required story stops cannot be deferred. Postponement is not completion; when access or availability changes the requirement becomes active again. Revisit these areas manually and reconfirm the conditions. Travel suggestions are source-listed area chains from the selected area, not verified live position or a guarantee of passage.</p><p>'+rows.filter(x=>x.state==='ready').length+' ready for review · '+rows.filter(x=>x.state==='waiting').length+' waiting for access or availability.</p>'+(C.policy(run)==='strict'?'<p>Strict mode does not allow postponement; saved deferrals remain recorded but do not satisfy progression.</p>':'')+
 (opts.length?formC('defer',option('key','Eligible pending objective',[['','Choose objective'],...opts.map(x=>[x.key,x.name])],'')+field('reason','Why unavailable now','','text','required maxlength="240"')+field('trigger','Return condition (HM, season, story, etc.)','','text','required maxlength="240"')+timestamp()+ck('confirmed','I verified this is a return-later obligation, not a completed objective'),'Add return-later objective'):'<p>No currently eligible new deferrals.</p>')+
 rows.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc([x.region,x.area||x.routeId,x.state,x.trigger,x.reason].filter(Boolean).join(' · '))+'</small>'+(x.travel?'<small>'+esc(x.travel.status+(x.travel.steps.length?' · '+x.travel.steps.length+' area links':'')+(x.travel.unknownRequirements?' · Requirements unresolved':''))+'</small>':'')+'</div><button type="button" data-challenge-return-open="'+esc(x.routeId)+'">View area</button><button type="button" data-challenge-revisit="'+esc(JSON.stringify([x.routeId,x.key]))+'">Remove deferral / reopen</button></div>').join(''),'v5challenge-return');
}


function sourcedPanel(run,r,o){
 const q=C.sourceNotes(r),choice=o.rows.filter(x=>['choice-review','choice-pending','selected','access-review'].includes(x.state)&&x.choiceGroup),story=o.rows.filter(x=>x.state==='story-review');
 const links=x=>x.sources.map(y=>L(y.url,y.type)).join(' · ');
 return details('Sourced story requirements and encounter caveats',
 (q.objectives.length?q.objectives.map(x=>'<p><b>'+esc(x.classification+' · '+x.kind)+'</b><br>'+esc(x.note)+'<br>'+links(x)+'</p>').join(''):'<p>No sourced challenge classification in this reference batch; unknown does not mean optional.</p>')+
 (choice.length?formC('choice',option('key','Plan one alternative pickup',[['','Choose desired alternative'],...choice.map(x=>[x.key,x.name+' · '+x.state])],'')+ck('confirmed','Plan this alternative, without marking it collected'),'Plan choice'):'')+
 (story.length?formC('story',option('key','Unlinked required story action',[['','Choose actual completed action'],...story.map(x=>[x.key,x.name])],'')+timestamp()+evidence(),'Confirm completed story action'):'')+
 '<h3>Encounter reference limitations</h3>'+(q.encounters.length?q.encounters.map(x=>'<p>'+esc(x.scope+' · '+x.state+' · '+x.note)+'<br>'+links(x)+'</p>').join(''):'<p>No additional dated encounter caveat in this batch. This is not proof of complete coverage.</p>')+
 '<details><summary>Shiny provenance reference notes</summary>'+q.shiny.map(x=>'<p>'+esc(x.note)+'<br>'+links(x)+'</p>').join('')+'</details>','v5challenge-source');
}

function panel(){
 const d=store(),run=d.run,r=route();let body=section('Playthrough challenge','Local advisory rules. The companion never blocks or controls PokeMMO.')+card('Playthrough settings',rulesPanel(run));
 if(!run)return body;
 body+=card('Active run',esc(run.name)+' · '+run.catches.length+' reviewed catches · '+run.exceptions.length+' explicit exceptions.<p>'+esc(run.rules.mode)+' · trainers '+esc(run.rules.trainers)+' · items '+esc(run.rules.items)+'</p>'+formC('area',option('area','Area',[['','Choose exact area'],...V5Routes.map(r=>[r.id,r.region+' · '+r.name])],d.area),'Open area challenge'));
 if(['team','both'].includes(run.rules.shinyMode))body+=partyPanel(run);
 if(!r)return body;
 const q=collection(r),o=C.areaObjectives(run,r,V().routeChecksV5||{},R,access()),g=C.areaGate(run,r,q,p().dex||{}),entries=o.rows.filter(x=>x.state!=='done'&&x.state!=='alternative-excluded'),species=q.pokemon.filter(x=>Number.isInteger(x.id)),opts=species.map(x=>[String(x.id),x.name]),methodOpts=[...new Set(species.flatMap(x=>x.rows.map(r=>r.method).filter(x=>typeof x==='string'&&x)))];
 const region=r.region,def=regionData[region];
 if(def){
 const q=C.regionalProgress(region,def,p().checks||{},access(),V5HMReference.entries,V5Travel,V().drafts.regionalCapsV5?.[region]);
 body+=details('Regional progression — '+region,'<p><b>'+q.badgeCount+'/8 recorded badges</b> · '+q.milestoneCount+'/'+q.milestones.length+' recorded supplementary milestones.</p>'+q.badges.map(x=>'<p>'+esc((x.done?'✓ ':'○ ')+x.name)+'</p>').join('')+'<h3>Field move access</h3>'+q.field.map(x=>'<p><b>'+esc(x.ability)+'</b> · '+esc(x.state)+'<small>'+esc([x.location,x.badgeName?'Reported badge: '+x.badgeName:null,x.referenceStatus,...x.missing].filter(Boolean).join(' · '))+'</small></p>').join('')+'<p>Badge ownership and guide references alone do not unlock a field move. Only separately reviewed regional field access counts.</p>'+(q.capMismatch?'<p>Recorded badges differ from saved cap progress ('+q.savedCount+'). Review both records; neither is overwritten.</p>':'')+(q.leagueReported?'<p>League completion reported in regional cap settings; not automatically inferred from eight badges.</p>':'')+'<h3>Travel</h3><p>'+esc(q.port||'Port unknown')+' · '+esc(q.firstTravelBadgeThreshold==='four-recorded'?'At least four badges recorded':'Fewer than four badges recorded')+'. First travel requires four badges in the original region and confirmed port access. This is not a travel authorization.</p>'+btn('go','Regional travel and readiness','Adventure|Regional travel'),'v5challenge-regional-progress');
 }
 const stages=C.visitStages(r),current=C.currentVisit(run,r),next=stages.find(x=>x.order===current.order+1);
 if(stages.length>1)body+=card('Story visit','<p>Current stage: <b>'+esc(current.label)+'</b>. Later story objectives are not required yet; earlier unfinished objectives remain active. Confirm the next visit only after reaching it in game.</p>'+(next?formC('visit',option('stage','Next actual story stage',[[next.id,next.label]],next.id)+ck('confirmed','I have reached this story stage in game'),'Confirm next story visit'):'<p>All listed visit stages are active.</p>')+'<p>'+o.rows.filter(x=>x.state==='future-stage').length+' later objectives.</p>');
 const regional=def?C.regionalProgress(region,def,p().checks||{},access(),V5HMReference.entries,V5Travel,V().drafts.regionalCapsV5?.[region]):null;
 const seq=C.storySequence(run,V5Routes,V().routeChecksV5||{},R,r.region||r.id.split(':')[0],access(),regional);
 if(region==='Unova')body+=details('Initial Unova league stage','<p>The initial Elite Four sequence and the later champion rematch are different milestones. Confirm only after finishing the initial four battles.</p>'+(run.leagueStages||[]).some(x=>x.region==='unova'&&x.stage==='elite-four'&&x.confirmed===true?'<p>Initial Elite Four recorded.</p>':formC('league-stage',option('stage','Actual completed stage',[['elite-four','Initial Elite Four sequence']],'elite-four')+ck('confirmed','I completed these four battles in game'),'Confirm initial Elite Four')),'v5challenge-league-stage');
 if(seq.gyms.length)body+=details('Gym progression','<p>'+seq.gyms.filter(x=>x.state==='done').length+'/8 recorded wins. Listed order is the reference checklist, not a requirement to battle gyms in that order. Rematches are separate.</p>'+seq.gyms.map(x=>'<div class="vrow"><span><b>'+esc(x.name)+'</b><small>'+esc(x.area+' · '+x.sequenceState)+'</small>'+(x.previous.length?'<small>Earlier guide milestones: '+esc(x.previous.map(y=>y.id+' ('+y.state+')').join(' · '))+'</small>':'')+'</span><button type="button" data-challenge-sequence-open="'+esc(x.areaId)+'">Open area</button></div>').join(''),'v5challenge-gym-sequence');
 if(regional){
 const areas=typeof V5RegionalFinale!=='undefined'?V5RegionalFinale.leagueAreas:{Kanto:'kanto:indigo-plateau',Johto:'johto:indigo-plateau',Hoenn:'hoenn:ever-grande-city',Sinnoh:'sinnoh:pokemon-league',Unova:'unova:pokemon-league'};
 const finale=C.finaleDestinations(region,V5Routes,regional,areas);
 body+=details('Regional finale destinations','<p>'+finale.badges+'/8 recorded badges. These are area references, not a verified exit route or proof of league completion.</p>'+finale.rows.map(x=>'<div class="vrow"><span>'+esc(x.name+' · '+x.state)+'</span>'+(x.state==='reference-available'?'<button type="button" data-challenge-sequence-open="'+esc(x.id)+'">Open area</button>':'')+'</div>').join('')+'<p>Use the dedicated league and regional completion evidence workflow where available; no completion inferred from badge count.</p>','v5challenge-finale-destinations');
 }
 const related=seq.rows.filter(x=>x.areaId===r.id&&x.state!=='done'),candidates=seq.candidates.filter(x=>x.areaId!==r.id);
 if(seq.rows.length)body+=details('Regional story sequence','<p>Advisory guide order only; not a complete walkthrough or a verified access gate. Earlier recorded milestones may be needed before later objectives.</p>'+related.map(x=>'<p><b>'+esc(x.name)+'</b> · '+esc(x.sequenceState)+(x.previous.length?'<small>Earlier: '+esc(x.previous.map(y=>y.id+' ('+y.state+')').join(' · '))+'</small>':'')+(x.requirements.length?'<small>'+esc(x.requirements.map(y=>y.note+' · '+y.state).join(' · '))+'</small>':'')+'</p>').join('')+'<h3>Other listed milestone candidates</h3>'+candidates.slice(0,8).map(x=>'<p>'+esc(x.area+' · '+x.name)+' <button type="button" data-challenge-sequence-open="'+esc(x.areaId)+'">Open</button></p>').join('')+'<p>'+seq.pending.length+' listed milestones awaiting earlier records; '+seq.prerequisites.length+' awaiting prerequisite review.</p>','v5challenge-sequence');
 const progress=C.progressSummary(run,o,g);
 body+=card('Challenge completion','<p><b>'+esc(progress.percent===null?'No selected requirements':progress.percent+'% completed')+'</b> · '+progress.done+'/'+progress.total+' actual requirements complete.</p><p>'+progress.deferred+' return later · '+progress.exceptions+' explicit exceptions · '+progress.review+' require review. This is selected-area progress, not overall game completion.</p>');
 body+=card('Area objectives — '+esc(r.name),'<p>'+o.selected.length+' selected · '+o.unresolved.length+' unresolved. Unknown classifications are never assumed optional. Mutually exclusive gifts need a choice. Access is based on confirmed regional settings.</p>'+entries.slice(0,100).map(x=>'<div class="vrow"><span>'+esc(x.name)+'<small>'+esc(x.classification+' · '+(x.state==='future-stage'?'Later story visit':x.state)+' · '+(x.visitLabel||x.access||''))+'</small></span></div>').join('')+formC('classify',grid(option('key','Exact objective',[['','Choose objective'],...o.rows.filter(x=>['items','trainers'].includes(x.kind)).map(x=>[x.key,x.kind+' · '+x.name])],'')+option('status','Verified story requirement',['required','optional'],'required'))+evidence(),'Record classification')+'<button type="button" data-challenge-area-open="'+esc(r.id)+'">Open complete area reference</button> '+btn('go','Map atlas','Adventure|Map atlas'));
 body+=card('Encounter challenge gate','<p><b>'+esc(g.allowed?'Encounter rules satisfied':'Encounter progression pending')+'</b> · '+g.missing+' unresolved requirements. This is not a complete story/exit check.</p>'+g.rows.map(x=>'<div class="vrow"><span>'+esc(x.name)+'<small>'+esc(x.detail)+'</small></span><span>'+esc(x.state)+'</span></div>').join('')+
 (!q.imported?'<p>Import official species references first.</p>':formC('coverage',evidence(),'Confirm area encounter coverage'))+
 (opts.length?formC('availability',grid(option('speciesId','Species',[['','Choose species'],...opts],'')+option('status','Actual availability',['available','deferred','unobtainable','unknown'],'unknown'))+evidence(),'Record availability')+formC('catch',grid(option('speciesId','Actually caught species',[['','Choose species'],...opts],'')+option('method','Exact listed encounter method',[['','Choose method'],...methodOpts],'')+timestamp())+ck('shiny','Verified actual shiny catch')+ck('ot','Verified original-trainer credit')+ck('confirmed','I caught this exact species here during this run'),'Record actual catch'):'<p>No resolved species in this area reference.</p>')+
 (C.policy(run)==='flexible'&&g.rows.some(x=>!['done','exception'].includes(x.state))?formC('exception',option('key','Specific pending requirement',[['','Choose requirement'],...g.rows.filter(x=>!['done','exception'].includes(x.state)).map(x=>[x.key,x.name])],'')+field('reason','Explicit exception reason','','text','required maxlength="240"')+timestamp()+ck('confirmed','I explicitly waive this requirement for this area and run'),'Record exception'):'')+
 run.exceptions.filter(x=>x.routeId===r.id).map(x=>'<p>'+esc('Exception: '+x.key+' · '+x.reason+(C.policy(run)==='flexible'?'':' · Not permitted by current policy'))+'</p>').join(''));
 if(run.rules.catchMode!=='off'||['area','both'].includes(run.rules.shinyMode))body+=methodPanel(q)+catchEvidencePanel(run,r,q);
 body+=sourcedPanel(run,r,o)+returnPanel(run,r,q,o,g);
 return body;
}
if(!moduleTabs.Adventure.includes('Playthrough'))moduleTabs.Adventure.push('Playthrough');renderers.Playthrough=panel;
window.v5ChallengeContext=()=>{const d=store(),r=route();return d.run&&r?{run:d.run,route:r,collection:collection(r)}:null};
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-area-open]');if(b&&!window.v5OpenAreaReference?.(b.dataset.challengeAreaOpen))alert('Area reference unavailable')});
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-return-open]');if(!b)return;const d=store(),id=b.dataset.challengeReturnOpen;if(!d.run||(d.run.deferrals||[]).every(x=>x.routeId!==id)||!V5Routes.some(r=>r.id===id))return;d.area=id;save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-revisit]');if(!b)return;try{const [area,key]=JSON.parse(b.dataset.challengeRevisit),d=store();if(!d.run||(d.run.deferrals||[]).filter(x=>x.routeId===area&&x.key===key).length!==1||!V5Routes.some(r=>r.id===area))throw Error('Return-later reference changed');d.run=C.revisitObjective(d.run,area,key);d.area=area;save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-sequence-open]');if(!b)return;const id=b.dataset.challengeSequenceOpen,d=store();if(!d.run||!V5Routes.some(r=>r.id===id))return;d.area=id;save();rerender()});
document.addEventListener('submit',e=>{const k=e.target.dataset.challenge;if(!k)return;e.preventDefault();try{
 const f=formData(e.target),d=store(),r=route(),run=d.run;
 if(k==='new'){if(run)throw Error('Run already exists');d.run=C.newRun({...f,id:uid()})}
 else if(k==='rules'){d.run=C.updateRules(run,f)}
 else if(k==='area'){if(!V5Routes.some(r=>r.id===f.area))throw Error('Choose exact area');d.area=f.area}
 else if(k==='party'){if(!run)throw Error('Choose active run');const members=Array.from({length:6},(_,i)=>({speciesId:f['species'+i],variant:f['variant'+i],origin:f['origin'+i],stage:f['stage'+i]})).filter(m=>m.speciesId);d.run=C.reviewParty(run,{...f,members},names)}
 else if(!run||!r)throw Error('Choose active run and area');
 else if(k==='league-stage'){d.run=C.confirmLeagueStage(run,r.region,f)}
 else if(k==='visit'){d.run=C.setVisitStage(run,r,f)}
 else if(k==='choice'){d.run=C.chooseObjective(run,r,V().routeChecksV5||{},R,f)}
 else if(k==='story'){d.run=C.reviewStory(run,r,f)}
 else if(k==='classify'){const x=R.checkpoint([r],f.key);if(!x)throw Error('Choose exact objective');d.run=C.classify(run,r,x.kind,x.entry.id,f)}
 else if(k==='coverage'){if(!collection(r).imported)throw Error('Import species reference first');d.run=C.reviewCoverage(run,r,f,collection(r))}
 else if(k==='method'){const [speciesId,rowKey]=JSON.parse(f.methodRef);d.run=C.reviewMethod(run,r,collection(r),{...f,speciesId,rowKey})}
 else if(k==='availability'){d.run=C.reviewAvailability(run,r,collection(r),f)}
 else if(k==='catch'){d.run=C.recordCatch(run,r,collection(r),f)}
 else if(k==='linkCatch'){const e=(V().drafts.appliedLogTrackerEventsV5||[]).find(x=>x.key===f.eventKey);d.run=C.linkReviewedCatch(run,r,collection(r),e,f)}
 else if(k==='defer'){d.run=C.deferObjective(run,r,collection(r),V().routeChecksV5||{},R,access(),{...f,dex:p().dex||{}})}
 else if(k==='exception'){if(!C.areaGate(run,r,collection(r),p().dex||{}).rows.some(x=>x.key===f.key&&!['done','exception'].includes(x.state)))throw Error('Choose a pending requirement');d.run=C.exception(run,r,f)}
 save();rerender();
 }catch(err){alert(err.message)}});
})();
