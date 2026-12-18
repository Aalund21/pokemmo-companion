(function(){
'use strict';
const A=V5RouteTools,rs=A.validate(V5Routes),prefs=()=>V().ui.routeLibraryV5??={region:'',q:'',id:rs[0].id},checks=()=>V().routeChecksV5??={};
// Source-only catalog derived data; checks and character-specific panels still read live drafts.
let staticTrainerRefs,staticNpcCoverage,staticStarterCoverage;
// Compute once per immutable bundled route snapshot, not per rerender.
let giftReviewCache=null;
function giftReviewRows(){return giftReviewCache??=A.unresolvedGiftReferences(rs)}
function rewardReviewPanel(r=null){
 const rows=r?giftReviewRows().filter(x=>x.areaId===r.id):giftReviewRows();
 if(!rows.length)return '';
 return details('Unverified reward leads ('+rows.length+')','<p>Review only: these references do not establish availability, eligibility or collection. Linked leads may still have conflicting evidence.</p>'+rows.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc([x.region,x.area,x.floor,x.location,x.linked?'Linked · conflict unresolved':'Association unresolved'].filter(Boolean).join(' · '))+'</small><p>'+esc(x.reason)+'</p>'+(x.note?'<small>'+esc(x.note)+'</small>':'')+(x.source?L(x.source,'Source lead'):'')+'</div>'+(!r?'<button type="button" data-reward-review-area="'+esc(x.areaId)+'">Open area</button>':'')+'</div>').join(''),r?'v5-reward-review-'+r.id:'v5-reward-review');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-reward-review-area]');if(!b||sub!=='Route library'||!giftReviewRows().some(x=>x.areaId===b.dataset.rewardReviewArea))return;
 openArea(b.dataset.rewardReviewArea,{focusMode:'collect'});
});

function key(r,k,x){return JSON.stringify([r.id,k,x.id])}

document.addEventListener('click',e=>{const b=e.target.closest('[data-library-rematch-timer]');if(!b)return;const a=activities().find(x=>x.id===b.dataset.libraryRematchTimer);if(!a)return;V().ui.rematchReadyV5={region:a.region,type:V5Rematch.kind(a.id),state:'all',query:a.name,page:0};save();go('Dashboard','Routes')});

function rematchRegistration(r,t){
 if(V5Rematch.leagueOpponent(t.id))return '<p>League opponent — use the Elite Four planner, not individual trainer cooldowns.</p>';
 if(t.stageUnresolved||t.identityUnknown)return '<p>Mixed or unresolved source battle identity — verify before registering.</p>';if(t.rematchListed!==true)return '';
 if(t.gymActivityId){const rows=activities().filter(x=>x.region===r.region&&V5Rematch.kind(x.id)==='gym'&&(t.gymActivityId==='gym:Unova:0'?/^gym:Unova:striaton-(cilan|chili|cress)$/.test(x.id):x.id===t.gymActivityId));return rows.length?'<p>Gym rematches use the existing individual gym timers.</p>'+rows.map(x=>'<button type="button" data-library-rematch-timer="'+esc(x.id)+'">Open '+esc(x.name)+' timer</button>').join(''):'<p>Gym rematch timer unavailable; review regional activities.</p>';}
 const q=V5Rematch.registration(r,t,activities()),ref=esc(key(r,'trainers',t));
 return '<p>'+esc(q.status)+(q.matches.length?' · '+esc(q.matches.map(id=>activities().find(a=>a.id===id)?.name||id).join(', ')):'')+'</p>'+(q.activity?'<button type="button" data-library-register-rematch="'+ref+'">Confirm rematchable and add to timers</button>':'<small>Review the existing record in Timers before adding another.</small>')+(q.matches.length===1&&q.status==='Registered'?'<button type="button" data-library-rematch-timer="'+esc(q.matches[0])+'">Open individual rematch timer</button>':'');
}
function counterTeamData(r,battle,starter,s,m){
 const records=v5Data('owned')?.records||[],u=prefs(),cap=V().drafts.partyReadinessV5?.caps?.[r.region]??null,projects=V().drafts.savedBreedingPlansV5||[];
 const options={cap,consumedIds:[...V5Optimizer.consumedParents(projects).owned],reservedIds:[...V5Optimizer.reservationIndex(projects).owned],partyOnly:u.counterPartyOnly===true},initial=V5TeamTools.ownedTrainerCounters(battle,starter,records,s,m,V5Planner,options),ids=new Set(initial.rows.flatMap(o=>o.candidates.map(c=>c.id))),shortlist=records.filter(p=>ids.has(p.object_id));
 const q=V5TeamTools.ownedTrainerCounters(battle,starter,shortlist,s,m,V5Planner,{...options,candidateLimit:Math.min(480,Math.max(1,ids.size))});
 return V5TeamTools.suggestCounterTeam(q,{size:Number(u.counterTeamSize)||6,partyOnly:u.counterPartyOnly===true});
}
function counterTeamPanel(r,battle,starter,s,m){
 const u=prefs();if(!v5Data('owned')?.records?.length)return '';const q=counterTeamData(r,battle,starter,s,m);
 return details('Suggested team for this opposing roster','<p>'+esc(q.notice)+'</p><p>Shortlist combines the top 20 individuals per resolved opponent, then rechecks each shortlisted individual against every opponent.</p><p>Level cap: '+esc(q.cap??'Not confirmed')+'</p><form data-library-counterteam="1">'+select('size','Maximum recommended team size',['1','2','3','4','5','6'],String(u.counterTeamSize||6))+'<label class="check"><input type="checkbox" name="partyOnly" '+(q.partyOnly?'checked':'')+'>Use only current imported party</label><button type="submit">Compare team options</button></form><p>'+q.members.length+' suggested members · '+q.superEffective+'/'+q.rows.length+' opposing slots with a known super-effective move · '+q.neutralOrBetter+' neutral or better · '+q.unresolved+' unresolved.</p>'+q.members.map(x=>'<div class="vrow"><div><b>'+esc(x.name+' · Lv '+x.level)+'</b><small>'+esc((x.inParty?'Current party':'Retrieve from storage')+' · '+x.types.join('/'))+'</small></div></div>').join('')+q.rows.map(x=>'<div class="vrow"><div>'+(typeof V5ArtUI==='undefined'?'':V5ArtUI.namedSpecies(x.name))+'<b>'+esc((x.name||'Unknown opponent')+' · Lv '+(x.level??'?'))+'</b><small>'+esc(x.status)+'</small>'+x.options.slice(0,3).map(y=>'<small>'+esc(y.name+' · '+y.move.name+' '+y.move.type+'× · incoming species-type '+y.incoming+'×')+'</small>').join('')+'</div></div>').join('')+(q.members.length?'<button type="button" data-library-counterpreview="1">Preview suggested team in Workshop</button>':''),'v5library-counterteam')
}
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryCounterteam)return;e.preventDefault();const f=formData(e.target),n=Number(f.size);if(!Number.isInteger(n)||n<1||n>6)return;Object.assign(prefs(),{counterTeamSize:n,counterPartyOnly:f.partyOnly===true});rerender()});
document.addEventListener('click',e=>{if(!e.target.closest('[data-library-counterpreview]'))return;try{const u=prefs(),r=rs.find(x=>x.id===u.id),t=r?.trainers.find(x=>x.id===u.prepTrainer);if(!t)throw Error('Choose a trainer');const battle=A.selectBattleStage(t,u.prepStage||'initial'),starter=selectedStarter(r.region,battle),q=counterTeamData(r,battle,starter,v5Data('species')||[],v5Data('moves')||[]),records=v5Data('owned')?.records||[];if(!q.members.length)throw Error('No suggested team');if(!confirm('Replace your planned Workshop team only? No game data is changed.'))return;V().drafts.coverageV5={slots:Array.from({length:6},(_,i)=>{const x=q.members[i],p=x&&records.find(y=>y.object_id===x.id);return p?{speciesId:p.species_id,moveIds:[...new Set((p.moves||[]).map(m=>m.move_id).filter(Number.isInteger))].slice(0,4)}:null}),edit:0};go('Workshop','Team coverage')}catch(err){alert(err.message)}});
function ownedCounterPanel(r,battle,starter,s,m){
 const records=v5Data('owned')?.records||[],u=prefs(),cap=V().drafts.partyReadinessV5?.caps?.[r.region]??null;if(!records.length)return '<p>Import Possessed Pokémon to compare your actual roster.</p>';
 const projects=V().drafts.savedBreedingPlansV5||[],q=V5TeamTools.ownedTrainerCounters(battle,starter,records,s,m,V5Planner,{cap,consumedIds:[...V5Optimizer.consumedParents(projects).owned],reservedIds:[...V5Optimizer.reservationIndex(projects).owned],scenario:u.counterScenario===true});
 const damage=x=>x?x.min+'–'+x.max+' HP ('+x.minPercent.toFixed(0)+'–'+x.maxPercent.toFixed(0)+'%)':'Unknown';
 return details('Counters from your imported Pokémon','<p>'+esc(q.notice)+'</p><p>Regional obedience cap: '+esc(cap??'Not confirmed')+' · '+q.considered+' individuals considered · '+q.excluded.cap+' above cap · '+q.excluded.reserved+' reserved · '+q.excluded.consumed+' consumed.</p><p>Snapshot: '+esc(v5Loaded.owned?.importedAt?timeText(v5Loaded.owned.importedAt):'Import time unknown')+'</p><form data-library-counter="1"><label class="check"><input type="checkbox" name="scenario" '+(q.scenario?'checked':'')+'>Show illustrative damage and speed scenario (hypothetical opponent stats)</label><button type="submit">Apply comparison</button></form>'+q.rows.map(o=>'<details><summary>'+esc((o.name||'Unknown opponent')+' · Lv '+(o.level??'?'))+'</summary><p>'+esc(o.status)+' · '+o.considered+' eligible individuals; first 8 displayed.</p>'+o.candidates.slice(0,8).map(x=>'<details><summary>'+esc(x.name+' · Lv '+x.level+' · '+(x.inParty?'Party':'Storage')+' · '+(x.best?x.best.name+' '+x.best.type+'×':'No known damaging move'))+'</summary><p>Worst incoming species-type multiplier: '+x.incoming+'×</p><p>Estimated current stats (HP / Atk / Def / SpA / SpD / Spe): '+esc(x.stats?.join('/')||'Unknown')+'</p>'+(x.projected?'<p>Same IVs and EVs at cap: '+esc(x.projected.join('/'))+'</p>':'')+(q.scenario&&x.speedComparison!==null?'<p>Scenario speed difference: '+(x.speedComparison>0?'+':'')+x.speedComparison+'</p>':'')+x.hits.map(h=>'<p>'+esc(h.name)+' · '+h.type+'× · listed power '+h.power+' · accuracy '+esc(h.accuracy??'?')+(q.scenario?' · current '+esc(damage(h.current))+' · at cap '+esc(damage(h.atCap)):'')+'</p>').join('')+'</details>').join('')+'</details>').join(''),'v5library-owned-counter');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryCounter)return;e.preventDefault();prefs().counterScenario=formData(e.target).scenario===true;rerender()});
const {leaguePanel}=V5LeagueRunUI({A,rs,regionalStarters:()=>regionalStarters(),regionalStarterForm:region=>regionalStarterForm(region),on:(...args)=>document.addEventListener(...args)});
const regionalStarters=()=>V().drafts.regionalStartersV5??={};
const selectedStarter=(region,battle)=>A.battleStarter(regionalStarters(),region,battle);
function regionalStarterForm(region){return '<form data-regional-starter="1"><input type="hidden" name="region" value="'+esc(region)+'">'+select('starter',region+' original story starter',[['','Not recorded'],...(A.regionStarters[region]||[])],A.regionalStarter(regionalStarters(),region))+'<button type="submit">Save regional starter</button><small>Original story choice, not your current party. Stored separately for each character and region.</small></form>'}
document.addEventListener('submit',e=>{if(!e.target.dataset.regionalStarter)return;e.preventDefault();try{const f=formData(e.target);const prior=A.regionalStarter(regionalStarters(),f.region);if(prior!==f.starter&&prior&&!confirm('Change the original regional starter? Reviewed evidence and starter-specific league plans remain separate.'))return;V().drafts.regionalStartersV5=A.setRegionalStarter(regionalStarters(),f.region,f.starter);save();rerender()}catch(err){alert(err.message)}});
function starterVariantPanel(){const rows=staticStarterCoverage??=A.starterVariantAudit(rs);return details('Starter-dependent battle coverage','<p>'+rows.length+' source-listed variant stages across all regions. No missing teams are inferred from starter type alone.</p>'+regions.map(region=>'<p>'+esc(region+' · '+rows.filter(x=>x.region===region).length+' listed encounters · '+(A.regionalStarter(regionalStarters(),region)||'Starter not recorded'))+'</p>').join('')+rows.filter(x=>x.issues.length||x.stageUnresolved).map(x=>'<p>'+esc(x.region+' · '+x.area+' · '+x.trainer+' · '+[...x.issues,...(x.stageUnresolved?['Battle stage unresolved']:[])].join('; '))+'</p>').join(''),'v5-starter-coverage')}
function quickRosterText(r,t){const q=A.initialRosterCoverage(t),variants=t.teamVariants||[],starter=selectedStarter(r.region,t),matches=q.contexts.filter(c=>c.starter===(variants.length?starter:null));if(variants.length&&!starter)return 'Original starter not recorded — choose below to reveal this team.';if(matches.length!==1||matches[0].invalid)return 'Roster identity or reference unresolved — review needed.';if(matches[0].stageUnresolved)return 'Initial battle stage not confirmed — review needed.';return matches[0].team.map(p=>(p.species||'Unknown Pokémon')+' Lv '+(p.level??'?')).join(' · ')||'Roster not recorded'}

const storyRecords=()=>V().drafts.storyOpponentReviewsV5??=[];
function storyPanel(r,t,battle,starter,s,m){
 if(battle.battleStageId!=='initial')return '<p>Detailed storyline evidence is not available for rematch stages.</p>';
 const O=V5StoryOpponents,version=V().drafts.patchReviewV5?.currentVersion;
 if(!version)return '<p>Set the exact current game version in Settings → Game update review to review storyline opponent slots.</p>';
 let w;try{w=O.scope(r,t,battle,starter,version)}catch(err){return '<p>'+esc(err.message)+'</p>'}
 if(!w.source.length)return '<p>No listed roster slots yet; roster expansion requires a separate reviewed capture.</p>';
 const owned=v5Data('owned')?.records||[],projects=V().drafts.savedBreedingPlansV5||[],options={cap:V().drafts.partyReadinessV5?.caps?.[r.region]??null,consumedIds:[...V5Optimizer.consumedParents(projects).owned],reservedIds:[...V5Optimizer.reservationIndex(projects).owned],candidateLimit:8};
 let q;try{q=O.planner(w,battle,storyRecords(),s,m,owned,V5Planner,V5TeamTools,options)}catch(err){return '<p>'+esc(err.message)+'</p>'}
 const report=V5BattleReference.summarize(V().drafts.battleOptionalReferencesV5||[],s,m,V5TeamTools),fmt=x=>x?.map(v=>v??'?').join('/')||'Unknown';
 const species=s.map(x=>[String(x.id),x.name+' (#'+x.id+')']),moveOptions=[['','Unknown / not recorded'],...m.map(x=>[String(x.id),x.name+' (#'+x.id+')'])];
 const num=(k,label,v='')=>field(k,label,v,'number','min="1" max="100" step="1" required');
 const text=(k,label,v='',max=120)=>field(k,label,v,'text','maxlength="'+max+'"');
 return details('Reviewed storyline opponent roster','<p>'+esc(q.notice)+'</p><p>'+esc(version+' · '+q.rows.filter(x=>x.reviewed).length+'/'+q.rows.length+' slots reviewed · '+q.stale+' older or changed-source records retained')+'</p>'+q.issues.map(x=>'<p role="alert">'+esc('Slot '+(x.slot+1)+': '+x.reason)+'</p>').join('')+q.rows.map((x,i)=>{
 const a=x.reviewed,o=q.counters.rows[i],label='Slot '+(i+1)+' · '+(x.effective.species||'Unknown species')+' Lv '+(x.effective.level??'?');
 return '<details><summary>'+esc(label+' · '+x.status)+'</summary>'+(typeof V5ArtUI==='undefined'?'':a?V5ArtUI.singleFormReference(a.speciesId):V5ArtUI.namedSpecies(x.effective.species))+'<p>'+esc('Source listing: '+(x.source.species||'unknown')+' Lv '+(x.source.level??'?')+(x.sourceConflict?' · differs from reviewed capture':''))+'</p>'+(a?'<p>'+esc('Recorded stats HP/Atk/Def/SpA/SpD/Spe: '+fmt(a.stats)+' · IV '+fmt(a.iv)+' · EV '+fmt(a.ev)+' · nature '+(a.nature||'Unknown'))+'</p><p>'+esc('Ability '+(a.ability||'Unknown')+' · item '+(a.item||'Unknown')+' · observed moves '+(a.moveIds.map(id=>m.find(z=>z.id===id)?.name||'#'+id).join(', ')||'Unknown'))+'</p><p>'+esc('Evidence: '+a.evidence+' · '+(a.statSource||'Numerical stats not independently documented'))+'</p><button type="button" data-story-remove="'+storyRecords().indexOf(a)+'">Remove reviewed slot</button>':'')+
 '<h4>Available Pokémon and matchup references</h4>'+(o?.candidates?.length?o.candidates.slice(0,4).map(c=>{
 const mon=owned.find(y=>y.object_id===c.id),hit=c.best,mv=m.find(y=>y.id===hit?.id),groups=hit&&mon?O.references(o,{speciesId:mon.species_id,level:c.level,attackStat:c.stats?.[mv?.skill_damage_type==='Physical'?1:3]},hit,report,version,V5BattleReference):[];
 return '<p>'+(typeof V5ArtUI==='undefined'||!mon?'':V5ArtUI.ownedSprite(mon))+esc(c.name+' Lv '+c.level+' · '+(hit?hit.name+' '+hit.type+'×':'No confirmed damaging move'))+'</p>'+groups.slice(0,6).map(g=>'<small>'+esc(g.activity+' reference · '+g.count+' sample(s) · '+g.min+'–'+g.max+'% observed loss · '+(g.buildMatch?'build/stat matches':'build not established')+' · '+g.notice)+'</small>').join('');
 }).join(''):'<p>No eligible imported counter yet.</p>')+
 (species.length?'<form data-story-opponent="'+i+'"><input type="hidden" name="scopeKey" value="'+esc(O.key(w))+'">'+select('speciesId','Observed species',species,a?String(a.speciesId):'')+num('level','Observed level',a?.level??'')+text('stats','Independently known numerical stats (six comma-separated; ? unknown)',a?fmt(a.stats)==='Unknown'?'':fmt(a.stats).replaceAll('/',','):'',80)+text('iv','Known IVs (six, ? unknown)',a?.iv?fmt(a.iv).replaceAll('/',','):'',60)+text('ev','Known EVs (six, ? unknown)',a?.ev?fmt(a.ev).replaceAll('/',','):'',60)+text('nature','Known nature',a?.nature??'',60)+text('statSource','Independent stat source (required for numeric data / nature)',a?.statSource??'',200)+text('ability','Observed ability',a?.ability??'')+text('item','Observed held item (none only if confirmed)',a?.item??'')+Array.from({length:4},(_,j)=>select('move'+j,'Observed move '+(j+1),moveOptions,a?.moveIds[j]!=null?String(a.moveIds[j]):'')).join('')+text('evidence','Private evidence reference',a?.evidence??'',200)+text('note','Review note',a?.note??'',500)+'<label class="check"><input type="checkbox" name="confirmed" required>I verified this exact initial storyline encounter, variant, slot and observed facts. Hidden stats are not guessed.</label><button type="submit">'+(a?'Replace reviewed slot':'Save reviewed slot')+'</button></form>':'<p>Import official species and moves first.</p>')+'</details>';
 }).join('')+'<button type="button" data-story-export="1">Export private reviewed storyline opponents</button>','v5story-opponents');
}
function currentStory(){
 const u=prefs(),r=rs.find(x=>x.id===u.id),t=r?.trainers.find(x=>x.id===u.prepTrainer);
 if(!r||!t)throw Error('Choose trainer first');
 const battle=A.selectBattleStage(t,u.prepStage||'initial'),starter=selectedStarter(r.region,battle);
 return V5StoryOpponents.scope(r,t,battle,starter,V().drafts.patchReviewV5?.currentVersion);
}
document.addEventListener('submit',e=>{if(e.target.dataset.storyOpponent===undefined)return;e.preventDefault();try{
 const w=currentStory(),O=V5StoryOpponents,v=formData(e.target);if(v.scopeKey!==O.key(w))throw Error('Story encounter changed; review again');
 const vector=k=>{const raw=String(v[k]||'').trim();if(!raw)return null;const parts=raw.split(',').map(x=>x.trim());if(parts.length!==6||parts.some(x=>x!=='?'&&!/^\d+$/.test(x)))throw Error('Use six whole numbers or ? for unknown');return parts.map(x=>x==='?'?null:Number(x))};
 const row=O.capture(w,{slot:Number(e.target.dataset.storyOpponent),speciesId:Number(v.speciesId),level:Number(v.level),stats:vector('stats'),iv:vector('iv'),ev:vector('ev'),nature:v.nature,statSource:v.statSource,ability:v.ability,item:v.item,moveIds:Array.from({length:4},(_,i)=>v['move'+i]).filter(x=>x!==''&&x!=null).map(Number),evidence:v.evidence,note:v.note,confirmed:v.confirmed===true},v5Data('species')||[],v5Data('moves')||[]);
 const list=storyRecords(),next=list.filter(x=>x.scopeKey!==row.scopeKey||x.slot!==row.slot);if(next.length>=500)throw Error('500-review limit');if(next.length!==list.length&&!confirm('Replace only this reviewed slot? Original source listing remains unchanged.'))return;
 V().drafts.storyOpponentReviewsV5=[...next,row];save();rerender();
 }catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-story-remove],[data-story-export]');if(!b)return;try{
 if(b.dataset.storyExport!==undefined){if(confirm('Export private reviewed story roster records locally?'))downloadText('pokemmo-story-opponents.json',JSON.stringify({schema:1,records:storyRecords()}),'application/json');return}
 const w=currentStory(),i=Number(b.dataset.storyRemove),row=storyRecords()[i];if(row?.scopeKey===V5StoryOpponents.key(w)&&confirm('Remove this private review only?')){storyRecords().splice(i,1);save();rerender()}
 }catch(err){alert(err.message)}});
function recordedRosterPanel(r,t){
 const d=V().drafts.rosterRecordingV5||[],rows=typeof V5Recognition==='undefined'?[]:V5Recognition.rosterObservationReview(r,t,d),version=V().drafts.patchReviewV5?.currentVersion,u=prefs(),initial=u.prepStage!=='initial'&&u.prepStage!==undefined?false:true;
 let w=null;try{if(version&&initial)w=V5StoryOpponents.scope(r,t,A.selectBattleStage(t,'initial'),selectedStarter(r.region,t),version)}catch{}
 const form=x=>{if(!w||w.stageUnresolved||x.stage!=='initial'||(x.starter||null)!==w.starter||!Number.isInteger(x.level)||!Number.isInteger(x.slot)||!['Candidate to resolve missing slot','Supports listed slot'].includes(x.reviewStatus))return '';
 if(storyRecords().some(z=>z.scopeKey===V5StoryOpponents.key(w)&&z.slot===x.slot-1))return '<small>A reviewed slot already exists; inspect the storyline roster.</small>';
 const index=d.findIndex(z=>JSON.stringify(z)===JSON.stringify(deduceRosterRecord(x)));if(index<0)return '';
 return '<form data-record-roster-promote="1"><input type="hidden" name="index" value="'+index+'">'+field('recordingVersion','Exact version actually recorded','','text','required maxlength="160"')+'<small>Current reference version: '+esc(w.gameVersion)+'</small><label class="check"><input type="checkbox" name="confirmed" required> I confirm the recording version, initial battle, roster position and starter context.</label><button type="submit">Use this observation in storyline preparation</button></form>'};
 return details('Reviewed recording roster evidence ('+rows.length+')','<p>Observed Pokémon and levels are separate from source-listed teams. A compatible observation can be promoted to your patch-specific storyline planner only after an explicit version and slot review. Conflicts remain excluded.</p>'+(!version?'<p>Set the current game version in Settings → Game update review before promoting evidence.</p>':'')+rows.map(x=>'<div class="vrow"><div><b>'+esc(x.species+' · Lv '+(x.level??'?'))+'</b><small>'+esc(x.stage+' · '+(x.starter||'starter unspecified')+' · '+(x.slot===null?'Slot unknown':'Slot '+x.slot)+' · '+x.reviewStatus)+'</small><small>'+esc('Recording '+x.sessionId.slice(0,8)+' · '+x.seconds.toFixed(2)+'s · '+x.evidence)+'</small>'+form(x)+'</div></div>').join('')+'<button type="button" data-record-roster-open="'+esc(JSON.stringify([r.id,t.id]))+'">Review recording for this trainer</button>','v5-record-roster-'+r.id+t.id);
}
document.addEventListener('submit',e=>{if(!e.target.dataset.recordRosterPromote)return;e.preventDefault();try{const f=formData(e.target),u=prefs(),r=rs.find(x=>x.id===u.id),t=r?.trainers.find(x=>x.id===u.prepTrainer);if(!t||u.prepStage&&u.prepStage!=='initial')throw Error('Select an initial storyline battle');const d=V().drafts.rosterRecordingV5||[],w=V5StoryOpponents.scope(r,t,A.selectBattleStage(t,'initial'),selectedStarter(r.region,t),V().drafts.patchReviewV5?.currentVersion),record=V5StoryOpponents.promoteRecording(w,r,t,d[Number(f.index)],d,storyRecords(),v5Data('species')||[],v5Data('moves')||[],V5Recognition,{recordingVersion:f.recordingVersion,confirmed:f.confirmed===true});if(storyRecords().length>=500)throw Error('Review storage limit reached; remove or export existing records');storyRecords().push(record);save();rerender()}catch(err){alert(err.message)}});
function deduceRosterRecord(x){const {reviewStatus,...record}=x;return record}
function recordingRosterQueue(){
 const rows=(V().drafts.rosterRecordingV5||[]),reviewed=typeof V5Recognition==='undefined'?[]:V5Recognition.rosterQueueReview(rs,rows),candidates=reviewed.filter(x=>x.reviewStatus==='Candidate to resolve missing slot'),conflicts=reviewed.filter(x=>x.reviewStatus.includes('Conflicting')||x.reviewStatus.includes('Conflicts'));
 return details('Recording roster evidence queue','<p>'+reviewed.length+' reviewed observations · '+candidates.length+' candidate missing-slot observations · '+conflicts.length+' conflicts · '+(rows.length-reviewed.length)+' records no longer linked to current trainer data.</p>'+reviewed.slice(-50).reverse().map(x=>'<div class="vrow"><div><b>'+esc(x.species+' · '+(rs.find(r=>r.id===x.routeId)?.name||x.routeId))+'</b><small>'+esc(x.reviewStatus)+'</small></div><button type="button" data-library-stageopen="'+esc(JSON.stringify([JSON.stringify([x.routeId,'trainers',x.trainerId]),'initial']))+'">Review trainer</button><button type="button" data-record-roster-remove="'+esc(JSON.stringify(deduceRosterRecord(x)))+'">Remove</button></div>').join('')+'<button type="button" data-record-roster-export="1">Export private review queue</button>','v5-record-roster-queue');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-record-roster-open],[data-record-roster-remove],[data-record-roster-export]');if(!b)return;if(b.dataset.recordRosterOpen){const [area,trainer]=JSON.parse(b.dataset.recordRosterOpen);V().ui.importedSpriteScanV5={area,trainer,kind:'trainer-pokemon',query:''};go('Adventure','Video review');return}const d=V().drafts.rosterRecordingV5||[];if(b.dataset.recordRosterExport){downloadText('pokemmo-reviewed-roster-observations.json',JSON.stringify(d,null,2),'application/json');return}if(confirm('Remove this reviewed observation?')){V().drafts.rosterRecordingV5=d.filter(x=>JSON.stringify(x)!==b.dataset.recordRosterRemove);save();rerender()}});

function observedGroupRewardMarkup(b){
 const amount=Number.isInteger(b.reward)&&b.reward>=0?money(b.reward)+' · Recorded/source-listed reward':'Reward amount not recorded';
 const evidence=typeof b.rewardEvidence==='string'&&b.rewardEvidence.trim()?b.rewardEvidence.trim():'Reward evidence not recorded';
 return '<p><b>'+esc(amount)+'</b><br><small>'+esc(evidence+' · Not assigned to an individual NPC or a guaranteed current payout.')+'</small></p>';
}
function observedGroupPrep(r,trainer=null){
 const groups=A.observedRosterGroups(r).filter(g=>!trainer||g.sourceIds.includes(trainer.id));if(!groups.length)return '';
 const s=v5Data('species')||[],m=v5Data('moves')||[],slots=V().drafts.coverageV5?.slots||[],show=v=>v===null?'Unknown':v+'×';
 return details('Preserved gameplay battle groups','<p>These are actual previously recorded teams, ordered by encounter in the recording, not assigned to individual NPCs. They do not change trainer completion, establish mandatory walking order, or guarantee the current game version.</p>'+groups.map(g=>'<h4>'+esc(g.floor+' · '+g.label)+'</h4><p>'+esc(g.groupCoverage+' · '+g.rows.length+' observed battles · '+g.observedSlots+' observed Pokémon slots')+'</p>'+g.rows.filter(b=>!trainer||b.candidates.includes(trainer.id)).map(b=>{
 const q=b.valid?V5TeamTools.trainerPreparation({team:b.team,teamVariants:[]},'',slots,s,m):null;
 return '<details><summary>'+esc('Observed battle '+b.order+' · '+b.team.map(p=>(p.species||'?')+' Lv '+(p.level??'?')).join(' / '))+'</summary><p>'+esc(b.clip+' · '+b.start+'–'+b.end+'s · '+b.candidates.length+' compatible source NPCs')+'</p>'+observedGroupRewardMarkup(b)+rosterCards(b.team)+(q?'<p>'+q.known+' resolved matchup slots · '+q.unknown+' unresolved · '+q.teamSize+' planned Pokémon</p>'+q.rows.map(x=>'<div class="vrow"><div><b>'+esc((x.name||'Unknown opponent')+' Lv '+(x.level??'?'))+'</b>'+x.members.map(y=>'<small>'+esc(y.name+' · best selected move '+show(y.bestHit)+' · opposing species-type multiplier '+show(y.incoming))+'</small>').join('')+'</div></div>').join(''):'<p>Incomplete recorded team; no matchup calculation.</p>')+'</details>';
 }).join('')).join('')+btn('go','Edit planned team','Workshop|Team coverage'),'v5-observed-group-'+r.id+(trainer?.id||''));
}

function rosterSectionMarkup(row,r,t,stageId){
 return '<h4>'+esc(row.label)+'</h4>'+(row.kind==='condition'?'<small>'+esc(Number.isInteger(row.listedReward)&&row.listedReward>=0?money(row.listedReward)+' listed for this condition':'Reward unknown for this condition')+'</small>':'')+(row.source?'<p>'+L(row.source,'Roster source')+'</p>':'')+(row.issue?'<p role="status">'+esc(row.issue)+'</p>':rosterCards(row.team,{routeId:r?.id,trainerId:t?.id,stageId,section:row}));
}
function dec03ItemPanel(r,i){
 if(typeof V5Dec03Review==='undefined')return '';
 const q=V5Dec03Review.itemObservation(r,i);if(!q)return '';
 return details('Previously recorded pickup','<p>'+esc(q.date+' · '+q.name+' ×'+q.quantity)+'</p><p>'+esc(q.landmark)+'</p><small>Recorded landmark, not an exact tile. Availability and quantity are not guaranteed for your character; this reference never marks collection.</small>','v5-dec03-item-'+r.id+i.id);
}
function dec03TrainerPanel(r,t){
 if(typeof V5Dec03Review==='undefined')return '';
 const q=V5Dec03Review.trainerObservation(r,t);if(!q)return '';
 return details('Previously recorded roster · stage unknown','<p>'+esc(q.date+' · '+q.team.map(x=>x.species+' Lv '+x.level).join(' · '))+'</p><p>Battle stage, progression and game version were not established. This observation does not replace the source roster, predict a rematch, or mark victory for your character.</p><small>'+esc(q.landmark)+'</small>','v5-dec03-trainer-'+r.id+t.id);
}
function historicalRosterDetails(r,t,battle){
 if(typeof V5HistoricalRoster==='undefined')return '';
 const q=V5HistoricalRoster.evidence(r,t,battle.battleStageId);
 if(!q)return '';
 return details('Historical roster lead (unverified)','<p>Older PokeMMO source. Pokémon composition only, not battle order or current patch confirmation. Not used for counters, completion or damage predictions.</p>'+(q.stageUnassigned?'<p>Battle stage unresolved; historical lead is not assigned to a first battle or rematch.</p>':'')+(q.limited?'<p>Original source snapshot incomplete.</p>':'')+(q.verification?'<p>'+esc(q.verification)+'</p>':'')+(q.conflict?'<p role="status">Historical sources conflict; composition withheld pending review.</p>':'<p>'+esc(q.composition.join(' · '))+'</p>')+q.sources.map(s=>L(s,'Historical source')).join(''),'v5-historical-roster-'+r.id+t.id);
}
function selectedVariantDetails(r,t,battle){
 const starter=selectedStarter(r.region,battle),rows=A.trainerRosterSections(t,battle.battleStageId),variants=rows.filter(x=>x.starter!==null);
 const selected=variants.length&&starter?rows.filter(x=>x.starter===starter||x.starter===null):rows;
 const title=variants.length?(starter?'Your starter-specific opponent team':'Starter-specific source rosters'):'Source-listed opposing roster';
 const notice='<p>Source-listed moves, abilities and held items are reference information, not a live confirmation. Unknown values remain unknown. Boss phases and partner opponents are shown separately, not combined into a singles team.</p>';
 return details(title,notice+(variants.length&&!starter?'<p>Record the original starter to select the relevant branch.</p>':'')+(variants.length&&t.variantSource?L(t.variantSource,'Variant roster source'):'')+(selected.length?selected.map(row=>rosterSectionMarkup(row,r,t,battle.battleStageId)).join(''):'<p>Selected starter roster unresolved.</p>'),'v5-variant-selected-'+r.id+t.id);
}

// Explicit same-encounter evidence pair: do not merge rosters, progress keys or rematch stages.
function brycenEvidencePair(r,t){
 if(r?.id!=='unova:icirrus-city'||!Array.isArray(r.trainers))return null;
 const ids=['npc:unova:icirrus-city:leader-brycen','npc:unova:icirrus-city:gym-leader-brycen'];
 if(!ids.includes(t?.id))return null;
 const found=ids.map(id=>r.trainers.filter(x=>x.id===id));
 if(found.some(x=>x.length!==1))return null;
 const [observed,reference]=found.map(x=>x[0]);
 if(!observed.note?.includes('U-video-5')||reference.source!=='https://pokemmo.shoutwiki.com/w/index.php?title=Brycen&oldid=66543')return null;
 const signature=team=>Array.isArray(team)&&team.length&&team.every(p=>typeof p.species==='string'&&Number.isInteger(p.level))?team.map(p=>JSON.stringify([p.species,p.level])):null;
 const a=signature(observed.team),b=signature(reference.team);
 if(!a||!b)return null;
 return {otherId:t.id===observed.id?reference.id:observed.id,observed:t.id===observed.id,compositionMatches:JSON.stringify([...a].sort())===JSON.stringify([...b].sort()),orderMatches:JSON.stringify(a)===JSON.stringify(b),source:reference.source,rematchCount:reference.rematchStages?.length||0};
}
function brycenEvidencePanel(r,t){
 const q=brycenEvidencePair(r,t);if(!q)return '';
 const comparison=q.compositionMatches?(q.orderMatches?'Recorded species and levels agree in listed order.':'Recorded species and levels agree as a group; listed order differs.'):'Recorded species or levels differ; review both sources.';
 return '<div class="vrow"><div><b>Two references for Brycen’s storyline battle</b><small>'+esc(comparison+' Gameplay has partial moves only. Community moves, abilities and held items are not gameplay-confirmed; later rotations remain separate. Do not count these references as two story wins.')+'</small>'+L(q.source,'Community roster source')+'</div><button type="button" data-library-lookup-open="'+esc(JSON.stringify([r.id,q.otherId]))+'">'+esc(q.observed?'Open community roster and '+q.rematchCount+' listed rematches':'Open observed story roster')+'</button></div>';
}
function trainerStoryLinks(r,t){
 const rows=A.trainerStoryAppearances(rs,r.id,t.id);
 if(rows.length<2)return '';
 return details('Other story appearances ('+(rows.length-1)+')','<p>Separate source-listed battles for the same story character (not an exhaustive chronology). This list does not mark any battle complete or confirm current access or a map pin.</p>'+rows.map(x=>'<div class="vrow"><div><b>'+esc(x.area+' · '+x.name+(x.current?' (this battle)':''))+'</b><small>'+esc(x.checkpoint)+(x.formats.length?' · '+esc(x.formats.join(' / ')):'')+'</small>'+L(x.source,'Source')+'</div>'+(x.current?'':'<button type="button" data-library-lookup-open="'+esc(JSON.stringify([x.routeId,x.trainerId]))+'">Open '+esc(x.area)+' battle</button>')+'</div>').join(''),'v5-trainer-story-'+r.id+t.id);
}
// Source payout caveats belong to their own battle stage, never a different rotation.
function trainerStageRewardLabel(t,s){
 const initial=s.id==='initial';
 if(initial&&t.postStoryOnly)return 'No initial story battle';
 if(initial&&A.conditionalStoryRosters(t).length)return 'See condition-specific listed rewards';
 const amount=Number.isInteger(s.listedReward)&&s.listedReward>=0?money(s.listedReward)+' listed':'Reward unknown';
 const scope=initial&&t.stageUnresolved?' · Battle stage unassigned':'';
 const caveat=initial&&typeof t.rewardStatus==='string'&&t.rewardStatus.trim()?' · '+t.rewardStatus.trim():'';
 return amount+scope+caveat;
}
function stageMetadata(stage){
 const notes=[stage.format?'Format: '+stage.format:'',stage.scaling||'',stage.rotation||'',Number.isInteger(stage.listedBattlePoints)?stage.listedBattlePoints+' BP listed':''].filter(Boolean);
 const items=Array.isArray(stage.trainerItems)?stage.trainerItems.map(x=>x.name+(Number.isInteger(x.quantity)?' × '+x.quantity:'')).join(', '):'';
 return notes.map(n=>'<small>'+esc(n)+'</small>').join('')+(items?'<small>Trainer items: '+esc(items)+'</small>':'')+(stage.source?'<p>'+L(stage.source,'Battle source')+'</p>':'');
}
function initialTrainerLocation(t,stage){
 const place=typeof t.location==='string'?t.location.trim():'';
 return stage==='initial'&&!t.postStoryOnly&&!t.stageUnresolved&&place?'<p data-trainer-story-location><strong>Encounter location:</strong> '+esc(place)+'</p>':'';
}
function prepPanel(r,t){
 const u=prefs(),s=v5Data('species')||[],m=v5Data('moves')||[],slots=V().drafts.coverageV5?.slots||[],stages=A.battleStages(t),stage=stages.some(x=>x.id===u.prepStage)?u.prepStage:'initial',battle=A.selectBattleStage(t,stage),variants=battle.teamVariants||[],starter=selectedStarter(r.region,battle),q=V5TeamTools.trainerPreparation(battle,starter,slots,s,m),show=v=>v===null?'Unknown':v+'×';
 if((stage==='initial'&&(t.postStoryOnly||A.conditionalStoryRosters(t).length))||battle.battleFormat==='doubles'){
  const selected=stages.find(x=>x.id===stage);
  return card('Battle preparation: '+esc(t.name),(typeof V5ArtUI==='undefined'?'':V5ArtUI.linkedNpc(r,t))+'<p>'+esc(r.region+' · '+r.name)+'</p>'+initialTrainerLocation(t,stage)+'<p>Reference only. Choose the applicable condition or rotation; automatic singles counter predictions are withheld for this battle.</p>'+(stages.length>1?'<form data-library-stage="1">'+select('stage','Source-listed battle stage',stages.map(x=>[x.id,x.stage]),stage)+'<button type="submit">Select stage</button></form>':'')+brycenEvidencePanel(r,t)+trainerRewardPanel(r,t)+'<p>'+esc(trainerStageRewardLabel(t,selected))+'</p>'+stageMetadata(selected)+selectedVariantDetails(r,t,battle)+historicalRosterDetails(r,t,battle)+dec03TrainerPanel(r,t)+rematchRegistration(r,t));
 }
 return card('Battle preparation: '+esc(t.name),(typeof V5ArtUI==='undefined'?'':V5ArtUI.linkedNpc(r,t))+'<p>'+esc(r.region+' · '+r.name)+'</p>'+initialTrainerLocation(t,stage)+'<p>Reference roster; not a live scan. Matchups use your planned Workshop team and move types only.</p>' +trainerStoryLinks(r,t)+brycenEvidencePanel(r,t)+trainerRewardPanel(r,t)+rematchGuidePanel(r,t)+'<p>'+esc(battle.battleStage+' · '+trainerStageRewardLabel(t,stages.find(x=>x.id===stage)))+'</p>'+(stages.length>1?'<form data-library-stage="1">'+select('stage','Source-listed battle stage',stages.map(x=>[x.id,x.stage]),stage)+'<button type="submit">Select stage</button></form>':'')+stageMetadata(stages.find(x=>x.id===stage))+(variants.length?regionalStarterForm(r.region):'')+selectedVariantDetails(r,t,battle)+(q.requiresStarter?'<p>Choose your starter before interpreting the opposing roster.</p>':'')+(q.specialFormat?'<p role="status">'+esc(q.rosterIssue)+'. Source rosters below remain available.</p>':'<p>'+q.known+' slots with matchup data · '+q.unknown+' without matchup data · '+q.teamSize+' planned members.</p>')+q.rows.map(x=>'<div class="vrow"><div><b>'+esc((x.name||'Unknown opponent')+' · Lv '+(x.level??'?'))+'</b><small>'+esc(x.types?.length?x.types.join('/'):(x.name?'Type matchup data unavailable':x.status))+'</small>'+x.members.map(y=>'<small>'+esc('Slot '+y.slot+' · '+y.name+' · best selected hit '+show(y.bestHit)+' · worst opposing STAB-type multiplier '+show(y.incoming))+'</small>').join('')+'</div></div>').join('')+historicalRosterDetails(r,t,battle)+dec03TrainerPanel(r,t)+(stage==='initial'?observedGroupPrep(r,t):'')+recordedRosterPanel(r,t)+(q.specialFormat?'':storyPanel(r,t,battle,starter,s,m)+counterTeamPanel(r,battle,starter,s,m)+ownedCounterPanel(r,battle,starter,s,m))+rematchRegistration(r,t)+btn('go','Edit planned team','Workshop|Team coverage')+(!s.length?btn('go','Import reference data','Settings|Game exports'):''));
}
function connectionPanel(){
 const u=prefs(),g=A.connections(rs),options=rs.map(r=>[r.id,r.region+' · '+r.name]),moves=A.travelRequirements(rs),f=u.travel||{},recorded=A.recordedTravelRequirements(rs,checks()),available=[...new Set([...(f.available||[]),...recorded])],result=f.from&&f.to?A.referencePathFromConnections(g,f.from,f.to,{available:f.strict?available:null,avoidUnreviewedThrough:f.avoidUnreviewedThrough===true}):null;
 return card('Regional connection references','<p>Plan a source-listed area chain, not tile navigation. Only explicitly listed directions are followed. Missing destinations are not invented. Known mandatory through-crossing requirements are evaluated separately from entry access; alternate bypasses and unresolved portals remain warnings, not confirmed paths. For verified tile navigation use Map atlas.</p><form data-library-travel="1">'+grid(select('from','Start area',options,f.from||options[0][0])+select('to','Destination area',options,f.to||options[0][0]))+'<label class="check"><input type="checkbox" name="strict" '+(f.strict?'checked':'')+'>Exclude mandatory requirements not selected below or recorded in trainer progress</label><label class="check"><input type="checkbox" name="avoidUnreviewedThrough" '+(f.avoidUnreviewedThrough?'checked':'')+'>Exclude known split-area crossings pending portal review</label>'+moves.map((x,i)=>'<label class="check"><input type="checkbox" name="hm'+i+'" '+(available.includes(x)?'checked':'')+(recorded.includes(x)?' disabled':'')+'>'+esc(x+(recorded.includes(x)?' (recorded trainer completion)':''))+'</label>').join('')+'<button type="submit">Find source-listed chain</button></form>'+(result?'<p>'+esc(result.status)+(result.status==='Source-listed chain'?' · '+result.steps.length+' area transitions · listed access requirements: '+esc(result.required.join(', ')||'None listed')+(result.unknownRequirements?' · unknown requirements present':''):' · no complete chain within current records and filters')+'</p>'+(result.startSectorUnresolved?'<p><b>Starting sector unresolved:</b> This area has separate sides or cave mouths. Your current side is unknown; a listed exit is not proof that you can reach it. Start from a known adjacent area for a reference route, or use reviewed map position when available.</p>':'')+(result.throughWarnings||[]).map(w=>'<p><b>Split-area warning:</b> '+esc(w.from+' → '+w.area+' → '+w.to+' · '+w.note+' · via '+w.via+(w.requires.length?(w.requirementMode==='mandatory'?' · Listed crossing requires: ':w.requirementMode==='alternative'?' · Possible bypass: ':' · Unresolved access: ')+w.requires.join(', '):''))+'</p>').join('')+result.steps.map(e=>'<div class="vrow"><div><b>'+esc(g.byId.get(e.from).name+' → '+e.name)+'</b><small>'+esc(e.direction+' · '+(e.requires===null?'Requirements unknown':e.requires.join(', ')||'None listed'))+'</small></div>'+(e.source?L(e.source,'Source'):'')+'</div>').join(''):'')+details('Missing destination references ('+g.missing.length+')',g.missing.map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+x.name)+'</b><small>'+esc(x.status+' · Listed from '+x.from.map(y=>y.name).join(', '))+'</small></div></div>').join('')||'<p>No missing named destinations in current records.</p>','v5library-gaps')+btn('go','Open detailed map atlas','Adventure|Map atlas'));
}
function itemAccessPanel(){
 const p=prefs(),f=p.itemAccess||{},moves=[...new Set(rs.flatMap(r=>r.items.flatMap(x=>[...(x.requires||[]),...(x.alternativeRequires||[]).flat()])))].sort(),rows=A.accessItems(rs,f.evaluate?(f.available||[]):null,{region:f.region||'',query:f.query||'',filter:f.filter||'all'}),c=checks();
 return details('Item access and repeatable gathering','<p>Only listed field moves and tools are evaluated. Badge, story, weekday and other requirements in notes still require review. A repeatable source is not a confirmed daily reset time; checklist completion means collected at least once.</p><form data-library-itemaccess="1">'+grid(select('region','Region',[['','All regions'],...regions],f.region||'')+field('query','Item or area',f.query||'')+select('filter','Show',[['all','All items'],['met','Listed field access met'],['missing','Listed field access missing'],['unknown','Unknown requirements'],['repeatable','Repeatable sources']],f.filter||'all'))+'<label class="check"><input type="checkbox" name="evaluate" '+(f.evaluate?'checked':'')+'>Evaluate selected field access</label>'+moves.map((x,i)=>'<label class="check"><input type="checkbox" name="move'+i+'" '+((f.available||[]).includes(x)?'checked':'')+'>'+esc(x)+'</label>').join('')+'<button type="submit">Find items</button></form><p>'+rows.length+' results · first 100 shown</p>'+rows.slice(0,100).map(x=>'<div class="vrow"><div><b>'+esc(x.item.name+' · '+x.route.region+' · '+x.route.name)+'</b><small>'+esc(x.item.location||'')+'</small><small>'+esc(x.access.status+' · '+(x.access.options.map(a=>a.join(' + ')||'None listed').join(' OR ')||'Unknown')+(x.item.repeat?' · '+x.item.repeat:'')+(c[x.key]?' · Collected at least once':A.completion(x.route,'items',x.item,c).excluded?' · Alternative already selected':''))+'</small></div><button type="button" data-library-map="'+esc(x.key)+'">Find on map</button></div>').join(''),'v5library-itemaccess');
}
function trainerRosterSearchLabel(trainer,stage){
 const c=A.trainerStageRosterCoverage(trainer,stage.id);
 if(!c.applicable)return 'Post-story opponent only';
 const parts=[c.listed+' named species slots'];
 if(c.missing)parts.push(c.missing+' unnamed slots');
 if(c.unresolved)parts.push(c.unresolved+' unresolved roster sections');
 return parts.join(' · ');
}
function rematchGuidePanel(r,t){
 const q=A.rematchGuideReference(r,t);if(!q)return '';
 return details('Community rematch payout references','<p>Historical guide leads reviewed Dec 7, 2026. Not confirmed current availability, payout, bonus equivalence or personal profit.</p>'+(q.eligibilityConflict?'<p>Conflict: existing record does not list rematches; guide reports one. Verify in game.</p>':'')+(q.differentPayouts?'<p>Reported amounts differ; no single payout selected.</p>':'')+q.reports.map(x=>'<p>'+esc(x.name+' · '+money(x.payout)+' reported · '+x.conditions)+' '+L(x.url,'Source')+'</p>').join(''),'v5-rematch-guide-'+r.id+t.id);
}
function rematchGuideReviewPanel(){
 const q=A.rematchGuideReview(rs);if(!q.length)return '';
 return details('Community rematch evidence review','<p>'+q.length+' exact trainer matches · '+q.filter(x=>x.eligibilityConflict).length+' eligibility conflicts · '+q.filter(x=>x.differentPayouts).length+' different payout reports. Reference only; no progress or payout is recorded.</p>'+q.map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+x.area+' · '+x.trainer)+'</b><small>'+esc(x.reports.map(y=>money(y.payout)).join(' / ')+(x.eligibilityConflict?' · eligibility conflict':'')+(x.differentPayouts?' · amounts differ':''))+'</small></div><button type="button" data-library-stageopen="'+esc(JSON.stringify([JSON.stringify([x.routeId,'trainers',x.trainerId]),'initial']))+'">View trainer</button></div>').join('')+'<button type="button" data-rematch-guide-review="1">Export source review</button>','v5-rematch-guide-review');
}
document.addEventListener('click',e=>{if(e.target.closest('[data-rematch-guide-review]'))downloadText('pokemmo-community-rematch-review.json',JSON.stringify(A.rematchGuideReview(rs),null,2),'application/json')});
function trainerReferencePanel(){
 const f=prefs().trainerRefs||{},index=staticTrainerRefs??=A.trainerReferenceIndex(rs),stages=index.stages,rows=index.search(f);
 return details('Trainer and rematch references','<p>Filter listed trainers and battle stages. No eligibility or cooldown is inferred. Listed rewards are not recorded wins or guaranteed payouts. Roster slot counts cover listed starter alternatives, phases and partners, not a single battle size.</p><form data-library-trainerrefs="1">'+grid(select('region','Region',[['','All regions'],...regions],f.region||'')+field('query','Trainer or area',f.query||'')+select('filter','Show',[['all','All trainers'],['rematch','Rematch listed'],['stages','Detailed rematch stages'],['unknown','Rematch status unknown'],['roster-gaps','Missing Pokémon roster']],f.filter||'all')+select('stage','Exact listed stage',[['','All stages'],...stages],f.stage||''))+'<button type="submit">Search trainers</button></form><p>'+rows.length+' trainers · first 100 shown.</p>'+rows.slice(0,100).map(x=>'<div class="vrow"><div><b>'+esc(x.trainer.name+' · '+x.route.region+' · '+x.route.name)+'</b>'+x.stages.map(s=>'<small>'+esc(s.stage+' · '+trainerRosterSearchLabel(x.trainer,s)+' · '+trainerStageRewardLabel(x.trainer,s))+'</small><button type="button" data-library-stageopen="'+esc(JSON.stringify([x.key,s.id]))+'">Prepare '+esc(s.stage)+'</button>').join('')+'</div><button type="button" data-library-map="'+esc(x.key)+'">Find on map</button></div>').join(''),'v5library-trainerrefs')+rematchGuideReviewPanel();
}
function progressionPanel(){const z=V().drafts.atlasRegionalAccessV5||{},rows=A.progressionAudit(rs,V5HMReference.entries,z.records||[],p().checks||{},V5TilePath,regionData);return details('Story and field-move readiness audit','<p>Compare listed field-move uses with acquisition references and actual player-confirmed badge/story rules. A reference alone never unlocks an ability. Conflicts and missing sources remain visible.</p>'+rows.map(x=>'<p><b>'+esc(x.region+' · '+x.ability)+'</b> · '+esc(x.status+' · '+x.referenceStatus+(x.reference?.location?' · '+x.reference.location:'')+' · '+x.uses.length+' listed uses')+'</p>').join('')+btn('go','Review actual access rules','Adventure|Map atlas'),'v5library-progression')}
function extraAreaReferences(r){
 const pools=r.randomRewardPools||[],encounters=r.specialEncounters||[];
 let h='';
 if(pools.length)h+='<h3>Random reward pools</h3><p>Possible drops or gifts, not fixed completion objectives. Source-listed probabilities and repeat conditions may differ in game.</p>'+pools.map(q=>'<div class="vrow"><div><b>'+esc(q.kind||q.id)+'</b><small>'+esc([q.cadence,q.requires?.length?'Requires '+q.requires.join(', '):'',q.verified?'Reviewed':'Gameplay unverified'].filter(Boolean).join(' · '))+'</small>'+q.items.map(i=>'<small>'+esc(i.name+' · '+(i.rate==null?'Rate unknown':i.rate+'% listed'))+'</small>').join('')+'</div></div>').join('');
 if(encounters.length)h+='<h3>Special storyline encounters</h3><p>Separate from ordinary trainer completion and rematch timers. Verify current encounter mechanics in game.</p>'+encounters.map(q=>'<div class="vrow"><div><b>'+esc(q.name)+'</b><small>'+esc([q.format,q.story?'Story encounter':'',q.listedReward==null?'Reward unknown':money(q.listedReward)+' listed reward',q.verifiedInGame?'Gameplay reviewed':'Gameplay unverified'].filter(Boolean).join(' · '))+'</small>'+q.team.map(t=>'<p><b>'+esc([t.shiny?'Shiny':'',t.alpha?'Alpha':'',t.species||'Unknown species','Lv '+(t.level??'?')].filter(Boolean).join(' '))+'</b><small>'+esc([t.ability?'Ability: '+t.ability:'',t.moves?.length?'Moves: '+t.moves.join(', '):''].filter(Boolean).join(' · '))+'</small></p>').join('')+(q.notes||[]).map(n=>'<p>'+esc(n)+'</p>').join('')+'</div></div>').join('');
 return h;
}
function rosterCards(team,context=null){
 const norm=s=>String(s??'').normalize('NFKD').replace(/[^a-z0-9]/gi,'').toLowerCase(),species=v5Data('species')||[],byName=new Map(species.map(s=>[norm(s.name),s])),moveRef=A.trainerMoveIndex(v5Data('moves')||[]);
 const hasFallback=(team||[]).some(t=>(t.moves||[]).some(n=>moveRef(n).source));
 return (hasFallback?'<small>Move type and category: '+L('https://mmobreeder.com/moves','PokeMMO move reference')+' (when no local entry is loaded).</small>':'')+'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px;margin:8px 0">'+(team||[]).map((slot,i)=>{
 const sp=slot.species?byName.get(norm(slot.species)):null,types=slot.types?.length?slot.types:sp?.types||[],held=A.trainerHeldItemLabel(slot);
 const ref=slot.species&&typeof V5ArtworkSources!=='undefined'?V5ArtworkSources.officialReference(slot.species,names):null;
 const art=sp&&typeof V5ArtUI!=='undefined'?V5ArtUI.rosterSprite(sp,slot):ref&&typeof V5ArtUI!=='undefined'?V5ArtUI.trackerIcon(ref.id,slot.species):'';
 const level=Number.isInteger(slot.level)?String(slot.level):Number.isInteger(slot.levelRange?.min)&&Number.isInteger(slot.levelRange?.max)?slot.levelRange.min+'–'+slot.levelRange.max+' (listed range)':'?';
 const moveCards=Array.isArray(slot.moves)&&slot.moves.length?slot.moves.map(name=>{const m=moveRef(name),e=context?A.trainerMoveEvidence(context.routeId,context.trainerId,context.stageId,context.section,slot,name):null;return '<div style="border:1px solid #8885;border-radius:5px;padding:5px 7px;min-width:0;'+(m.color?'border-inline-start:4px solid '+m.color:'')+'"><b>'+esc(name)+'</b><small>'+esc((m.variableType?'Type varies':m.type||'Type unknown')+' · '+(m.category||'Category unknown'))+'</small>'+(e?'<small>'+esc(e.note)+' · '+L(e.source,'Evidence')+'</small>':'')+'</div>'}).join(''):'<small>Moves not recorded</small>';
 return '<div style="border:1px solid #8885;border-radius:8px;padding:10px;min-width:0;overflow-wrap:anywhere"><b>'+esc((slot.species||'Unknown Pokémon')+' · Lv '+level)+'</b><small>Slot '+(i+1)+' · '+esc(types.join(' / ')||'Types not recorded')+'</small>'+art+'<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin:6px 0">'+moveCards+'</div><small>Ability: '+esc(slot.ability||'Not recorded')+'</small><small>Held item: '+esc(held)+'</small></div>'
 }).join('')+'</div>'
}
function fullRoster(t,r){const stages=A.battleStages(t);return '<details><summary>Full Pokémon roster · '+stages.length+' listed battle stage(s)</summary><p>Source reference, not a live opponent scan. Missing fields are not inferred. Separate phases and partners are not merged.</p>'+brycenEvidencePanel(r,t)+dec03TrainerPanel(r,t)+stages.map(s=>'<h4>'+esc(s.stage)+'</h4><small>'+esc(trainerStageRewardLabel(t,s))+'</small>'+stageMetadata(s)+A.trainerRosterSections(t,s.id).map(row=>rosterSectionMarkup(row,r,t,s.id)).join('')).join('')+'</details>'}
function panelEvidence(v){return (v.panelDetails||[]).map(p=>'<details><summary>'+esc(p.label+' · '+p.width+' × '+p.height+' px')+'</summary><p>'+esc(p.observation)+'</p><small>'+esc('PDF page '+p.pdfPage+' · embedded image '+p.imageObject+' · image pixels, not game tiles')+'</small>'+((p.landmarks||[]).length?'<div style="position:relative;border:1px solid #8888;aspect-ratio:'+p.width+'/'+p.height+';max-width:360px;margin:8px auto">'+p.landmarks.map((m,i)=>'<span aria-label="'+esc(m.label)+'" style="position:absolute;left:'+(100*m.x/p.width)+'%;top:'+(100*m.y/p.height)+'%;transform:translate(-50%,-50%);background:#386ba5;color:white;border-radius:50%;font-size:12px;padding:3px 7px">'+(i+1)+'</span>').join('')+'</div>'+p.landmarks.map((m,i)=>'<small>'+esc((i+1)+'. '+m.label+' · '+m.x+', '+m.y+' px · '+m.kind)+'</small>').join(''):'')+'<small>Candidate visual evidence; not a verified path or location in game.</small></details>').join('')}
function landmarkQueue(r){const q=V5Atlas.landmarkRequests(r);if(!q.length)return '';return '<h3>Targeted landmark verification</h3><p>Use existing footage first. These source image positions are not tile coordinates. Record only the missing approach, interaction or destination, not the entire area.</p>'+q.map(t=>'<p><b>'+esc(t.id+' · '+t.floor+' · '+t.label)+'</b><br><small>'+esc(t.instruction)+'</small></p>').join('')+'<button type="button" data-library-landmarks="'+esc(r.id)+'">Export landmark footage requests (TXT)</button>';}
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-landmarks]');if(!b)return;const r=rs.find(x=>x.id===b.dataset.libraryLandmarks);if(!r)return;const q=V5Atlas.landmarkRequests(r);downloadText('pokemmo-landmark-requests-'+r.id.replace(':','-')+'.txt',q.map(t=>[t.id,t.region+' / '+t.area+' / '+t.floor,t.label,'Source image pixel '+t.sourcePixel.x+', '+t.sourcePixel.y+' (not a game tile)',t.status,t.instruction].join('\n')).join('\n\n'),'text/plain')});
function evidenceTime(seconds){
 if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0||seconds>Number.MAX_SAFE_INTEGER/10)return 'Unknown time';
 const tenths=Math.round(seconds*10),minutes=Math.floor(tenths/600),whole=Math.floor(tenths/10)%60,fraction=tenths%10;
 return minutes+':'+String(whole).padStart(2,'0')+(fraction?'.'+fraction:'');
}
function gameplaySectionPanel(r){
 const g=V5Atlas.gameplaySections(r);if(g.nodes.length<2||!g.edges.length)return '';
 const saved=prefs().gameplaySections?.[r.id]||{},from=g.nodes.includes(saved.from)?saved.from:g.nodes[0],to=g.nodes.includes(saved.to)?saved.to:g.nodes.at(-1),post=saved.includePostBattle===true;
 const moves=V5Atlas.gameplayFieldRequirements(r),strict=saved.strict===true,available=Array.isArray(saved.available)?saved.available:[],result=V5Atlas.gameplaySectionPath(r,from,to,{includePostBattle:post,available:strict?available:null}),opts=g.nodes.map(n=>[n,n]),time=evidenceTime;
 return '<h4>Recorded section navigator</h4><p>Directional recording references only. Not exact walking instructions, safe movement, collision geometry or live story access. No reverse transitions inferred.</p><form data-gameplay-sections="'+esc(r.id)+'">'+grid(select('from','Start section',opts,from)+select('to','Destination section',opts,to))+'<label class="check"><input type="checkbox" name="post" '+(post?'checked':'')+'>Include observed post-battle transitions (only if that story state applies)</label>'+(moves.length?'<label class="check"><input type="checkbox" name="strict" '+(strict?'checked':'')+'>Filter by selected field moves</label>'+moves.map((m,i)=>'<label class="check"><input type="checkbox" name="field'+i+'" '+(available.includes(m)?'checked':'')+'>'+esc(m)+'</label>').join(''):'')+'<button type="submit">Find recorded sequence</button></form><p><b>'+esc(result.status)+'</b></p>'+(result.missing?.length?'<p>Missing on a recorded candidate sequence: '+esc(result.missing.join(', '))+'</p>':'')+(result.postBattleAlternative?'<p>A recorded post-battle alternative exists; enable only if applicable.</p>':'')+(result.required?.length?'<p>Observed field access: '+esc(result.required.join(', '))+(result.fieldAccessChecked?' · selected access matched':' · access not evaluated')+'</p>':'')+(result.steps.length?'<ol>'+result.steps.map(e=>'<li>'+esc(e.from+' → '+e.to)+'<small>'+esc(e.clip+' '+time(e.start)+'–'+time(e.end)+' · '+e.status+(e.requires.length?' · Observed field access: '+e.requires.join(', '):''))+'</small></li>').join('')+'</ol>':from===to?'<p>Same section selected.</p>':'<p>Review footage before adding a missing or reverse transition.</p>');
}
document.addEventListener('submit',e=>{const id=e.target.dataset.gameplaySections;if(!id)return;e.preventDefault();const r=rs.find(x=>x.id===id);if(!r)return;try{const f=new FormData(e.target),v={from:String(f.get('from')),to:String(f.get('to')),includePostBattle:f.has('post'),strict:f.has('strict'),available:V5Atlas.gameplayFieldRequirements(r).filter((_,i)=>f.has('field'+i))};V5Atlas.gameplaySectionPath(r,v.from,v.to,{includePostBattle:v.includePostBattle,available:v.strict?v.available:null});(prefs().gameplaySections??={})[id]=v;rerender()}catch(err){alert(err.message)}});
function gameplayCalibrationPanel(r){const rows=V5Atlas.gameplayReviewTargets(r);if(!rows.length)return '';return details('Targeted transition calibration ('+rows.length+')','<p>Existing footage review first. These intervals do not imply fresh recordings or known tile positions.</p>'+rows.map(t=>'<p><b>'+esc(t.from+' → '+t.to)+'</b><small>'+esc(t.clip+' · '+t.start+'–'+t.end+'s · '+t.action)+'</small></p>').join('')+'<button type="button" data-gameplay-review-export="'+esc(r.id)+'">Export transition review targets (TXT)</button>','v5-gameplay-calibration-'+r.id);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gameplay-review-export]');if(!b)return;const r=rs.find(x=>x.id===b.dataset.gameplayReviewExport);if(r)downloadText('pokemmo-transition-review-'+r.id.replace(':','-')+'.txt',V5Atlas.gameplayReviewText(r),'text/plain')});
function observedBattleGroups(g){return (g.battleGroups||[]).map(group=>'<h4>'+esc(group.floor+' · '+group.label)+'</h4><p>'+esc(group.identityStatus)+'</p>'+group.battles.map(b=>'<details><summary>'+esc('Observed battle '+b.order+' · '+b.clip+' '+b.start+'–'+b.end+'s')+'</summary>'+rosterCards(b.team)+'<p>'+esc(money(b.reward)+' · '+b.rewardEvidence)+'</p></details>').join('')).join('');}
// Draw reviewed surfaces in their original frame coordinate space, never across different frames.
function surfaceFrameGroups(route){
 const groups=new Map();
 for(const p of V5Atlas.candidateSurfaces([route])){
  const key=JSON.stringify([p.floor,p.clip,p.seconds,p.frameWidth,p.frameHeight]);
  if(!groups.has(key))groups.set(key,{floor:p.floor,clip:p.clip,seconds:p.seconds,width:p.frameWidth,height:p.frameHeight,surfaces:[]});
  groups.get(key).surfaces.push(p);
 }
 return [...groups.values()].sort((a,b)=>a.floor.localeCompare(b.floor,undefined,{numeric:true})||a.clip.localeCompare(b.clip)||a.seconds-b.seconds);
}
function surfaceProject(c,u,v){
 // Projective transform from the unit square to the four source-image corners.
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=c,dx=x0-x1+x2-x3,dy=y0-y1+y2-y3,a=x1-x2,b=x3-x2,d=y1-y2,e=y3-y2,det=a*e-b*d;
 const g=(dx*e-b*dy)/det,h=(a*dy-dx*d)/det,w=1+g*u+h*v;
 return [(x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/w,(y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/w];
}
function sourceFrameDiagram(f){
 const palette=['#e3bb66','#8cc9b0','#c7b1ef','#78b9e5','#e2a0a0'],all=f.surfaces.flatMap(p=>p.corners);
 const minX=Math.max(0,Math.min(...all.map(p=>p[0]))-22),minY=Math.max(0,Math.min(...all.map(p=>p[1]))-22),maxX=Math.min(f.width,Math.max(...all.map(p=>p[0]))+22),maxY=Math.min(f.height,Math.max(...all.map(p=>p[1]))+22);
 const xy=p=>p.map(n=>Number(n.toFixed(3))).join(','),line=(a,b)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#e8e8e8" stroke-opacity=".65" stroke-width="1" vector-effect="non-scaling-stroke"/>';
 return '<svg role="img" aria-label="'+esc(f.floor+' reviewed local surfaces in a shared recording frame')+'" viewBox="'+[minX,minY,maxX-minX,maxY-minY].join(' ')+'" style="width:100%;max-height:360px;background:#202b38;border-radius:8px">'+f.surfaces.map((p,i)=>{
  const project=(u,v)=>surfaceProject(p.corners,u,v),col=palette[i%palette.length],center=project(.5,.5);
  return '<polygon points="'+p.corners.map(xy).join(' ')+'" fill="'+col+'" fill-opacity=".45" stroke="'+col+'" stroke-width="2" vector-effect="non-scaling-stroke"><title>'+esc(p.label)+'</title></polygon>'+Array.from({length:p.cols-1},(_,j)=>line(project((j+1)/p.cols,0),project((j+1)/p.cols,1))).join('')+Array.from({length:p.rows-1},(_,j)=>line(project(0,(j+1)/p.rows),project(1,(j+1)/p.rows))).join('')+'<text x="'+center[0]+'" y="'+center[1]+'" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="white" stroke="#202b38" stroke-width="3" paint-order="stroke">'+(i+1)+'</text>'+p.marks.map(m=>{const q=project((m.col-.5)/p.cols,(m.row-.5)/p.rows),color=m.kind==='Player position'?'#54baff':m.kind==='Item object'?'#f47373':'#fff';return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="5" fill="'+color+'" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"><title>'+esc(m.kind+' · '+m.note)+'</title></circle>'}).join('');
 }).join('')+'</svg>';
}
function sourceFramePanel(route){
 const frames=surfaceFrameGroups(route);if(!frames.length)return '';
 return details('Visual surface atlas — recording frames','<p>Actual reviewed surface outlines in their shared source-image coordinates. Blank space is unreviewed, not a wall or an impassable gap. Different frames remain separate; height, collision and floor alignment are unresolved. Original artwork is not included.</p>'+frames.map(f=>'<h4>'+esc(f.floor+' · '+f.clip+' @ '+f.seconds+'s')+'</h4><p>'+f.surfaces.length+' local surfaces · '+f.surfaces.reduce((n,p)=>n+p.cols*p.rows,0)+' candidate cells (not unique floor tiles)</p>'+sourceFrameDiagram(f)+f.surfaces.map((p,i)=>'<p><b>'+esc((i+1)+'. '+p.label+' · '+p.cols+' × '+p.rows)+'</b>'+p.marks.map(m=>'<small>'+esc(m.kind+' · local C'+m.col+' R'+m.row+' · '+m.note)+'</small>').join('')+'</p>').join('')+'<small>Blue: candidate player position. Red: candidate visible item. Source frame '+f.width+' × '+f.height+' px; view cropped to reviewed surfaces.</small>').join(''),'v5-source-frame-'+route.id);
}
// Temporal linkage is an evidence review aid, not a graph of traversable tiles.
function surfaceSequenceReview(route){
 const frames=surfaceFrameGroups(route),seq=V5Atlas.gameplayLandmarkSequences(route);
 return seq.map(q=>{
  const floor=q.label.match(/^((?:B?\d+)F)(?:\b|$)/i)?.[1];
  const matching=frames.filter(f=>f.clip===q.clip&&floor&&f.floor.toLowerCase()===floor.toLowerCase()&&f.seconds>=q.steps[0].seconds&&f.seconds<=q.steps.at(-1).seconds);
  const times=[...new Set([...q.steps.map(x=>x.seconds),...matching.map(x=>x.seconds)])].sort((a,b)=>a-b);
  const rows=times.map(seconds=>({seconds,label:q.steps.find(x=>x.seconds===seconds)?.label||'Reviewed surface frame',frames:matching.filter(x=>x.seconds===seconds)}));
  const anchors=matching.flatMap(f=>f.surfaces.flatMap(p=>p.marks.filter(m=>m.kind==='Player position').map(m=>({seconds:f.seconds,surface:p.id,label:p.label,col:m.col,row:m.row,note:m.note}))));
  const intervals=[];for(let i=1;i<anchors.length;i++){const a=anchors[i-1],b=anchors[i];if(a.seconds>=b.seconds)continue;intervals.push({from:a,to:b,steps:rows.filter(x=>x.seconds>a.seconds&&x.seconds<b.seconds).map(x=>({seconds:x.seconds,label:x.label})),status:'Review intervening movement; no direct crossing established'});}
  return {label:q.label,clip:q.clip,note:q.note,floor:floor||null,rows,anchors,intervals};
 }).filter(q=>q.anchors.length||q.rows.some(r=>r.frames.length));
}
function surfaceSequencePanel(route){
 const rows=surfaceSequenceReview(route);if(!rows.length)return '';
 return details('Surface-to-surface alignment review','<p>Matches exact timestamps, recording and explicitly named floor only. Candidate player positions anchor review intervals; intermediate snapshots are not uninterrupted movement. No tile jumps, directions, shared world origin or reverse crossings are inferred.</p>'+rows.map(q=>'<h4>'+esc(q.label)+'</h4><p>'+esc(q.clip+' · '+q.note)+'</p>'+q.rows.map(x=>'<div style="border-left:2px solid #8888;padding:6px 10px;margin-left:4px"><b>'+esc(x.seconds+'s · '+x.label)+'</b>'+(x.frames.length?x.frames.map(f=>sourceFrameDiagram(f)+f.surfaces.map(p=>'<small>'+esc(p.label+' · '+p.cols+' × '+p.rows+' candidate cells')+'</small>').join('')).join(''):'<small>Landmark observation only; no calibrated surface at this timestamp.</small>')+'</div>').join('')+'<h4>Targeted movement intervals</h4>'+(q.intervals.length?q.intervals.map(x=>'<div class="vrow"><div><b>'+esc(x.from.seconds+'–'+x.to.seconds+'s · '+x.from.label+' → '+x.to.label)+'</b><small>'+esc('Candidate departure C'+x.from.col+' R'+x.from.row+'; candidate arrival C'+x.to.col+' R'+x.to.row)+'</small><p>'+esc(x.status)+'</p>'+x.steps.map(t=>'<small>'+esc(t.seconds+'s · '+t.label)+'</small>').join('')+'<p>Use retained evidence first: identify actual departure and landing, elevation changes, intermediate surfaces and any uninterrupted action. Do not register a direct crossing from these endpoint samples alone.</p></div></div>').join(''):'<p>No two time-ordered player anchors in this sequence.</p>')).join(''),'v5-surface-sequence-'+route.id);
}
function reviewedLocalGeometry(r){
 const grids=V5Atlas.gameplayLocalGrids(r),seq=V5Atlas.gameplayLandmarkSequences(r);
 return grids.map(p=>'<details><summary>'+esc(p.floor+' · '+p.label+' · '+p.cols+' × '+p.rows+' visible surface candidate')+'</summary><p>'+esc(p.coordinateStatus)+'</p><p>'+esc(p.clip+' @ '+p.seconds+'s · original frame '+p.frameWidth+' × '+p.frameHeight+' px')+'</p><div style="display:grid;grid-template-columns:repeat('+p.cols+',minmax(0,1fr));gap:3px;max-width:420px">'+Array.from({length:p.cols*p.rows},(_,i)=>{const col=i%p.cols+1,row=Math.floor(i/p.cols)+1,m=p.marks.find(x=>x.col===col&&x.row===row);return '<div style="border:1px solid #8888;min-height:38px;padding:3px;overflow-wrap:anywhere;'+(m?'background:#6687aa33;':'')+'"><small>'+col+','+row+'</small>'+(m?'<small>'+esc(m.kind)+'</small>':'')+'</div>'}).join('')+'</div>'+p.marks.map(m=>'<p>'+esc('Local C'+m.col+' R'+m.row+' · '+m.kind+' · '+m.note)+'</p>').join('')+'<p>Unmarked cells have no confirmed collision or access classification. In Map atlas, use Import reviewed local surface with the matching retained frame to create a private draft.</p></details>').join('')+seq.map(q=>'<details><summary>'+esc(q.label+' · '+q.steps.length+' snapshots')+'</summary><p>'+esc(q.note)+'</p><ol>'+q.steps.map(s=>'<li>'+esc(q.clip+' '+s.seconds+'s · '+s.label)+'</li>').join('')+'</ol></details>').join('');
}
function puzzleObservationPanel(r){
 const rows=V5Atlas.gameplayPuzzleObservations(r);if(!rows.length)return '';
 const iconFor=x=>{const arms={'left-down':'M12 50H50V88','up-right':'M50 12V50H88','down-right':'M50 88V50H88','up-left':'M50 12V50H12'};return '<svg width="58" height="58" viewBox="0 0 100 100" role="img" aria-label="'+esc(x)+'"><circle cx="50" cy="50" r="45" fill="#a3d8e6" opacity=".3"/><path d="'+arms[x]+'" stroke="#a68b57" stroke-width="14" stroke-linejoin="round" fill="none"/><circle cx="50" cy="50" r="6" fill="#263847"/></svg>'};
 return '<h4>Recorded local puzzle changes</h4><p>Screen-relative guide arms, not world-coordinate directions. Local observations are not complete configurations or routable actions.</p>'+rows.map(q=>'<details><summary>'+esc(q.section+' · '+q.status+' · '+q.clip+' '+q.start+'–'+q.end+'s')+'</summary><p>'+esc(q.phase+' · '+q.position)+'</p><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div>'+iconFor(q.before)+'<small>'+esc('Before: '+q.before)+'</small></div><span aria-hidden="true">→</span><div>'+iconFor(q.after)+'<small>'+esc('After: '+q.after)+'</small></div></div><ol>'+q.samples.map(s=>'<li>'+esc(s.seconds+'s — '+s.description)+'</li>').join('')+'</ol><p>'+esc(q.followUp)+'</p><p>'+esc(q.limit)+'</p></details>').join('');
}
function movementEpisodePanel(r){
 const rows=V5Atlas.gameplayMovementEpisodes(r);if(!rows.length)return '';
 return '<h4>Sampled movement landmarks</h4><p>Landmark order, not input instructions or calibrated tile paths. Stops and turns refer to sampled appearances, not a complete action log.</p>'+rows.map(q=>'<details><summary>'+esc(q.section+' · '+q.start+'–'+q.end+'s · '+q.steps.length+' landmarks')+'</summary><p>'+esc(q.clip+' · '+q.phase)+'</p><ol>'+q.steps.map(s=>'<li><b>'+esc(s.motion)+'</b> · '+esc(s.position+' · '+s.seconds+'s')+'</li>').join('')+'</ol><p>'+esc(q.limit)+'</p></details>').join('');
}
function gameplayEvidence(r){const g=r.gameplayEvidence;if(!g)return '';const time=evidenceTime;return '<h3>Reviewed gameplay evidence</h3><p>'+esc(g.coordinateStatus)+'</p><button type="button" data-area-evidence-export="'+esc(r.id)+'">Export this area evidence (JSON)</button>'+(g.preservation?'<p>'+esc(g.preservation.status+' · '+g.preservation.limitations)+'</p>':'')+gameplaySectionPanel(r)+sourceFramePanel(r)+surfaceSequencePanel(r)+reviewedLocalGeometry(r)+puzzleObservationPanel(r)+movementEpisodePanel(r)+gameplayCalibrationPanel(r)+observedBattleGroups(g)+(g.sections.length?'<h4>'+(g.transitions.length?'Observed section sequence (not a tile route)':'Observed sections (no recorded transitions)')+'</h4><ol>'+g.sections.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'')+g.observations.map(x=>'<details><summary>'+esc(x.zone+' · '+x.clip+' '+time(x.start)+'–'+time(x.end))+'</summary><p>'+esc(x.note)+'</p></details>').join('')+(g.transitions.length?'<h4>Observed transitions</h4>'+g.transitions.map(t=>'<p>'+esc(t.from+' → '+t.to+' · '+t.status+' · '+t.clip+' '+time(t.start)+'–'+time(t.end))+'</p>').join(''):'');}
function floorEvidenceOverview(r){
 const g=r.gameplayEvidence||{},v=r.visualMapEvidence||{},grids=V5Atlas.gameplayLocalGrids(r),groups=g.battleGroups||[],panels=v.panelDetails||[];
 const label=x=>typeof x==='string'&&x.trim()?x.trim():'Floor not assigned';
 const names=[...new Set([...r.items.map(x=>label(x.floor)),...r.trainers.map(x=>label(x.floor)),...grids.map(x=>label(x.floor)),...groups.map(x=>label(x.floor)),...panels.map(x=>label(x.label)),...(g.sections||[]).filter(x=>/^(?:B?\d+F|Outside|Exterior|Entrance|Entry|Roof|Rooftop)$/i.test(x)),...(V5Atlas.recordingFloorReview(r.id)?.coverage||[]).filter(x=>/^(?:B?\d+F)$/i.test(x.zone)).map(x=>x.zone)])];
 if(!names.length)return '';
 names.sort((a,b)=>a==='Floor not assigned'?1:b==='Floor not assigned'?-1:a.localeCompare(b,undefined,{numeric:true}));
 const list=(title,rows)=>'<h4>'+title+' ('+rows.length+')</h4>'+(rows.length?rows.map(x=>'<p>'+x+'</p>').join(''):'<small>No records assigned to this exact label; not proof of absence.</small>');
 const surface=p=>'<div style="margin:8px 0"><b>'+esc(p.label)+'</b><small>'+esc(p.cols+' × '+p.rows+' local candidate cells · '+p.clip+' @ '+p.seconds+'s')+'</small><div role="img" aria-label="'+esc(p.label+' local candidate grid, not a full floor')+'" style="display:grid;grid-template-columns:repeat('+p.cols+',minmax(0,1fr));gap:3px;max-width:360px">'+Array.from({length:p.cols*p.rows},(_,i)=>{const col=i%p.cols+1,row=Math.floor(i/p.cols)+1,m=p.marks.find(x=>x.col===col&&x.row===row);return '<div style="border:1px dashed #888;min-height:34px;padding:4px;'+(m?'background:#6687aa44;':'')+'"><small>'+col+','+row+'</small>'+(m?'<small>'+esc(m.kind)+'</small>':'')+'</div>'}).join('')+'</div>'+p.marks.map(m=>'<small>'+esc('C'+m.col+' R'+m.row+' · '+m.note)+'</small>').join('')+'</div>';
 return details('Area map readiness by floor / section','<p>Evidence inventory, not a completed area map. Exact source labels remain separate; Entrance, Exterior and Outside are not silently merged. No item or trainer is pinned without a calibrated map position. Empty categories mean unassigned or missing evidence, not absence.</p>'+names.map(n=>{const items=r.items.filter(x=>label(x.floor)===n),trainers=r.trainers.filter(x=>label(x.floor)===n),gs=grids.filter(x=>label(x.floor)===n),bs=groups.filter(x=>label(x.floor)===n),ps=panels.filter(x=>label(x.label)===n),edges=(g.transitions||[]).filter(x=>x.from===n||x.to===n);return '<details><summary>'+esc(n+' · '+items.length+' listed items · '+trainers.length+' listed trainers · '+gs.length+' local grids')+'</summary><p><b>Full-floor geometry and exact marker placement not established by these records.</b></p>'+list('Listed items',items.map(x=>esc(x.name+' · '+(x.location||'Location unassigned')+(x.requires?.length?' · '+x.requires.join(', '):''))))+list('Listed trainers',trainers.map(x=>esc(x.name+' · '+(x.location||'Position unassigned'))))+list('Recorded battle groups (may overlap listed trainers)',bs.map(x=>esc(x.label+' · '+x.battles.length+' battles')))+list('Source image panels',ps.map(x=>esc(x.label+' · '+x.width+' × '+x.height+' px')))+list('Recorded transitions',edges.map(x=>esc(x.from+' → '+x.to+' · '+x.status)))+(gs.length?gs.map(surface).join(''):'<p>No local candidate grid assigned.</p>')+'</details>'}).join(''),'v5-floor-evidence-'+r.id);
}
function visualEvidence(r){const v=r.visualMapEvidence;return v?'<h3>Visual map evidence</h3><p>'+esc(v.status)+'</p><p>'+esc(v.file+' · page '+v.page)+'</p><p>'+esc(v.panels.join(' · ')||'No map panels')+'</p>'+(v.panelDetails?.length?panelEvidence(v):v.observations.map(x=>'<p>'+esc(x)+'</p>').join(''))+'<p>Reference observations only; original artwork not published and no verified tile path implied.</p>':r.layoutReferences?.length?'<h3>Source layout panels</h3><p>'+esc(r.layoutReferences.join(' · '))+'</p><p>Panel labels only; visual tile review pending.</p>':''}

function evidenceAuditPanel(){
 const u=prefs().evidenceAudit||{},filters={region:u.region||'',category:u.category||'all',query:u.query||''},a=A.evidenceAudit(rs,filters),pageSize=15,pages=Math.max(1,Math.ceil(a.rows.length/pageSize)),page=Math.min(pages-1,Math.max(0,Number.isInteger(u.page)?u.page:0));
 const options=[['all','All categories'],...Object.entries(a.categories),['coverage','Empty source lists (informational)']];
 const overview=a.regions.map(r=>'<div class="vrow"><div><b>'+esc(r.region)+'</b><small>'+esc(r.areas+' listed areas · '+r.areasWithGaps+' with recorded gaps')+'</small><p>'+esc(r.gameplay+' gameplay · '+r.visual+' reviewed visual · '+r.layoutOnly+' labels only · '+r.noVisual+' no reviewed visual record')+'</p><small>'+esc(r.items+' item rows · '+r.trainers+' trainer rows · '+r.connections+' connection rows · '+r.source+' missing source revisions')+'</small><p>'+esc(r.emptyItemLists+' areas with zero item rows · '+r.emptyTrainerLists+' with zero trainer rows (not proof of missing content)')+'</p></div></div>').join('');
 const rows=a.rows.slice(page*pageSize,(page+1)*pageSize).map(r=>'<details><summary>'+esc(r.region+' · '+r.name+' · '+(filters.category==='coverage'?r.coverageFlags.length+' empty lists':r.issues.length+' matching gaps'))+'</summary><p>'+esc(r.evidence+' · '+r.listed.items+' listed items · '+r.listed.trainers+' listed trainers')+'</p><p>'+esc('Item coverage: '+r.coverage.items)+'</p><p>'+esc('Trainer coverage: '+r.coverage.trainers)+'</p>'+r.coverageFlags.map(x=>'<small>'+esc(x+' — consult source notes; absence is not established.')+'</small>').join('')+r.issues.map(i=>'<p><b>'+esc(a.categories[i.category]+' — '+i.label)+'</b><small>'+esc(i.detail)+'</small></p>').join('')+(!r.issues.length?'<p>'+(filters.category==='coverage'?'Informational coverage flag only.':'No matching structured gaps detected by this audit.')+' Not a completeness certification.</p>':'')+'<button type="button" data-library-route="'+esc(r.id)+'">Open area</button></details>').join('');
 return details('Five-region evidence review dashboard','<p>'+esc(a.notice)+'</p>'+overview+'<form data-library-evidence-audit="1">'+grid(select('region','Region',[['','All regions'],...regions],filters.region)+select('category','Evidence type',options,filters.category)+field('query','Search area, objective or gap',filters.query))+'<button type="submit">Filter evidence</button></form><p>'+esc(a.rows.length+' matching areas · page '+(page+1)+' of '+pages)+'</p>'+rows+(!a.rows.length?'<p>No matching records for this filter.</p>':'')+'<div class="flex"><button type="button" data-evidence-audit-page="'+(page-1)+'" '+(!page?'disabled':'')+'>Previous</button><button type="button" data-evidence-audit-page="'+(page+1)+'" '+(page+1>=pages?'disabled':'')+'>Next</button><button type="button" id="v5-evidence-audit-export">Export filtered review (JSON)</button><button type="button" id="v5-evidence-audit-text">Export review checklist (TXT)</button></div><p>Review source references and existing evidence before requesting gameplay. No personal progress is included in this report.</p>','v5-evidence-audit');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryEvidenceAudit)return;e.preventDefault();const f=formData(e.target);prefs().evidenceAudit={region:f.region||'',category:f.category||'all',query:f.query||'',page:0};rerender()});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-evidence-audit-page]');if(!b&&e.target.id!=='v5-evidence-audit-export'&&e.target.id!=='v5-evidence-audit-text')return;const u=prefs().evidenceAudit||={};
 if(b){if(!b.disabled){u.page=Math.max(0,Number(b.dataset.evidenceAuditPage)||0);rerender()}return}
 const q=A.evidenceAudit(rs,{region:u.region||'',category:u.category||'all',query:u.query||''});if(e.target.id==='v5-evidence-audit-export')downloadText('pokemmo-source-evidence-audit.json',JSON.stringify(q,null,2),'application/json');else downloadText('pokemmo-source-evidence-checklist.txt',A.evidenceAuditText(q),'text/plain')
});

function evidenceArchivePanel(){
 const q=V5Atlas.gameplayEvidenceArchive(rs),s=q.summary;
 if(!s.areas)return '';
 return details('Compact reviewed evidence archive','<p>Preserve already extracted map observations, transition timestamps, roster references and item records without saving the original videos. This export contains no raw video, map artwork or personal completion data; unverified source records remain labeled.</p><p>'+esc(s.areas+' areas · '+s.clips+' clips · '+s.observations+' observations · '+s.transitions+' transitions · '+s.floorGaps+' missing consecutive floor links')+'</p>'+q.areas.flatMap(a=>a.floorGaps.map(g=>'<p>'+esc(a.name+' · '+g.from+' → '+g.to+' · '+g.status)+'</p>')).join('')+'<button type="button" id="v5-evidence-archive-export">Export reviewed evidence (JSON)</button>','v5-evidence-archive');
}
document.addEventListener('click',e=>{if(e.target.id==='v5-evidence-archive-export'){downloadText('pokemmo-reviewed-gameplay-evidence.json',JSON.stringify(V5Atlas.gameplayEvidenceArchive(rs),null,2),'application/json');return}const b=e.target.closest('[data-area-evidence-export]');if(!b)return;const r=rs.find(x=>x.id===b.dataset.areaEvidenceExport);if(r?.gameplayEvidence)downloadText('pokemmo-evidence-'+r.id.replace(':','-')+'.json',JSON.stringify(V5Atlas.gameplayEvidenceArchive(rs,{areaId:r.id}),null,2),'application/json');});
function platformLatticeLibraryPanel(routeId){
 const q=V5Atlas.platformLatticeCandidate(routeId,1,1);if(!q)return '';
 return details('Conditional one-tile movement illustration','<p>'+esc(q.notice)+'</p>'+V5Atlas.platformLatticeSvg(q)+'<p>For alternative horizontal and vertical movement counts, open the map atlas. No walking grid has been inferred.</p>','v5-platform-lattice-reference');
}
function recordedMotionLibraryPanel(routeId){
 const q=V5Atlas.recordedMotionScale(routeId);if(!q)return '';const m=V5Atlas.recordedPlatformMovement(routeId);
 return details('Measured movement reference — B1F','<p>'+esc(q.clip+' · '+q.frameWidth+' × '+q.frameHeight+' · '+q.fps+' fps. '+q.note)+'</p>'+q.rows.map(x=>'<details><summary>'+esc(x.first+'–'+x.last+'s · '+x.axis+' camera offset '+x.minPixels+'–'+x.maxPixels+'px')+'</summary>'+x.offsets.map(f=>'<p>'+esc(f.feature+' · dx '+f.dx+' / dy '+f.dy+' px · correlation '+f.minCorrelation.toFixed(3))+'</p>').join('')+'</details>').join('')+'<p>'+esc('Return-to-start residual: '+q.closurePixels.join(', ')+' px across all three templates. Tile count unknown.')+'</p>'+(m?'<details><summary>Perspective-corrected platform movement</summary><p>'+esc(m.note)+'</p><p>'+esc('Mean horizontal '+(m.dx*100).toFixed(2)+'% of patch width · mean vertical '+(m.dy*100).toFixed(2)+'% of patch depth')+'</p>'+m.legs.map(l=>'<p>'+esc(l.first+'–'+l.last+'s · '+l.axis+' · '+(l.spacing*100).toFixed(2)+'% · cross-axis '+(l.crossAxis*100).toFixed(2)+'% · minimum template correlation '+l.minCorrelation.toFixed(3))+'</p>').join('')+m.hypotheses.map(h=>'<p>'+esc('IF '+h.assumedTilesPerLeg+' tile(s) per movement: estimated '+h.estimatedPlatformColumns.toFixed(2)+' × '+h.estimatedPlatformRows.toFixed(2)+' tile spans; not verified')+'</p>').join('')+'</details>':'') ,'v5-recorded-motion-scale-'+routeId);
}
function recordedGroundLibraryPanel(routeId){
 const rows=V5Atlas.recordedGroundGeometry(routeId);if(!rows.length)return '';
 return details('Perspective-corrected local ground patches','<p>Separate ground planes, including one raised platform. Wall faces and stairs are excluded; the platform opening and rim are masked. Each patch is normalized independently. Width-to-height ratio and tile scale are unknown; display aspect ratio is illustrative. Not a walking map.</p>'+rows.map(f=>'<details><summary>'+esc(f.floor+' · '+f.elevation+' · '+f.clip+' @ '+f.at+'s')+'</summary>'+V5Atlas.recordedGroundSvg(f)+'<p>'+esc(f.note)+'</p>'+f.marks.map((m,i)=>'<small>'+esc((i+1)+'. '+m.label)+'</small>').join('')+'</details>').join('')+V5Atlas.recordedGroundComparison(routeId).map(c=>'<details><summary>'+esc(c.floor+' · candidate overlap comparison')+'</summary><p>'+esc(c.note)+'</p>'+c.anchors.map(m=>'<p>'+esc(m.label+' · '+m.kind+' · normalized displacement '+(100*m.delta).toFixed(1)+'%')+'</p>').join('')+'</details>').join('')+V5Atlas.recordedOverlapReadiness(routeId).map(c=>'<p>'+esc(c.floor+' · '+c.status+' · at least '+c.neededFit+' additional fit landmark and '+c.neededCheck+' independent check landmark')+'</p>').join(''),'v5-ground-patches-'+routeId);
}
function recordedGeometryPanel(r){
 const rows=V5Atlas.recordedGeometry(r.id);if(!rows.length)return '';
 return details('Relic Castle — traced chamber geometry','<p>Hand-traced visible surfaces from the original recording frames. Separate views are not stitched. Screen perspective, occlusion and approximate outlines remain; no traversable tile or cardinal direction inferred. Dark background means untraced, not a verified wall.</p>'+rows.map(f=>'<details><summary>'+esc(f.floor+' · '+f.label+' · '+f.clip+' '+f.window.join('–')+'s')+'</summary>'+V5Atlas.recordedGeometrySvg(f)+'<p>'+esc(f.regions.map(p=>p.label).join(' · '))+'</p>'+f.marks.map((m,i)=>'<small>'+esc((i+1)+'. '+m.label)+'</small>').join('')+'</details>').join(''),'v5-recorded-geometry-'+r.id);
}
function recordingFloorPanel(r){
 const q=V5Atlas.recordingFloorReview(r.id);if(!q)return '';
 const time=evidenceTime;
 return details('Area-specific recording coverage','<p>'+esc(q.notice)+'</p><p>'+q.coverage.filter(x=>x.observed).length+'/'+q.coverage.length+' tracked zones observed in this recording batch (not total map completion).</p>'+q.coverage.map(x=>'<details><summary>'+esc(x.zone+' · '+(x.observed?'Observed ('+x.references.length+' samples)':'Not in this recording batch'))+'</summary>'+x.references.map(y=>'<p><b>'+esc(y.clip+' '+time(y.at))+'</b> · '+esc(y.note)+'</p>').join('')+(!x.observed?'<p>Check earlier evidence before requesting more footage.</p>':'')+'</details>').join('')+(q.windows.length?'<h4>Sampled zone-change review windows</h4>'+q.windows.map(x=>{const d=V5Atlas.recordedPassageDetail(x);return '<p>'+esc(x.clip+' '+time(x.start)+'–'+time(x.end)+' · '+x.from+' → '+x.to)+'<small> Review interval only — exact tile coordinates and repeat access unverified.</small></p>'+(d?'<p><b>'+esc(d.mechanism+' · '+d.first+'–'+d.last+'s')+'</b></p><p>'+esc(d.departure)+'</p><p>'+esc(d.arrival)+'</p><small>'+esc(d.direction)+'</small>':'')}).join(''):'')+'<p>These samples never create walking links or mark items and trainers complete.</p>','v5-recording-floor-'+r.id);
}
function decemberRecordingPanel(){return details('December 1 gameplay evidence','<p>Three recordings reviewed at sampled timestamps. Text observations only; no raw footage, player identities, exact coordinates or inferred walkable links. The B5F story exit is not treated as a reusable route.</p>'+V5Atlas.decemberRecordingEvidence.map(c=>'<details><summary>'+esc(c.clip+' · '+c.area)+'</summary>'+c.observations.map(x=>'<div class="vrow"><span>'+esc(evidenceTime(x.at)+' · '+x.zone)+'</span><p>'+esc(x.note)+'</p></div>').join('')+'</details>').join(''),'v5-december-recording-evidence')}
function nextStoryPanel(){const q=V5Atlas.nextStoryCaptureRows(rs);return decemberRecordingPanel()+details('Next storyline map reference targets — Relic Castle','<p>Candidate targets based on the existing source records and recorded summit dialogue. Check accessible evidence first. Only capture during natural progression; no exact tile claims, no postgame replay.</p>'+q.map(t=>'<div class="vrow"><div><b>'+esc(t.id+' · '+t.area+' · '+t.zone)+'</b><small>'+esc(t.status+' · '+t.note)+'</small><p>'+esc(t.action)+'</p></div><button type="button" data-library-route="'+esc(t.route)+'">Open area</button></div>').join('')+'<button type="button" id="v5-next-story-export">Export next-story review targets (TXT)</button>','v5-next-story-targets');}
document.addEventListener('click',e=>{if(e.target.id==='v5-next-story-export')downloadText('pokemmo-next-story-review-targets.txt',V5Atlas.nextStoryCaptureText(V5Atlas.nextStoryCaptureRows(rs)),'text/plain')});
function ownerCapturePanel(){const rows=V5Atlas.ownerCaptureRows(rs,prefs().ownerCaptureStatus||{});return details('Current Unova footage requests — seven-badge snapshot','<p>Source-relative landmarks, not calibrated coordinates. Ten recordings reviewed; seven badges observed. Dragonspiral Tower exterior and floors 1F–7F reviewed; all forward floor connections observed at section level. Owner does not retain phone copies; structured observations are preserved, not raw footage. Review existing evidence first. Status is manual and separate from game progress. Other regions and later Unova areas are deferred for owner recording only.</p>'+rows.map(t=>'<div class="vrow"><div><b>'+esc(t.id+' · '+t.area+' · '+t.zone)+'</b><p>'+esc(t.action)+'</p>'+(t.receiptNote?'<small>'+esc(t.receiptNote)+'</small>':'')+'<label>Evidence status<select data-owner-capture="'+esc(t.id)+'">'+V5Atlas.ownerStatuses.map(s=>'<option'+(s===t.status?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label></div><button type="button" data-library-route="'+esc(t.route)+'">Open area</button></div>').join('')+'<button type="button" id="v5-owner-capture-export">Export footage requests (TXT)</button>','v5-owner-capture');}
document.addEventListener('change',e=>{const id=e.target.dataset.ownerCapture;if(!id)return;try{prefs().ownerCaptureStatus=V5Atlas.ownerCaptureStatus(prefs().ownerCaptureStatus||{},id,e.target.value);rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{if(e.target.id==='v5-owner-capture-export')downloadText('pokemmo-unova-footage-requests.txt',V5Atlas.ownerCaptureText(V5Atlas.ownerCaptureRows(rs,prefs().ownerCaptureStatus||{})),'text/plain')});
function areaDialogue(r,t){
 const rows=(V().drafts.storyDialogueLinksV5||[]).filter(x=>x.routeId===r.id&&(t?x.trainerId===t.id:x.trainerId===null));
 return details('Imported story dialogue clues ('+rows.length+')','<p>Search private story XML by name or a phrase you observed. Saved references identify reviewed text only; they do not establish a battle roster or exact map coordinate.</p>'+rows.map(x=>'<div class="vrow"><div><small>'+esc(x.path+' · '+x.key+' · entry '+x.ordinal)+'</small><p>'+esc(x.evidence)+'</p></div><button type="button" data-area-dialogue="'+esc(JSON.stringify([r.id,t?.id||'',x.key]))+'">Find string</button></div>').join('')+'<button type="button" data-area-dialogue="'+esc(JSON.stringify([r.id,t?.id||'',t?.name||r.name]))+'">Search story files</button>','v5-area-dialogue-'+r.id+(t?.id||''));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-area-dialogue]');if(!b)return;const [rid,tid,q]=JSON.parse(b.dataset.areaDialogue),r=rs.find(x=>x.id===rid);if(!r||tid&&!r.trainers.some(t=>t.id===tid)||typeof v5OpenStoryDialogue!=='function')return;v5OpenStoryDialogue(rid,tid,q)});


function trainerFilter(r){return prefs().trainerFilters?.[r.id]||{}}
function trainerStep(r,id,direction){return A.filteredTrainerStep(r,checks(),id,direction,trainerFilter(r))}
function trainerFloorForm(r,q){
 const f=trainerFilter(r),v=A.areaTrainerFilter(r,checks(),f),opts=[['','All floors'],...v.floors.map(x=>[x,x]),...(v.unknownFloor?[['@unknown','Floor not recorded']]:[])];
 return '<form data-trainer-floor-filter="1">'+grid(select('floor','Trainer floor',opts,f.floor||'')+select('status','Trainer status',[['all','All trainers'],['remaining','Not defeated'],['done','Defeated'],['unknown','Unresolved roster or stage']],f.status||'all'))+'<button type="submit">Filter trainers</button></form><p>'+v.rows.length+' matching trainers · '+v.remaining+' unfinished · '+v.unknownFloor+' without a recorded floor (available under All floors).</p>';
}
document.addEventListener('submit',e=>{if(!e.target.dataset.trainerFloorFilter)return;e.preventDefault();const u=prefs(),r=rs.find(x=>x.id===u.id);if(!r)return;const f=formData(e.target),v=A.areaTrainerFilter(r,checks(),f);(u.trainerFilters??={})[r.id]={floor:f.floor,status:f.status};if(!v.rows.some(t=>t.id===u.prepTrainer))Object.assign(u,{prepTrainer:null,prepStage:'initial',prepStarter:''});save();rerender()});

function hostedAreaLink(r){
 if(!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(r.region)||!r.name||!/^https?:$/.test(globalThis.location?.protocol||''))return '';
 const url='./unova-local-review.html?'+new URLSearchParams({region:r.region,area:r.name});
 return '<p><a class="primary" data-hosted-area-map="'+esc(r.id)+'" href="'+esc(url)+'">Open '+esc(r.region)+' map</a></p>';
}
function areaMapEntry(r){const built=V5BuiltInAreaMaps.available(r.id,V5Atlas,r);return card('Area map',hostedAreaLink(r)+'<p><b>'+(built?'Built-in partial diagram available — no import required.':'No built-in tile image for this area yet.')+'</b> Open the atlas to inspect any reviewed local map. Connection diagrams use bundled reference data.</p><div class="flex">'+(built?'<button type="button" data-library-focus="map">View built-in diagram</button>':'')+(r.id==='unova:anville-town'?'<button type="button" data-library-focus="map">Review historical map evidence</button>':'')+'<button type="button" data-area-atlas="'+esc(r.id)+'">Open local map atlas</button>'+L(r.source.url,'Original area reference')+'</div>')}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-area-atlas],[data-dex-area-map]');if(!b)return;
 const dex=b.hasAttribute('data-dex-area-map'),r=rs.find(x=>x.id===(dex?b.dataset.dexAreaMap:b.dataset.areaAtlas));if(!r)return;
 if(dex){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(V5BuiltInAreaMaps.available(r.id,V5Atlas,r)){
   const u=prefs(),q=A.areaResume(rs,u.areaHistory,u,r.id);
   Object.assign(u,q.next,{areaHistory:q.history,focusMode:'map',focusItemKey:null});save();go('Adventure','Route library');return;
  }
 }
 const u=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};
 u.areaDestination={id:r.id,returnMode:dex||prefs().focusMode==='overview'?'overview':'full'};u.areaPending=true;u.wikiDestination=null;u.wikiPending=false;u.mobileFocus=true;u.mode='none';save();go('Adventure','Map atlas');
});
function npcPrerequisitePanel(r,i){
 const rows=A.npcRewardPrerequisites(rs,r.id,i.id,checks()),groups=[...new Set(rows.map(x=>x.group).filter(Boolean))];
 const summary=groups.map(g=>{const list=rows.filter(x=>x.group===g);return '<p><b>'+esc(list.filter(x=>x.marked).length+' / '+list.length+' required items marked collected')+'</b><small>All listed items in this group are required; checklist status is not proof of possession or redemption.</small></p>'}).join('');
 return summary+rows.map(x=>'<div class="vrow"><div><b>'+esc('Prerequisite: '+x.name)+'</b><small>'+esc(x.region+' · '+x.area+' · '+x.reason)+'</small><small>'+esc(x.status)+'</small>'+L(x.source,'Source')+'</div><button type="button" data-npc-prerequisite="'+esc(JSON.stringify([r.id,i.id,x.key]))+'">Open prerequisite</button>'+npcRouteButton(r,i,x.key)+'</div>').join('');
}
function npcRewardUsePanel(r,i){
 const rows=A.npcRewardUses(rs,r.id,i.id,checks());
 if(!rows.length)return '';
 return '<p><small>Source-listed reward leads; collection is not proof of possession, delivery or access.</small></p>'+rows.map(x=>'<div class="vrow"><div><b>'+esc('Related reward: '+x.name)+'</b><small>'+esc(x.region+' · '+x.area+' · '+x.reason)+'</small><small>'+esc(x.status)+'</small>'+L(x.source,'Source')+'</div><button type="button" data-npc-reward-use="'+esc(JSON.stringify([r.id,i.id,x.key]))+'">Open reward</button>'+npcRouteButton(r,i,x.key)+'</div>').join('');
}
function npcRouteButton(r,i,target){
 return '<button type="button" data-npc-reward-route="'+esc(JSON.stringify([r.id,i.id,target]))+'">Plan travel</button>';
}
function pokemonRewardRequestPanel(r,i){
 return A.pokemonRewardRequests(rs,r.id,i.id).map(q=>'<div><b>Pokémon request</b><p>'+esc(q.condition)+'</p><small>Verify actual eligibility in game; seeing or catching a species does not prove that the requested individual qualifies.</small> '+L(q.source,'Source')+q.species.map(name=>'<p><button type="button" data-pokemon-reward-species="'+esc(JSON.stringify([r.id,i.id,name]))+'">Find '+esc(name)+' in Pokédex</button></p>').join('')+'</div>').join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-pokemon-reward-species]');if(!b||sub!=='Route library')return;
 let v;try{v=JSON.parse(b.dataset.pokemonRewardSpecies)}catch{return}
 if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;
 if(A.pokemonRewardRequests(rs,v[0],v[1]).some(q=>q.species.includes(v[2])))window.v5OpenRequestedSpecies?.(v[2]);
});
function collectibleMilestonePanel(r,i){
 const rows=A.collectibleMilestoneRequirements(rs,r.id,i.id,regionData,p().checks||{});
 return rows.map(q=>q.kind==='gym'
 ?'<div><b>Gym progression requirement</b><p>'+esc(q.marked+' / '+q.milestones.length+' required gym milestones marked complete')+'</p>'+q.milestones.map(m=>'<small>'+esc(m.label+' · '+(m.marked?'Marked complete':'Not marked complete'))+'</small><br>').join('')+'<small>'+esc(q.note)+' Checklist status is not proof of reward eligibility.</small> '+L(q.source,'Source')+'<p><button type="button" data-reward-gym-region="'+esc(q.region)+'">Open regional gym checklist</button></p></div>'
 :'<div><b>Pokédex requirement</b><p>'+esc(q.minimum===null?'Pokédex completion':q.minimum+' '+(q.metric==='unspecified'?'entries (seen or owned unspecified)':q.metric==='owned'?'owned species':'seen species'))+'</p><small>'+esc(q.scope)+' Verify the in-game Pokédex; local national or OT counts are not substituted.</small> '+L(q.source,'Source')+'</div>').join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-reward-gym-region]');if(!b||sub!=='Route library')return;
 const r=rs.find(x=>x.id===prefs().id);if(!r||r.region!==b.dataset.rewardGymRegion||!Object.hasOwn(regionData,r.region))return;
 region=r.region;go('Adventure','Regions');
});
function battleRewardPanel(r,i){
 const condition=A.sourceRewardCondition(r,i.id),label=condition?'<div><b>'+esc(condition.stage==='gym-story'?'Story gym reward':condition.stage==='story'?'Story reward condition':condition.count+(condition.consecutive?' consecutive':'')+' listed battle wins')+'</b><p>'+esc(condition.note)+'</p>'+L(condition.source,'Source')+'</div>':'';
 return label+A.battleRewardPrerequisites(r,i.id,checks()).map(q=>'<div><b>Battle prerequisites</b><p>'+esc(q.marked+' / '+q.trainers.length+' listed fights marked defeated; not proof of reward eligibility.')+'</p><small>'+esc(q.note)+'</small>'+q.trainers.map(t=>'<div class="vrow"><div><b>'+esc(t.name)+'</b><small>'+esc([t.floor,t.marked?'Marked defeated':'Not marked defeated'].filter(Boolean).join(' · '))+'</small></div><button type="button" data-battle-reward-link="'+esc(JSON.stringify([r.id,'items',i.id,t.key]))+'">Open trainer</button></div>').join('')+L(q.source,'Source')+'</div>').join('');
}
function npcTradePanel(r,ownedPanel=()=> ''){
 const rows=A.npcTradeReferences(rs,r.id);if(!rows.length)return '';
 const species=(q,side)=>q[side]?esc(q[side])+' <button type="button" data-npc-trade-species="'+esc(JSON.stringify([r.id,q.id,side,q[side]]))+'">Find '+esc(q[side])+'</button>':'Unresolved';
 return details('NPC trade references ('+rows.length+')','<p>Voluntary exchanges; no automatic trade, item claim or completion. Verify current terms before giving away any Pokémon.</p>'+rows.map(q=>'<div class="vrow"><div><b>'+esc(q.status==='conflict'?'Conflicting source records':q.status==='incomplete'?'Incomplete trade reference':'Source-listed trade')+'</b><p>Offer: '+species(q,'input')+(q.gender?' · '+esc(q.gender)+' required':'')+'</p><p>Receive: '+species(q,'output')+'</p>'+(q.held?'<small>Reported held item: '+esc(q.held)+'</small>':'')+'<p>'+esc(q.location)+'</p>'+L(q.source,'Source')+ownedPanel(r,q)+'</div></div>').join(''),'v5-npc-trades-'+r.id);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-npc-trade-species]');if(!b||sub!=='Route library')return;
 let v;try{v=JSON.parse(b.dataset.npcTradeSpecies)}catch{return}
 if(!Array.isArray(v)||v.length!==4||!v.every(x=>typeof x==='string')||v[0]!==prefs().id||!['input','output'].includes(v[2]))return;
 const q=A.npcTradeReferences(rs,v[0]).find(x=>x.id===v[1]);if(q&&q[v[2]]===v[3])window.v5OpenRequestedSpecies?.(v[3]);
});
function ownedTradeCandidatePanel(r,q){
 const projects=V().drafts.savedBreedingPlansV5||[],data=v5Data('owned'),x=A.npcTradeCandidates(rs,r.id,q.id,data?.records,{consumedIds:[...V5Optimizer.consumedParents(projects).owned],reservedIds:[...V5Optimizer.reservationIndex(projects).owned]});
 let body='<p>'+esc(x.notice)+'</p>';
 if(x.status==='manual-review'||x.status==='no-trade')return '';
 if(x.status==='no-snapshot')return body+v5ReadNotice('owned Pokémon');
 if(x.status!=='compared')return body+'<p>Snapshot unavailable or invalid.</p>';
 body+='<p>Snapshot: '+esc(v5Loaded.owned?.importedAt?timeText(v5Loaded.owned.importedAt):'Import time unknown')+'</p><p>'+esc(x.rows.length+' possible offers · '+x.rows.filter(p=>p.protected).length+' protected or reserved · '+x.excluded+' excluded records')+'</p>';
 body+=x.rows.slice(0,20).map(p=>'<div class="vrow"><div><b>'+esc(p.name+' · Lv '+(p.level??'?'))+'</b><small>'+esc([p.location,p.gender].join(' · '))+'</small>'+p.reasons.map(y=>'<p>'+esc(y)+'</p>').join('')+'</div></div>').join('');
 if(!x.rows.length)body+='<p>No matching records in this snapshot; check your current character in game.</p>';
 if(x.rows.length>20)body+='<small>First 20 candidates shown.</small>';
 return details('Compare your imported Pokémon',body,'v5-npc-trade-owned-'+r.id+'-'+q.id);
}
function nonbattleNPCPanel(r){
 const rows=A.npcInteractionCards(r,checks()),services=A.npcServiceNotes(r);
 const servicePanel=services.length?details('Source-listed services ('+services.length+')','<p>Reference only; verify current availability. These do not create collectible or completion objectives.</p>'+services.map(n=>'<div class="vrow"><div><b>'+esc(n.name)+'</b><small>'+esc(n.location)+'</small><p>'+esc(n.detail)+'</p>'+L(n.source,'Source')+'</div></div>').join(''),'v5-npc-service-notes-'+r.id):'';
 if(!rows.length)return npcTradePanel(r,ownedTradeCandidatePanel)+servicePanel;
 return npcTradePanel(r,ownedTradeCandidatePanel)+servicePanel+details('NPC interactions and services ('+rows.length+')','<p>Source-listed dialogue, services, gifts and story actions. Item-derived leads are not verified individual NPC identities. No automatic story unlock, interaction completion or map pin. Item status uses your existing collectible checklist.</p>'+rows.map(n=>'<div class="vrow"><div><b>'+esc(n.name)+'</b><small>'+esc([n.kind,n.location].filter(Boolean).join(' · '))+'</small><p>'+esc(n.role)+'</p><small>'+esc(n.verification)+'</small>'+(n.source?L(n.source,'Source'):'')+n.linked.map(i=>'<div class="vrow"><div><b>'+esc(i.name)+'</b><small>'+esc([i.floor,i.location,i.status,'Field access: '+i.fieldRequirements,i.note,i.repeat?'Repeat: '+i.repeat+' (timing not established here)':''].filter(Boolean).join(' · '))+'</small></div><button type="button" data-npc-linked-item="'+esc(JSON.stringify([n.id,i.id]))+'">Open collectible</button></div>'+npcPrerequisitePanel(r,i)+battleRewardPanel(r,i)+collectibleMilestonePanel(r,i)+pokemonRewardRequestPanel(r,i)).join('')+(n.unresolved.length?'<small>Unresolved linked item references: '+esc(n.unresolved.join(', '))+'</small>':'')+'</div></div>').join(''),'v5-nonbattle-npcs-'+r.id);
}
document.addEventListener('click',e=>{
 const use=e.target.closest('[data-npc-reward-use]');if(use&&sub==='Route library'){let v;try{v=JSON.parse(use.dataset.npcRewardUse)}catch{return}if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;const hit=A.npcRewardUses(rs,v[0],v[1],checks()).find(x=>x.key===v[2]);if(hit)window.v5OpenAreaCheckpoint(hit.key);return}
 const p=e.target.closest('[data-npc-prerequisite]');if(p&&sub==='Route library'){let v;try{v=JSON.parse(p.dataset.npcPrerequisite)}catch{return}if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;const r=rs.find(x=>x.id===v[0]);if(!r)return;const hit=A.npcRewardPrerequisites(rs,v[0],v[1],checks()).find(x=>x.key===v[2]);if(hit)window.v5OpenAreaCheckpoint(hit.key);return}
 const b=e.target.closest('[data-npc-linked-item]');if(!b||sub!=='Route library')return;
 const r=rs.find(x=>x.id===prefs().id);if(!r)return;
 let v;try{v=JSON.parse(b.dataset.npcLinkedItem)}catch{return}
 if(!Array.isArray(v)||v.length!==2||!v.every(x=>typeof x==='string'))return;
 const n=A.npcInteractionCards(r,checks()).find(x=>x.id===v[0]),i=n?.linked.find(x=>x.id===v[1]);
 if(i)window.v5OpenAreaCheckpoint(i.key);
});
function otherFixedInteractionRefs(r,routeChecks={}){
 const cards=A.npcInteractionCards(r,routeChecks),npcIds=new Set(cards.filter(n=>!n.derived).map(n=>n.id)),linkedItems=new Set(cards.flatMap(n=>n.linked.map(i=>i.id)));
 return A.areaNPCs(r,routeChecks).other.filter(x=>!(x.kind==='NPC'&&npcIds.has(x.entry?.id))&&!(x.kind==='Item interaction reference'&&linkedItems.has(x.entry?.id)));
}
function areaQuickPanel(r){
 const u=prefs(),q=A.areaNPCs(r,checks()),selected=q.trainers.find(t=>t.id===u.prepTrainer),f=u.quickNPC?.[r.id]||{},step=d=>trainerStep(r,selected?.id,d),nav=(d,label)=>'<button type="button" data-quick-npc-step="'+d+'" '+(step(d)?'':'disabled')+'>'+label+'</button>';
 const list='<form data-quick-npc-select="1"><label>Trainer / fixed battle<select name="id"><option value="">Choose a trainer</option>'+(A.areaTrainerFilter(r,checks(),trainerFilter(r)).rows).map(t=>'<option value="'+esc(t.id)+'" '+(selected?.id===t.id?'selected':'')+'>'+esc((t.done?'✓ ':'')+t.name+(t.floor?' · '+t.floor:'')+(t.unresolvedContexts?' · incomplete roster/stage':''))+'</option>').join('')+'</select></label><button type="submit">Open trainer</button></form>';
 const floors=[...new Set(q.trainers.map(t=>t.floor).filter(Boolean))];
 const lookup='<form data-quick-npc-match="1"><label>Exact trainer name (from game or dialogue)<input name="text" maxlength="200" value="'+esc(f.text||'')+'" placeholder="e.g. Lass Janice"></label><label>Floor, if known<select name="floor"><option value="">Any floor</option>'+floors.map(x=>'<option '+(x===f.floor?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><button type="submit">Find trainer</button></form>'+(f.status==='ambiguous'?'<p>More than one match — choose the correct trainer below.</p>':f.status==='unmatched'?'<p>No exact match in this area. Choose manually; no battle has been assumed.</p>':f.status==='matched'?'<small>Matched supplied trainer name, not a live battle confirmation.</small>':'');
 const active=selected?'<h3>'+esc(selected.name)+'</h3>'+(typeof V5ArtUI==='undefined'?'':V5ArtUI.npcAppearance(r,selected.entry))+areaDialogue(r,selected.entry)+'<small>'+esc([selected.floor,selected.location,selected.done?'Marked defeated':'Not marked defeated',selected.stageUnresolved?'Story stage unresolved':'Source-listed initial stage'].filter(Boolean).join(' · '))+'</small><p>'+esc(quickRosterText(r,selected.entry))+'</p>'+(selected.variants?'<p>Starter-dependent team: uses your saved regional starter.</p>':'')+'<div class="flex"><button type="button" data-library-map="'+esc(key(r,'trainers',selected.entry))+'">Find on map</button><button type="button" data-quick-npc-win="'+esc(selected.id)+'">'+(selected.done?'Undo defeated':'Mark defeated')+'</button>'+(!selected.done&&step('next-unfinished')?'<button type="button" data-quick-npc-advance="'+esc(selected.id)+'">Mark defeated & next</button>':'')+'</div>':'<p>Select a trainer or choose Next unfinished. Listing order is not a verified walking path.</p>';
 const otherRefs=otherFixedInteractionRefs(r,checks());
 const other=otherRefs.length?'<details><summary>Other fixed interactions and source references ('+otherRefs.length+')</summary>'+otherRefs.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc([x.kind,x.location,x.detail].filter(Boolean).join(' · '))+'</small></div></div>').join('')+'</details>':'<p>No additional interaction references recorded here. This is not proof there are no NPCs.</p>';
 const areaSelect=areaPicker(r);
 return areaMapEntry(r)+card('Play along · '+esc(r.name),(u.focusMode==='battle'?areaSelect:'')+trainerFloorForm(r,q)+regionalStarterForm(r.region)+'<p>'+q.remaining+' of '+q.trainers.length+' listed trainers remaining · '+q.unknown+' unresolved roster slots</p>'+active+'<div class="flex">'+nav('previous','Previous')+nav('next','Next')+nav('next-unfinished','Next unfinished')+'</div>'+list+'<details><summary>Find by trainer name</summary>'+lookup+'</details>'+observedGroupPrep(r)+nonbattleNPCPanel(r)+other+areaDialogue(r,null)+rewardReviewPanel(r)+starterVariantPanel()+'<small>Manual reference mode. Live chat, automatic position input and confirmed engagement detection are not connected. No trainer or NPC is excluded based on reward.</small>');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-quick-npc-advance]');if(!b)return;const u=prefs(),r=rs.find(x=>x.id===u.id),t=r?.trainers.find(x=>x.id===b.dataset.quickNpcAdvance);if(!t||t.id!==u.prepTrainer||checks()[key(r,'trainers',t)])return;const next=trainerStep(r,t.id,'next-unfinished');if(!next)return;V().routeChecksV5=A.setCompletion(r,'trainers',t.id,checks(),true);quickNPCOpen(next);save()});
function quickNPCOpen(id){const u=prefs(),r=rs.find(x=>x.id===u.id);if(!r?.trainers.some(t=>t.id===id))return;if(!A.areaTrainerFilter(r,checks(),trainerFilter(r)).rows.some(t=>t.id===id))(u.trainerFilters??={})[r.id]={};Object.assign(u,{prepTrainer:id,prepStage:'initial',prepStarter:''});save();rerender()}
document.addEventListener('submit',e=>{if(!e.target.dataset.quickNpcArea)return;e.preventDefault();const id=formData(e.target).area;if(!rs.some(r=>r.id===id))return;openArea(id)});
document.addEventListener('submit',e=>{if(!e.target.dataset.quickNpcSelect&&!e.target.dataset.quickNpcMatch)return;e.preventDefault();const u=prefs(),r=rs.find(x=>x.id===u.id);if(!r)return;const f=formData(e.target);
 if(e.target.dataset.quickNpcSelect){if(r.trainers.some(t=>t.id===f.id))quickNPCOpen(f.id);return}
 const result=A.matchAreaTrainer(r,{text:f.text,floor:f.floor});(u.quickNPC??={})[r.id]={text:f.text||'',floor:f.floor||'',status:result.status};if(result.status==='matched')quickNPCOpen(result.ids[0]);else rerender();
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-quick-npc-step],[data-quick-npc-win]');if(!b)return;const u=prefs(),r=rs.find(x=>x.id===u.id);if(!r)return;
 if(b.dataset.quickNpcStep){const id=trainerStep(r,u.prepTrainer,b.dataset.quickNpcStep);if(id)quickNPCOpen(id);return}
 const t=r.trainers.find(x=>x.id===b.dataset.quickNpcWin);if(!t)return;V().routeChecksV5=A.setCompletion(r,'trainers',t.id,checks(),!checks()[key(r,'trainers',t)]);rerender();
});
let trainerDetailAuditCache=null;
function trainerDetailCoveragePanel(){
 const d=trainerDetailAuditCache??=A.trainerDetailGaps(rs),c=d.counts;
 return details('Trainer moves, abilities and held-item coverage','<p>'+c.knownSlots+' named Pokémon slots · '+c.missingLevel+' unknown levels · '+c.missingMoves+' missing or malformed movesets · '+c.partialMoves+' fewer than four moves listed · '+c.missingAbility+' abilities unrecorded · '+c.missingItem+' items unrecorded · '+c.unlistedRematch+' rematches without later rosters · '+c.unresolvedSections+' unresolved roster sections.</p><p>Fewer than four moves may be legitimate. Explicit no-item entries and valid scaled level ranges count as recorded. Unnamed species are handled by the existing roster audit. Source coverage is not current gameplay verification.</p>'+Object.entries(d.regions).map(([region,z])=>'<p>'+esc(region+' · '+z.missingMoves+' moveset gaps · '+z.missingAbility+' ability gaps · '+z.missingItem+' item gaps · '+z.unlistedRematch+' rematch roster gaps')+'</p>').join('')+'<button type="button" data-trainer-detail-gaps="1">Export detail review (JSON)</button>','v5-trainer-detail-coverage');
}
document.addEventListener('click',e=>{if(e.target.closest('[data-trainer-detail-gaps]'))downloadText('pokemmo-trainer-detail-gaps.json',JSON.stringify(trainerDetailAuditCache??=A.trainerDetailGaps(rs),null,2),'application/json')});
function npcCoveragePanel(){const q=staticNpcCoverage??=A.npcCoverage(rs);return details('NPC coverage and missing data','<p>'+q.trainers+' listed trainers · '+q.completeContexts+'/'+q.rosterContexts+' complete source-listed initial/starter rosters · '+q.unresolvedSlots+' unnamed species slots · '+q.unresolvedLevels+' unknown levels · '+q.unresolvedStages+' trainers with unassigned battle stages · '+q.otherReferences+' other interaction references (not unique NPC count).</p>'+Object.entries(q.regions).map(([region,z])=>'<p>'+esc(region+' · '+z.areas+' areas · '+z.trainers+' trainers · '+z.completeContexts+'/'+z.rosterContexts+' complete listed rosters · '+z.unresolvedSlots+' unnamed species slots · '+z.unresolvedLevels+' unknown levels · '+z.otherReferences+' other references')+'</p>').join('')+'<p>Starter variants count separately; generic placeholders are not counted again. Complete means species and levels listed, not current-patch verification, move completeness, or total NPC coverage. Non-battle NPCs require a dedicated source inventory.</p><button type="button" data-quick-npc-audit="1">Export missing roster and NPC coverage queue</button>','v5-npc-coverage')+trainerDetailCoveragePanel()}
document.addEventListener('click',e=>{if(!e.target.closest('[data-quick-npc-audit]'))return;const rows=rs.map(r=>{const q=A.areaNPCs(r);return {area:r.id,source:r.source?.revision||r.source?.url,trainers:q.trainers.map(t=>({id:t.id,name:t.name,unresolvedSlots:t.unknown,unresolvedLevels:t.unknownLevels,rosterContexts:t.rosterContexts,completeContexts:t.completeContexts,unresolvedContexts:t.unresolvedContexts,stageUnresolved:t.stageUnresolved,location:t.location||null,floor:t.floor||null})),otherReferences:q.other.map(x=>({kind:x.kind,name:x.name,location:x.location})),npcCompleteness:'unverified'}});const gaps=A.trainerRosterGaps(rs),byArea=new Map();for(const gap of gaps.rows){if(!byArea.has(gap.routeId))byArea.set(gap.routeId,[]);byArea.get(gap.routeId).push(gap)}for(const row of rows)row.stageRosterGaps=byArea.get(row.area)||[];downloadText('pokemmo-npc-coverage.json',JSON.stringify(rows,null,2),'application/json')});

function areaAccessSnapshot(){const f=V().drafts.atlasRegionalAccessV5;if(!f?.enabled)return null;return V5TilePath.regionalAccess(f.records||[],p().checks||{},f.flyMaps||[])}
const collectStatus={met:'Listed field requirements met',missing:'Missing listed field access',unknown:'Requirements unresolved',unevaluated:'Access not evaluated',done:'Collected',excluded:'Alternative already selected',conflict:'Conflicting choices'};
function areaRevisitPanel(){const u=prefs(),f=u.areaRevisit||{},snap=areaAccessSnapshot(),rows=V5Locations.revisitAreas(rs,checks(),A,snap,V5HMReference.entries,v5Data('species'),p().dex||{},currentAssignments()).filter(x=>(!f.region||x.region===f.region)&&(!f.status||(f.status==='trainers'?x.trainers:f.status==='hidden'?x.hidden:x[f.status])>0)),page=V5Catalog.page(rows,f.page||0,25);
 return details('Revisit unfinished areas ('+rows.length+')','<p>Listed objectives only; a completed list is not proof that the area is fully explored. Pokémon OT progress is shared across areas, not a separate catch requirement per area. Field access is based on your confirmed regional rules, not merely badge ownership.</p>'+(!snap?'<p>Regional field access evaluation is disabled.</p>':'')+btn('go','Review field access settings','Adventure|Map atlas')+'<form data-area-revisit="1">'+grid(select('region','Region',[['','All regions'],...regions],f.region||'')+select('status','Remaining objective',[['','All unfinished'],['met','Field requirements met'],['missing','Missing field access'],['unknown','Unknown requirements'],['unevaluated','Not evaluated'],['conflict','Conflicting choices'],['trainers','Trainers remaining'],['hidden','Hidden items remaining'],['pokemonRemaining','Pokémon not OT caught'],['pokemonUnseen','Unseen Pokémon'],['pokemonReview','Pokémon needing data review']],f.status||''))+'<button type="submit">Filter</button></form><p>Page '+(page.index+1)+' / '+page.pages+'</p><div class="flex"><button type="button" data-area-revisit-page="'+(page.index-1)+'" '+(page.index===0?'disabled':'')+'>Previous</button><button type="button" data-area-revisit-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button></div>'+page.rows.map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+x.name)+'</b><small>'+esc(x.remaining+' item objectives · '+x.hidden+' hidden records · '+x.trainers+' trainers')+'</small><small>'+esc(x.pokemonRemaining+' listed obtainable Pokémon not OT caught · '+x.pokemonUnseen+' unseen · '+x.pokemonReview+' needing review'+(x.pokemonImported?'':' · import pending'))+'</small><small>'+esc(x.met+' field-ready · '+x.missing+' missing access · '+x.unknown+' unknown · '+x.unevaluated+' unevaluated · '+x.conflict+' conflicts')+'</small></div><button type="button" data-library-route="'+esc(x.id)+'">Open area</button></div>').join(''),'v5-area-revisit')}
document.addEventListener('submit',e=>{if(!e.target.dataset.areaRevisit)return;e.preventDefault();const f=formData(e.target);prefs().areaRevisit={region:f.region,status:f.status,page:0};rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-area-revisit-page]');if(!b)return;const f=prefs().areaRevisit??={};f.page=Math.max(0,Number(b.dataset.areaRevisitPage)||0);rerender()});

let encounterAuditCache=null;
const areaLinks=()=>V().drafts.areaEncounterLinksV5??=[];
function currentAssignments(){const s=v5Data('species'),links=areaLinks(),signature=JSON.stringify(links);if(!encounterAuditCache||encounterAuditCache.s!==s||encounterAuditCache.owner!==state.current||encounterAuditCache.signature!==signature)encounterAuditCache={s,owner:state.current,signature,q:V5Locations.encounterAssignments(rs,s,links)};return encounterAuditCache.q}
function currentEncounterAudit(){return currentAssignments().audit}
function reviewEncounterLinkForm(x){
 const current=currentAssignments().byKey.get(x.key),saved=areaLinks().find(y=>y.key===x.key),options=rs.filter(r=>r.region.toLowerCase()===x.region.toLowerCase()).map(r=>[r.id,r.name]);
 return '<small>'+esc(current?'Assigned: '+(rs.find(r=>r.id===current)?.name||current):'Not assigned to area totals')+'</small>'+(saved?'<p>'+esc('Saved evidence: '+saved.evidence)+'</p><button type="button" data-area-link-remove="'+esc(x.key)+'">Remove reviewed link</button>':'')+details('Review exact area link','<form data-area-link-review="1"><input type="hidden" name="key" value="'+esc(x.key)+'">'+select('route','Confirmed area',[['','Choose area'],...options],saved?.routeId||current||'')+field('evidence','Evidence / location observation',saved?.evidence||'','text','required maxlength="300"')+'<label class="check"><input type="checkbox" name="confirmed" required> I confirmed this exact same-region location.</label><button type="submit">Save reviewed area link</button></form>','v5-area-link-'+x.key);
}
document.addEventListener('submit',e=>{if(!e.target.dataset.areaLinkReview)return;e.preventDefault();try{const f=formData(e.target),record=V5Locations.reviewedLocationLink(rs,currentEncounterAudit(),f.key,f.route,f.evidence,f.confirmed===true);V().drafts.areaEncounterLinksV5=areaLinks().filter(x=>x.key!==record.key).concat(record);save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-area-link-remove]');if(!b)return;V().drafts.areaEncounterLinksV5=areaLinks().filter(x=>x.key!==b.dataset.areaLinkRemove);save();rerender()});

function areaEncounterAuditPanel(){const q=currentEncounterAudit(),f=prefs().areaEncounterAudit||{},rows=q.rows.filter(x=>(!f.region||x.region===f.region)&&(f.status==='all'||x.status===(f.status||'unmatched'))),page=V5Catalog.page(rows,f.page||0,25);
 return details('Imported encounter location coverage','<p>Exact unique matches are included automatically. Ambiguous or unmatched names are excluded from area totals until reviewed; all imported encounters remain accessible in Location atlas. Confirm a link only with direct evidence.</p><p>'+q.counts.matched+' matched · '+q.counts.ambiguous+' ambiguous · '+q.counts.unmatched+' unmatched location groups · '+q.invalid+' rows missing location identity</p><p>'+currentAssignments().stale.length+' stale or conflicting saved links. '+areaLinks().length+' saved review records.</p>'+(!q.imported?btn('go','Import Pokédex data','Settings|Game exports'):'')+btn('go','Open Location atlas','Adventure|Location atlas')+'<form data-area-encounter-audit="1">'+grid(select('region','Region',[['','All regions'],...regions],f.region||'')+select('status','Match status',[['unmatched','Unmatched'],['ambiguous','Ambiguous'],['matched','Matched'],['all','All']],f.status||'unmatched'))+'<button type="submit">Filter</button></form><p>Page '+(page.index+1)+' / '+page.pages+'</p><div class="flex"><button type="button" data-area-audit-page="'+(page.index-1)+'" '+(page.index===0?'disabled':'')+'>Previous</button><button type="button" data-area-audit-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button></div>'+page.rows.map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+(x.full||x.base))+'</b><small>'+esc(x.status+' · '+x.species+' species · '+x.rows+' encounter rows · '+x.methods.join(', '))+'</small><small>'+esc(x.base&&x.base!==x.full?'Base: '+x.base:'')+'</small>'+x.candidates.map(id=>'<button type="button" data-library-route="'+esc(id)+'">'+esc(rs.find(r=>r.id===id)?.name||id)+'</button>').join('')+reviewEncounterLinkForm(x)+'</div></div>').join('')+'<button type="button" data-area-audit-export="1">Export location coverage audit</button>','v5-area-encounter-audit')}
document.addEventListener('submit',e=>{if(!e.target.dataset.areaEncounterAudit)return;e.preventDefault();const f=formData(e.target);prefs().areaEncounterAudit={region:f.region,status:f.status,page:0};rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-area-audit-page],[data-area-audit-export]');if(!b)return;if(b.dataset.areaAuditExport){downloadText('pokemmo-encounter-location-coverage.json',JSON.stringify(currentEncounterAudit(),null,2),'application/json');return}const f=prefs().areaEncounterAudit??={};f.page=Math.max(0,Number(b.dataset.areaAuditPage)||0);rerender()});

// Shared by Route Library and Playthrough; not an encounter or completion control.
window.v5AreaNonwildPanel=function(r){
 const read=()=>A.areaNonwildAcquisition(rs,r.id,v5Data('species'),p().dex||{},typeof V5Fossils==='undefined'?null:V5Fossils,typeof V5FossilRevivalEvidence==='undefined'?null:V5FossilRevivalEvidence);
 const rows=read();if(!rows.length)return '';
 const methods={gift:'Gift',egg:'Gift egg',starter:'Starter choice',purchase:'NPC purchase',trade:'NPC trade','fossil-pickup':'Fossil pickup','fossil-revival':'Fossil revival'};
 const status={'ot-recorded':'OT marked','seen-recorded':'Seen; OT not marked','not-marked':'Not marked seen or OT','unresolved':'Species identity unresolved'};
 return details('Other Pokémon acquisition opportunities ('+rows.length+')','<p>Advisory references only. These are not wild encounters, mandatory catches or additional checklist objectives. A gift, trade, egg or fossil does not automatically satisfy OT or shiny rules. Verify availability and access in game.</p>'+rows.map(q=>'<div class="vrow"><div><b>'+esc(q.name+' · '+methods[q.method])+'</b><small>'+esc(status[q.dexStatus]+(q.obtainable===false?' · Not marked obtainable in export':''))+'</small><p>'+esc(q.detail)+'</p><small>'+esc(q.status==='source-listed'?'Source-listed; current availability unverified':'Incomplete or prose reference; review in game')+'</small>'+L(q.source,'Source')+'</div><button type="button" data-area-nonwild-species="'+esc(JSON.stringify([r.id,q.id,q.name]))+'">Pokédex</button>'+(q.itemKey?'<button type="button" data-area-nonwild-item="'+esc(JSON.stringify([r.id,q.id,q.itemKey]))+'">Collectible reference</button>':'')+'</div>').join(''),'v5-area-nonwild-'+r.id);
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-area-nonwild-species],[data-area-nonwild-item]');if(!b||!['Route library','Playthrough'].includes(sub))return;
 let v;try{v=JSON.parse(b.dataset.areaNonwildSpecies??b.dataset.areaNonwildItem)}catch{return}
 if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string'))return;
 const active=sub==='Route library'?prefs().id:window.v5ChallengeContext?.()?.route?.id;if(v[0]!==active)return;
 const q=A.areaNonwildAcquisition(rs,v[0],v5Data('species'),p().dex||{},typeof V5Fossils==='undefined'?null:V5Fossils,typeof V5FossilRevivalEvidence==='undefined'?null:V5FossilRevivalEvidence).find(q=>q.id===v[1]);
 if(!q)return;
 if(b.dataset.areaNonwildSpecies!==undefined&&q.name===v[2])window.v5OpenRequestedSpecies?.(q.name);
 else if(b.dataset.areaNonwildItem!==undefined&&q.itemKey&&q.itemKey===v[2])window.v5OpenAreaCheckpoint?.(q.itemKey);
});
function areaCollectPanel(r){
 const u=prefs(),f=u.areaCollect?.[r.id]||{},q=V5Locations.areaCollection(r,v5Data('species'),p().dex||{},checks(),A,currentAssignments()),methods=[...new Set(q.pokemon.flatMap(p=>p.rows.map(x=>x.method)).filter(Boolean))].sort(),kinds=[...new Set(q.items.map(x=>x.item.kind))].sort(),seasons=[...new Set(q.pokemon.flatMap(p=>p.rows.map(x=>x.season)).filter(Boolean))].sort(),ready=V5Locations.collectionReadiness(r,checks(),A,areaAccessSnapshot(),V5HMReference.entries),byItem=new Map(ready.rows.map(x=>[x.item.id,x])),z=V5Locations.filterAreaCollection(q,{...f,readiness:ready}),itemFloors=[...new Set(q.items.map(x=>x.item.floor).filter(Boolean))].sort();
 const form='<form data-area-collect="1">'+grid(select('dex','Pokédex filter',[['all','All listed Pokémon'],['missing','Not OT caught'],['unseen','Not seen'],['ot','OT caught'],['unknown','Unlinked species']],f.dex||'all')+select('method','Encounter method',[['','All methods'],...methods],f.method||'')+field('query','Pokémon name',f.query||'')+select('condition','Documented condition',[['all','All'],['lure','Lure'],['weather','Weather'],['season','Seasonal'],['time','Time'],['special','Swarm / phenomenon'],['horde','Horde']],f.condition||'all')+select('season','Recorded season',[['','Any'],...seasons],f.season||'')+select('horde','Horde size',[['all','All'],['any','Hordes only'],['3','3×'],['5','5×']],f.horde||'all')+select('items','Item category',[['all','All items'],...kinds],f.items||'all')+select('itemStatus','Item progress',[['all','All'],['remaining','Remaining'],['done','Collected'],['repeatable','Repeatable']],f.itemStatus||'all')+select('itemFloor','Collectible floor',[['','All floors'],...itemFloors,...(q.items.some(x=>!x.item.floor)?[['@unknown','Floor not recorded']]:[])],f.itemFloor||'')+select('itemAccess','Field access status',[['all','All'],...Object.entries(collectStatus)],f.itemAccess||'all'))+'<button type="submit">Apply filters</button></form>';
 const condition=x=>typeof x.value==='object'?JSON.stringify(x.value):String(x.value);
 const pokemon=z.pokemon.map(p=>'<div class="vrow"><div>'+(typeof V5ArtUI==='undefined'||p.id===null?'':V5ArtUI.areaSpecies(p.id))+'<b>'+esc(p.name)+'</b>'+(typeof V5ShinyTiers==='undefined'?'':V5ShinyTiers.badge(p.name))+'<small>'+esc(p.id===null?'Species ID not linked':p.ot?'OT caught':p.seen?'Seen, not OT caught':'Not marked seen or OT caught')+(p.obtainable===false?' · not marked obtainable':'')+'</small>'+p.rows.map(x=>'<p>'+esc([x.location,x.method||'Method unknown',x.levelMin===null?'Level unknown':'Lv '+x.levelMin+(x.levelMax!==null&&x.levelMax!==x.levelMin?'–'+x.levelMax:''),x.season?'Season: '+x.season:'Season unspecified',x.hordes.length?'Listed hordes: '+x.hordes.join('× / ')+'×':''].filter(Boolean).join(' · '))+'<br><small>'+esc('Morning / day / night: '+x.rarity.map(v=>v??'Unknown').join(' / '))+'</small><br><small>'+esc(x.conditions.map(c=>c.key+': '+condition(c)).join(' · ')||'Additional lure/weather/other conditions not specified')+'</small><br><small>'+esc(x.source)+'</small>'+(p.id!==null&&x.source==='Imported Pokédex'?'<br><button type="button" data-area-hunt-row="'+esc(JSON.stringify([p.id,x.location,x.method||'']))+'">Find this encounter zone</button>':'')+'</p>').join('')+'</div>'+(p.id===null?'':'<div><button type="button" data-area-dex="'+p.id+':seen">'+(p.seen?'Undo seen':'Mark seen')+'</button><button type="button" data-area-dex="'+p.id+':ot">'+(p.ot?'Undo OT':'Mark OT caught')+'</button><button type="button" data-area-species="'+p.id+'">Pokémon details</button></div>')+'</div>').join('');
 const items=z.items.map(x=>{const i=x.item,g=byItem.get(i.id),req=x.access.options.map(a=>a.join(' + ')||'No field move listed').join(' OR ');return '<div class="vrow"><div>'+(typeof V5ArtUI==='undefined'?'':V5ArtUI.areaItem(i))+'<label class="check"><input type="checkbox" data-library-kind="items" data-library-routeid="'+esc(r.id)+'" data-library-entry="'+esc(i.id)+'" '+(x.done?'checked':'')+'>'+esc(i.name)+'</label><small>'+esc([i.kind,i.floor,i.location,i.quantity==null?'Quantity unknown':'×'+i.quantity,i.identityUnknown?'Identity unresolved':'',req||x.access.status,i.note,i.repeat?'Repeat: '+i.repeat:'',x.conflict?'Conflicting alternative choices':x.excluded?'Alternative already selected':''].filter(Boolean).join(' · '))+'</small><small>'+esc(collectStatus[g.status])+'</small>'+(g.status==='missing'?g.missing.map((a,j)=>'<p>'+esc('Option '+(j+1)+': '+a.map(y=>[y.ability,...y.missing,y.location?'Acquisition reference: '+y.location:'',y.badge?'Badge reference: '+y.badge:'',y.referenceStatus?'Source status: '+y.referenceStatus:''].filter(Boolean).join(' · ')).join('; '))+'</p>').join(''):'') +npcRewardUsePanel(r,i)+npcPrerequisitePanel(r,i)+battleRewardPanel(r,i)+collectibleMilestonePanel(r,i)+pokemonRewardRequestPanel(r,i)+'</div><button type="button" data-library-map="'+esc(key(r,'items',i))+'">Find on map</button></div>'}).join('');
 return card('Area completion · '+esc(r.name),collectionPresets(r)+'<p>'+q.objectives.itemObjectivesDone+'/'+q.objectives.itemObjectives+' listed item objectives · '+q.hiddenDone+'/'+q.hidden+' hidden items · '+q.objectives.repeatableCollected+'/'+q.objectives.repeatable+' repeatable sources collected at least once</p><p>'+q.seen+' seen · '+q.ot+' OT caught · '+q.missing+' not marked OT caught · '+q.untracked+' unlinked species · '+q.pokemon.length+' listed Pokémon</p><p>'+ready.counts.met+' item objectives with listed field requirements met · '+ready.counts.missing+' missing access · '+ready.counts.unknown+' unknown · '+ready.counts.unevaluated+' unevaluated · '+ready.counts.conflict+' conflicting choices</p>'+(!ready.evaluated?btn('go','Enable confirmed regional access','Adventure|Map atlas'):'')+(!q.imported?'<p>Import official Pokédex Data for the full local encounter list. Source-only lure references may still appear.</p>'+btn('go','Import Pokédex data','Settings|Game exports'):'<p>Pokédex progress uses your existing character checklist, not live game status. Unique exact region and area matches, or manually reviewed same-region links, are included. Ambiguous names await review.</p>')+details('Collectibles and local Pokémon — filters',form,'v5-area-collect-filters')+details('Items and hidden collectibles ('+z.items.length+')',items||'<p>No matching listed items. Coverage may be incomplete.</p>','v5-area-collect-items') +details('Pokémon and catching requirements ('+z.pokemon.length+')',(pokemon&&typeof V5ShinyOdds!=='undefined'?V5ShinyOdds.badge()+'<small>Special encounter methods, including Safari, have no verified odds in this planner.</small>':'')+pokemon||'<p>No matching encounter references. This does not establish that the area has no encounters.</p>','v5-area-collect-pokemon')+window.v5AreaNonwildPanel(r)+'<small>Source coverage is incomplete. Weather, lure, time and access are displayed only where documented; no live availability or exact map tile is inferred.</small>');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.areaCollect)return;e.preventDefault();const u=prefs(),r=rs.find(x=>x.id===u.id);if(!r)return;const f=formData(e.target);(u.areaCollect??={})[r.id]={dex:f.dex,method:f.method,query:f.query,items:f.items,itemStatus:f.itemStatus,condition:f.condition,season:f.season,horde:f.horde,itemFloor:f.itemFloor,itemAccess:f.itemAccess};save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-area-dex],[data-area-hunt-row],[data-area-species]');if(!b)return;const r=rs.find(x=>x.id===prefs().id);if(!r)return;const q=V5Locations.areaCollection(r,v5Data('species'),p().dex||{},checks(),A,currentAssignments());
 const hunt=b.dataset.areaHuntRow?JSON.parse(b.dataset.areaHuntRow):null;const [id,k]=String(b.dataset.areaDex||b.dataset.areaSpecies||hunt?.[0]).split(':'),n=Number(id),s=q.pokemon.find(x=>x.id===n);if(!s)return;
 if(b.dataset.areaDex){if(!['seen','ot'].includes(k))return;const d=(p().dex??={})[n]??={};d[k]=!d[k];if(k==='ot'&&d.ot)d.seen=true;if(k==='seen'&&!d.seen)d.ot=false;save();rerender();return}
 if(b.dataset.areaSpecies){V().ui.referenceV5={kind:'species',q:'',page:0,filter:'all',selected:n};go('Adventure','Linked reference');return}
 if(!hunt||!s.rows.some(x=>x.source==='Imported Pokédex'&&x.location===hunt[1]&&(x.method||'')===hunt[2]))return;V().ui.atlasHuntV5={query:'',region:r.region,area:hunt[1],method:hunt[2],horde:'all',season:'',speciesId:n};V().ui['detail:v5atlas-hunt']=true;go('Adventure','Map atlas');
});




function trainerRewardPanel(r,t){
 const rows=A.trainerRewardReferences(r,t.id,checks()),leads=A.trainerRematchRewardLeads(r,t.id);if(!rows.length&&!leads.length)return '';
 return (rows.length?'<h3>Related battle rewards</h3>'+rows.map(q=>'<div class="vrow"><div><b>'+esc(q.name)+'</b><small>'+esc(q.marked+' / '+q.trainers.length+' listed fights marked defeated. '+q.note)+'</small>'+L(q.source,'Source')+'</div><button type="button" data-battle-reward-link="'+esc(JSON.stringify([r.id,'trainers',t.id,q.key]))+'">Open reward</button></div>').join(''):'')+(leads.length?'<h3>Unverified rematch reward leads</h3>'+leads.map(q=>'<div class="vrow"><div><b>'+esc(q.name)+'</b><small>'+esc(q.note)+'</small>'+L(q.source,'Source')+'</div><button type="button" data-battle-reward-link="'+esc(JSON.stringify([r.id,'rematch-lead',t.id,q.key]))+'">Open reward reference</button></div>').join(''):'');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-battle-reward-link]');if(!b||sub!=='Route library')return;
 let v;try{v=JSON.parse(b.dataset.battleRewardLink)}catch{return}
 if(!Array.isArray(v)||v.length!==4||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;
 const matches=rs.filter(r=>r.id===v[0]);if(matches.length!==1)return;const r=matches[0];
 const target=v[1]==='items'?A.battleRewardPrerequisites(r,v[2],checks()).some(q=>q.trainers.some(t=>t.key===v[3])):v[1]==='trainers'?A.trainerRewardReferences(r,v[2],checks()).some(q=>q.key===v[3]):v[1]==='rematch-lead'&&A.trainerRematchRewardLeads(r,v[2]).some(q=>q.key===v[3]);
 if(target)window.v5OpenAreaCheckpoint(v[3]);
});
function ownedRequestCandidatePanel(r,i){
 if(!A.pokemonRewardRequests(rs,r.id,i.id).length)return '';
 const projects=V().drafts.savedBreedingPlansV5||[],data=v5Data('owned'),q=A.pokemonRequestCandidates(rs,r.id,i.id,data?.records,v5Data('species')||[],{consumedIds:[...V5Optimizer.consumedParents(projects).owned],reservedIds:[...V5Optimizer.reservationIndex(projects).owned]});
 let body='<p>'+esc(q.notice)+'</p>';
 if(q.status==='manual-review')return body;
 if(q.status==='no-snapshot')return body+v5ReadNotice('owned Pokémon');
 if(q.status!=='compared')return body+'<p>Snapshot unavailable or invalid.</p>';
 body+='<p>Snapshot: '+esc(v5Loaded.owned?.importedAt?timeText(v5Loaded.owned.importedAt):'Import time unknown')+'</p><p>'+esc(q.matched+' attribute matches · '+q.review+' review candidates · '+q.excluded+' excluded records')+'</p>';
 if(q.group)body+='<p>'+esc('Male Combee: '+(q.group.male?'recorded':'not found')+' · Female Combee: '+(q.group.female?'recorded':'not found')+'; verify both individuals in game.')+'</p>';
 body+=q.rows.slice(0,20).map(x=>'<div class="vrow"><div><b>'+esc(x.name+' · Lv '+(x.level??'?'))+'</b><small>'+esc([x.location,x.gender,x.evTotal!=null?'EV total '+x.evTotal:'',x.status==='attribute-match'?'Snapshot attribute match':'Manual review'].filter(Boolean).join(' · '))+'</small>'+x.reasons.map(y=>'<p>'+esc(y)+'</p>').join('')+'</div></div>').join('');
 if(!q.rows.length)body+='<p>No matching records found in this snapshot; this is not proof you lack a qualifying Pokémon.</p>';
 if(q.rows.length>20)body+='<small>First 20 candidates shown.</small>';
 return details('Compare your imported Pokémon',body,'v5-npc-request-owned-'+r.id+'-'+i.id);
}
function referenceItemPanel(r){
 const u=prefs(),x=A.checkpoint(rs,u.focusItemKey);if(!x||x.route.id!==r.id||x.kind!=='items')return '';
 const i=x.entry,z=V5Locations.collectionReadiness(r,checks(),A,areaAccessSnapshot(),V5HMReference.entries).rows.find(y=>y.item.id===i.id);
 if(!z)return '';
 return card('Selected collectible · '+esc(i.name),'<p>'+esc([i.kind,i.floor,i.location,i.quantity==null?'Quantity unknown':'×'+i.quantity,i.note,i.repeat?'Repeat: '+i.repeat:''].filter(Boolean).join(' · '))+'</p><p>'+esc(collectStatus[z.status]||z.status)+'</p><p>'+esc(z.access.options.map(a=>a.join(' + ')||'No field move listed').join(' OR ')||z.access.status)+'</p>'+z.missing.map(a=>'<p>'+esc(a.map(y=>[y.ability,...y.missing,y.location?'Acquisition: '+y.location:'',y.badge?'Badge: '+y.badge:''].filter(Boolean).join(' · ')).join('; '))+'</p>').join('')+'<label class="check"><input type="checkbox" data-library-kind="items" data-library-routeid="'+esc(r.id)+'" data-library-entry="'+esc(i.id)+'" '+(z.done?'checked':'')+'>'+esc(z.done?'Collected — uncheck to undo':'Confirm collected')+'</label><div class="flex"><button type="button" data-library-map="'+esc(x.key)+'">Find on map</button><button type="button" data-library-item-clear="1">Close selection</button>'+npcRouteButton(r,i,x.key)+'</div>'+dec03ItemPanel(r,i)+npcRewardUsePanel(r,i)+npcPrerequisitePanel(r,i)+battleRewardPanel(r,i)+collectibleMilestonePanel(r,i)+pokemonRewardRequestPanel(r,i)+ownedRequestCandidatePanel(r,i)+'<small>Checklist status is shared with linked map objectives. Selecting a reference never records collection.</small>');
}
// Reference travel must not assume the currently browsed area is the player's location.
function collectibleTravelDraft(v,source,planner){
 if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||v[0]!==source.id)return null;
 const originKey=JSON.stringify([v[0],'items',v[1]]),target=v[2],origin=A.checkpoint(rs,originKey);
 if(!origin||origin.entry.identityUnknown===true||rs.filter(r=>r.id===v[0]).length!==1||source.items.filter(i=>i.id===v[1]).length!==1)return null;
 const direct=originKey===target&&prefs().focusItemKey===originKey;
 if(!direct&&![...A.npcRewardPrerequisites(rs,v[0],v[1],checks()),...A.npcRewardUses(rs,v[0],v[1],checks())].some(x=>x.key===target))return null;
 const x=A.checkpoint(rs,target);if(!x||x.kind!=='items'||x.entry.identityUnknown===true||x.route.items.filter(i=>i.id===x.entry.id).length!==1)return null;
 const d=V5WikiNavigation.destination(rs,x.route.id,x.entry.floor||'');if(!d)return null;
 const node=V5PathGraph.key(d.region,d.name);
 return {...planner,manual:Array.isArray(planner?.manual)?planner.manual:[],includeManual:planner?.includeManual!==false,from:'',to:node,unlocked:[],zones:[],wikiDestination:{id:d.id,floor:d.floor,kind:'collectible'}};
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-npc-reward-route]');if(!b||sub!=='Route library')return;
 let v;try{v=JSON.parse(b.dataset.npcRewardRoute)}catch{return}
 const source=rs.find(r=>r.id===prefs().id);if(!source)return;
 const next=collectibleTravelDraft(v,source,V().drafts.pathGraphV5);if(!next)return;
 V().drafts.pathGraphV5=next;save();go('Adventure','Map connections');
});
document.addEventListener('click',e=>{if(!e.target.closest('[data-library-item-clear]'))return;delete prefs().focusItemKey;save();rerender()});
window.v5OpenAreaReference=function(id){
 if(!rs.some(r=>r.id===id))return false;
 const u=prefs(),q=A.areaResume(rs,u.areaHistory,u,id);
 Object.assign(u,q.next,{areaHistory:q.history,focusMode:'full',focusItemKey:null});save();go('Adventure','Route library');return true;
};
window.v5OpenBuiltInAreaMap=function(id,{fromAtlas=false}={}){
 const r=rs.find(r=>r.id===id);if(!r||!V5BuiltInAreaMaps.available(id,V5Atlas,r))return false;
 const u=prefs(),q=A.areaResume(rs,u.areaHistory,u,id);
 Object.assign(u,q.next,{areaHistory:q.history,focusMode:'map',focusItemKey:null});
 if(fromAtlas&&V().ui.atlasV5?.areaDestination?.id===id)u.builtInAtlasReturn=id;else delete u.builtInAtlasReturn;
 save();go('Adventure','Route library');return true;
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-atlas-return]');if(!b||sub!=='Route library')return;const u=prefs(),id=b.dataset.libraryAtlasReturn;if(u.id!==id||u.builtInAtlasReturn!==id||V().ui.atlasV5?.areaDestination?.id!==id)return;delete u.builtInAtlasReturn;delete V().ui.atlasV5.areaDestination.directDiagram;save();go('Adventure','Map atlas');});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-library-map-search-return]');if(!b||sub!=='Route library')return;
 const u=prefs(),id=b.dataset.libraryMapSearchReturn,atlas=V().ui.atlasV5;
 if(u.id!==id||u.focusMode!=='map'||u.builtInAtlasReturn!==id||atlas?.areaDestination?.id!==id||atlas.areaDestination.returnMode!=='map-search'||typeof window.v5ReturnMapSearch!=='function')return;
 delete u.builtInAtlasReturn;atlas.areaDestination=null;atlas.areaPending=false;save();window.v5ReturnMapSearch(id);
});
window.v5OpenAreaWorkspace=function(id){
 if(!rs.some(r=>r.id===id))return false;
 const u=prefs(),q=A.areaResume(rs,u.areaHistory,u,id);
 Object.assign(u,q.next,{areaHistory:q.history,focusMode:'overview',focusItemKey:null});save();go('Adventure','Route library');return true;
};
window.v5OpenAreaCheckpoint=function(key,{stage}={}){
 const x=A.checkpoint(rs,key);if(!x)return false;
 const u=prefs(),q=A.areaResume(rs,u.areaHistory,u,x.route.id);
 Object.assign(u,q.next,{areaHistory:q.history,focusMode:x.kind==='trainers'?'battle':'collect',focusItemKey:x.kind==='items'?x.key:null});
 if(x.kind==='trainers'){if(!A.areaTrainerFilter(x.route,checks(),trainerFilter(x.route)).rows.some(t=>t.id===x.entry.id))(u.trainerFilters??={})[x.route.id]={};Object.assign(u,{prepTrainer:x.entry.id,prepStage:stage&&A.battleStages(x.entry).some(z=>z.id===stage)?stage:'initial',prepStarter:''})}
 save();go('Adventure','Route library');return true;
};

function openArea(id,override=null){
 const u=prefs(),q=A.areaResume(rs,u.areaHistory,u,id);
 Object.assign(u,q.next,override||{});
 const r=rs.find(x=>x.id===id);if(u.prepTrainer&&!A.areaTrainerFilter(r,checks(),trainerFilter(r)).rows.some(t=>t.id===u.prepTrainer))(u.trainerFilters??={})[id]={};
 u.areaHistory=q.history;save();rerender();
}
function resumePanel(r){
 const u=prefs(),anchor=r?.id||(u.areaHistory||[]).find(x=>rs.some(a=>a.id===x?.id))?.id,q=anchor?A.areaResume(rs,u.areaHistory,u,anchor):{history:[]},recent=q.history.filter(x=>x.id!==r?.id),f=u.trainerLookup||{},matches=f.text?A.areaTrainerLookup(rs,f):[];
 const rows=matches.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc([x.region,x.area,x.floor,x.stageUnresolved?'Stage unresolved':''].filter(Boolean).join(' · '))+'</small></div><button type="button" data-library-lookup-open="'+esc(JSON.stringify([x.routeId,x.trainerId]))+'">Open trainer</button></div>').join('');
 return details('Recent areas & find a trainer','<p>Resume the last selected trainer in a previously opened area. These are reference locations, not tracked player positions.</p>'+recent.map(x=>{const a=rs.find(r=>r.id===x.id),t=a.trainers.find(t=>t.id===x.prepTrainer);return '<div class="vrow"><span>'+esc(a.region+' · '+a.name+(t?' · '+t.name:''))+'</span><button type="button" data-library-route="'+esc(a.id)+'">Resume</button></div>'}).join('')+(!recent.length?'<small>No previous area saved yet.</small>':'')+'<form data-library-lookup="1">'+field('text','Exact trainer name',f.text||'')+select('region','Region',[['','All regions'],...regions],f.region||'')+field('floor','Floor (optional)',f.floor||'')+'<button type="submit">Find trainer</button></form>'+(f.text?'<p>'+matches.length+' exact matches. Select the correct area and trainer; no match automatically records a battle.</p>'+rows:'')+'<small>Unknown floors remain eligible for review. Name or aliases must match exactly.</small>','v5-area-resume');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryLookup)return;e.preventDefault();const f=formData(e.target);prefs().trainerLookup={text:String(f.text||'').trim().slice(0,200),region:f.region||'',floor:String(f.floor||'').trim().slice(0,80)};save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-lookup-open]');if(!b)return;const [id,tid]=JSON.parse(b.dataset.libraryLookupOpen),r=rs.find(x=>x.id===id);if(!r?.trainers.some(t=>t.id===tid))return;openArea(id,{focusMode:'battle',prepTrainer:tid,prepStage:'initial',prepStarter:''})});
function collectionPresets(r){
 return '<div class="flex" role="group" aria-label="Collection shortcuts">'+[['all','Show all'],['remaining','Remaining'],['hidden','Hidden items left'],['pokemon','Pokémon left'],['lure','Lure encounters'],['repeatable','Repeatable items']].map(([id,label])=>'<button type="button" data-library-collection-preset="'+id+'">'+label+'</button>').join('')+'</div><small>Shortcuts reset other collection filters for this area. Open filters for more specific combinations.</small>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-collection-preset]');if(!b)return;const u=prefs(),r=rs.find(x=>x.id===u.id);if(!r)return;(u.areaCollect??={})[r.id]=A.areaCollectionPreset(b.dataset.libraryCollectionPreset);V().ui['detail:v5-area-collect-items']=true;V().ui['detail:v5-area-collect-pokemon']=true;save();rerender()});

const focusModes=[['overview','Overview'],['battle','Trainers'],['collect','Collect & catch'],['travel','Area exits'],['map','Area map'],['full','Full reference']];
function focusBar(r){
 const u=prefs(),mode=focusModes.some(x=>x[0]===u.focusMode)?u.focusMode:'full';
 const selector=areaPicker(r);
 return card('Area workspace · '+esc(r.region+' · '+r.name),'<div class="flex" role="group" aria-label="Area workspace view">'+focusModes.map(([id,label])=>'<button type="button" data-library-focus="'+id+'" aria-pressed="'+(mode===id)+'" class="'+(mode===id?'primary':'')+'">'+label+'</button>').join('')+'</div>'+(mode!=='battle'?selector:'')+'<small>Views share the same character progress. Switch back to Full reference for every research, map evidence and regional audit tool.</small>')+resumePanel(r);
}
// Original schematic generated only from the bundled directed reference graph.
let workspaceGraph;
function workspaceConnections(r){
 const g=workspaceGraph??=A.connections(rs),out=g.edges.filter(e=>e.from===r.id),incoming=g.edges.filter(e=>e.to===r.id&&e.from!==r.id);
 const row=(e,arriving)=>{const neighbor=g.byId.get(arriving?e.from:e.to),name=neighbor?neighbor.region+' · '+neighbor.name:e.region+' · '+e.name,req=e.requires===null?'Requirements unknown':e.requires.length?'Listed: '+e.requires.join(', '):'No field move listed';
 return '<div class="vrow"><div><b>'+esc(name)+'</b><small>'+esc((arriving?'Departure direction from that area: ':'Exit direction: ')+e.direction+' · '+req)+'</small></div>'+(neighbor?'<button type="button" data-workspace-neighbor="'+esc(neighbor.id)+'">Open</button>':'<small>'+esc(e.status)+'</small>')+'</div>';};
 return card('Area connection diagram','<p><small>Source-listed connections, not a geographic or tile map. Directions are recorded exit labels, not verified walking directions. Access may be locked.</small></p><div class="v5-area-schematic" data-workspace-connections="'+esc(r.id)+'"><div class="v5-schematic-node"><b>'+esc(r.region+' · '+r.name)+'</b><small>Selected reference area</small></div><div class="v5-schematic-arrow" aria-hidden="true">↓</div><h3>Recorded departures ('+out.length+')</h3><div class="v5-schematic-neighbors">'+(out.map(e=>row(e,false)).join('')||'<p>No outgoing connections listed.</p>')+'</div></div><details><summary>Recorded arrivals ('+incoming.length+')</summary><div class="v5-schematic-neighbors">'+(incoming.map(e=>row(e,true)).join('')||'<p>No incoming connections listed.</p>')+'</div></details><small>Reverse connections are not assumed. Missing records do not prove a passage is absent.</small>');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-workspace-neighbor]');if(!b||!['Route library','Map atlas'].includes(sub))return;
 const g=workspaceGraph??=A.connections(rs),id=sub==='Map atlas'?V().ui.atlasV5?.areaDestination?.id:prefs().id,target=b.dataset.workspaceNeighbor;
 if(g.byId.has(target)&&g.edges.some(x=>(x.from===id&&x.to===target)||(x.to===id&&x.from===target))){if(sub==='Map atlas')window.v5OpenAreaWorkspace(target);else if(prefs().focusMode==='overview')openArea(target,{focusMode:'overview',focusItemKey:null})}
});
// Read-only schematic for an exact requested area, including the atlas empty state.
window.v5AreaConnectionDiagram=function(id){const r=rs.find(x=>x.id===id);return r?workspaceConnections(r):''};
function areaOverview(r){
 const q=A.areaNPCs(r,checks()),items=r.items.filter(i=>checks()[key(r,'items',i)]===true).length;
 const button=(mode,label,summary)=>'<button type="button" data-library-focus="'+mode+'" style="text-align:left;min-height:72px;white-space:normal"><b>'+esc(label)+'</b><small style="display:block">'+esc(summary)+'</small></button>';
 return card('Explore this area','<div class="vgrid">'+button('battle','Trainers & NPCs',q.remaining+' of '+q.trainers.length+' listed trainers left')+button('collect','Pokémon & collectibles',items+'/'+r.items.length+' listed item flags marked')+button('travel','Exits & access',r.connections.length+' listed connections')+'<button type="button" data-workspace-travel="'+esc(r.id)+'" style="min-height:72px;text-align:left;white-space:normal"><b>Navigate here</b><small style="display:block">Choose your actual starting area</small></button>'+button('full','Full area reference','All evidence, details and tools')+'</div><p><small>Counts reflect listed references and your checklist, not confirmed full completion or live player location.</small></p>')+areaMapEntry(r)+workspaceConnections(r);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-workspace-travel]');if(!b||sub!=='Route library'||prefs().id!==b.dataset.workspaceTravel)return;
 const d=V5WikiNavigation.destination(rs,b.dataset.workspaceTravel);if(!d)return;
 const old=V().drafts.pathGraphV5||{},manual=Array.isArray(old.manual)?old.manual:[],node=V5PathGraph.key(d.region,d.name);
 if(!V5PathGraph.graph(rs,manual).nodes.some(n=>n.id===node))return;
 V().drafts.pathGraphV5={...old,manual,includeManual:old.includeManual!==false,from:'',to:node,unlocked:[],zones:[],wikiDestination:{id:d.id,floor:d.floor,kind:'workspace'}};
 save();go('Adventure','Map connections');
});
// Direct map diagrams have their own character-local view state, not the Route Library focus.
const embeddedMapPrefs=()=>V().ui.mapEmbeddedAreaV5;
const embeddedMapIds=new Set(['unova:anville-town','unova:route-8','unova:celestial-tower','hoenn:mirage-tower','hoenn:mt-pyre','unova:relic-castle','unova:dragonspiral-tower']);
function embeddedMapRoute(id,kind='diagram'){
 const r=rs.find(x=>x.id===id&&!x.referenceOnly);return r&&['diagram','section'].includes(kind)&&V5BuiltInAreaMaps.referenceKind(id,V5Atlas,r)===kind?r:null;
}
function mapActionContext(b){
 const root=b.closest('[data-map-embedded-area]');
 if(root){const u=embeddedMapPrefs();return sub==='Map'&&u&&root.dataset.mapEmbeddedArea===u.id&&embeddedMapRoute(u.id,u.referenceKind)?u:null;}
 return sub==='Route library'&&prefs().focusMode==='map'?prefs():null;
}
// Source-listed reference layers: calculate only the active category; never create guessed pins.
const mapReferenceModes=[['none','Map only'],['trainers','Trainers'],['items','Collectibles'],['both','Both'],['alpha','Historical Alpha']];
function mapReferenceFloor(r,room){
 return typeof room?.floor==='string'&&room.floor.trim()?room.floor:((r.id==='hoenn:mt-pyre'||r.id==='hoenn:mirage-tower')&&/^[1-6]F$/.test(room?.name||'')?room.name:'');
}
const mapReferenceScopes=[['all','All statuses'],['required','Story required'],['optional','Optional'],['unknown','Requirement unknown'],['pending','Not marked complete'],['complete','Marked complete / previously collected'],['review','Needs review']];
const mapReferenceNormFloor=x=>typeof x==='string'?x.trim().toLowerCase():'';
const mapReferenceRows=(r,kind)=>(r[kind]||[]).filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string');
function mapReferenceFloorOptions(r,mode){
 const options=new Map();
 for(const kind of mode==='both'?['trainers','items']:mode==='trainers'?['trainers']:mode==='items'?['items']:[]){
  for(const x of mapReferenceRows(r,kind)){
   const floor=mapReferenceNormFloor(x.floor),key=floor?'floor:'+floor:'unknown';
   if(!options.has(key))options.set(key,floor?x.floor.trim():'Floor unknown');
  }
 }
 return [...options].sort((a,b)=>a[0]==='unknown'?1:b[0]==='unknown'?-1:a[1].localeCompare(b[1],undefined,{numeric:true}));
}
function mapReferenceScopeMatches(scope,status){
 if(scope==='required')return status.classification==='Story required';
 if(scope==='optional')return status.classification==='Optional';
 if(scope==='unknown')return status.classification==='Requirement unknown';
 if(scope==='pending')return status.progress==='Not marked complete';
 if(scope==='complete')return ['Marked complete','Previously collected'].includes(status.progress);
 if(scope==='review')return status.classification==='Requirement unknown'||['Choice needs review','Identity needs review'].includes(status.progress);
 return true;
}
function mapReferenceLayers(r,m){
 const mode=mapReferenceModes.some(([id])=>id===m.referenceLayer)?m.referenceLayer:'none';
 const controls='<div class="flex" role="group" aria-label="Map reference layers">'+mapReferenceModes.map(([id,label])=>'<button type="button" data-map-reference-layer="'+id+'" aria-pressed="'+(mode===id)+'" class="'+(mode===id?'primary':'')+'">'+esc(label)+'</button>').join('')+'</div>';
 if(mode==='none')return card('Map reference layers',controls);
 const withFloor=mode==='trainers'||mode==='items'||mode==='both';
 const room=withFloor?V5BuiltInAreaMaps.activeRoom(r.id,m.selected,V5Atlas,r):null;
 const floor=mapReferenceFloor(r,room);
 const normFloor=mapReferenceNormFloor,options=withFloor?mapReferenceFloorOptions(r,mode):[];
 const listedFloor=options.some(([id])=>id===m.listedFloor)?m.listedFloor:'all';
 const scope=withFloor&&mapReferenceScopes.some(([id])=>id===m.referenceScope)?m.referenceScope:'all';
 const filterOn=!!floor&&listedFloor==='all'&&m.floorOnly===true;
 const floorControl=floor?'<button type="button" data-map-reference-floor aria-pressed="'+filterOn+'">'+(filterOn?'Show all floors':'Show '+esc(floor)+' only')+'</button>':'';
 const option=(id,label,selected)=>'<option value="'+esc(id)+'"'+(selected===id?' selected':'')+'>'+esc(label)+'</option>';
 const filters=withFloor?'<div class="flex"><label>Listed floor <select data-map-reference-listed-floor>'+option('all','All listed floors',listedFloor)+options.map(([id,label])=>option(id,label,listedFloor)).join('')+'</select></label><label>Reference status <select data-map-reference-scope>'+mapReferenceScopes.map(([id,label])=>option(id,label,scope)).join('')+'</select></label></div>':'';
 // Read completion and classification evidence once per active layer render.
 const savedChecks=withFloor?checks():null,records=withFloor?(V().drafts.challengeV5?.run?.classifications||[]):[];
 const row=({x,status},kind)=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc([status.classification,status.progress,x.floor||'Floor unknown',x.location||'Exact location unplaced'].join(' · '))+'</small></div><button type="button" data-map-reference-key="'+esc(JSON.stringify([r.id,kind,x.id]))+'">Open reference</button></div>';
 const list=(kind,title)=>{
  const all=mapReferenceRows(r,kind),rows=all.map(x=>({x,status:V5AreaMap.referenceStatus(r,kind,x,savedChecks,A,V5Challenge,records)})).filter(z=>mapReferenceScopeMatches(scope,z.status));
  const floorKey=x=>normFloor(x.floor)?'floor:'+normFloor(x.floor):'unknown';
  const show=rows.filter(({x})=>listedFloor!=='all'?floorKey(x)===listedFloor:!filterOn||normFloor(x.floor)===normFloor(floor));
  const unknown=filterOn?rows.filter(({x})=>!normFloor(x.floor)):[],other=filterOn?rows.filter(({x})=>normFloor(x.floor)&&normFloor(x.floor)!==normFloor(floor)):[];
  return '<h3>'+title+'</h3><p><small>'+show.length+' of '+all.length+' listed references in selected scope</small></p>'+(show.map(x=>row(x,kind)).join('')||'<p>No listed references for this scope.</p>')+(unknown.length?'<details><summary>Floor unknown ('+unknown.length+')</summary>'+unknown.map(x=>row(x,kind)).join('')+'</details>':'')+(other.length?'<details><summary>Other listed floors ('+other.length+')</summary>'+other.map(x=>row(x,kind)).join('')+'</details>':'');
 };
 let body='';
 if(mode==='trainers'||mode==='both')body+=list('trainers','Trainer references');
 if(mode==='items'||mode==='both')body+=list('items','Collectible references');
 if(mode==='alpha'){
  const rows=typeof V5CommunityHistoricalReference==='undefined'?[]:V5CommunityHistoricalReference.alphaAreaIndex(rs).byArea.get(r.id)||[];
  body='<h3>Historical Alpha sightings · entire area</h3><p>Exact area-name matches only. Date, floor, tile and current availability are unverified. Not live sightings.</p>'+(rows.map(({row:x})=>'<div class="vrow"><div><b>'+esc(x.species)+'</b><small>'+esc([x.zone,x.subzone].filter(Boolean).join(' · '))+'</small><small>'+esc(x.access||'Access not specified')+'</small></div></div>').join('')||'<p>No linked historical references for this area.</p>');
 }
 return card('Map reference layers',controls+floorControl+filters+'<p><small>Listed references only; no guessed pins or verified interaction tiles.</small></p>'+body);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-map-reference-layer],[data-map-reference-key],[data-map-reference-floor]');
 if(!b)return;
 const u=mapActionContext(b),r=u&&rs.find(x=>x.id===u.id);if(!r)return;
 if(b.hasAttribute('data-map-reference-layer')){
  const mode=b.dataset.mapReferenceLayer;if(!mapReferenceModes.some(([id])=>id===mode))return;
  const m=builtInMapPrefs(u,r.id);m.referenceLayer=mode;
  if(m.listedFloor&&m.listedFloor!=='all'&&!mapReferenceFloorOptions(r,mode).some(([id])=>id===m.listedFloor)){m.listedFloor='all';m.floorOnly=false;}
  save();rerender();
  document.querySelector('[data-map-reference-layer="'+mode+'"]')?.focus({preventScroll:true});return;
 }
 if(b.hasAttribute('data-map-reference-floor')){
  const m=builtInMapPrefs(u,r.id),room=V5BuiltInAreaMaps.activeRoom(r.id,m.selected,V5Atlas,r);
  if(!['trainers','items','both'].includes(m.referenceLayer)||!mapReferenceFloor(r,room))return;
  const manual=mapReferenceFloorOptions(r,m.referenceLayer).some(([id])=>id===m.listedFloor);m.floorOnly=manual?true:!m.floorOnly;m.listedFloor='all';save();rerender();document.querySelector('[data-map-reference-floor]')?.focus({preventScroll:true});return;
 }
 const x=A.checkpoint(rs,b.dataset.mapReferenceKey);if(x?.route.id===r.id)window.v5OpenAreaCheckpoint(x.key);
});
document.addEventListener('change',e=>{
 const b=e.target.closest('[data-map-reference-listed-floor],[data-map-reference-scope]');if(!b)return;
 const u=mapActionContext(b),r=u&&rs.find(x=>x.id===u.id);if(!r)return;
 const m=builtInMapPrefs(u,r.id),mode=m.referenceLayer;
 if(!['trainers','items','both'].includes(mode))return;
 const floor=b.hasAttribute('data-map-reference-listed-floor'),value=b.value;
 if(floor){
  if(value!=='all'&&!mapReferenceFloorOptions(r,mode).some(([id])=>id===value))return;
  m.listedFloor=value;m.floorOnly=false;
 }else{
  if(!mapReferenceScopes.some(([id])=>id===value))return;m.referenceScope=value;
 }
 save();rerender();document.querySelector(floor?'[data-map-reference-listed-floor]':'[data-map-reference-scope]')?.focus({preventScroll:true});
});
function builtInMapPrefs(u,areaId){
 // Retain the original Striaton preferences and isolate every new area's view state.
 if(areaId==='unova:striaton-city')return u.builtInMapV5??={};
 return (u.builtInMapByAreaV5??={})[areaId]??={};
}
function mapPassageEvidence(r){const html=V5BuiltInAreaMaps.sectionOverview(r,V5Atlas);return html?details('Recorded internal passage evidence',html,'map-passages-'+r.id):'';}
// Session-only preview state, isolated by character-local route-library preferences.
const anvillePreviewDrafts=new WeakMap();
function anvillePreviewDraft(u){return anvillePreviewDrafts.get(u)||{}}
function updateAnvilleRecordedPreview(e,kind){
 const selector=kind==='change'?'[data-anville-recorded-endpoint]':'[data-anville-preview-action]',b=e.target.closest?.(selector);
 if(!b||!b.closest?.('[data-anville-recorded-preview]'))return;
 const u=mapActionContext(b),api=V5BuiltInAreaMaps,r=u&&rs.find(x=>x.id===u.id);
 if(!r||u.id!=='unova:anville-town'||!api.available(u.id,V5Atlas,r))return;
 const prior=anvillePreviewDraft(u),next=kind==='change'?api.anvilleRecordedEndpointAction(r,prior,b.dataset.anvilleRecordedEndpoint,b.value):api.anvilleExteriorPreviewAction(u.id,r,prior,b.dataset.anvillePreviewAction,b.dataset.anvillePreviewValue);
 if(!next)return;
 const selectors=['details[data-anville-town-overview]','details[data-anville-reference-tasks]','details[data-anville-room-review]','details[data-anville-destinations]'];
 const reopen=selectors.filter(s=>document.querySelector(s)?.open);
 anvillePreviewDrafts.set(u,next);
 rerender();
 for(const s of reopen){const details=document.querySelector(s);if(details)details.open=true}
 const panel=document.querySelector('[data-anville-recorded-preview]');if(!panel)return;panel.open=true;
 const target=kind==='change'?Array.from(panel.querySelectorAll('[data-anville-recorded-endpoint]')).find(x=>x.dataset.anvilleRecordedEndpoint===b.dataset.anvilleRecordedEndpoint):Array.from(panel.querySelectorAll('[data-anville-preview-action]')).find(x=>x.dataset.anvillePreviewAction===b.dataset.anvillePreviewAction&&x.dataset.anvillePreviewValue===b.dataset.anvillePreviewValue);
 const summary=panel.querySelector(':scope > summary');
 const focusTarget=target&&!target.disabled?target:panel.querySelector('[data-anville-trial-progress] button:not(:disabled)')||summary;
 focusTarget?.focus({preventScroll:true});
 // Keep the next instruction reachable above the fixed bottom navigation after a full rerender.
 const progressAction=b.dataset.anvillePreviewAction==='preset'||b.dataset.anvillePreviewAction==='progress';
 if(progressAction){
  const controls=panel.querySelector('[data-anville-trial-progress]'),nextButton=controls?.querySelector('[data-anville-preview-value="next"]:not(:disabled)')||focusTarget;
  if(nextButton){
   const rect=nextButton.getBoundingClientRect(),nav=document.getElementById('nav'),navTop=nav?.getBoundingClientRect().top??window.innerHeight;
   const top=16,bottom=Math.min(window.innerHeight,navTop)-16;
   if(rect.top<top||rect.bottom>bottom)nextButton.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  }
 }
}
document.addEventListener('change',e=>updateAnvilleRecordedPreview(e,'change'));
document.addEventListener('click',e=>updateAnvilleRecordedPreview(e,'click'));
function mapExitReferencePanel(r){
 const edges=outgoingAreaConnections(r.id);
 const body=edges.map(e=>{
  const req=e.requires===null?'Requirements unknown':e.requires.length?'Listed requirements: '+e.requires.join(', '):'No requirements listed; access unverified';
  const label=e.name+(e.region!==r.region?' ('+e.region+')':'');
  return '<div class="vrow" data-map-exit-row><div><b>'+esc(label)+'</b><small>'+esc(e.direction+' · '+req+' · '+e.status)+'</small></div>'+(e.to&&rs.some(x=>x.id===e.to&&!x.referenceOnly)?'<button type="button" data-map-exit-target="'+esc(e.to)+'">Inspect '+esc(label)+'</button>':'')+'</div>';
 }).join('');
 return details('Area exits and connections ('+edges.length+')','<p>Source-listed exits only. No exact exit tiles, reverse passage, or current traversability inferred.</p>'+(body||'<p>No source-listed exits. This does not establish that the area has no exits.</p>'),'map-exit-reference-'+r.id);
}
function mapSourceEvidencePanel(r){
 const v=r.visualMapEvidence,labels=r.layoutReferences;
 if(!v&&!labels?.length)return '';
 const n=v?.panelDetails?.length||0;
 return details('Source panel observations'+(n?' ('+n+')':''),visualEvidence(r),'map-source-evidence-'+r.id);
}
function builtInMapPanel(r,u=prefs(),overviewFirst=false){
 const m=builtInMapPrefs(u,r.id),api=V5BuiltInAreaMaps;
 return card(V5BuiltInAreaMaps.referenceKind(r.id,V5Atlas,r)==='section'?'Area sections · '+esc(r.name):overviewFirst?'Area map':'Area map · '+esc(r.name),hostedAreaLink(r)+(api.available(r.id,V5Atlas,r)?api.render(r.id,{selected:m.selected,symbols:m.symbols!==false,landmarks:m.landmarks!==false,perspective:m.perspective===true,terrainOverlay:m.terrainOverlay===true,viewport:m.anvilleViewport,starterViewport:m.starterViewport,destination:m.destination,overviewFirst},V5Atlas,r):'<p>No built-in area map available yet. This area has source references but no reviewed built-in geometry.</p>'+L(r.source.url,'Original area reference')+btn('go','Open local map atlas','Adventure|Map atlas'))+(r.id==='unova:anville-town'?api.anvilleRecordedPreviewPanel(r,anvillePreviewDraft(u))+V5AnvilleReferenceSurvey.historicalReference(r):''))+mapReferenceLayers(r,m)+mapExitReferencePanel(r)+mapPassageEvidence(r)+mapSourceEvidencePanel(r);
}
window.v5OpenEmbeddedAreaMap=function(id,catalogDiagram=false,kind='diagram'){
 if(sub!=='Map'||(!embeddedMapIds.has(id)&&catalogDiagram!==true)||!embeddedMapRoute(id,kind))return false;
 V().ui.mapEmbeddedAreaV5={id,focusMode:'map',...(kind==='section'?{referenceKind:'section'}:{})};save();rerender();
 document.querySelector('[data-map-embedded-heading]')?.focus({preventScroll:true});window.scrollTo(0,0);return true;
};
window.v5EmbeddedAreaMapPanel=function(){
 const u=embeddedMapPrefs(),r=u&&embeddedMapRoute(u.id,u.referenceKind);
 if(!r)return '';
 return '<section data-map-embedded-area="'+esc(r.id)+'"><div class="flex"><button type="button" data-map-embedded-return>Return to map search</button>'+(u.previousArea?'<button type="button" data-map-embedded-back>Previous area</button>':'')+'<button type="button" data-map-embedded-atlas>Open requested map</button></div><h2 tabindex="-1" data-map-embedded-heading>'+esc(r.name)+'</h2>'+(window.v5PrivatePackArea?.(r.id)||'')+(window.v5PrivatePackHasArea?.(r.id)?'':window.v5LocalAreaArtwork?.(r.id)||'')+builtInMapPanel(r,u,true)+'</section>';
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-map-embedded-return],[data-map-embedded-atlas],[data-map-embedded-back],[data-map-exit-target],[data-local-artwork-select]');if(!b)return;
 const u=mapActionContext(b);if(!u)return;
 if(sub==='Route library'){
  if(!b.hasAttribute('data-map-exit-target'))return;
  const target=b.dataset.mapExitTarget;
  if(!target||target===u.id||!outgoingAreaConnections(u.id).some(e=>e.to===target)||!rs.some(r=>r.id===target&&!r.referenceOnly))return;
  openArea(target,{focusMode:'map'});document.querySelector('[data-library-focus="map"]')?.focus({preventScroll:true});return;
 }
 if(sub!=='Map')return;
 const id=u.id,origin=u.searchOrigin||id;
 if(b.hasAttribute('data-local-artwork-select')){
  if(!b.closest('[data-local-artwork-choices]')||!window.v5SelectLocalAreaArtwork?.(id,b.dataset.localArtworkSelect))return;
  save();rerender();Array.from(document.querySelectorAll('[data-local-artwork-select]')).find(el=>el.dataset.localArtworkSelect===b.dataset.localArtworkSelect)?.focus({preventScroll:true});return;
 }
 if(b.hasAttribute('data-map-exit-target')||b.hasAttribute('data-map-embedded-back')){
  const back=b.hasAttribute('data-map-embedded-back'),target=back?u.previousArea:b.dataset.mapExitTarget;
  if(!target||target===id||(!back&&!outgoingAreaConnections(id).some(e=>e.to===target)))return;
  const next=rs.find(r=>r.id===target&&!r.referenceOnly),kind=next&&V5BuiltInAreaMaps.referenceKind(next.id,V5Atlas,next);
  if(!next||!['diagram','section'].includes(kind))return;
  V().ui.mapEmbeddedAreaV5={id:target,focusMode:'map',searchOrigin:origin,previousArea:id,...(kind==='section'?{referenceKind:'section'}:{})};
  save();rerender();document.querySelector('[data-map-embedded-heading]')?.focus({preventScroll:true});window.scrollTo(0,0);return;
 }
 delete V().ui.mapEmbeddedAreaV5;
 if(b.hasAttribute('data-map-embedded-atlas')){
  const atlas=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};
  Object.assign(atlas,{areaDestination:{id,returnMode:'map-search'},areaPending:true,wikiDestination:null,wikiPending:false,mobileFocus:true,mode:'none'});
  save();go('Adventure','Map atlas');return;
 }
 save();window.v5ReturnMapSearch?.(origin);
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-builtin-room],[data-builtin-layer],[data-anville-viewport],[data-anville-destination-action],[data-anville-key-view],[data-starter-map-select],[data-starter-viewport]');if(!b)return;
 const u=mapActionContext(b),api=V5BuiltInAreaMaps,r=u&&rs.find(x=>x.id===u.id);if(!r||!api.available(u.id,V5Atlas,r))return;
 const m=builtInMapPrefs(u,u.id);let roomFocus=null,viewportFocus=null,starterViewportFocus=null,destinationFocus=false;
 const relicChamberFocus=u.id==='unova:relic-castle'&&!!b.closest('[aria-label="Choose chamber"]');
 const reviewSelectors=['details[data-anville-town-overview]','details[data-anville-reference-tasks]','details[data-anville-room-review]','details[data-anville-destinations]','details[data-anville-recorded-preview]'];
 const reopen=u.id==='unova:anville-town'&&!b.dataset.builtinRoom?reviewSelectors.filter(selector=>document.querySelector(selector)?.open):[];
 const priorRoom=api.activeRoom(u.id,m.selected,V5Atlas,r)?.id;
 if(b.dataset.starterViewport){const action=b.dataset.starterViewport,room=api.activeRoom(u.id,m.selected,V5Atlas,r);if(!b.closest('[data-starter-viewport-controls]')||!room?.id.startsWith('starter-')||api.referenceKind(u.id,V5Atlas,r)!=='diagram'||!['in','out','reset','left','right','up','down','center'].includes(action))return;if(action==='center'&&(m.landmarks===false||api.starterViewport(m.starterViewport).zoom===1||!Number.isFinite(room.x)||!Number.isFinite(room.y)))return;m.starterViewport=action==='center'?api.starterViewportCenter(m.starterViewport,room):api.starterViewport(m.starterViewport,action);starterViewportFocus=action}
 else if(b.dataset.anvilleViewport){const action=b.dataset.anvilleViewport;if(u.id!=='unova:anville-town'||!['in','out','reset','left','right','up','down'].includes(action)||priorRoom?.startsWith('interior-'))return;m.anvilleViewport=api.anvilleViewport(m.anvilleViewport,action);viewportFocus=action}
 else if(b.dataset.anvilleDestinationAction){if(u.id!=='unova:anville-town')return;const next=api.anvilleDestinationAction(u.id,r,m,b.dataset.anvilleDestinationAction,b.dataset.anvilleDestinationId);if(!next)return;m.selected=next.selected;m.destination=next.destination;destinationFocus=true}
 else if(b.dataset.anvilleKeyView){if(u.id!=='unova:anville-town'||!b.closest('[data-map-embedded-area]')||!b.closest('[data-anville-overview-key]')||priorRoom?.startsWith('interior-')||!['north-grass','station','rail-yard','interior-n','interior-sw','interior-se'].includes(b.dataset.anvilleKeyView)||!api.room(u.id,b.dataset.anvilleKeyView,V5Atlas,r))return;m.selected=b.dataset.anvilleKeyView;roomFocus=m.selected}
 else if(b.dataset.starterMapSelect){const room=api.room(u.id,b.dataset.starterMapSelect,V5Atlas,r);if(m.landmarks===false||!b.closest('[data-starter-map]')||!room||!Number.isFinite(room.x)||!Number.isFinite(room.y)||api.referenceKind(u.id,V5Atlas,r)!=='diagram')return;m.selected=room.id;roomFocus=room.id}
 else if(b.dataset.builtinRoom){if(!api.room(u.id,b.dataset.builtinRoom,V5Atlas,r))return;m.selected=b.dataset.builtinRoom;roomFocus=m.selected}
 else {const layer=b.dataset.builtinLayer,allowed=u.id==='unova:anville-town'?['landmarks','terrainOverlay']:u.id==='unova:relic-castle'?['perspective','landmarks']:['unova:dragonspiral-tower','unova:celestial-tower'].includes(u.id)?['landmarks']:['symbols','landmarks'];if(!allowed.includes(layer))return;m[layer]=['perspective','terrainOverlay'].includes(layer)?m[layer]!==true:m[layer]===false}
 const changedEmbeddedSection=u===embeddedMapPrefs()&&(roomFocus||destinationFocus)&&api.activeRoom(u.id,m.selected,V5Atlas,r)?.id!==priorRoom;
 // A zoomed viewport may hide the newly inspected section. Return to full overview on section changes only.
 if(changedEmbeddedSection&&u.id==='unova:anville-town')m.anvilleViewport=api.anvilleViewport(null,'reset');
 if(roomFocus&&priorRoom!==roomFocus&&roomFocus.startsWith('starter-')&&m.starterViewport)m.starterViewport=api.starterViewport(null,'reset');
 save();rerender();
 if(!roomFocus&&api.activeRoom(u.id,m.selected,V5Atlas,r)?.id===priorRoom)for(const selector of reopen){const details=document.querySelector(selector);if(details)details.open=true;}
 if(viewportFocus){const buttons=Array.from(document.querySelectorAll('[data-anville-viewport]:not(:disabled)'));(buttons.find(x=>x.dataset.anvilleViewport===viewportFocus)||buttons[0])?.focus({preventScroll:true})}
 if(starterViewportFocus){const buttons=Array.from(document.querySelectorAll('[data-starter-viewport]:not(:disabled)'));(buttons.find(x=>x.dataset.starterViewport===starterViewportFocus)||buttons[0])?.focus({preventScroll:true})}
 if(destinationFocus){const heading=document.querySelector('[data-anville-active-destination] h4')||document.querySelector('[data-anville-destinations] summary');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}
 if(!roomFocus&&b.dataset.builtinLayer){Array.from(document.querySelectorAll('button[data-builtin-layer]')).find(el=>el.dataset.builtinLayer===b.dataset.builtinLayer)?.focus({preventScroll:true})}
 if(roomFocus){const buttons=Array.from(document.querySelectorAll('button[data-builtin-room][aria-pressed="true"]')).filter(el=>el.dataset.builtinRoom===roomFocus);const button=relicChamberFocus?buttons.find(el=>el.closest('[aria-label="Choose chamber"]'))||buttons[0]:buttons[0];button?.focus({preventScroll:true})}
 if(changedEmbeddedSection){const map=document.querySelector('[data-map-embedded-area] [data-anville-room-drawing], [data-map-embedded-area] [data-builtin-view="anville-exterior"]')||document.querySelector('[data-map-embedded-area] [data-builtin-view]')||document.querySelector('[data-map-embedded-area] svg');map?.scrollIntoView?.({block:'start'});}
});
// Source-listed neighbors are reference shortcuts, not proof of traversability.
let areaIndexConnectionCache;
function outgoingAreaConnections(id){
 if(!areaIndexConnectionCache){
  areaIndexConnectionCache=new Map();
  for(const edge of A.connections(rs).edges){
   if(!areaIndexConnectionCache.has(edge.from))areaIndexConnectionCache.set(edge.from,[]);
   areaIndexConnectionCache.get(edge.from).push(edge);
  }
 }
 return areaIndexConnectionCache.get(id)||[];
}
function areaIndexRow(r){
 const edges=outgoingAreaConnections(r.id);
 const nearby=edges.length?'<details data-library-area-neighbors="'+esc(r.id)+'"><summary>Connected areas ('+edges.length+')</summary><div class="flex">'+edges.map(e=>{
  const direction=e.direction==='Unknown'?'':e.direction.charAt(0).toUpperCase()+e.direction.slice(1)+': ';
  const label=esc(direction+e.name+(e.region===r.region?'':' ('+e.region+')'));
  return e.to?'<button type="button" data-library-adjacent-open="'+esc(e.to)+'">'+label+'</button>':'<small>'+label+' · '+esc(e.status)+'</small>';
 }).join('')+'<small>Reference links; see Area exits for access requirements.</small></div></details>':'';
 return '<div class="vrow"><div><span>'+esc(r.region+' · '+r.name)+'</span>'+nearby+'</div><button type="button" data-library-route="'+esc(r.id)+'">Open</button></div>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-library-adjacent-open]'),source=b?.closest('[data-library-area-neighbors]')?.dataset.libraryAreaNeighbors;
 if(!source||!outgoingAreaConnections(source).some(edge=>edge.to===b.dataset.libraryAdjacentOpen))return;
 openArea(b.dataset.libraryAdjacentOpen,{focusMode:'full'});
 document.querySelector('[data-library-focus][aria-pressed="true"]')?.focus();
});
function focusTravel(r){
 const g=A.connections(rs),edges=g.edges.filter(e=>e.from===r.id);
 const rows=edges.map(e=>{const target=e.to&&g.byId.get(e.to),req=e.requires===null?'Field requirements unknown':e.requires.length?'Listed field requirements: '+e.requires.join(', '):'No field move listed';return '<div class="vrow"><div><b>'+esc(e.name)+'</b><small>'+esc([e.direction,e.region,req,e.status].join(' · '))+'</small></div>'+(target?'<button type="button" data-library-route="'+esc(target.id)+'">Open area</button>':'<small>Destination unresolved</small>')+'</div>'}).join('');
 return card('Connections and field access', '<p>Source-listed connections, not live position or verified walkable routes. Story locks may remain even where no field move is listed.</p>'+ (rows||'<p>No connections recorded; this is not proof there are no exits.</p>')+(r.navigationNotes||[]).map(n=>'<p>'+esc(n)+'</p>').join('')+areaDialogue(r,null)+btn('go','Open map atlas','Adventure|Map atlas')+'<p>'+L(r.source.url,'Original area reference')+'</p>')+connectionPanel()+progressionPanel();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-focus]');if(!b||!focusModes.some(x=>x[0]===b.dataset.libraryFocus))return;prefs().focusMode=b.dataset.libraryFocus;save();rerender()});
function panel(){const focus=prefs(),area=rs.find(r=>r.id===focus.id),mode=focus.focusMode;if(area&&mode==='map')return (focus.builtInAtlasReturn===area.id&&V().ui.atlasV5?.areaDestination?.id===area.id?'<div class="flex">'+(V().ui.atlasV5.areaDestination.returnMode==='map-search'?'<button type="button" data-library-map-search-return="'+esc(area.id)+'">Return to map search</button>':'')+'<button type="button" data-library-atlas-return="'+esc(area.id)+'">'+(V().ui.atlasV5.areaDestination.directDiagram?'Open requested map':'Return to requested map')+'</button></div>':'')+focusBar(area)+builtInMapPanel(area);if(area&&['overview','battle','collect','travel'].includes(mode)){const selected=area.trainers.find(t=>t.id===focus.prepTrainer);return focusBar(area)+(mode==='overview'?areaOverview(area):mode==='battle'?areaQuickPanel(area)+(selected?prepPanel(area,selected):''):mode==='collect'?referenceItemPanel(area)+nonbattleNPCPanel(area)+areaCollectPanel(area)+areaMapEntry(area)+rewardReviewPanel(area):areaMapEntry(area)+focusTravel(area))}let u=prefs(),all=rs.filter(r=>(!u.region||r.region===u.region)&&r.name.toLowerCase().includes(u.q.toLowerCase())),r=rs.find(r=>r.id===u.id),c=checks(),s=A.summary(rs,c),z=A.completionSummary(rs,c);let h=section('Route library','Sourced checkpoints, map links, item requirements and listed trainer battles.')+card('Coverage','<p>'+rs.length+' reviewed areas · '+s.itemsDone+'/'+s.items+' listed items · '+s.trainersDone+'/'+s.trainers+' listed trainer battles. Not total region completion.</p><p>'+z.itemObjectivesDone+'/'+z.itemObjectives+' item objectives (alternative groups count once) · '+z.repeatableCollected+'/'+z.repeatable+' repeatable sources collected at least once · '+z.choiceConflicts+' conflicting choices.</p><form data-route-library="1">'+grid(select('region','Region',[['','All regions'],...regions],u.region)+field('q','Area name',u.q))+'<button type="submit">Filter</button></form><p><small>'+all.length+' matching areas · type above to jump to an area</small></p><div class="v5-area-results" style="max-height:280px;overflow-y:auto" tabindex="0" aria-label="Matching areas">'+all.map(areaIndexRow).join('')+'</div>'+(!all.length?'<p>No sourced route records yet for this filter.</p>':'')+'<p>Source coverage is partial; Unova Route 2 uses an indexed snapshot pending live revision verification.</p>')+rewardReviewPanel()+areaRevisitPanel()+areaEncounterAuditPanel()+recordingRosterQueue()+ownerCapturePanel()+nextStoryPanel()+evidenceArchivePanel()+evidenceAuditPanel()+connectionPanel()+progressionPanel()+itemAccessPanel()+trainerReferencePanel();
if(!r)return resumePanel(null)+h+npcCoveragePanel();const checkbox=(k,x)=>'<label class="check"><input type="checkbox" data-library-kind="'+k+'" data-library-routeid="'+esc(r.id)+'" data-library-entry="'+esc(x.id)+'" '+(c[key(r,k,x)]?'checked':'')+'>'+esc(x.name)+'</label>';
const mapButton=(k,x)=>'<button type="button" data-library-map="'+esc(key(r,k,x))+'">Find on map</button>';const selectedTrainer=r.trainers.find(t=>t.id===u.prepTrainer);return focusBar(r)+areaQuickPanel(r)+(selectedTrainer?prepPanel(r,selectedTrainer):'')+areaCollectPanel(r)+h+npcCoveragePanel()+card(esc(r.name),'<p>'+L(r.source.url,'Original detailed map / source')+(r.source.revision?' · '+L(r.source.revision,r.source.revision===r.source.url?'Reference snapshot URL':'Revision'):' · Revision not recorded')+' · '+L(r.source.licenseUrl,'Text license')+'</p><p>'+esc(r.source.authority||'Community reference')+'</p><p>Map coordinates unverified. Listed rewards are not guaranteed rematch payouts. Story prerequisites in location notes are not automatically checked.</p><p>Connections: '+esc(r.connections.map(x=>x.name+(x.direction?' · '+x.direction:'')+(x.requires===null?' (requirements unknown)':x.requires?.length?' ('+x.requires.join(', ')+')':'')).join(' · ')||'Not recorded')+'</p>'+(r.navigationNotes?.length?'<h3>Directional terrain and progression notes</h3>'+r.navigationNotes.map(x=>'<p>'+esc(x)+'</p>').join(''):'')+'<h3>Source coverage</h3><p>'+esc(r.coverage?.items||'Item coverage not recorded')+'</p><p>'+esc(r.coverage?.trainers||'Trainer coverage not recorded')+'</p>'+recordedGeometryPanel(r)+recordedGroundLibraryPanel(r.id)+recordedMotionLibraryPanel(r.id)+platformLatticeLibraryPanel(r.id)+recordingFloorPanel(r)+floorEvidenceOverview(r)+visualEvidence(r)+gameplayEvidence(r)+landmarkQueue(r)+extraAreaReferences(r)+'<h3>Items</h3>'+r.items.map(x=>'<div class="vrow"><div>'+checkbox('items',x)+mapButton('items',x)+'<small>'+esc([x.floor,x.kind,x.location,x.quantity===null?'quantity unverified':'×'+x.quantity,x.requirementsUnknown||x.requires==null?'Requirements unresolved':x.requires.join(', '),x.alternativeRequires?.length?'Any of: '+x.alternativeRequires.map(a=>a.join(' + ')).join(' OR '):'',x.repeat?'Repeat: '+x.repeat:'',x.choiceGroup?(A.completion(r,'items',x,c).conflict?'Conflicting selections — review':A.completion(r,'items',x,c).excluded?'Alternative already selected':'Alternative gift; choose one, verify in game'):''].filter(Boolean).join(' · '))+'</small></div></div>').join('')+'<h3>Trainers</h3>'+r.trainers.map(x=>'<div class="vrow"><div>'+checkbox('trainers',x)+mapButton('trainers',x)+'<small>'+esc([x.floor,x.location,x.notes||x.note,x.requires?.length?'Access: '+x.requires.join(', '):'',trainerStageRewardLabel(x,{id:'initial',listedReward:x.listedReward}),'Rematch: '+(x.rematchListed===null?'Unknown':x.rematchListed?'Listed':'No'),x.team.map(t=>'Lv '+(t.level??'?')).join('/'),x.teamStatus].filter(Boolean).join(' · '))+'</small>'+(x.teamVariants?'<p>'+x.teamVariants.map(t=>esc(t.starter+' starter: '+t.species.join(', '))).join(' · ')+'</p>':'')+(x.rematchStages?.length?'<p>Source-listed rematch stages (not actual recorded wins):</p>'+x.rematchStages.map(s=>'<small>'+esc(s.stage+' · '+(s.team.length?s.team.map(t=>'Lv '+(t.level??'?')).join('/'):'Team unknown')+' · '+trainerStageRewardLabel(x,{...s,id:'rematch:'+s.stage}))+'</small>').join(''):'')+fullRoster(x,r)+'<button type="button" data-library-trainer="'+esc(x.id)+'">Prepare battle</button></div></div>').join('')+'<p>Trainer checkboxes do not count as rematch wins. Source contributors credited. Partial walkthrough only.</p>')+leaguePanel()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-map]');if(!b||!A.checkpoint(rs,b.dataset.libraryMap))return;V().ui.atlasCheckpointV5=b.dataset.libraryMap;V().ui['detail:v5atlas-checkpoint-link']=true;go('Adventure','Map atlas')});
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryItemaccess)return;e.preventDefault();const f=formData(e.target),moves=[...new Set(rs.flatMap(r=>r.items.flatMap(x=>[...(x.requires||[]),...(x.alternativeRequires||[]).flat()])))].sort();prefs().itemAccess={region:f.region,query:f.query,filter:f.filter,evaluate:f.evaluate===true,available:moves.filter((_,i)=>f['move'+i]===true)};rerender()});
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryTravel)return;e.preventDefault();try{const f=formData(e.target),g=A.connections(rs),moves=A.travelRequirements(rs),recorded=A.recordedTravelRequirements(rs,checks()),available=moves.filter((x,i)=>!recorded.includes(x)&&f['hm'+i]===true),strict=f.strict===true;A.referencePathFromConnections(g,f.from,f.to,{available:strict?[...new Set([...available,...recorded])]:null,avoidUnreviewedThrough:f.avoidUnreviewedThrough===true});prefs().travel={from:f.from,to:f.to,available,strict,avoidUnreviewedThrough:f.avoidUnreviewedThrough===true};rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-register-rematch]');if(!b)return;try{const x=A.checkpoint(rs,b.dataset.libraryRegisterRematch);if(!x||x.kind!=='trainers')return;const q=V5Rematch.registration(x.route,x.entry,activities());if(!q.activity)throw Error(q.status);if(!confirm('Confirm in game that '+x.entry.name+' at '+x.route.name+' is rematchable. Add a timer without recording a win or reward?'))return;V().customActivity.push(q.activity);rerender()}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryTrainerrefs)return;e.preventDefault();const f=formData(e.target);prefs().trainerRefs={region:f.region,query:f.query,filter:f.filter,stage:f.stage};rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-stageopen]');if(!b)return;try{const [k,s]=JSON.parse(b.dataset.libraryStageopen),x=A.checkpoint(rs,k);if(!x||x.kind!=='trainers')return;A.selectBattleStage(x.entry,s);openArea(x.route.id,{prepTrainer:x.entry.id,prepStage:s,prepStarter:''})}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryStage)return;e.preventDefault();const f=formData(e.target),u=prefs(),r=rs.find(x=>x.id===u.id),t=r?.trainers.find(x=>x.id===u.prepTrainer);if(t&&A.battleStages(t).some(s=>s.id===f.stage)){u.prepStage=f.stage;u.prepStarter='';rerender()}});
document.addEventListener('submit',e=>{if(!e.target.dataset.libraryPrep)return;e.preventDefault();const f=formData(e.target),u=prefs(),r=rs.find(x=>x.id===u.id),t=r?.trainers.find(x=>x.id===u.prepTrainer);if(t&&(A.selectBattleStage(t,u.prepStage||'initial').teamVariants.some(x=>x.starter===f.starter)||f.starter==='')){u.prepStarter=f.starter;rerender()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-library-trainer]');if(!b)return;const u=prefs(),r=rs.find(x=>x.id===u.id);if(r?.trainers.some(t=>t.id===b.dataset.libraryTrainer)){u.prepTrainer=b.dataset.libraryTrainer;u.prepStage='initial';u.prepStarter='';rerender()}});
document.addEventListener('submit',e=>{if(!e.target.dataset.routeLibrary)return;e.preventDefault();const f=formData(e.target);const u=prefs();if(rs.some(r=>r.id===u.id))u.areaHistory=A.areaResume(rs,u.areaHistory,u,u.id).history;Object.assign(u,{region:f.region,q:f.q,id:''});save();rerender()});
document.addEventListener('click',e=>{let b=e.target.closest('[data-library-route]');if(!b)return;openArea(b.dataset.libraryRoute)});
document.addEventListener('change',e=>{let b=e.target;if(!b.dataset.libraryKind)return;let r=rs.find(x=>x.id===b.dataset.libraryRouteid),k=b.dataset.libraryKind,x=r?.[k]?.find(x=>x.id===b.dataset.libraryEntry);if(r&&x){try{V().routeChecksV5=A.setCompletion(r,k,x.id,checks(),b.checked)}catch(err){alert(err.message)}rerender()}});
function areaPicker(r){
 const groups=regions.map(region=>'<optgroup label="'+esc(region)+'">'+rs.filter(a=>a.region===region).map(a=>'<option value="'+esc(a.id)+'" '+(a.id===r.id?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</optgroup>').join('');
 return '<form data-quick-npc-area="1" data-workspace-area-switch><label>Find an area <input type="search" name="areaSearch" maxlength="120" autocomplete="off" placeholder="e.g. Johto Route 30"></label><label>Current area<select name="area" required>'+groups+'</select></label><small data-area-picker-status role="status"></small><button type="submit">Change area</button></form>';
}
document.addEventListener('input',e=>{
 const input=e.target;
 const form=input.closest('[data-quick-npc-area]');
 if(!form||input.name!=='areaSearch')return;
 const select=form.elements.area,previous=select.value,terms=input.value.trim(),rows=A.areaPickerMatches(rs,terms),fragment=document.createDocumentFragment();
 if(terms)fragment.append(new Option('Choose an area',''));
 for(const region of regions){
  const matches=rows.filter(r=>r.region===region);if(!matches.length)continue;
  const group=document.createElement('optgroup');group.label=region;
  for(const r of matches)group.append(new Option(r.name,r.id));
  fragment.append(group);
 }
 select.replaceChildren(fragment);
 if(!terms)select.value=prefs().id;
 else if(rows.length===1)select.value=rows[0].id;
 else select.value=rows.some(r=>r.id===previous)?previous:'';
 form.querySelector('button[type="submit"]').disabled=!select.value;
 form.querySelector('[data-area-picker-status]').textContent=!terms?'':rows.length?rows.length+' matching '+(rows.length===1?'area':'areas'):'No matching areas';
});
document.addEventListener('change',e=>{const f=e.target.closest('[data-quick-npc-area]');if(f&&e.target.name==='area')f.querySelector('button[type="submit"]').disabled=!e.target.value;});
moduleTabs.Adventure.push('Route library');renderers['Route library']=panel;rerender();
})();
