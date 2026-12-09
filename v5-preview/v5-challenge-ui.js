(function(){
'use strict';
const C=V5Challenge, R=V5RouteTools;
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
function returnPanel(run,r,q,o,g,collect){
 const opts=C.policy(run)==='strict'?[]:[...o.rows.filter(x=>x.classification==='optional'&&x.state==='access-review'&&x.access==='Listed field access missing'),...g.rows.filter(x=>x.key.startsWith('species:')&&x.state==='review'&&x.detail==='deferred')];
 const rows=C.returnQueue(reviewed(run,r).run,V5Routes,collect,reviewed(run,r).checks,R,access(),p().dex||{},r.id);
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
 (story.length&&typeof V5StoryEvidence!=='undefined'?'<p>Use Reviewed story progression below to record the actual story action or battle outcome.</p>':story.length?formC('story',option('key','Unlinked required story action',[['','Choose actual completed action'],...story.map(x=>[x.key,x.name])],'')+timestamp()+evidence(),'Confirm completed story action'):'')+
 '<h3>Encounter reference limitations</h3>'+(q.encounters.length?q.encounters.map(x=>'<p>'+esc(x.scope+' · '+x.state+' · '+x.note)+'<br>'+links(x)+'</p>').join(''):'<p>No additional dated encounter caveat in this batch. This is not proof of complete coverage.</p>')+
 '<details><summary>Shiny provenance reference notes</summary>'+q.shiny.map(x=>'<p>'+esc(x.note)+'<br>'+links(x)+'</p>').join('')+'</details>','v5challenge-source');
}

function storyReferencePanel(r,run){
 const rows=C.storyReferencePlan(r.region,V5Routes),local=rows.filter(x=>x.areaId===r.id),other=rows.filter(x=>x.areaId!==r.id);
 const visit=C.storyGuideVisit(run,r),status=new Map(C.storyGuideStatus(run,r,V().drafts.storyEvidenceV5||[]).map(x=>[x.id,x]));
 const labels={'visit-review':'Review saved visit history','later-visit':'Later visit — not active yet','reference-review':'Needs exact reference review','observed':'All listed actions observed','partly-observed':'Some listed actions observed','awaiting-observation':'Awaiting reviewed action'};
 const visitCard=visit.stages.length>1?'<p><b>'+esc(visit.current.label)+'</b> · Advisory story visit; does not change required objectives.</p>'+(!visit.valid?'<p>Saved visit history requires review.</p>':visit.next?formC('guide-visit',option('stage','Next actual story visit',[[visit.next.id,visit.next.label]],visit.next.id)+timestamp()+evidence(),'Record actual visit'):'<p>All listed visits recorded.</p>'):'';
 const entry=x=>'<div class="vrow"><div><b>'+esc(x.id.replace(/-/g,' '))+'</b><small>'+esc(x.area+' · '+(x.kind==='review'?'Needs requirement review':x.kind==='gym'?'Badge reference':'Existing sourced checkpoint')+(x.missing?' · '+x.missing+' unresolved targets':'')+(status.has(x.id)?' · '+labels[status.get(x.id).state]:''))+'</small><p>'+esc(x.note)+'</p>'+(x.visitStage?'<small>'+esc('Later visit: '+x.visitStage.label)+'</small>':'')+(x.previous.length?'<small>'+esc('Earlier guide references: '+x.previous.map(y=>y.id.replace(/-/g,' ')).join(' · '))+'</small>':'')+(x.requirements.length?'<small>'+esc(x.requirements.join(' · '))+'</small>':'')+'<small>'+x.sources.map(y=>L(y.url,y.type)).join(' · ')+'</small></div>'+(x.available&&x.areaId!==r.id?'<button type="button" data-challenge-area-open="'+esc(x.areaId)+'">Open area</button>':'')+'</div>';
 return details('Regional story guide — '+r.region,'<p>'+rows.length+' references · '+rows.filter(x=>x.kind==='review').length+' awaiting requirement review. Guide order and candidate requirements are advisory only; no additional completion or access credit is granted.</p>'+visitCard+(local.length?local.map(entry).join(''):'<p>No additional guide records for this area.</p>')+'<details><summary>Other regional milestones ('+other.length+')</summary>'+other.map(entry).join('')+'</details>','v5challenge-story-guide');
}
function panel(){
 const d=store(),run=d.run,r=route();let body=section('Playthrough challenge','Local advisory rules. The companion never blocks or controls PokeMMO.')+card('Playthrough settings',rulesPanel(run));
 if(!run)return body;
 body+=card('Active run',esc(run.name)+' · '+run.catches.length+' reviewed catches · '+run.exceptions.length+' explicit exceptions.<p>'+esc(run.rules.mode)+' · trainers '+esc(run.rules.trainers)+' · items '+esc(run.rules.items)+'</p>'+formC('area',option('area','Area',[['','Choose exact area'],...V5Routes.map(r=>[r.id,r.region+' · '+r.name])],d.area),'Open area challenge'));
 if(['team','both'].includes(run.rules.shinyMode))body+=partyPanel(run);
 if(!r)return body;
 const collect=collectionReader(),ctx=reviewed(run,r),q=collect(r),o=C.areaObjectives(ctx.run,r,ctx.checks,R,access()),g=C.areaGate(ctx.run,r,q,p().dex||{}),entries=o.rows.filter(x=>x.state!=='done'&&x.state!=='alternative-excluded'),species=q.pokemon.filter(x=>Number.isInteger(x.id)),opts=species.map(x=>[String(x.id),x.name]),methodOpts=[...new Set(species.flatMap(x=>x.rows.map(r=>r.method).filter(x=>typeof x==='string'&&x)))];
 const progress=C.progressSummary(run,o,g);
 body+=card('Challenge completion','<p><b>'+esc(progress.percent===null?'No selected requirements':progress.percent+'% completed')+'</b> · '+progress.done+'/'+progress.total+' actual requirements complete.</p><p>'+progress.deferred+' return later · '+progress.exceptions+' explicit exceptions · '+progress.review+' require review. This is selected-area progress, not overall game completion.</p>'+(ctx.exitBlock?'<p>'+esc(ctx.exitBlock)+'</p>':'')+(typeof V5StoryEvidence!=='undefined'?'<p>Trainer and item credit uses this run’s reviewed evidence, not prior character-wide checkmarks. Record actual outcomes in Reviewed story progression below.</p>':'')+'');
 body+=card('Area objectives — '+esc(r.name),'<p>'+o.selected.length+' selected · '+o.unresolved.length+' unresolved. Unknown classifications are never assumed optional. Mutually exclusive gifts need a choice. Access is based on confirmed regional settings.</p>'+entries.slice(0,100).map(x=>'<div class="vrow"><span>'+esc(x.name)+'<small>'+esc(x.classification+' · '+x.state+' · '+x.access)+'</small></span></div>').join('')+formC('classify',grid(option('key','Exact objective',[['','Choose objective'],...o.rows.filter(x=>['items','trainers'].includes(x.kind)).map(x=>[x.key,x.kind+' · '+x.name])],'')+option('status','Verified story requirement',['required','optional'],'required'))+evidence(),'Record classification')+'<button type="button" data-challenge-area-open="'+esc(r.id)+'">Open complete area reference</button> '+btn('go','Map atlas','Adventure|Map atlas'));
 body+=card('Encounter challenge gate','<p><b>'+esc(g.allowed?'Encounter rules satisfied':'Encounter progression pending')+'</b> · '+g.missing+' unresolved requirements. This is not a complete story/exit check.</p>'+g.rows.map(x=>'<div class="vrow"><span>'+esc(x.name)+'<small>'+esc(x.detail)+'</small></span><span>'+esc(x.state)+'</span></div>').join('')+
 (!q.imported?'<p>Import official species references first.</p>':formC('coverage',evidence(),'Confirm area encounter coverage'))+
 (opts.length?formC('availability',grid(option('speciesId','Species',[['','Choose species'],...opts],'')+option('status','Actual availability',['available','deferred','unobtainable','unknown'],'unknown'))+evidence(),'Record availability')+formC('catch',grid(option('speciesId','Actually caught species',[['','Choose species'],...opts],'')+option('method','Exact listed encounter method',[['','Choose method'],...methodOpts],'')+timestamp())+ck('shiny','Verified actual shiny catch')+ck('ot','Verified original-trainer credit')+ck('confirmed','I caught this exact species here during this run'),'Record actual catch'):'<p>No resolved species in this area reference.</p>')+
 (C.policy(run)==='flexible'&&g.rows.some(x=>!['done','exception'].includes(x.state))?formC('exception',option('key','Specific pending requirement',[['','Choose requirement'],...g.rows.filter(x=>!['done','exception'].includes(x.state)).map(x=>[x.key,x.name])],'')+field('reason','Explicit exception reason','','text','required maxlength="240"')+timestamp()+ck('confirmed','I explicitly waive this requirement for this area and run'),'Record exception'):'')+
 run.exceptions.filter(x=>x.routeId===r.id).map(x=>'<p>'+esc('Exception: '+x.key+' · '+x.reason+(C.policy(run)==='flexible'?'':' · Not permitted by current policy'))+'</p>').join(''));
 if(run.rules.catchMode!=='off'||['area','both'].includes(run.rules.shinyMode))body+=methodPanel(q)+catchEvidencePanel(run,r,q);
 body+=(window.v5AreaNonwildPanel?.(r)||'')+sourcedPanel(run,r,o)+storyReferencePanel(r,run)+returnPanel(run,r,q,o,g,collect);
 return body;
}
if(!moduleTabs.Adventure.includes('Playthrough'))moduleTabs.Adventure.push('Playthrough');renderers.Playthrough=panel;
window.v5ChallengeContext=()=>{const d=store(),r=route();return d.run&&r?{...reviewed(d.run,r),route:r,collection:collection(r),leagueNav:typeof V5StoryEvidence!=='undefined'?V5StoryEvidence.leagueNavigation(V().drafts.leagueAttemptsV5||[],d.run,r):null}:null};
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-area-open]');if(b&&!window.v5OpenAreaReference?.(b.dataset.challengeAreaOpen))alert('Area reference unavailable')});
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-return-open]');if(!b)return;const d=store(),id=b.dataset.challengeReturnOpen;if(!d.run||(d.run.deferrals||[]).every(x=>x.routeId!==id)||!V5Routes.some(r=>r.id===id))return;d.area=id;save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-challenge-revisit]');if(!b)return;try{const [area,key]=JSON.parse(b.dataset.challengeRevisit),d=store();if(!d.run||(d.run.deferrals||[]).filter(x=>x.routeId===area&&x.key===key).length!==1||!V5Routes.some(r=>r.id===area))throw Error('Return-later reference changed');d.run=C.revisitObjective(d.run,area,key);d.area=area;save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{const k=e.target.dataset.challenge;if(!k)return;e.preventDefault();try{
 const f=formData(e.target),d=store(),r=route(),run=d.run;
 if(k==='new'){if(run)throw Error('Run already exists');d.run=C.newRun({...f,id:uid()})}
 else if(k==='rules'){d.run=C.updateRules(run,f);window.v5CommunityRulesChanged?.()}
 else if(k==='area'){if(!V5Routes.some(r=>r.id===f.area))throw Error('Choose exact area');d.area=f.area}
 else if(k==='party'){if(!run)throw Error('Choose active run');const members=Array.from({length:6},(_,i)=>({speciesId:f['species'+i],variant:f['variant'+i],origin:f['origin'+i],stage:f['stage'+i]})).filter(m=>m.speciesId);d.run=C.reviewParty(run,{...f,members},names)}
 else if(!run||!r)throw Error('Choose active run and area');
 else if(k==='guide-visit'){d.run=C.recordStoryGuideVisit(run,r,f)}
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
