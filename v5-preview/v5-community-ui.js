(function(){
'use strict';
const C=V5Community;
const data=()=>V().drafts.communityV5??={ranked:null,reports:[],characterKey:null};
const fC=(k,body,l)=>'<form data-community="'+k+'">'+body+'<button type="submit">'+esc(l)+'</button></form>';
const ck=(n,l)=>'<label class="check"><input type="checkbox" name="'+n+'" required>'+esc(l)+'</label>';
const rulesKey=run=>JSON.stringify(V5Challenge.rules(run.rules));
const activeRun=()=>V().drafts.challengeV5?.run;
const nowText=t=>t===null?'All-time':new Date(t).toISOString().slice(0,10)+' UTC';
const labels={week:'Weekly',month:'Monthly',season:'Quarterly season',all:'All-time'};
function auditRules(){
 const d=data(),a=d.ranked,r=activeRun();
 if(!a||a.state==='disqualified')return;
 if(!r||r.id!==a.runId){d.ranked=C.rankedReview(a,{key:'run-changed',result:'breach',reason:'Registered local run replaced',confirmed:true});save();return}
 const next=C.checkRules(a,rulesKey(r));
 if(next!==a){d.ranked=next;save()}
}
window.v5CommunityRulesChanged=auditRules;

function careerPanel(d,now){
 const periods=['month','all'],period=periods.includes(d.careerPeriod)?d.careerPeriod:'all',g=C.localGymTotals(V().drafts.rematchRunsV5?.history||[],V().drafts.appliedLogTrackerEventsV5||[],V5Rematch.kind,now);
 return card('Career records — '+esc(labels[period]),fC('careerPeriod',select('period','View',[['all','All-time career'],['month','This calendar month']],period),'View records')+
 '<p>Long-term boards are separate from seasonal trophies. Counts start with available reviewed evidence; historical gaps are unknown, not zero. Public career ranks require independent verification.</p>'+
 C.careerKinds.map(k=>'<div class="vrow"><div><b>'+esc(C.catalog[k].label)+'</b><small>'+esc(k==='rematches'?'Saved reviewed victories only':'Public verification not connected')+'</small></div><span>'+esc(k==='rematches'?String(period==='month'?g.month:g.all):'—')+'</span></div>').join('')+
 (g.earliest?'<p>Earliest saved gym victory: '+esc(timeText(g.earliest))+'</p>':'<p>No saved qualifying gym victory records found. Earlier wins may be missing.</p>'));
}
function showcasePanel(d){
 const cards=d.showcase||[],selected=(d.showcaseSelection||[]).filter(id=>cards.some(x=>x.id===id)),prefs=d.showcasePrefs||{},q=C.showcasePreview(cards,selected,prefs);
 const ivNames=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'];
 const display=x=>'<div class="vrow"><div><b>'+esc(x.name+(x.variant==='shiny'?' · Shiny':'')+(x.alpha==='yes'?' · Alpha':''))+'</b><small>'+esc([x.nature,x.ivs?x.ivs.join('/')+' · '+x.ivs.reduce((a,b)=>a+b,0)+'/186 IVs':'',x.origin,x.caption].filter(Boolean).join(' · '))+'</small></div></div>';
 return card('My Pokémon showcase','<p>Save up to 24 favorite Pokémon, then choose up to six for a showcase preview. This is a private, self-reviewed display, not verified ownership, a score submission, or a public profile.</p>'+
 fC('showcaseAdd',grid(select('speciesId','Favorite Pokémon',[['','Choose species'],...names.map((n,i)=>[String(i+1),n])],'')+select('variant','Variant',['normal','shiny','unknown'],'unknown')+select('alpha','Alpha',['unknown','yes','no'],'unknown')+select('origin','Acquisition',['unknown','caught','bred','gift','trade'],'unknown')+select('nature','Nature',[['','Not displayed'],...C.natures],'')+field('caption','Optional non-private note','','text','maxlength="160"'))+
 '<p>Optional exact IVs (all six or none).</p>'+grid(ivNames.map((n,i)=>field('iv'+i,n,'','number','min="0" max="31" step="1"')).join(''))+ck('confirmed','I reviewed these selected Pokémon attributes; no private identifiers are included'),'Save favorite Pokémon')+
 '<h3>My collection ('+cards.length+'/24)</h3>'+cards.map(x=>display(x)+'<button type="button" data-community-remove="'+esc(x.id)+'">Remove favorite</button>').join('')+
 (cards.length?fC('showcasePreview','<p>Choose up to six favorites and optional display fields.</p>'+cards.map(x=>'<label class="check"><input type="checkbox" name="show_'+esc(x.id)+'" '+(selected.includes(x.id)?'checked':'')+'>'+esc(x.name+' · '+x.variant+(x.nature?' · '+x.nature:''))+'</label>').join('')+['showIVs','showOrigin','showCaption'].map((k,i)=>'<label class="check"><input type="checkbox" name="'+k+'" '+(prefs[k]?'checked':'')+'>'+['Display exact IVs','Display acquisition origin','Display personal caption'][i]+'</label>').join(''),'Update private showcase preview'):'')+
 '<h3>Showcase preview ('+q.length+'/6)</h3>'+(q.length?q.map(display).join(''):'<p>Choose your favorite Pokémon to preview here.</p>')+'<p>Nothing is uploaded. Future public visibility must be explicitly enabled and revocable.</p>');
}

function panel(){
 auditRules();const d=data(),a=d.ranked,r=activeRun(),now=Date.now();
 let h=section('Community competitions','Unofficial companion competitions. No official PokeMMO affiliation, live scores, publishing, wagering or rewards. This preview is private to your selected character.')+
 card('Competition directory','<p>Suggested UTC periods. Separate exact roster-size cohorts; solo, duo, squads of 3–5, teams of 10, large teams of 25–30. No active public events yet.</p>'+Object.entries(C.catalog).map(([k,c])=>{const w=C.windowFor(c.period,now);return '<div class="vrow"><div><b>'+esc(c.label)+'</b><small>'+esc(C.periodsFor(k).map(p=>labels[p]).join(' · ')+(w.end===null?'':' · '+nowText(w.start)+' to '+nowText(w.end)+' (exclusive)')+(c.private?' · Separate opt-in required':'')+(c.target?' · Reviewed target species':'') )+'</small></div><span>Planned</span></div>'}).join(''))+
 careerPanel(d,now)+showcasePanel(d)+
 card('Ranked playthrough eligibility',a?'<p><b>'+esc(a.state==='disqualified'?'Disqualified — new eligible character required':'Pending independent verification')+'</b></p><p>Local checks are not proof of a valid game character. Rules are locked; changing them disqualifies this ranked attempt. Practice play remains available.</p>'+a.reviews.slice(-20).map(x=>'<p>'+esc(x.result+' · '+x.reason+' · '+timeText(x.at))+'</p>').join('')+
 (a.state==='disqualified'?'':fC('review',grid(select('result','Reviewed evidence',[['unknown','Unresolved / missing evidence'],['compliant','Confirmed compliant'],['breach','Confirmed actual rule breach']],'unknown')+field('reason','Non-private evidence note','','text','required maxlength="240"'))+ck('confirmed','I have reviewed the actual evidence; an unknown action is not a confirmed breach'),'Record local eligibility review')):r?'<p>Active run: '+esc(r.name)+'</p><p>Ranked registration is a local prototype, not a public entry. A fresh in-game character must be verified separately. One local attempt per selected character; switching profiles does not establish a new game identity.</p>'+fC('rank',ck('freshConfirmed','This run began on a fresh eligible character with the selected rules')+ck('consent','I choose to register this local ranked attempt with immutable rules'),'Lock local ranked attempt'):'<p>Start a Playthrough run first.</p>'+btn('go','Playthrough','Adventure|Playthrough'))+
 card('Community market privacy','<p>Scores for completed in-game spending, sales and realized net profit are distinct. Private transaction records, raw log lines and player identities are never pooled or published in this preview. Any future market price contribution requires separate consent, verified policy and a minimal independently reviewed record. No real-money spending leaderboard.</p>')+
 card('Report an error — private draft queue','<p>Report a specific map, trainer, item, encounter, story, market or app bug. No private identifiers or raw logs. Reports are never automatically accepted or published. Local duplicate and rate checks are only a first line of defense; trusted server moderation is not yet connected.</p>'+fC('report',grid(select('category','Category',['map','trainer','item','encounter','story','market','bug','other'],'bug')+field('target','Reference ID or screen key','','text','required maxlength="100"')+field('description','Specific error and expected correction','','text','required maxlength="500"'))+ck('confirmed','I confirm this is a genuine report without private player information'),'Save private report draft')+
 d.reports.slice(-20).reverse().map(x=>'<div class="vrow"><div><b>'+esc(x.category+' · '+x.target)+'</b><small>'+esc(x.description)+'</small><small>Local draft · '+esc(timeText(x.at))+'</small></div></div>').join(''));
 return h;
}
if(!moduleTabs.World.includes('Community'))moduleTabs.World.push('Community');renderers.Community=panel;
document.addEventListener('click',e=>{const b=e.target.closest('[data-community-remove]');if(!b)return;const d=data(),id=b.dataset.communityRemove;if(!(d.showcase||[]).some(x=>x.id===id))return;d.showcase=d.showcase.filter(x=>x.id!==id);d.showcaseSelection=(d.showcaseSelection||[]).filter(x=>x!==id);save();rerender()});
document.addEventListener('submit',e=>{const k=e.target.dataset.community;if(!k)return;e.preventDefault();try{
 const f=formData(e.target),d=data(),r=activeRun(),now=Date.now();
 if(k==='rank'){
 if(!r||d.ranked)throw Error('New eligible character and run required');
 d.characterKey??=uid();d.ranked=C.rankedStart({id:uid(),character:d.characterKey,runId:r.id,rulesKey:rulesKey(r),freshConfirmed:f.freshConfirmed,consent:f.consent},[],now);
 }else if(k==='review'){
 if(!d.ranked||d.ranked.state==='disqualified')throw Error('Ranked attempt is not active');
 d.ranked=C.rankedReview(d.ranked,{key:uid(),result:f.result,reason:f.reason,confirmed:f.confirmed},now);
 }else if(k==='careerPeriod'){if(!['month','all'].includes(f.period))throw Error('Invalid career period');d.careerPeriod=f.period}
 else if(k==='showcaseAdd'){const raw=Array.from({length:6},(_,i)=>f['iv'+i]),ivs=raw.every(x=>x==='')?null:raw.map(x=>x===''?NaN:Number(x));d.showcase=C.saveShowcase(d.showcase||[],C.showcaseCard({...f,id:uid(),ivs},names,now))}
 else if(k==='showcasePreview'){const cards=d.showcase||[],selected=cards.filter(x=>f['show_'+x.id]===true).map(x=>x.id),prefs={showIVs:f.showIVs===true,showOrigin:f.showOrigin===true,showCaption:f.showCaption===true};C.showcasePreview(cards,selected,prefs);d.showcaseSelection=selected;d.showcasePrefs=prefs}
 else if(k==='report'){d.reports=[...d.reports,C.reportCandidate({...f,id:uid()},d.reports,now)]}
 save();rerender();
 }catch(err){alert(err.message)}});
})();
