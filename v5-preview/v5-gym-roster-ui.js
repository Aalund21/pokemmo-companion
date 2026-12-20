/* Optional character-local reference; no battle, timer or progress mutation. */
(function(){
'use strict';
const key='gymRosterNotesExactV5',detail='v5-gym-roster-exact';
const scopeId=g=>JSON.stringify([g.region,g.areaId,g.trainerId,g.stage]);
const groups=V5GymRosterSeed.gyms,matchRoster=V5GymRosterMatch.createMatcher(V5GymRosterSeed);
const getGroup=id=>groups.find(g=>scopeId(g)===id);
const read=()=>{const raw=V().ui[key];return {group:getGroup(raw?.scope)||groups[0],raw}};
const states={'no-observations':'No observations yet','ambiguous':'Multiple documented matches','only-documented-match':'Only documented match — coverage incomplete','unique-reviewed-match':'Unique reviewed match','no-known-match':'No known match — reference may be incomplete','no-reference':'No reference'};
function panel(){
 const {group,raw}=read(),scope=scopeId(group),draft=V5GymRosterDraft.recover(raw?.scope===scope?raw.names:null),q=matchRoster(group,draft.names);
 const options=[['','Choose observed Pokémon'],...Array.from(new Set(group.variants.flatMap(v=>v.species))).sort().map(s=>[s,s])];
 const notes=draft.names.map((s,i)=>'<button type="button" data-roster-exact-remove="'+i+'" aria-label="Remove observation: '+esc(s)+'">'+esc(s)+' ×</button>').join(' ');
 const rows=q.rosters.map(v=>'<div class="vrow"><div><b>'+esc(v.id)+'</b><small>'+esc(v.species.join(' · '))+'</small><small>'+esc(q.candidateIds.includes(v.id)?'Compatible with observations':'Not compatible with observations')+'</small>'+L(v.source,'Source')+'</div></div>').join('');
 return details('Gym rematch roster reference','<p>'+groups.length+' gyms currently have source-listed reference teams. Historical community rows are advisory only. Membership only, not opening order or current rotation. Reset observations before each new battle.</p><form data-roster-exact="scope">'+select('scope','Gym leader',groups.map(g=>[scopeId(g),g.region+' · '+g.areaId.split(':').pop().replace(/-/g,' ')+' · '+g.trainerId.split(':').pop().replace(/-/g,' ')]),scope)+'<button type="submit">Choose gym / reset notes</button></form><form data-roster-exact="add">'+select('species','Observed Pokémon',options,'')+'<button type="submit">Add observation</button></form><form data-roster-exact="other">'+field('species','Unlisted observed Pokémon','','text','maxlength="60"')+'<button type="submit">Add unlisted observation</button></form><div class="flex">'+(notes||'<small>No observations</small>')+'</div>'+(draft.ignored?'<small>Invalid or duplicate saved observations ignored: '+draft.ignored+'</small>':'')+'<button type="button" data-roster-exact-reset="1">Reset battle observations</button><p><b>'+esc(states[q.state]||q.state)+'</b> · '+q.candidateIds.length+' compatible of '+q.rosters.length+' documented teams.</p><p>'+esc(group.sourceScopeNote)+'</p>'+rows,detail);
}
function write(group,names){V().ui[key]={scope:scopeId(group),names};V().ui['detail:'+detail]=true;save();rerender()}
document.addEventListener('submit',e=>{const action=e.target.dataset.rosterExact;if(!action)return;e.preventDefault();try{
 const f=formData(e.target),{group,raw}=read();
 if(action==='scope'){const next=getGroup(f.scope);if(!next)return;write(next,[]);return}
 if(action!=='add'&&action!=='other')return;
 const next=V5GymRosterDraft.add(raw?.scope===scopeId(group)?raw.names:null,f.species);if(!next.ok)throw Error(next.reason);
 matchRoster(group,next.names);write(group,next.names);
 }catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-roster-exact-remove],[data-roster-exact-reset]');if(!b)return;const {group,raw}=read();if(b.dataset.rosterExactReset){write(group,[]);return}
 const i=b.dataset.rosterExactRemove;if(!/^[0-5]$/.test(i))return;const next=V5GymRosterDraft.remove(raw?.scope===scopeId(group)?raw.names:null,Number(i));if(next.ok)write(group,next.names);
});
const previous=renderers.Routes;renderers.Routes=()=>previous()+panel();
rerender();
})();
