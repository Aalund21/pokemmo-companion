/* Manual puzzle reference rendering. No game or persistent state writes. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleWalkthroughUI=a})(globalThis,function(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const directions=['up','down','left','right'],corners=['upper-left','upper-right','lower-left','lower-right'];
const symbols={up:'↑',down:'↓',left:'←',right:'→'};
function roomDiagram(landmark){
 if(landmark?.kind!=='room-landmark'||landmark.movement!==null||!corners.includes(landmark.label))return '';
 return '<svg role="img" aria-label="'+esc('Schematic room: staircase in '+landmark.label)+'" viewBox="0 0 120 70" width="120" height="70"><rect x="1" y="1" width="118" height="68" rx="5" fill="none" stroke="currentColor"/>'+corners.map((c,i)=>'<rect x="'+(i%2?91:9)+'" y="'+(i<2?9:43)+'" width="20" height="18" rx="2" fill="'+(c===landmark.label?'#16a34a':'none')+'" stroke="currentColor" stroke-width="'+(c===landmark.label?2:1)+'" stroke-dasharray="'+(c===landmark.label?'none':'3 3')+'"/>').join('')+'<text x="60" y="38" text-anchor="middle" font-size="9" fill="currentColor">ROOM</text></svg><small>Room-relative location only; schematic, not a map.</small>';
}
function readingChecklist(checkpoint,unordered=false){
 if(!checkpoint||!Array.isArray(checkpoint.steps)||!checkpoint.steps.length||checkpoint.steps.length>100)return '';
 const tag=unordered?'ul':'ol';
 return '<form aria-label="Manual reading checklist"><p><b>Reading checklist</b> — optional marks for following this reference. Not game progress; marks reset when the panel is rebuilt.</p><'+tag+'>'+checkpoint.steps.map((step,i)=>{
  const landmark=checkpoint.landmarks?.length===checkpoint.steps.length-1&&i>0?checkpoint.landmarks[i-1]:null;
  return '<li><label style="display:flex;align-items:flex-start;gap:8px"><input type="checkbox" aria-label="'+esc('Mark reference '+(i+1)+' as read')+'"><span>'+esc(step)+'</span></label>'+roomDiagram(landmark)+'</li>';
 }).join('')+'</'+tag+'><button type="reset">Clear reading marks</button></form>';
}
function stepHTML(step){
 const walk=step.movementVerified===true&&Array.isArray(step.movement)&&step.movement.length>0&&step.movement.every(m=>directions.includes(m.direction)&&Number.isSafeInteger(m.count)&&m.count>0);
 const a=step.manualAction,mechanism=a&&a.manualOnly===true&&directions.includes(a.direction)&&['step-on','interact'].includes(a.trigger);
 let body='';
 if(walk)body='<div aria-label="Cardinal walking instructions">'+step.movement.map(m=>'<span style="display:inline-block;border:1px solid currentColor;border-radius:4px;padding:3px 7px;margin:2px">'+symbols[m.direction]+' '+esc(m.direction)+' '+m.count+' tile'+(m.count===1?'':'s')+'</span>').join('')+'</div>';
 else if(mechanism)body='<p><b>'+esc(a.trigger==='interact'?'Face '+a.direction+' and interact':'Step '+a.direction+' onto the trigger')+'</b> · '+esc(a.kind)+' · '+esc(a.landmark)+'</p>'+(a.forcedCrossing?'<p>Game-controlled crossing; do not walk the landing displacement.</p>':'')+(Array.isArray(a.outcomes)?'<ul>'+a.outcomes.map(o=>'<li>Expected outcome: '+esc(o.description)+'</li>').join('')+'</ul>':'');
 else body='<p>Reviewed action description; exact movement inputs not specified.</p>';
 return '<li><b>'+esc(step.instruction)+'</b>'+body+(step.expectedConfiguration?'<small>Expected configuration: '+esc(step.expectedConfiguration)+'</small>':'')+(step.requiresObservationAfter||step.observeBeforeContinuing?'<p><b>Stop and manually select the actual outcome before continuing.</b></p>':'')+(step.missing?.length?'<p>Missing requirements: '+esc(step.missing.join(', '))+'</p>':'')+'</li>';
}
function renderWalkthrough(q){
 if(!q||q.tracking!=='manual-only')return '';
 const list=steps=>'<ol>'+steps.map(stepHTML).join('')+'</ol>';
 return '<section aria-label="Manual puzzle walkthrough"><h3>Manual puzzle walkthrough</h3><p>No live player movement detected. Instructions are conditional on the selected configuration.</p>'+(q.staleObservation?'<p>Last observation is outdated; confirm the actual configuration before resuming.</p>':'')+(q.observedCompletion?'<p>Goal reported reached at the last manual observation; not independently verified.</p>':'')+(q.requiresObservation&&!q.steps?.length&&!q.alternatives?.length?'<p>Select the actual current configuration.</p>':'')+(q.steps?.length?list(q.steps):'')+(q.alternatives||[]).map((a,i)=>'<details open><summary>Observation option '+(i+1)+'</summary>'+list(a.steps)+'<p>Possible observed outcomes:</p><ul>'+a.possibleStates.map(s=>'<li>'+esc(s.description)+'</li>').join('')+'</ul></details>').join('')+(q.lockedSteps?.length?'<details><summary>Locked route — reference only</summary>'+list(q.lockedSteps)+'</details>':'')+'</section>';
}
return {roomDiagram,readingChecklist,renderWalkthrough};
});
