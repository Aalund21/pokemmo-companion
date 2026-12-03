/* Puzzle research readiness. No automatic gameplay, no export of personal media. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-puzzle-references.js'):root.V5PuzzleReferences,typeof module==='object'&&module.exports?require('./v5-puzzle-evidence.js'):root.V5PuzzleEvidence);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleReadiness=a})(globalThis,function(R,E){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function inspect(route){
 const ref=R.reference(route?.id);if(!ref)return null;
 const evidence=E.phases.map(phase=>E.guide(route,phase)).filter(q=>q.observationCount);
 const prior=evidence.reduce((n,q)=>n+q.observationCount,0);
 const reviewedSections=Array.isArray(route.gameplayEvidence?.sections)&&route.gameplayEvidence.sections.length>0;
 const tasks=[];
 if(prior){
  tasks.push({kind:'existing-evidence-review',priority:1,request:'Review existing puzzle observations and movement landmarks before requesting another recording.',newCapture:false});
 }else if(reviewedSections){
  tasks.push({kind:'existing-section-review',priority:1,request:'Review existing section and transition evidence for puzzle actions; do not assume a tile path.',newCapture:false});
 }
 if(!ref.checkpoint)tasks.push({kind:'source-review',priority:prior||reviewedSections?2:1,request:'Locate a PokeMMO-specific solution or progression reference; do not substitute original-game mechanics.',newCapture:false});
 tasks.push({kind:'tile-verification',priority:3,request:'After source and existing evidence review, identify only missing departure, landing and cardinal movement tiles.',newCapture:false});
 if(ref.type==='gym'){
  tasks.push({kind:'first-visit-gap',priority:4,request:'If still missing after review, capture initial mechanism state and required route before badge completion.',newCapture:true,conditional:true,phase:'first-visit'});
  if(ref.bypass)tasks.push({kind:'revisit-bypass-gap',priority:4,request:'If still missing after review, confirm the badge-unlocked bypass entrance and landing on a return visit.',newCapture:true,conditional:true,phase:'revisit'});
 }else tasks.push({kind:'configuration-gap',priority:4,request:'If still missing after review, capture only the unresolved mechanism or passage in the relevant story state.',newCapture:true,conditional:true,phase:'relevant-visit'});
 return {id:route.id,name:route.name,region:route.region,type:ref.type,status:prior?'puzzle-evidence-available':reviewedSections?'section-evidence-available':ref.checkpoint?'source-checkpoints':'reference-only',sourceCheckpoints:!!ref.checkpoint,observationCount:prior,phases:evidence.map(q=>({phase:q.phase,count:q.observationCount})),bypassListed:!!ref.bypass,exactSolutionVerified:false,automatic:false,tasks};
}
function queue(routes){
 if(!Array.isArray(routes)||routes.length>2000)throw Error('Choose bounded area collection');
 const ids=new Set(R.catalog(routes).map(x=>x.id));
 const rows=routes.filter(r=>ids.has(r.id)).map(inspect);
 const ranks={'puzzle-evidence-available':0,'section-evidence-available':1,'source-checkpoints':2,'reference-only':3};
 rows.sort((a,b)=>ranks[a.status]-ranks[b.status]||a.region.localeCompare(b.region)||a.name.localeCompare(b.name));
 return {rows,total:rows.length,sourceCheckpoints:rows.filter(r=>r.sourceCheckpoints).length,existingEvidence:rows.filter(r=>r.status==='puzzle-evidence-available'||r.status==='section-evidence-available').length,referenceOnly:rows.filter(r=>r.status==='reference-only').length,verifiedSolutions:0,conditionalCaptureRequests:rows.flatMap(r=>r.tasks.filter(t=>t.newCapture)).length};
}
function areaPanel(route){
 const q=inspect(route);if(!q)return '';
 const labels={'puzzle-evidence-available':'Existing puzzle evidence','section-evidence-available':'Existing section evidence','source-checkpoints':'Source-listed checkpoints','reference-only':'Reference only'};
 return '<details><summary>Puzzle verification status · '+esc(labels[q.status])+'</summary><p>Not a fully verified tile solution. Review existing evidence first; new footage is conditional, not an immediate request.</p>'+(q.phases.length?'<p>'+q.phases.map(p=>esc(p.phase+' · '+p.count+' observations')).join(' | ')+'</p>':'')+'<ol>'+q.tasks.map(t=>'<li>'+esc(t.request)+'</li>').join('')+'</ol></details>';
}
function overview(routes){
 const q=queue(routes);if(!q.total)return '';
 return '<details><summary>Puzzle verification queue · '+q.total+' indexed areas</summary><p>'+q.sourceCheckpoints+' source checkpoint guides · '+q.existingEvidence+' areas with existing evidence · '+q.verifiedSolutions+' verified exact solutions. These counts can overlap.</p><p>Review existing materials first. Capture requests are conditional on remaining gaps; no new recording is required solely because a row exists.</p>'+q.rows.map(r=>'<div class="vrow"><div><b>'+esc(r.region+' · '+r.name)+'</b><small>'+esc(r.tasks[0].request)+'</small></div><button type="button" data-library-route="'+esc(r.id)+'">Open area</button></div>').join('')+'</details>';
}
return {inspect,queue,areaPanel,overview};
});
