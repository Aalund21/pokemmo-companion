/* Private puzzle evidence projection. This is a reference guide, not a
 * deterministic solver input. Never infer world directions or switch rules
 * from screen-relative observations. No clip names or raw footage exported. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-atlas.js'):typeof V5Atlas!=='undefined'?V5Atlas:root.V5Atlas);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleEvidence=a})(globalThis,function(A){
'use strict';
const phases=['Before gym completion','After gym completion'];
const categories=['gym','dungeon','other'];
const text=(v,n=240)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
function guide(route,phase='Before gym completion'){
 if(!phases.includes(phase))throw Error('Choose the observed puzzle phase');
 if(!route||!text(route.id)||!text(route.region)||!text(route.name))throw Error('Choose a known area');
 const changes=A.gameplayPuzzleObservations(route).filter(q=>q.phase===phase);
 const motion=A.gameplayMovementEpisodes(route).filter(q=>q.phase===phase);
 const sections=A.gameplaySections(route).nodes;
 // IDs are stable reference identifiers; clips are deliberately not projected.
 const ids=new Map();
 for(const x of [...changes,...motion])ids.set(x.id,(ids.get(x.id)||0)+1);
 const unique=x=>ids.get(x.id)===1;
 const rows=sections.map(section=>{
  const c=changes.filter(q=>q.section===section&&unique(q)),m=motion.filter(q=>q.section===section&&unique(q));
  // Times from different recordings cannot be compared as a global sequence.
  const groups=new Map();
  for(const q of [...c,...m]){const group=groups.get(q.clip)||[];group.push(q);groups.set(q.clip,group)}
  const sequences=[...groups.values()].map(group=>group.sort((a,b)=>a.start-b.start||a.end-b.end||a.id.localeCompare(b.id)).map(q=>q.status?{
   id:q.id,type:'mechanism-observation',position:q.position,observedBefore:q.before,observedAfter:q.after,rotationObserved:q.status==='Rotation observed',
   instruction:null,followUp:q.followUp,limit:q.limit,reviewedSequence:false
  }:{
   id:q.id,type:'landmark-observation',landmarks:q.steps.map(s=>({position:s.position,motion:s.motion})),
   instruction:null,limit:q.limit,reviewedSequence:false
  }));
  return {section,observationCount:c.length+m.length,rotationsObserved:c.filter(q=>q.status==='Rotation observed').length,sequences};
 }).filter(q=>q.observationCount>0);
 const missing=['Exact departure and landing tiles','Complete mechanism configuration before and after each action','Actual movement directions and activation sequence','Verified path to each intended destination','Puzzle reset and revisit behavior'];
 return {areaId:route.id,region:route.region,title:route.name,phase,status:rows.length?'partial-evidence':'no-reviewed-observations',sections:rows,observationCount:rows.reduce((n,x)=>n+x.observationCount,0),missing,solutionVerified:false,routable:false,automatic:false,privateOnly:true};
}
function catalog(routes,phase='Before gym completion'){
 if(!Array.isArray(routes)||routes.length>2000||!phases.includes(phase))throw Error('Choose a bounded area collection and puzzle phase');
 const counts=new Map();
 for(const r of routes)counts.set(r?.id,(counts.get(r?.id)||0)+1);
 return routes.filter(r=>r&&counts.get(r.id)===1&&text(r.id)&&text(r.region)&&text(r.name)&&r.gameplayEvidence&&(r.gameplayEvidence.puzzleObservations?.length||r.gameplayEvidence.movementEpisodes?.length)).map(r=>guide(r,phase)).filter(r=>r.observationCount>0).sort((a,b)=>a.region.localeCompare(b.region)||a.title.localeCompare(b.title));
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderGuide(route){
 const guides=phases.map(phase=>guide(route,phase)).filter(q=>q.observationCount>0);
 if(!guides.length)return '';
 return '<section aria-label="Puzzle reference"><h3>Puzzle guide — reviewed observations</h3><p>Partial evidence only. This is not a complete solution or a tile route. Follow actual in-game configuration; no movement or switch inputs are inferred.</p>'+guides.map(q=>'<details open><summary>'+esc(q.phase)+' · '+q.observationCount+' observations</summary>'+q.sections.map(s=>'<details><summary>'+esc(s.section)+' · '+s.observationCount+' observations · '+s.rotationsObserved+' observed rotations</summary>'+s.sequences.map((seq,index)=>'<h4>Recording group '+(index+1)+'</h4><p>Order within this group only; observations can overlap.</p><ol>'+seq.map(x=>'<li>'+(x.type==='mechanism-observation'?'<b>'+esc(x.position)+'</b><p>'+esc(x.rotationObserved?'Observed rotation: '+x.observedBefore+' → '+x.observedAfter:'Approach observed; rotation not established')+'</p><p>'+esc(x.followUp)+'</p>':'<b>Sampled movement landmarks</b><ol>'+x.landmarks.map(l=>'<li>'+esc(l.motion+' · '+l.position)+'</li>').join('')+'</ol>')+'<small>'+esc(x.limit)+'</small></li>').join('')+'</ol>').join('')+'</details>').join('')+'<h4>Still needs verification</h4><ul>'+q.missing.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul></details>').join('')+'</section>';
}
return {guide,catalog,phases,renderGuide};
});
