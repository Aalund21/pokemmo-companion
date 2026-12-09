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
 if(!a||a.state==='disqualified'||a.finishedAt)return;
 if(!r||r.id!==a.runId){d.ranked=C.rankedReview(a,{key:'run-changed',result:'breach',reason:'Registered local run replaced',confirmed:true});save();return}
 const next=C.checkRules(a,rulesKey(r));
 if(next!==a){d.ranked=next;save()}
}
window.v5CommunityRulesChanged=auditRules;

function dexPanel(d,now,period){
 const history=C.localDexHistory(d.dexCatches||[],V().drafts.personalEventsV5?.dex||[],V().drafts.appliedLogTrackerEventsV5||[],activeRun()?.catches||[],names,now),q=C.dexWindow(history,{period,now}),caught=new Set(q.rows.map(x=>x.speciesId)),query=String(d.dexQuery||'').trim().toLowerCase(),rows=names.map((name,i)=>({name,id:i+1})).filter(x=>!query||x.name.toLowerCase().includes(query)||String(x.id)===query);
 return card('Timed OT collection challenge','<p>Existing characters are welcome. Each new original-trainer catch within the selected period counts once per species, even if it was already registered in your permanent Pokédex. No need to reset that Pokédex. Prior catches, purchases, gifts and evolutions alone do not count in this catch-only format.</p>'+
 '<p><b>'+q.count+' distinct species</b> · '+esc(labels[period])+' · local reviewed evidence only. A future published challenge locks only species with reviewed obtainable opportunities during its timeframe. No reviewed event pool is connected yet.</p>'+
 fC('dexFilter',field('query','Search species',d.dexQuery||''),'Filter collection')+
 fC('dexCatch',grid(select('speciesId','Exact caught species',[['','Choose species'],...names.map((n,i)=>[String(i+1),n])],'')+field('caughtAt','Actual OT catch date and time','','datetime-local','step="1" required')+select('source','Reviewed evidence source',[['reviewed-ot-summary','Actual Pokémon summary / catch date'],['reviewed-personal','Personal catch observation']],'reviewed-ot-summary'))+ck('confirmed','I personally caught this exact species on this character at this time, and verified OT; not an evolution, gift or purchased Pokémon'),'Record dated OT catch')+
 '<p>Reviewed personal and offline-log catch histories are also included automatically. An ownership export or OT flag without a verified catch date is insufficient. No automatic reading of undocumented timestamp fields.</p>'+
 rows.filter(x=>query||caught.has(x.id)).slice(0,60).map(x=>'<div class="vrow"><span>'+esc(x.name)+'</span><small>'+esc(caught.has(x.id)?'Caught during period · '+timeText(q.rows.find(r=>r.speciesId===x.id).caughtAt):'No qualifying catch recorded')+'</small></div>').join('')+(query&&rows.length>60?'<p>Search for more species ('+rows.length+' matching).</p>':''));
}
function detailFields(){
 const statNames=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'];
 return '<details><summary>Optional detailed Pokémon information</summary>'+grid(field('level','Level','','number','min="1" max="100"')+field('gender','Gender','','text','maxlength="30"')+field('ability','Ability','','text','maxlength="80"')+field('heldItem','Held item','','text','maxlength="80"')+field('ball','Poké Ball','','text','maxlength="80"')+field('form','Form','','text','maxlength="80"')+field('metLocation','Met location (no player identifiers)','','text','maxlength="100"')+field('moves','Moves, separated by commas','','text','maxlength="323"')+field('ribbons','Ribbons, separated by commas','','text','maxlength="1500"'))+
 '<p>Displayed battle stats (all six or none)</p>'+grid(statNames.map((n,i)=>field('stat'+i,n,'','number','min="1" max="9999"')).join(''))+'<p>EVs (all six or none)</p>'+grid(statNames.map((n,i)=>field('ev'+i,n,'','number','min="0" max="252"')).join(''))+'</details>';
}
function detailView(x){
 const d=x.details;if(!d)return '';
 const stats=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'];
 return '<details><summary>View Pokémon details</summary>'+[d.level&&'Level '+d.level,d.gender,d.ability&&'Ability: '+d.ability,d.heldItem&&'Held item: '+d.heldItem,d.ball&&'Ball: '+d.ball,d.form&&'Form: '+d.form,d.metLocation&&'Met: '+d.metLocation].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+
 '<p>'+esc(x.ivs?'IV total '+x.ivs.reduce((a,b)=>a+b,0)+'/186':'IVs not displayed')+'</p>'+stats.map((n,i)=>'<p>'+esc(n+' · Stat '+(d.stats?.[i]??'—')+' · IV '+(x.ivs?.[i]??'—')+' · EV '+(d.evs?.[i]??'—'))+'</p>').join('')+
 '<p>Moves: '+esc(d.moves.join(', ')||'Not recorded')+'</p><p>Ribbons: '+esc(d.ribbons.join(', ')||'Not recorded')+'</p></details>';
}

function showcasePanel(d){
 const cards=d.showcase||[],selected=(d.showcaseSelection||[]).filter(id=>cards.some(x=>x.id===id)),prefs=d.showcasePrefs||{},q=C.showcasePreview(cards,selected,prefs);
 const ivNames=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'];
 const display=x=>'<div class="vrow"><div><b>'+esc(x.name+(x.variant==='shiny'?' · Shiny':'')+(x.alpha==='yes'?' · Alpha':''))+'</b><small>'+esc([x.nature,x.ivs?x.ivs.join('/')+' · '+x.ivs.reduce((a,b)=>a+b,0)+'/186 IVs':'',x.origin,x.caption].filter(Boolean).join(' · '))+'</small>'+detailView(x)+'</div></div>';
 return card('My Pokémon showcase','<p>Save up to 24 favorite Pokémon, then choose up to six for a showcase preview. This is a private, self-reviewed display, not verified ownership, a score submission, or a public profile.</p>'+
 fC('showcaseAdd',grid(select('speciesId','Favorite Pokémon',[['','Choose species'],...names.map((n,i)=>[String(i+1),n])],'')+select('variant','Variant',['normal','shiny','unknown'],'unknown')+select('alpha','Alpha',['unknown','yes','no'],'unknown')+select('origin','Acquisition',['unknown','caught','bred','gift','trade'],'unknown')+select('nature','Nature',[['','Not displayed'],...C.natures],'')+field('caption','Optional non-private note','','text','maxlength="160"'))+
 '<p>Optional exact IVs (all six or none).</p>'+grid(ivNames.map((n,i)=>field('iv'+i,n,'','number','min="0" max="31" step="1"')).join(''))+detailFields()+ck('confirmed','I reviewed these selected Pokémon attributes; no private identifiers are included'),'Save favorite Pokémon')+
 '<h3>My collection ('+cards.length+'/24)</h3>'+cards.map(x=>display(x)+'<button type="button" data-community-remove="'+esc(x.id)+'">Remove favorite</button>').join('')+
 (cards.length?fC('showcasePreview','<p>Choose up to six favorites and optional display fields.</p>'+cards.map(x=>'<label class="check"><input type="checkbox" name="show_'+esc(x.id)+'" '+(selected.includes(x.id)?'checked':'')+'>'+esc(x.name+' · '+x.variant+(x.nature?' · '+x.nature:''))+'</label>').join('')+['showIVs','showOrigin','showCaption','showDetails'].map((k,i)=>'<label class="check"><input type="checkbox" name="'+k+'" '+(prefs[k]?'checked':'')+'>'+['Display exact IVs','Display acquisition origin','Display personal caption','Display detailed stats, moves and ribbons'][i]+'</label>').join(''),'Update private showcase preview'):'')+
 '<h3>Showcase preview ('+q.length+'/6)</h3>'+(q.length?q.map(display).join(''):'<p>Choose your favorite Pokémon to preview here.</p>')+'<p>Nothing is uploaded. Future public visibility must be explicitly enabled and revocable. Master Ball applause is a planned free, reversible reaction, not an in-game item or competitive score. No public reaction counts are connected.</p>');
}


function rotationPanel(now){
 const s=C.storySchedule(now),label=x=>x.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
 return card('Challenge calendar','<div class="vrow"><div><b>Speedrun</b><small>Always available · exact ranked ruleset</small></div><span>Permanent</span></div><div class="vrow"><div><b>'+esc(label(s.active))+'</b><small>Proposed featured longer challenge · '+esc(nowText(s.start)+' to '+nowText(s.end))+'</small></div><span>Rotating</span></div><div class="vrow"><div><b>'+esc(label(s.next))+'</b><small>Next featured challenge · '+esc(nowText(s.nextStart))+'</small></div><span>Next</span></div><p>Calendar preview only. New ranked event entry and finish deadlines require published event rules. Practice playthroughs remain available at all times.</p>')+
 card('Random target rotation','<p>Weekly hunt and breeding target draws use a reviewed eligible pool, excluding species selected in the previous 11 weekly boundaries (eligible again at week 13). Each selected target has a reviewed possible nature and, where applicable, gender. The same target is shared by first-catch and best-catch boards; breeding has its own rotation.</p><p>Only opportunities verified as continuously available from reset through the event are selected. Unknown weather, time, seasonal or event requirements are not assumed available. When no valid target exists, pause rather than silently relax the rules.</p><p>Public target pool and scheduled draws are not connected yet.</p>');
}


function timingPanel(a,now){
 const t=C.rankedTiming(a,now),secs=Math.floor(t.elapsedMs/1000),duration=[Math.floor(secs/86400)+'d',Math.floor(secs/3600)%24+'h',Math.floor(secs/60)%60+'m',secs%60+'s'].join(' ');
 return '<p><b>'+esc(t.complete?'Recorded completion: '+duration:'Elapsed time: '+duration)+'</b> · '+esc(t.scope)+'</p><p>Started: '+esc(timeText(t.startedAt))+(t.complete?' · Finished: '+esc(timeText(t.finishedAt)):' · Includes breaks and offline time; refresh to update')+'</p>'+
 (!t.complete&&a.state!=='disqualified'?fC('finish',grid(field('finishedAt','Actual finish date and time','','datetime-local','step="1" required')+field('evidence','Non-private completion evidence note','','text','required maxlength="240"'))+ck('allRequirementsMet','I reviewed and completed the entire selected storyline and every locked challenge requirement')+ck('confirmed','I confirm this is the actual finish time, not a pause or partial milestone'),'Record ranked completion'):'')+
 (t.complete?'<p>Completion time is locked. Pending independent review; this is not a verified public result.</p>':'');
}

const competitionRule={money:'Rank by completed in-game amount. No real-money spending.',count:'Rank by qualifying count.',first:'Rank by earliest verified qualifying catch.',iv:'Rank by highest verified six-stat IV total.',elapsed:'Rank by shortest verified time on the same exact ruleset and storyline scope.'};
let expandedTool=null;
const details=(title,content)=>'<details'+(title===expandedTool?' open':'')+'><summary>'+esc(title)+'</summary>'+content+'</details>';
const rosterLabel=n=>n===1?'Solo':n===2?'Duo':n+' players';
const practiceLinks={
 profit:['Open Market','World|Market'],sales:['Open Market','World|Market'],spending:['Open Market','World|Market'],
 shiny:['Open Hunt journal','Adventure|Hunt journal'],target:['Open Hunt journal','Adventure|Hunt journal'],
 'target-best':['Open Hunt journal','Adventure|Hunt journal'],
 'alpha-discovery':['Open Dashboard reports','Dashboard|Overview'],'alpha-catch':['Open Dashboard reports','Dashboard|Overview'],
 'alpha-best':['Open Dashboard reports','Dashboard|Overview'],
 breeding:['Open Breeding planner','Workshop|Breeding'],farming:['Open Farming','Workshop|Farming'],
 encounters:['Open Hunt journal','Adventure|Hunt journal']};

function ladderControls(q){
 return '<form data-community-board aria-label="Leaderboard filters">'+
 select('kind','Competition',Object.entries(C.catalog).map(([k,c])=>[k,c.label]),q.kind)+
 grid(select('period','Period',q.periods.map(p=>[p,labels[p]]),q.period)+select('size','Division',q.sizes.map(n=>[String(n),rosterLabel(n)]),String(q.size)))+'</form>';
}
function panel(){
 auditRules();const d=data(),a=d.ranked,r=activeRun(),now=Date.now(),q=C.ladderSelection(d.ladder,now),c=C.catalog[q.kind];
 const w=q.window,when=w.end===null?'All-time':nowText(w.start)+' to '+nowText(w.end)+' (end exclusive)';
 let h=section('Leaderboard','Pick a competition, play a challenge, and follow your own progress. Own records stay private.')+
 card(c.label,ladderControls(q)+'<p><b>'+esc(rosterLabel(q.size)+' · '+labels[q.period])+'</b> · '+esc(when)+'</p>'+
 '<h3>Standings</h3><p><b>Verified standings are not available yet.</b> No public leaderboard or entries are connected. Local progress is not a public rank.</p>'+
 details('How scoring works','<p>'+esc(competitionRule[c.metric])+'</p>'+
 (c.target?'<p>This board needs a published, reviewed target. No target is connected yet.</p>':'')+
 (c.private?'<p>Private trade records are not pooled. Any future market score requires separate opt-in.</p>':'')+
 (q.kind==='dex'?'<p>Only new dated original-trainer catches count, one per species. Existing Pokédex progress stays intact.</p>':'')+
 (q.size>1?'<p>Scores would only be compared with other teams of exactly '+q.size+' players.</p>':'')));
 if(q.size===1&&q.kind==='rematches'){
  const g=C.localGymTotals(V().drafts.rematchRunsV5?.history||[],V().drafts.appliedLogTrackerEventsV5||[],V5Rematch.kind,now);
  h+=card('My gym rematches','<p><b>'+g[q.period]+' recorded wins</b> · '+esc(labels[q.period])+' · Private reviewed progress.</p><p>Only saved victories count here; earlier wins may be missing.</p>'+btn('go','Open rematch timers','Dashboard|Timers'));
 }else if(q.size===1&&q.kind==='dex'){
  h+=dexPanel(d,now,q.period);
 }else if(q.size===1&&['sales','spending'].includes(q.kind)){
  h+=marketVolumePanel(q,now);
 }else if(q.size===1&&q.kind==='profit'){
  h+=tradingNetPanel(q,now);
 }else if(q.size===1&&['farming','alpha-catch'].includes(q.kind)){
  h+=personalActionLadder(q,now);
 }else if(q.size===1&&['shiny','encounters'].includes(q.kind)){
  h+=huntLadderPanel(q,now);
 }else if(q.kind==='playthrough'){
  h+=rankedPanel(a,r,now,q);
 }else{
  const jump=practiceLinks[q.kind];
  h+=card('How to take part','<p>'+esc(c.target?'Check the challenge schedule for the target format. There is no live event or submission yet.':q.size>1?'This exact team size has no connected team entries. Existing personal records stay separate.':'This competition has no connected event or local scoring yet.')+'</p>'+(jump?btn('go',jump[0],jump[1]):''));
 }
 return h+details('Challenge schedule',rotationPanel(now))+details('Private Pokémon showcase',showcasePanel(d))+details('Saved report drafts',reportPanel(d));
}
function marketVolumePanel(q,now){
 let totals;
 try{totals=C.localMarketVolume(V().ledger,{period:q.period,now})}catch{return card('My completed market transactions','<p>Saved ledger unavailable. No totals inferred.</p>'+btn('go','Open Market','World|Market'))}
 const sale=q.kind==='sales';
 return card('My completed market transactions','<p><b>'+esc(String(sale?totals.sales:totals.purchases))+' Pokéyen '+(sale?'gross sales':'gross purchases')+'</b></p><p>'+(sale?totals.saleCount:totals.purchaseCount)+' completed records · '+esc(labels[q.period])+'</p>'+
 (totals.conflicts?'<p>'+totals.conflicts+' conflicting records excluded.</p>':'')+
 '<p>Only explicitly recorded completed transactions. Fees are separate; older signed net entries and quotes do not establish gross volume. Private manual records, not verified public scores.</p>'+btn('go','Open Market','World|Market'));
}
function tradingNetPanel(q,now){
 let totals;
 try{totals=C.localTradingNet(V().ledger,{period:q.period,now})}catch{return card('My recorded trading net','<p>Saved ledger unavailable. No totals inferred or records changed.</p>'+btn('go','Open Market','World|Market'))}
 return card('My recorded trading net','<p><b>'+esc(String(totals.net))+' Pokéyen net change</b></p><p>'+totals.records+' saved Trading-category records · '+esc(labels[q.period])+'</p>'+
 (totals.conflicts?'<p>'+totals.conflicts+' conflicting records excluded; review your ledger.</p>':'')+
 '<p>Private signed ledger changes by record timestamp, not verified realized profit. Gross amounts for explicitly recorded completed sales and purchases are shown in their own categories; older signed entries and cost basis cannot be inferred. Quotes, other income categories and public scores are excluded.</p>'+btn('go','Open Market','World|Market'));
}
function personalActionLadder(q,now){
 const farm=q.kind==='farming',history=V().drafts.personalEventsV5?.[farm?'farm':'dex']??[];
 let total;
 try{total=C.localActionTotals(history,{kind:q.kind,period:q.period,now})}catch{return card('My reviewed progress','<p>Saved action history unavailable. No totals inferred or records changed.</p>'+btn('go','Open reviewed events','Settings|Reviewed events'))}
 return card(farm?'My berry harvests':'My Alpha catches','<p><b>'+total.total+(farm?' harvested berries':' recorded OT Alpha catches')+'</b></p><p>'+total.actions+(farm?' recorded harvest batches':' distinct dated personal catch records')+' · '+esc(labels[q.period])+'</p>'+
 (total.conflicts?'<p>'+total.conflicts+' conflicting records excluded; review existing history.</p>':'')+
 '<p>'+esc(farm?'Actual recorded harvest quantities only; estimates, planting, watering, and losses do not count.':'Only dated personal catch observations with confirmed original-trainer and Alpha flags. Sightings, evolution, purchases and permanent dex flags alone do not count. This does not establish spawn-linked competitive eligibility.')+' Local records, not a verified public score.</p>'+btn('go','Open reviewed events','Settings|Reviewed events'));
}
function huntLadderPanel(q,now){
 let totals;
 try{totals=C.localHuntTotals(V5HuntJournal.load(localStorage,state.current),{period:q.period,now})}
 catch{return card('My hunt journal progress','<p>Saved hunt journal unavailable. No totals inferred or records changed.</p>'+btn('go','Open Hunt journal','Adventure|Hunt journal'))}
 const detail=q.kind==='shiny'?'<p><b>'+totals.caught+' logged shiny catches</b></p><p>'+totals.hatched+' shiny hatches · '+totals.fled+' fled · '+totals.fainted+' fainted (not catches).</p>':'<p><b>'+totals.encounters+' logged wild Pokémon encounters</b></p><p>'+totals.battles+' battles · '+totals.eggs+' egg hatches (excluded from wild encounters).</p>';
 return card('My hunt journal progress',detail+'<p>Private manual entries, grouped by the time logged in the selected UTC period. Active and archived hunts included; not independently verified. Not a public score, species attribution or proof of an actual catch date.</p>'+btn('go','Open Hunt journal','Adventure|Hunt journal'));
}
function rankedPanel(a,r,now,q){
 if(a&&q.window.end!==null){
  const when=a.finishedAt??a.startedAt;
  if(when<q.window.start||when>=q.window.end){
   return card('My story challenge','<p>No local attempt in this period.</p>'+details('View saved attempt from a different period',rankedPanel(a,r,now,C.ladderSelection({period:'all'},now))));
  }
 }
 return card('My story challenge',a?'<p><b>'+esc(a.state==='disqualified'?'Disqualified — new eligible character required':'Pending independent verification')+'</b></p><p>Local checks are not proof of a valid game character. Rules are locked; changing them disqualifies this ranked attempt. Practice play remains available.</p>'+timingPanel(a,now)+a.reviews.slice(-20).map(x=>'<p>'+esc(x.result+' · '+x.reason+' · '+timeText(x.at))+'</p>').join('')+
 (a.state==='disqualified'?'':fC('review',grid(select('result','Reviewed evidence',[['unknown','Unresolved / missing evidence'],['compliant','Confirmed compliant'],['breach','Confirmed actual rule breach']],'unknown')+field('reason','Non-private evidence note','','text','required maxlength="240"'))+ck('confirmed','I have reviewed the actual evidence; an unknown action is not a confirmed breach'),'Record local eligibility review')):r?'<p>Active run: '+esc(r.name)+'</p><p>Ranked registration is a local prototype, not a public entry. A fresh in-game character must be verified separately. One local attempt per selected character; switching profiles does not establish a new game identity.</p>'+fC('rank',select('scope','Storyline scope',[['all-five','All five regions'],...['Kanto','Johto','Hoenn','Sinnoh','Unova']],'all-five')+ck('freshConfirmed','This run began on a fresh eligible character with the selected rules')+ck('consent','I choose to register this local ranked attempt with immutable rules'),'Lock local ranked attempt'):'<p>Start a Playthrough run first.</p>'+btn('go','Playthrough','Adventure|Playthrough'));
}
function reportPanel(d){
 return card('Report an error — private draft queue','<p>Report a specific map, trainer, item, encounter, story, market or app bug. No private identifiers or raw logs. Reports are never automatically accepted or published. Local duplicate and rate checks are only a first line of defense; trusted server moderation is not yet connected.</p>'+fC('report',grid(select('category','Category',['map','trainer','item','encounter','story','market','bug','other'],'bug')+field('target','Reference ID or screen key','','text','required maxlength="100"')+field('description','Specific error and expected correction','','text','required maxlength="500"'))+ck('confirmed','I confirm this is a genuine report without private player information'),'Save private report draft')+
 (d.reports||[]).slice(-20).reverse().map(x=>'<div class="vrow"><div><b>'+esc(x.category+' · '+x.target)+'</b><small>'+esc(x.description)+'</small><small>Local draft · '+esc(timeText(x.at))+'</small></div></div>').join(''));
}
const previousMarket=renderers.Market;
if(typeof previousMarket==='function')renderers.Market=()=>previousMarket()+card('Record completed market trade',
 '<p>Use this form instead of a signed Trading entry for the same transaction. It writes one record into your existing ledger, including actual time, gross amount and fees. No live GTL access or automatic upload.</p>'+
 '<form data-market-trade>'+grid(field('name','Item / Pokémon','','text','required maxlength="120"')+select('tradeKind','Completed transaction',[['sale','Sale'],['purchase','Purchase']],'sale')+
 field('gross','Gross transaction amount','','number','min="1" max="1000000000000" step="1" required')+field('fee','Actual fees',0,'number','min="0" max="1000000000000" step="1" required')+
 field('at','Actual transaction time',dt(Date.now()),'datetime-local','step="1" required'))+
 ck('confirmed','I confirmed this completed transaction and have not recorded it elsewhere in the ledger')+'<button type="submit">Record completed trade</button></form>'+
 '<p>Completed trade details</p>'+V().ledger.filter(r=>r.tradeSource==='manual-completed-v1').slice(-20).reverse().map(r=>'<p>'+esc(r.name+' · '+r.tradeKind+' · gross '+r.gross+' · fees '+r.fee+' · '+timeText(r.at))+'</p>').join(''));
document.addEventListener('submit',e=>{
 if(!e.target.matches('form[data-market-trade]'))return;e.preventDefault();
 try{V().ledger=C.recordMarketTrade(V().ledger,{...formData(e.target),id:uid()});save();rerender()}catch(err){alert(err.message)}
});
if(!moduleTabs.World.includes('Community'))moduleTabs.World.push('Community');renderers.Community=panel;
document.addEventListener('change',e=>{
 const form=e.target.closest('form[data-community-board]');if(!form)return;
 const f=formData(form),q=C.ladderSelection(f);
 data().ladder={kind:q.kind,period:q.period,size:q.size};expandedTool=null;save();rerender();
 document.querySelector('form[data-community-board]')?.elements.namedItem(e.target.name)?.focus();
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-community-remove]');if(!b)return;const d=data(),id=b.dataset.communityRemove;if(!(d.showcase||[]).some(x=>x.id===id))return;d.showcase=d.showcase.filter(x=>x.id!==id);d.showcaseSelection=(d.showcaseSelection||[]).filter(x=>x!==id);expandedTool='Private Pokémon showcase';save();rerender()});
document.addEventListener('submit',e=>{const k=e.target.dataset.community;if(!k)return;e.preventDefault();try{
 const f=formData(e.target),d=data(),r=activeRun(),now=Date.now();
 if(k==='rank'){
 if(!r||d.ranked)throw Error('New eligible character and run required');
 d.characterKey??=uid();d.ranked=C.rankedStart({id:uid(),character:d.characterKey,runId:r.id,rulesKey:rulesKey(r),startedAt:r.startedAt,scope:f.scope,freshConfirmed:f.freshConfirmed,consent:f.consent},[],now);
 }else if(k==='finish'){
 if(!r||!d.ranked||r.id!==d.ranked.runId)throw Error('Open the original ranked run');
 d.ranked=C.rankedFinish(d.ranked,{...f,finishedAt:Date.parse(f.finishedAt),rulesKey:rulesKey(r)},now);
 }else if(k==='review'){
 if(!d.ranked||d.ranked.state==='disqualified')throw Error('Ranked attempt is not active');
 d.ranked=C.rankedReview(d.ranked,{key:uid(),result:f.result,reason:f.reason,confirmed:f.confirmed},now);
 }else if(k==='dexFilter'){d.dexQuery=String(f.query||'').slice(0,80)}
 else if(k==='dexCatch'){d.dexCatches=C.addDexCatch(d.dexCatches||[],C.dexCatch({...f,id:uid(),caughtAt:Date.parse(f.caughtAt),ot:true},names,now))}
 else if(k==='showcaseAdd'){const six=k=>{const raw=Array.from({length:6},(_,i)=>f[k+i]);return raw.every(x=>x===''||x==null)?null:raw.map(x=>x===''||x==null?NaN:Number(x))},list=k=>String(f[k]||'').split(',').map(x=>x.trim()).filter(Boolean);const details={...f,stats:six('stat'),evs:six('ev'),moves:list('moves'),ribbons:list('ribbons')};d.showcase=C.saveShowcase(d.showcase||[],C.showcaseCard({...f,id:uid(),ivs:six('iv'),details},names,now))}
 else if(k==='showcasePreview'){const cards=d.showcase||[],selected=cards.filter(x=>f['show_'+x.id]===true).map(x=>x.id),prefs={showIVs:f.showIVs===true,showOrigin:f.showOrigin===true,showCaption:f.showCaption===true,showDetails:f.showDetails===true};C.showcasePreview(cards,selected,prefs);d.showcaseSelection=selected;d.showcasePrefs=prefs}
 else if(k==='report'){d.reports=[...(d.reports||[]),C.reportCandidate({...f,id:uid()},d.reports||[],now)]}
 expandedTool=k==='report'?'Saved report drafts':k.startsWith('showcase')?'Private Pokémon showcase':null;
 save();rerender();
 }catch(err){alert(err.message)}});
})();
