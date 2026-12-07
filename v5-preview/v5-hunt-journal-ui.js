/* Private hunt journal view. Stores only manual entries in this browser. */
(()=>{
'use strict';
const journal=V5HuntJournal, label='Hunt journal';
let locationDraft=null;
// One-use, character-scoped draft; navigation never creates or replaces a hunt.
window.v5OpenHuntJournalLocation=(species,region,area,route=label)=>{
  locationDraft={owner:state.current,species,region,area};
  try{go('Adventure',route==='Hunting'&&moduleTabs.Adventure.includes(route)?route:label);}finally{locationDraft=null;}
};
const count=x=>x.toLocaleString();
function entryDate(at){return new Date(at).toLocaleString();}
function clockText(ms){const s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}
function clockPanel(hunt,editable=false){const c=journal.clockState(hunt),running=c.runningSince!==null;return '<div><p>Active hunting time: <b data-hj-clock-elapsed="'+c.elapsedMs+'" data-hj-clock-since="'+(running?c.runningSince:'')+'">'+clockText(journal.activeTime(hunt,Date.now()))+'</b> · '+(running?'Running':hunt.clock?'Paused':'Not measured')+'</p>'+(editable?'<div class="flex vactions">'+buttonJ(running?'clock-pause':'clock-start',running?'Pause timer':hunt.clock?'Resume timer':'Start timer')+'</div><p class="muted">Manual timer continues across reloads and while the page is closed. Pause before breaks or switching activities. No game login detection.</p>':'')+'</div>';}
setInterval(()=>{for(const el of document.querySelectorAll('[data-hj-clock-since]')){const since=el.dataset.hjClockSince;if(since!=='')el.textContent=clockText(Number(el.dataset.hjClockElapsed)+Math.max(0,Date.now()-Number(since)));}},1000);
function summary(hunt){
  const n=journal.totals(hunt),t=journal.targetTotals(hunt);
  return '<p><b>'+count(n.battles)+'</b> battles · <b>'+count(n.encounters)+'</b> Pokémon encounters</p>'
    +'<p class="muted">Shiny Pokémon recorded: '+count(n.caught+n.fled+n.fainted+n.hatched)+' · '+count(n.caught)+' caught · '+count(n.fled)+' fled / escaped · '
    +count(n.fainted)+' fainted · '+count(n.hatched)+' hatched</p>'
    +'<p><b>'+count(t.targets)+'</b> confirmed target Pokémon · '+count(t.known)+' counted encounters · '+count(t.unknown)+' with target count unknown</p>'
    +(t.known?'<p class="muted">Target composition: '+t.counts.map((n,k)=>n?count(n)+' with '+k+' target'+(k===1?'':'s'):'').filter(Boolean).join(' · ')+'</p>':'');
}
function formJ(action,fields,submit){
  return '<form data-hj-form="'+action+'">'+fields+'<div class="flex vactions"><button class="primary" type="submit">'+submit+'</button></div></form>';
}
function buttonJ(action,title,index=''){
  return '<button class="quiet" type="button" data-hj-action="'+action+'" data-hj-index="'+index+'">'+title+'</button>';
}
function locationButton(index='active'){
 return typeof window.v5OpenJournalHuntingLocations==='function'?buttonJ('locations','View hunting locations',index):'';
}
const regionChoices=[['','Not specified'],...regions.map(r=>[r,r])];
const speciesKey=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9♀♂]/g,'');
function speciesSuggestions(input){
  const group=document.getElementById('hj-species-suggestions'),query=speciesKey(input.value);
  if(!group)return;
  const matches=query?names.filter(n=>speciesKey(n).startsWith(query)).slice(0,8):[];
  group.innerHTML=matches.length===1&&speciesKey(matches[0])===query?'':matches.map(n=>'<button class="quiet" type="button" data-hj-species="'+esc(n)+'">'+esc(n)+'</button>').join('');
  group.hidden=!group.firstElementChild;
  group.style.display=group.hidden?'none':'';
}
document.addEventListener('input',event=>{
 if(event.target.matches('[data-hj-form="start"] input[name="species"]'))speciesSuggestions(event.target);
});
function entries(hunt){
  if(!hunt.entries.length)return '<p class="muted">No encounters logged yet.</p>';
  const rows=hunt.entries.slice(-10).reverse().map(r=>'<li>'+esc(entryDate(r.at))+' · '+count(r.battles)+' battles · '
    +count(r.encounters)+' Pokémon · '+(Object.hasOwn(r,'targetCount')?r.targetCount+' target(s) per encounter':'target count unknown')+' · '+esc(journal.outcomes[r.outcome])+'</li>');
  return '<details><summary>Recent entries (last '+rows.length+' of '+count(hunt.entries.length)+')</summary><ul>'+rows.join('')+'</ul></details>';
}
function panel(){
  const heading=section(label,'Record hunts manually. Saved in this browser for this trainer; not synced or included in backups.');
  let j;
  try{j=journal.load(localStorage,state.current);}catch{return heading+card('Journal unavailable','<p>The saved journal could not be read. No data was changed.</p>');}
  const hunt=j.active;
  const draft=locationDraft?.owner===state.current?locationDraft:null;
  locationDraft=null;
  const history=j.history.map((h,i)=>'<details class="card"><summary>'+esc(h.species+' · '+h.area)
    +' · '+(h.status==='completed'?'Finished':'Archived')+'</summary><div class="detailbody"><p>'
    +esc(journal.methods[h.method].label+' · '+entryDate(h.startedAt)+' to '+entryDate(h.endedAt))+'</p>'
    +summary(h)+clockPanel(h)+entries(h)+'<div class="flex vactions">'+locationButton(i)+(hunt?'':buttonJ('resume','Resume hunt',i))+buttonJ('remove','Delete hunt',i)+'</div></div></details>').join('');
  let main;
  if(hunt){
    const egg=hunt.method==='egg';
    const options=Object.entries(journal.outcomes).filter(([k])=>k==='none'||(egg?k==='hatched':k!=='hatched'));
    main=card('Active hunt','<h3>'+esc(hunt.species+' · '+hunt.area)+'</h3><p class="muted">'
      +esc(journal.methods[hunt.method].label)+' · Started '+esc(entryDate(hunt.startedAt))+'</p>'+summary(hunt)+clockPanel(hunt,true)+'<div class="flex vactions">'+locationButton()+'</div>'
      +'<p class="muted">Log all Pokémon seen in a battle, not just the target. A log entry can record one observed shiny outcome. Logging a catch here does not change your Pokédex, owned Pokémon, or challenge progress.</p>'
      +'<div class="flex vactions" role="group" aria-label="Quick encounter count">'+[1,10].map(n=>buttonJ('quick-log','+'+n+' '+(egg?(n===1?'egg':'eggs'):(n===1?'battle':'battles')),n)).join('')+'</div>'
      +'<details><summary>Detailed encounter log</summary><p class="muted">Optional: count how many were the Pokémon you’re hunting, rather than how many were in the battle. A five-Pokémon horde can contain fewer than five targets. This helps compare hunting spots. Leave it unknown when unsure.</p>'
      +'<div role="group" aria-label="Target encounter quick count"><div class="flex vactions">'+journal.quickTargetCounts(hunt.method).map(k=>buttonJ('target-log',k+' target'+(k===1?'':'s'),k)).join('')+'</div></div>'
      +'<p class="muted">For a batch, enter the target count per encounter only if it was the same each time.</p>' +formJ('log',grid(field('quantity',egg?'Eggs hatched':'Battles to add',1,'number','required min="1" max="100000" step="1"')
        +select('targetCount','Target Pokémon per encounter (optional)',[['','Unknown'],...Array.from({length:journal.methods[hunt.method].size+1},(_,k)=>[String(k),String(k)])],'')+select('outcome','Shiny outcome',options,'none')),'Log encounters')+'</details>'
      +'<div class="flex vactions">'+(hunt.entries.length?buttonJ('undo','Undo last entry'):'')
      +buttonJ('completed','Finish hunt')+buttonJ('archived','Archive unfinished')+'</div>'+entries(hunt));
  }else{
    main=card('Start a hunt',(draft?'<p>Location selected from the Pokémon reference. Check the details and choose your actual encounter method before starting.</p>':'')+formJ('start',field('species','Target Pokémon',draft?.species||'','text','required maxlength="80" autocomplete="off" aria-controls="hj-species-suggestions"')+'<div id="hj-species-suggestions" class="flex" role="group" aria-label="Pokémon suggestions" hidden style="display:none;margin-top:6px"></div>'+grid(
      select('region','Region',regionChoices, draft?.region||'')+field('area','Area',draft?.area||'','text','required maxlength="120" placeholder="e.g. Route 1"')
      +select('method','Encounter method',draft?[['','Choose actual method'],...Object.entries(journal.methods).map(([id,m])=>[id,m.label])]:Object.entries(journal.methods).map(([id,m])=>[id,m.label]),draft?'':'single')),'Start hunt'));
  }
  return heading+btn('go','View hunter profile','Adventure|Hunter profile')+'<p id="hunt-journal-status" role="status" aria-live="polite" tabindex="-1"'+(draft&&hunt?'':' hidden')+'>'+(draft&&hunt?'An active hunt already exists. It has not been changed. Finish or archive it before starting another location.':'')+'</p>'+main
    +section('Hunt history','Finished and archived hunts.')+(history||card('No past hunts','<p>Finish or archive a hunt to see it here.</p>'));
}
function update(apply,message,{focusStatus=true,quickIndex=null,targetIndex=null}={}){
  const key=state.current;
  let status;
  try {
    const prior=journal.load(localStorage,key);
    journal.save(localStorage,key,apply(prior));
    rerender();
    status=document.getElementById('hunt-journal-status');
    if(status){status.hidden=false;status.textContent=message;if(focusStatus)status.focus({preventScroll:true});}
    if(!focusStatus){
      const selector=targetIndex!==null?'[data-hj-action="target-log"][data-hj-index="'+targetIndex+'"]':quickIndex===null?'[data-hj-form="log"] [type="submit"]':'[data-hj-action="quick-log"][data-hj-index="'+quickIndex+'"]';
      const control=document.querySelector(selector);const details=control?.closest('details');if(details)details.open=true;control?.focus({preventScroll:true});
    }
  }catch(err){
    status=document.getElementById('hunt-journal-status');
    if(status){status.hidden=false;status.textContent='Not saved. '+err.message;status.focus({preventScroll:true});}
  }
}
document.addEventListener('submit',event=>{
  const form=event.target, action=form.dataset.hjForm;
  if(!action)return;
  event.preventDefault();
  const data=formData(form);
  if(action==='start'){
    if(regions.includes(data.region))data.area=data.region+', '+data.area.trim();
    update(j=>journal.start(j,data,Date.now()),'Hunt started.');
  }
  else if(action==='log')update(j=>journal.log(j,data,Date.now()),'Encounters logged.',{focusStatus:false});
});
document.addEventListener('click',event=>{
  const suggestion=event.target.closest('[data-hj-species]');
  if(suggestion){
    const input=suggestion.closest('form')?.elements.namedItem('species');
    if(input){input.value=suggestion.dataset.hjSpecies;input.focus({preventScroll:true});speciesSuggestions(input);}
    return;
  }
  const control=event.target.closest('[data-hj-action]');
  if(!control)return;
  const action=control.dataset.hjAction;
  if(action==='locations'){
    const status=document.getElementById('hunt-journal-status');
    try{
      const j=journal.load(localStorage,state.current),key=control.dataset.hjIndex;
      const h=key==='active'?j.active:j.history[Number(key)];
      if(!h)throw Error('That hunt is no longer available.');
      if(!window.v5OpenJournalHuntingLocations(h.species))throw Error('No unique exact species match in the loaded reference. Check the name or load the official species export.');
    }catch(err){if(status){status.hidden=false;status.textContent=err.message;status.focus({preventScroll:true});}}
  }else if(action==='quick-log'){
    const quantity=Number(control.dataset.hjIndex);
    if(![1,10].includes(quantity))return;
    update(j=>journal.log(j,{quantity,outcome:'none'},Date.now()),'Quick count logged.',{focusStatus:false,quickIndex:quantity});
  }else if(action==='target-log'){
    const targetCount=Number(control.dataset.hjIndex);
    if(![1,3,5].includes(targetCount))return;
    update(j=>journal.log(j,{quantity:1,outcome:'none',targetCount},Date.now()),'Target composition logged.',{focusStatus:false,targetIndex:targetCount});
  }else if(action==='clock-start')update(j=>journal.startClock(j,Date.now()),'Hunting timer started.');
  else if(action==='clock-pause')update(j=>journal.pauseClock(j,Date.now()),'Hunting timer paused.');
  else if(action==='undo')update(journal.undo,'Last entry removed.');
  else if(action==='remove'){if(confirm('Delete this hunt and its entries from this browser?'))update(j=>journal.remove(j,Number(control.dataset.hjIndex)),'Hunt deleted.');}
  else if(action==='resume')update(j=>journal.resume(j,Number(control.dataset.hjIndex)),'Hunt resumed.');
  else if(action==='completed'||action==='archived')update(j=>journal.finish(j,action,Date.now()),action==='completed'?'Hunt finished.':'Unfinished hunt archived.');
});
function hunterProfile(){
 const heading=section('Hunter profile','Private lifetime summary for this character, calculated from retained manual Hunt Journal entries.');
 let s;try{s=journal.profileSummary(journal.load(localStorage,state.current),Date.now());}catch{return heading+card('Profile unavailable','<p>The saved journal could not be read. No data was changed.</p>');}
 const metric=(name,value)=>'<div class="vrow"><span>'+esc(name)+'</span><b>'+esc(String(value))+'</b></div>';
 const numbers=metric('Hunts recorded',count(s.hunts))+metric('Active / finished / archived',s.active+' / '+s.finished+' / '+s.archived)+metric('Battles',count(s.battles))+metric('Pokémon encountered (including eggs)',count(s.encounters))+metric('Confirmed target Pokémon',count(s.targets))+metric('Attempts with known / unknown target count',count(s.known)+' / '+count(s.unknown))+metric('Measured time at last refresh',s.timedHunts?clockText(s.measuredMs):'Not measured')+metric('Hunts with a timer',s.timedHunts+' / '+s.hunts);
 const outcomes=metric('Shiny outcomes recorded',count(s.caught+s.fled+s.fainted+s.hatched))+metric('Caught',count(s.caught))+metric('Hatched',count(s.hatched))+metric('Fled / escaped',count(s.fled))+metric('Fainted',count(s.fainted));
 const rows=(items,label)=>items.map(x=>'<div class="vrow"><div><b>'+esc(label(x))+'</b><small>'+count(x.hunts)+' hunts · '+count(x.encounters)+' encounters · '+count(x.targets)+' confirmed targets</small><small>'+count(x.caught)+' caught · '+count(x.hatched)+' hatched · '+count(x.fled)+' fled · '+count(x.fainted)+' fainted</small></div></div>').join('')||'<p>No hunts recorded yet.</p>';
 return heading+card('Hunting totals',numbers+'<p class="muted">Time includes only manually measured hunts, and is not assumed to cover all logged encounters. Unknown targets are not zero targets. Resuming or deleting a hunt changes this summary, without counting the same hunt twice.</p>'+btn('go','Open Hunt Journal','Adventure|Hunt journal','primary'))+card('Shiny outcomes',outcomes+'<p class="muted">Manually recorded outcomes, not verified ownership or public leaderboard results.</p>')+card('By encounter method',rows(s.byMethod,x=>journal.methods[x.method].label))+card('By target Pokémon',rows(s.bySpecies,x=>x.species));
}
moduleTabs.Adventure.splice(moduleTabs.Adventure.indexOf('Collections')+1,0,label,'Hunter profile');
renderers['Hunter profile']=hunterProfile;
renderers[label]=panel;
const old=renderers.Collections;
renderers.Collections=()=>old()+card('Private hunt journal','<p>Track battles, Pokémon encounters and shiny outcomes separately.</p>'+btn('go','Open Hunt journal','Adventure|'+label)+btn('go','Hunter profile','Adventure|Hunter profile'));
})();
