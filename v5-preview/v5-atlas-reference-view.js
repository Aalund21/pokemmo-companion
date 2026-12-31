'use strict';
/* Atlas presentation only; controller owns navigation state and event handlers. */
const V5AtlasReferenceView=function({esc,L,details,getHMReference}){
function externalAreaMapReference(r){
 if(r?.map?.status!=='external-reference-only'||typeof r.map.url!=='string')return '';
 try{const u=new URL(r.map.url);if(u.protocol!=='https:'||u.username||u.password)return '';return '<p class="muted">External area reference (opens a new tab; image and tile coverage not verified): '+L(u.href,'Open source reference')+'</p>';}catch{return '';}
}

function referenceMapLandmarks(r){
 if(!r)return '';
 const list=(entries,format)=>Array.isArray(entries)?entries.filter(x=>x&&typeof x.name==='string'&&x.name.trim()).map(x=>'<li>'+esc(format(x))+'</li>'):[];
 const loc=x=>[x.floor,x.location].filter(v=>typeof v==='string'&&v.trim()).join(' · ')||'Location not specified';
 const groups=[
 ['Connections',list(r.connections,x=>x.name+' · '+(typeof x.direction==='string'&&x.direction.trim()?x.direction:'Direction not specified')+' · '+(Array.isArray(x.requires)&&x.requires.length?'Listed requirements: '+x.requires.join(', '):'Check story/access requirements separately'))],
 ['Items and gifts',list(r.items,x=>x.name+(x.kind==='hidden'?' (hidden)':'')+' · '+loc(x))],
 ['Trainers',list(r.trainers,x=>x.name+' · '+loc(x))],
 ['NPCs',list(r.npcs,x=>x.name+' · '+loc(x))]
 ];
 const available=groups.filter(([,rows])=>rows.length);
 if(!available.length)return '';
 return '<section data-map-reference-landmarks><h3>Reference landmarks</h3><p>Source-listed landmarks for planning before tile maps are verified. Not map pins, exact walking directions or proof of current access.</p>'+available.map(([title,rows])=>'<details><summary>'+esc(title)+' ('+rows.length+')</summary><ul>'+rows.join('')+'</ul></details>').join('')+'</section>';
}

function referenceMapStory(r,plan){
 if(!r||!Array.isArray(plan))return '';
 const local=plan.filter(x=>x.areaId===r.id);
 if(!local.length)return '';
 const names=new Map(plan.map(x=>[x.id,x])),label=id=>{const x=names.get(id);return id.replace(/-/g,' ')+(x?' ('+x.area+')':'');};
 const jump=id=>{const x=names.get(id);return x?.available&&x.areaId!==r.id?'<button type="button" data-atlas-story-area="'+esc(x.areaId)+'" data-atlas-story-step="'+esc(id)+'">Open map: '+esc(x.area)+' — '+esc(id.replace(/-/g,' '))+'</button>':'';};
 const classification=x=>x.kind==='gym'?'Badge reference':x.classification==='mandatory'?'Sourced story objective':x.classification==='optional'?'Optional objective':'Requirement needs review';
 const item=x=>{
  const next=plan.filter(y=>y.previous.some(p=>p.id===x.id));
  return '<li><b>'+esc(x.id.replace(/-/g,' '))+'</b> · '+esc(classification(x))+'<p>'+esc(x.note)+'</p>'+
   (x.visitStage?'<small>'+esc('Later visit: '+x.visitStage.label)+'</small>':'')+
   (x.previous.length?'<p><small>'+esc('Earlier guide steps: '+x.previous.map(p=>label(p.id)).join(' · '))+'</small></p>'+x.previous.map(p=>jump(p.id)).join(' '):'')+
   (next.length?'<p><small>'+esc('Following guide steps: '+next.map(y=>label(y.id)).join(' · '))+'</small></p>'+next.map(y=>jump(y.id)).join(' '):'')+'</li>';
 };
 return '<details data-map-reference-story><summary>Story walkthrough ('+local.length+')</summary><p>Reference-backed guide order, not verified tile directions or proof of completion. Earlier and following steps are advisory; optional or unresolved actions may not be required.</p><ul>'+local.map(item).join('')+'</ul></details>';
}

function hmReferencePanel(region){const H=getHMReference();return details('Community HM acquisition references','<p>Candidate locations and badge claims; not verified game rules. Conflicts and unknowns remain unresolved. Load a draft only after reviewing it; nothing is automatically acquired or usable.</p>'+H.list(region).map(x=>'<div class="vrow"><div><b>'+esc(x.ability+' · '+(x.location||'Location unknown'))+'</b><small>'+esc((x.badgeName||'Badge unknown')+' · '+x.status)+'</small><small>'+esc(x.note)+'</small><small>'+x.sources.map(k=>'<a href="'+esc(H.sources[k])+'" target="_blank" rel="noopener noreferrer">'+esc(k)+'</a>').join(' · ')+'</small></div><button type="button" data-hm-draft="'+esc(x.ability)+'">Load draft</button></div>').join(''),'v5hmrefs')}
return {externalAreaMapReference,referenceMapLandmarks,referenceMapStory,hmReferencePanel};
};
// Route library's evidence rendering shares the existing map reference asset.
// State, event handlers, downloads and canonical evidence remain controller-owned.
V5AtlasReferenceView.routeEvidence=function({esc,details,getAtlas,prefs,grid,select,rosterCards,money}){
function panelEvidence(v){return (v.panelDetails||[]).map(p=>'<details><summary>'+esc(p.label+' · '+p.width+' × '+p.height+' px')+'</summary><p>'+esc(p.observation)+'</p><small>'+esc('PDF page '+p.pdfPage+' · embedded image '+p.imageObject+' · image pixels, not game tiles')+'</small>'+((p.landmarks||[]).length?'<div style="position:relative;border:1px solid #8888;aspect-ratio:'+p.width+'/'+p.height+';max-width:360px;margin:8px auto">'+p.landmarks.map((m,i)=>'<span aria-label="'+esc(m.label)+'" style="position:absolute;left:'+(100*m.x/p.width)+'%;top:'+(100*m.y/p.height)+'%;transform:translate(-50%,-50%);background:#386ba5;color:white;border-radius:50%;font-size:12px;padding:3px 7px">'+(i+1)+'</span>').join('')+'</div>'+p.landmarks.map((m,i)=>'<small>'+esc((i+1)+'. '+m.label+' · '+m.x+', '+m.y+' px · '+m.kind)+'</small>').join(''):'')+'<small>Candidate visual evidence; not a verified path or location in game.</small></details>').join('')}
function landmarkQueue(r){const q=getAtlas().landmarkRequests(r);if(!q.length)return '';return '<h3>Targeted landmark verification</h3><p>Use existing footage first. These source image positions are not tile coordinates. Record only the missing approach, interaction or destination, not the entire area.</p>'+q.map(t=>'<p><b>'+esc(t.id+' · '+t.floor+' · '+t.label)+'</b><br><small>'+esc(t.instruction)+'</small></p>').join('')+'<button type="button" data-library-landmarks="'+esc(r.id)+'">Export landmark footage requests (TXT)</button>';}
function evidenceTime(seconds){
 if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0||seconds>Number.MAX_SAFE_INTEGER/10)return 'Unknown time';
 const tenths=Math.round(seconds*10),minutes=Math.floor(tenths/600),whole=Math.floor(tenths/10)%60,fraction=tenths%10;
 return minutes+':'+String(whole).padStart(2,'0')+(fraction?'.'+fraction:'');
}
function gameplaySectionPanel(r){
 const g=getAtlas().gameplaySections(r);if(g.nodes.length<2||!g.edges.length)return '';
 const saved=prefs().gameplaySections?.[r.id]||{},from=g.nodes.includes(saved.from)?saved.from:g.nodes[0],to=g.nodes.includes(saved.to)?saved.to:g.nodes.at(-1),post=saved.includePostBattle===true;
 const moves=getAtlas().gameplayFieldRequirements(r),strict=saved.strict===true,available=Array.isArray(saved.available)?saved.available:[],result=getAtlas().gameplaySectionPath(r,from,to,{includePostBattle:post,available:strict?available:null}),opts=g.nodes.map(n=>[n,n]),time=evidenceTime;
 return '<h4>Recorded section navigator</h4><p>Directional recording references only. Not exact walking instructions, safe movement, collision geometry or live story access. No reverse transitions inferred.</p><form data-gameplay-sections="'+esc(r.id)+'">'+grid(select('from','Start section',opts,from)+select('to','Destination section',opts,to))+'<label class="check"><input type="checkbox" name="post" '+(post?'checked':'')+'>Include observed post-battle transitions (only if that story state applies)</label>'+(moves.length?'<label class="check"><input type="checkbox" name="strict" '+(strict?'checked':'')+'>Filter by selected field moves</label>'+moves.map((m,i)=>'<label class="check"><input type="checkbox" name="field'+i+'" '+(available.includes(m)?'checked':'')+'>'+esc(m)+'</label>').join(''):'')+'<button type="submit">Find recorded sequence</button></form><p><b>'+esc(result.status)+'</b></p>'+(result.missing?.length?'<p>Missing on a recorded candidate sequence: '+esc(result.missing.join(', '))+'</p>':'')+(result.postBattleAlternative?'<p>A recorded post-battle alternative exists; enable only if applicable.</p>':'')+(result.required?.length?'<p>Observed field access: '+esc(result.required.join(', '))+(result.fieldAccessChecked?' · selected access matched':' · access not evaluated')+'</p>':'')+(result.steps.length?'<ol>'+result.steps.map(e=>'<li>'+esc(e.from+' → '+e.to)+'<small>'+esc(e.clip+' '+time(e.start)+'–'+time(e.end)+' · '+e.status+(e.requires.length?' · Observed field access: '+e.requires.join(', '):''))+'</small></li>').join('')+'</ol>':from===to?'<p>Same section selected.</p>':'<p>Review footage before adding a missing or reverse transition.</p>');
}
function gameplayCalibrationPanel(r){const rows=getAtlas().gameplayReviewTargets(r);if(!rows.length)return '';return details('Targeted transition calibration ('+rows.length+')','<p>Existing footage review first. These intervals do not imply fresh recordings or known tile positions.</p>'+rows.map(t=>'<p><b>'+esc(t.from+' → '+t.to)+'</b><small>'+esc(t.clip+' · '+t.start+'–'+t.end+'s · '+t.action)+'</small></p>').join('')+'<button type="button" data-gameplay-review-export="'+esc(r.id)+'">Export transition review targets (TXT)</button>','v5-gameplay-calibration-'+r.id);}
function observedBattleGroups(g){return (g.battleGroups||[]).map(group=>'<h4>'+esc(group.floor+' · '+group.label)+'</h4><p>'+esc(group.identityStatus)+'</p>'+group.battles.map(b=>'<details><summary>'+esc('Observed battle '+b.order+' · '+b.clip+' '+b.start+'–'+b.end+'s')+'</summary>'+rosterCards(b.team)+'<p>'+esc(money(b.reward)+' · '+b.rewardEvidence)+'</p></details>').join('')).join('');}
// Draw reviewed surfaces in their original frame coordinate space, never across different frames.
function surfaceFrameGroups(route){
 const groups=new Map();
 for(const p of getAtlas().candidateSurfaces([route])){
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
 const frames=surfaceFrameGroups(route),seq=getAtlas().gameplayLandmarkSequences(route);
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
 const grids=getAtlas().gameplayLocalGrids(r),seq=getAtlas().gameplayLandmarkSequences(r);
 return grids.map(p=>'<details><summary>'+esc(p.floor+' · '+p.label+' · '+p.cols+' × '+p.rows+' visible surface candidate')+'</summary><p>'+esc(p.coordinateStatus)+'</p><p>'+esc(p.clip+' @ '+p.seconds+'s · original frame '+p.frameWidth+' × '+p.frameHeight+' px')+'</p><div style="display:grid;grid-template-columns:repeat('+p.cols+',minmax(0,1fr));gap:3px;max-width:420px">'+Array.from({length:p.cols*p.rows},(_,i)=>{const col=i%p.cols+1,row=Math.floor(i/p.cols)+1,m=p.marks.find(x=>x.col===col&&x.row===row);return '<div style="border:1px solid #8888;min-height:38px;padding:3px;overflow-wrap:anywhere;'+(m?'background:#6687aa33;':'')+'"><small>'+col+','+row+'</small>'+(m?'<small>'+esc(m.kind)+'</small>':'')+'</div>'}).join('')+'</div>'+p.marks.map(m=>'<p>'+esc('Local C'+m.col+' R'+m.row+' · '+m.kind+' · '+m.note)+'</p>').join('')+'<p>Unmarked cells have no confirmed collision or access classification. In Map atlas, use Import reviewed local surface with the matching retained frame to create a private draft.</p></details>').join('')+seq.map(q=>'<details><summary>'+esc(q.label+' · '+q.steps.length+' snapshots')+'</summary><p>'+esc(q.note)+'</p><ol>'+q.steps.map(s=>'<li>'+esc(q.clip+' '+s.seconds+'s · '+s.label)+'</li>').join('')+'</ol></details>').join('');
}
function puzzleObservationPanel(r){
 const rows=getAtlas().gameplayPuzzleObservations(r);if(!rows.length)return '';
 const iconFor=x=>{const arms={'left-down':'M12 50H50V88','up-right':'M50 12V50H88','down-right':'M50 88V50H88','up-left':'M50 12V50H12'};return '<svg width="58" height="58" viewBox="0 0 100 100" role="img" aria-label="'+esc(x)+'"><circle cx="50" cy="50" r="45" fill="#a3d8e6" opacity=".3"/><path d="'+arms[x]+'" stroke="#a68b57" stroke-width="14" stroke-linejoin="round" fill="none"/><circle cx="50" cy="50" r="6" fill="#263847"/></svg>'};
 return '<h4>Recorded local puzzle changes</h4><p>Screen-relative guide arms, not world-coordinate directions. Local observations are not complete configurations or routable actions.</p>'+rows.map(q=>'<details><summary>'+esc(q.section+' · '+q.status+' · '+q.clip+' '+q.start+'–'+q.end+'s')+'</summary><p>'+esc(q.phase+' · '+q.position)+'</p><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div>'+iconFor(q.before)+'<small>'+esc('Before: '+q.before)+'</small></div><span aria-hidden="true">→</span><div>'+iconFor(q.after)+'<small>'+esc('After: '+q.after)+'</small></div></div><ol>'+q.samples.map(s=>'<li>'+esc(s.seconds+'s — '+s.description)+'</li>').join('')+'</ol><p>'+esc(q.followUp)+'</p><p>'+esc(q.limit)+'</p></details>').join('');
}
function movementEpisodePanel(r){
 const rows=getAtlas().gameplayMovementEpisodes(r);if(!rows.length)return '';
 return '<h4>Sampled movement landmarks</h4><p>Landmark order, not input instructions or calibrated tile paths. Stops and turns refer to sampled appearances, not a complete action log.</p>'+rows.map(q=>'<details><summary>'+esc(q.section+' · '+q.start+'–'+q.end+'s · '+q.steps.length+' landmarks')+'</summary><p>'+esc(q.clip+' · '+q.phase)+'</p><ol>'+q.steps.map(s=>'<li><b>'+esc(s.motion)+'</b> · '+esc(s.position+' · '+s.seconds+'s')+'</li>').join('')+'</ol><p>'+esc(q.limit)+'</p></details>').join('');
}
function gameplayEvidence(r){const g=r.gameplayEvidence;if(!g)return '';const time=evidenceTime;return '<h3>Reviewed gameplay evidence</h3><p>'+esc(g.coordinateStatus)+'</p><button type="button" data-area-evidence-export="'+esc(r.id)+'">Export this area evidence (JSON)</button>'+(g.preservation?'<p>'+esc(g.preservation.status+' · '+g.preservation.limitations)+'</p>':'')+gameplaySectionPanel(r)+sourceFramePanel(r)+surfaceSequencePanel(r)+reviewedLocalGeometry(r)+puzzleObservationPanel(r)+movementEpisodePanel(r)+gameplayCalibrationPanel(r)+observedBattleGroups(g)+(g.sections.length?'<h4>'+(g.transitions.length?'Observed section sequence (not a tile route)':'Observed sections (no recorded transitions)')+'</h4><ol>'+g.sections.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'')+g.observations.map(x=>'<details><summary>'+esc(x.zone+' · '+x.clip+' '+time(x.start)+'–'+time(x.end))+'</summary><p>'+esc(x.note)+'</p></details>').join('')+(g.transitions.length?'<h4>Observed transitions</h4>'+g.transitions.map(t=>'<p>'+esc(t.from+' → '+t.to+' · '+t.status+' · '+t.clip+' '+time(t.start)+'–'+time(t.end))+'</p>').join(''):'');}
function floorEvidenceOverview(r){
 const g=r.gameplayEvidence||{},v=r.visualMapEvidence||{},grids=getAtlas().gameplayLocalGrids(r),groups=g.battleGroups||[],panels=v.panelDetails||[];
 const label=x=>typeof x==='string'&&x.trim()?x.trim():'Floor not assigned';
 const names=[...new Set([...r.items.map(x=>label(x.floor)),...r.trainers.map(x=>label(x.floor)),...grids.map(x=>label(x.floor)),...groups.map(x=>label(x.floor)),...panels.map(x=>label(x.label)),...(g.sections||[]).filter(x=>/^(?:B?\d+F|Outside|Exterior|Entrance|Entry|Roof|Rooftop)$/i.test(x)),...(getAtlas().recordingFloorReview(r.id)?.coverage||[]).filter(x=>/^(?:B?\d+F)$/i.test(x.zone)).map(x=>x.zone)])];
 if(!names.length)return '';
 names.sort((a,b)=>a==='Floor not assigned'?1:b==='Floor not assigned'?-1:a.localeCompare(b,undefined,{numeric:true}));
 const list=(title,rows)=>'<h4>'+title+' ('+rows.length+')</h4>'+(rows.length?rows.map(x=>'<p>'+x+'</p>').join(''):'<small>No records assigned to this exact label; not proof of absence.</small>');
 const surface=p=>'<div style="margin:8px 0"><b>'+esc(p.label)+'</b><small>'+esc(p.cols+' × '+p.rows+' local candidate cells · '+p.clip+' @ '+p.seconds+'s')+'</small><div role="img" aria-label="'+esc(p.label+' local candidate grid, not a full floor')+'" style="display:grid;grid-template-columns:repeat('+p.cols+',minmax(0,1fr));gap:3px;max-width:360px">'+Array.from({length:p.cols*p.rows},(_,i)=>{const col=i%p.cols+1,row=Math.floor(i/p.cols)+1,m=p.marks.find(x=>x.col===col&&x.row===row);return '<div style="border:1px dashed #888;min-height:34px;padding:4px;'+(m?'background:#6687aa44;':'')+'"><small>'+col+','+row+'</small>'+(m?'<small>'+esc(m.kind)+'</small>':'')+'</div>'}).join('')+'</div>'+p.marks.map(m=>'<small>'+esc('C'+m.col+' R'+m.row+' · '+m.note)+'</small>').join('')+'</div>';
 return details('Area map readiness by floor / section','<p>Evidence inventory, not a completed area map. Exact source labels remain separate; Entrance, Exterior and Outside are not silently merged. No item or trainer is pinned without a calibrated map position. Empty categories mean unassigned or missing evidence, not absence.</p>'+names.map(n=>{const items=r.items.filter(x=>label(x.floor)===n),trainers=r.trainers.filter(x=>label(x.floor)===n),gs=grids.filter(x=>label(x.floor)===n),bs=groups.filter(x=>label(x.floor)===n),ps=panels.filter(x=>label(x.label)===n),edges=(g.transitions||[]).filter(x=>x.from===n||x.to===n);return '<details><summary>'+esc(n+' · '+items.length+' listed items · '+trainers.length+' listed trainers · '+gs.length+' local grids')+'</summary><p><b>Full-floor geometry and exact marker placement not established by these records.</b></p>'+list('Listed items',items.map(x=>esc(x.name+' · '+(x.location||'Location unassigned')+(x.requires?.length?' · '+x.requires.join(', '):''))))+list('Listed trainers',trainers.map(x=>esc(x.name+' · '+(x.location||'Position unassigned'))))+list('Recorded battle groups (may overlap listed trainers)',bs.map(x=>esc(x.label+' · '+x.battles.length+' battles')))+list('Source image panels',ps.map(x=>esc(x.label+' · '+x.width+' × '+x.height+' px')))+list('Recorded transitions',edges.map(x=>esc(x.from+' → '+x.to+' · '+x.status)))+(gs.length?gs.map(surface).join(''):'<p>No local candidate grid assigned.</p>')+'</details>'}).join(''),'v5-floor-evidence-'+r.id);
}
function visualEvidence(r){const v=r.visualMapEvidence;return v?'<h3>Visual map evidence</h3><p>'+esc(v.status)+'</p><p>'+esc(v.file+' · page '+v.page)+'</p><p>'+esc(v.panels.join(' · ')||'No map panels')+'</p>'+(v.panelDetails?.length?panelEvidence(v):v.observations.map(x=>'<p>'+esc(x)+'</p>').join(''))+'<p>Reference observations only; original artwork not published and no verified tile path implied.</p>':r.layoutReferences?.length?'<h3>Source layout panels</h3><p>'+esc(r.layoutReferences.join(' · '))+'</p><p>Panel labels only; visual tile review pending.</p>':''}

return {landmarkQueue,evidenceTime,gameplayEvidence,floorEvidenceOverview,visualEvidence};
};
// Source-listed map layers are a presentation concern; no state or event ownership.
V5AtlasReferenceView.mapReferenceLayers=function({card,esc,checks,getClassifications,activeRoom,referenceStatus,alphaRows}){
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
 const room=withFloor?activeRoom(r,m.selected):null;
 const floor=mapReferenceFloor(r,room);
 const normFloor=mapReferenceNormFloor,options=withFloor?mapReferenceFloorOptions(r,mode):[];
 const listedFloor=options.some(([id])=>id===m.listedFloor)?m.listedFloor:'all';
 const scope=withFloor&&mapReferenceScopes.some(([id])=>id===m.referenceScope)?m.referenceScope:'all';
 const filterOn=!!floor&&listedFloor==='all'&&m.floorOnly===true;
 const floorControl=floor?'<button type="button" data-map-reference-floor aria-pressed="'+filterOn+'">'+(filterOn?'Show all floors':'Show '+esc(floor)+' only')+'</button>':'';
 const option=(id,label,selected)=>'<option value="'+esc(id)+'"'+(selected===id?' selected':'')+'>'+esc(label)+'</option>';
 const filters=withFloor?'<div class="flex"><label>Listed floor <select data-map-reference-listed-floor>'+option('all','All listed floors',listedFloor)+options.map(([id,label])=>option(id,label,listedFloor)).join('')+'</select></label><label>Reference status <select data-map-reference-scope>'+mapReferenceScopes.map(([id,label])=>option(id,label,scope)).join('')+'</select></label></div>':'';
 // Read completion and classification evidence once per active layer render.
 const savedChecks=withFloor?checks():null,records=withFloor?getClassifications():[];
 const row=({x,status},kind)=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc([status.classification,status.progress,x.floor||'Floor unknown',x.location||'Exact location unplaced'].join(' · '))+'</small></div><button type="button" data-map-reference-key="'+esc(JSON.stringify([r.id,kind,x.id]))+'">Open reference</button></div>';
 const list=(kind,title)=>{
  const all=mapReferenceRows(r,kind),floorKey=x=>normFloor(x.floor)?'floor:'+normFloor(x.floor):'unknown';
  // An explicit listed floor never renders other floors, so do not classify hidden records.
  // The active-room toggle still shows unknown/other floor disclosures and evaluates all rows.
  const candidates=listedFloor==='all'?all:all.filter(x=>floorKey(x)===listedFloor);
  const rows=candidates.map(x=>({x,status:referenceStatus(r,kind,x,savedChecks,records)})).filter(z=>mapReferenceScopeMatches(scope,z.status));
  const show=rows.filter(({x})=>!filterOn||normFloor(x.floor)===normFloor(floor));
  const unknown=filterOn?rows.filter(({x})=>!normFloor(x.floor)):[],other=filterOn?rows.filter(({x})=>normFloor(x.floor)&&normFloor(x.floor)!==normFloor(floor)):[];
  return '<h3>'+title+'</h3><p><small>'+show.length+' of '+all.length+' listed references in selected scope</small></p>'+(show.map(x=>row(x,kind)).join('')||'<p>No listed references for this scope.</p>')+(unknown.length?'<details><summary>Floor unknown ('+unknown.length+')</summary>'+unknown.map(x=>row(x,kind)).join('')+'</details>':'')+(other.length?'<details><summary>Other listed floors ('+other.length+')</summary>'+other.map(x=>row(x,kind)).join('')+'</details>':'');
 };
 let body='';
 if(mode==='trainers'||mode==='both')body+=list('trainers','Trainer references');
 if(mode==='items'||mode==='both')body+=list('items','Collectible references');
 if(mode==='alpha'){
  const rows=alphaRows(r);
  body='<h3>Historical Alpha sightings · entire area</h3><p>Exact area-name matches only. Date, floor, tile and current availability are unverified. Not live sightings.</p>'+(rows.map(({row:x})=>'<div class="vrow"><div><b>'+esc(x.species)+'</b><small>'+esc([x.zone,x.subzone].filter(Boolean).join(' · '))+'</small><small>'+esc(x.access||'Access not specified')+'</small></div></div>').join('')||'<p>No linked historical references for this area.</p>');
 }
 return card('Map reference layers',controls+floorControl+filters+'<p><small>Listed references only; no guessed pins or verified interaction tiles.</small></p>'+body);
}
return {mapReferenceModes,mapReferenceFloor,mapReferenceScopes,mapReferenceRows,mapReferenceFloorOptions,mapReferenceScopeMatches,mapReferenceLayers};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasReferenceView;
