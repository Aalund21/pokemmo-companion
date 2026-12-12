/* Compact local hunting team suggestions; no game actions or new purchases. */
(function(root,factory){
 if(typeof module==='object'&&module.exports){module.exports=factory(require('./v5-farm-team.js'),require('./v5-reference.js'),require('./v5-optimizer.js'));return}
 const api=factory(V5FarmTeam,V5Reference,V5Optimizer),old=renderers['Hunting resources'];
 renderers['Hunting resources']=()=>api.panel(V().ui.farmTeamPresetV5,{species:v5Data('species'),moves:v5Data('moves'),owned:v5Data('owned'),projects:V().drafts.savedBreedingPlansV5||[]})+old();
 document.addEventListener('change',e=>{
  const el=e.target;
  if(sub!=='Hunting resources'||!el.matches('[data-farm-team-preset]')||!Object.hasOwn(api.presets,el.value))return;
  V().ui.farmTeamPresetV5=el.value;save();rerender();
  const next=document.querySelector('[data-farm-team-panel]');if(next){next.open=true;next.querySelector('[data-farm-team-preset]')?.focus({preventScroll:true});}
 });
})(globalThis,function(F,A,O){
 'use strict';
 const presets=Object.freeze({catching:{label:'Catching',roles:['catch','sleep']},held:{label:'Held-item hunting',roles:['held','frisk']},rocks:{label:'Rock Smash / item hunting',roles:['rock','held','pickup']},hordes:{label:'Horde hunting',roles:['scent']},fishing:{label:'Fishing support',roles:['fish']}});
 const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function plan(preset,data){
  const selected=Object.hasOwn(presets,preset)?preset:'catching',target=presets[selected];
  if(!Array.isArray(data.species)||!data.species.length||!Array.isArray(data.moves)||!data.moves.length||!Array.isArray(data.owned?.records))return {selected,target,status:'imports-needed',team:[],missing:target.roles};
  const available=O.availableParents(data.owned.records,[],data.projects||[]),q=F.combine(A.index(data.species,[],data.moves),available.records,target.roles);
  return {...q,selected,target,status:'snapshot',excluded:available.excluded,reserved:available.reserved};
 }
 function panel(preset,data){
  const selected=Object.hasOwn(presets,preset)?preset:'catching';
  let body='';
  try{
   const q=plan(selected,data);
   if(q.status==='imports-needed')body='<p>Import your owned Pokémon, species and moves to see suggestions automatically.</p>';
   else body='<p><b>'+q.covered.length+' / '+q.target.roles.length+' roles matched</b> · '+q.team.length+' Pokémon suggested</p>'+q.team.map(x=>'<div class="vrow"><div><b>'+escape(x.name)+'</b><small>'+escape(x.roles.map(k=>F.roles[k].label).join(' · '))+'</small><small>'+escape([x.ability||'Ability unknown',...x.moves.map(m=>m.name)].join(' · '))+'</small>'+ (x.roles.includes('held')?'<small>'+escape(x.heldItem?'Reported held item: '+x.heldItem+' — review slot':'Confirm held-item slot is empty')+'</small>':'')+'</div></div>').join('')+(q.missing.length?'<p>Missing roles: '+escape(q.missing.map(k=>F.roles[k].label).join(', '))+'</p>':'')+'<small>'+q.excluded+' consumed and '+q.reserved+' reserved records excluded. Imported snapshot only; verify field access, current moves, ability effects and battle suitability.</small>';
  }catch(e){body='<p role="status">Team suggestion unavailable: '+escape(e.message)+'</p>'}
  return '<details class="card" data-farm-team-panel><summary>Suggested hunting team</summary><p>Choose an activity. Uses existing imported Pokémon and known moves; no manual team entry.</p><label for="farm-team-preset">Activity</label><select id="farm-team-preset" data-farm-team-preset>'+Object.entries(presets).map(([k,v])=>'<option value="'+k+'"'+(k===selected?' selected':'')+'>'+escape(v.label)+'</option>').join('')+'</select>'+body+'</details>';
 }
 return {presets,plan,panel};
});
