/* Advisory references only: no run history, timer, inventory or objective mutations. */
(function(){
'use strict';
function panel(r){
 const q=V5LeagueReference.lookup(r?.id);if(!q)return '';
 const links=Object.values(q.sources).map(s=>'<p>'+L(s.url,s.title||s.kind)+' · '+esc(s.scope)+'</p>').join('');
 let body='<p>First-story reference only. Not a verified current roster, map route, rematch guide or completion signal.</p>';
 if(q.region==='Hoenn'){
  body+='<p>League building separate from Ever Grande City and Victory Road; exact canonical League area missing. '+q.progression.entryBadges.value+' badges listed.</p><h4>Observed opponent sequence</h4>'+q.observedSequence.map(t=>'<p><b>'+esc(t.name+' · '+t.specialty)+'</b><small>'+esc(t.observedSpeciesUnordered.length?t.observedSpeciesUnordered.join(', ')+' · '+t.teamCoverage:'Team not reviewed')+'</small></p>').join('');
  body+='<p>Species listed without send-out order, levels, moves or rewards. '+esc(q.progression.observedOrder.enforcement)+'</p><p>Loss: restart reported by wiki; current Hoenn-specific re-entry not verified. Voluntary exit, disconnect and between-battle healing unverified.</p><p>'+esc(q.progression.completion.evidencePolicy)+'</p>';
 }else{
  body+='<p>Four Elite Four wins are only the League segment. Battle order is historically reported as player choice; confirm current behavior.</p><h4>Castle story sequence</h4><p>Temporary Zekrom capture → N victory → Ghetsis victory. Temporary capture does not count as permanent ownership, collection challenge or ranking credit. Alder is not the first-story final battle.</p>';
  body+='<p>Master Ball unavailable for the story capture. Catch chance increased; exact rate unknown. '+esc(q.captureRules.ifOutOfBalls)+'</p><h4>Return after leaving or losing in the Castle</h4><p>'+esc(q.returnAfterCastleLossOrExit.service)+'</p><p>Exact return room, whether a fresh Elite Four clear is required, and individual battle credit are unresolved.</p>';
 }
 return card('First-story League reference',body+'<details><summary>Source references and verification gaps</summary>'+links+(q.verificationNeeded||q.acceptance.map(x=>x.observe)).map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>');
}
for(const name of ['Playthrough','Route library']){
 const prev=renderers[name];if(typeof prev!=='function')continue;
 renderers[name]=()=>{const output=prev(),id=name==='Route library'?V().ui.routeLibraryV5?.id:V().drafts.challengeV5?.area;return output+panel(V5Routes.find(r=>r.id===id))};
}
})();
