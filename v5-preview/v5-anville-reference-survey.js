/* Original coarse feature observations from the public Anville BW reference.
   Source pixel space only; not a collision map or a copy of artwork. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5AnvilleReferenceSurvey=api})(globalThis,function(){
'use strict';
const source={url:'https://archives.bulbagarden.net/wiki/File:Anville_Town_Spring_BW.png',revision:'1220443',width:848,height:754,edition:'BW',status:'reference-only'};
const feature=(id,kind,plane,points,note)=>({id,kind,plane,points,note,reviewed:false});
const features=[
 feature('north-house','structure','town-ground',[[490,391],[555,391],[555,409],[490,409]],'Approximate front base only; roof is not ground collision.'),
 feature('southwest-house','structure','town-ground',[[410,518],[478,518],[478,537],[410,537]],'Approximate front base; doorway landing not measured.'),
 feature('southeast-house','structure','town-ground',[[554,518],[622,518],[622,537],[554,537]],'Approximate front base; doorway landing not measured.'),
 feature('south-open-ground','surface','town-ground',[[386,541],[646,541],[646,591],[386,591]],'Open ground appearance; NPC and fence gaps require review.'),
 feature('east-open-ground','surface','town-ground',[[565,322],[638,322],[644,445],[481,445],[481,417],[565,417]],'Open grass-colored ground appearance, not an encounter classification.'),
 feature('north-pale-path','surface','town-ground',[[630,100],[647,78],[678,78],[691,104],[691,137],[716,140],[704,204],[673,204],[673,165],[661,165],[661,122],[630,122]],'Pale path appearance; cliff elevation and ledges unverified.'),
 feature('east-tree-belt','vegetation','town-ground',[[724,109],[844,109],[844,587],[668,587],[652,480],[658,324],[724,298]],'Coarse tree belt envelope; individual trunks and passage gaps not classified.'),
 feature('south-fence','boundary','town-ground',[[375,592],[633,592],[633,604],[375,604]],'Fence segments and gaps; envelope is not a continuous wall.'),
 feature('south-cliff','boundary','town-ground',[[350,614],[848,614],[848,642],[630,642],[570,666],[415,666],[350,640]],'Visible cliff face; top and bottom planes must not be joined.'),
 feature('turntable','rail-feature','rail-yard',[[154,270],[204,221],[333,221],[391,274],[394,343],[350,394],[188,394],[154,342]],'Rail turntable appearance; not a walkable polygon.'),
 feature('rail-bridge','structure','upper-bridge',[[117,408],[381,408],[381,472],[117,472]],'Elevated bridge deck; separate from town-ground.'),
 feature('station-stair','transition','stairs',[[120,469],[182,469],[182,561],[120,561]],'Stair footprint only; trigger, landings and step count unknown.'),
 feature('station-platform','surface','station-lower',[[97,562],[241,562],[241,705],[97,705]],'Lower platform appearance, not verified ground collision.')
];
const landmarks=[
 {id:'north-house-front',pixel:[520,407],plane:'town-ground',note:'Approximate frontage midpoint; not the exterior standing tile.'},
 {id:'southwest-house-front',pixel:[440,535],plane:'town-ground',note:'Approximate frontage midpoint.'},
 {id:'southeast-house-front',pixel:[584,535],plane:'town-ground',note:'Approximate frontage midpoint.'},
 {id:'bridge-west-top',pixel:[150,469],plane:'upper-bridge',note:'Approximate top stair/bridge junction; not a trigger.'},
 {id:'stairs-lower-end',pixel:[150,561],plane:'station-lower',note:'Approximate lower stair junction; not a trigger.'}
];
// Recovered the existing owner-supplied wiki PDF, page 1, image object 74.
// These are manually read coarse pixel envelopes from the original 339x344
// embedded panel, not rescaled coordinates from the alternate BW reference.
// Preserve one area ID and reuse the existing nine-step local corridor.
const wikiPanel={file:'Anville Town - PokeMMO Wiki.pdf',page:1,imageObject:74,width:339,height:344,areaId:'unova:anville-town',status:'reference-only'};
const wikiFeatures=[
 feature('north-house-base','structure','town-ground',[[200,177],[233,177],[233,188],[200,188]],'Front base appearance; door tile unknown.'),
 feature('southwest-house-base','structure','town-ground',[[163,235],[196,235],[196,247],[163,247]],'Front base appearance; door tile unknown.'),
 feature('southeast-house-base','structure','town-ground',[[230,235],[263,235],[263,247],[230,247]],'Front base appearance; door tile unknown.'),
 feature('south-corridor','surface','town-ground',[[148,249],[274,249],[274,268],[148,268]],'Open ground between southern houses; NPCs and exact collision unverified.'),
 feature('middle-open-ground','surface','town-ground',[[155,195],[276,195],[276,204],[155,204]],'Open ground south of northern house; do not classify every adjacent grass tile.'),
 feature('north-east-path','surface','town-ground',[[265,34],[294,34],[295,56],[306,56],[306,74],[291,88],[278,75],[278,61],[265,61]],'Pale path appearance; elevation boundaries unverified.'),
 feature('east-tree-belt','vegetation','town-ground',[[280,145],[338,145],[338,270],[280,270]],'Tree belt envelope; trunks, gaps and collision not classified.'),
 feature('south-fence-west','boundary','town-ground',[[146,272],[182,272],[182,279],[146,279]],'Fence appearance; does not establish full collision.'),
 feature('south-fence-east','boundary','town-ground',[[212,272],[269,272],[269,279],[212,279]],'Fence appearance with possible gaps.'),
 feature('south-cliff','boundary','town-ground',[[128,279],[338,279],[338,310],[142,310],[128,294]],'Visible drop; no implied route across cliff.'),
 feature('rail-turntable','rail-feature','rail-yard',[[43,114],[72,94],[124,94],[151,114],[154,151],[134,173],[92,187],[60,173],[44,151]],'Rail feature appearance; not walking terrain.'),
 feature('upper-bridge','structure','upper-bridge',[[26,184],[155,184],[155,216],[26,216]],'Elevated structure; separate plane.'),
 feature('station-stairs','transition','stairs',[[28,215],[55,215],[55,257],[28,257]],'Stair footprint; actual trigger/landing unverified.'),
 feature('station-platform','surface','station-lower',[[19,258],[84,258],[84,328],[19,328]],'Lower platform appearance; not verified walkable.')
];
function wikiCorridor(local){
 const steps=local?.corridorSteps,edges=local?.edges;
 if(!Number.isInteger(steps)||steps!==9||!Array.isArray(edges)||edges.length!==steps||!edges.every((e,i)=>e.from?.col===i&&e.from?.row===0&&e.to?.col===i+1&&e.to?.row===0))return null;
 // Door frontage x centers measured approximately in this specific panel.
 // The displayed line is a schematic over open ground, not a measured
 // standing position or a new route graph. No reverse edge is inferred.
 const startX=179,endX=247,y=253;
 return {source:'existing southern corridor',steps,horizontalPixelsPerConditionalStep:(endX-startX)/steps,points:[{x:startX,y},...edges.map(e=>({x:startX+(endX-startX)*e.to.col/steps,y}))],reviewed:false,routable:false};
}
function renderWikiPanel(local,colors){
 const q=wikiCorridor(local);
 const polygons=wikiFeatures.map(f=>'<polygon points="'+f.points.map(p=>p.join(',')).join(' ')+'" fill="'+colors[f.kind]+'" fill-opacity=".4" stroke="'+colors[f.kind]+'" stroke-width="1.2"><title>'+f.id+' · '+f.plane+' · '+f.note+'</title></polygon>').join('');
 const line=q?'<polyline data-existing-corridor-overlay points="'+q.points.map(p=>p.x+','+p.y).join(' ')+'" fill="none" stroke="#ffda73" stroke-width="2" stroke-dasharray="3 2"/>'+q.points.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="1.7" fill="#ffda73"/>').join(''):'';
 return '<section data-anville-wiki-panel><h4>Recovered existing PokeMMO wiki panel</h4><p>Page 1 · image object 74 · 339 × 344 pixels · '+wikiFeatures.length+' reference feature regions.</p><svg role="img" aria-label="Original coarse feature diagram from the previously supplied wiki map" viewBox="0 0 339 344" style="display:block;width:100%;max-width:420px;margin:auto;background:#27363e">'+polygons+line+'</svg>'+(q?'<p>Gold: existing nine-step eastward corridor, schematically overlaid between approximate house frontages. Conditional horizontal scale '+q.horizontalPixelsPerConditionalStep.toFixed(2)+' source pixels per step. No standing coordinates or vertical scale certified.</p>':'<p>Existing corridor evidence unavailable for overlay.</p>')+'<small>Artwork not embedded. Source pixels are separate from the alternate BW map and game tile grid.</small></section>';
}
function compare(coverage,local){
 const sw=coverage?.facades?.find(x=>x.id==='interior-sw'),se=coverage?.facades?.find(x=>x.id==='interior-se');
 if(!sw||!se||!local)return {status:'missing-local-evidence',reviewed:false};
 const a=sw.points[1],b=se.points[1],dx=b.col-a.col,dy=b.row-a.row;
 // The public reference midpoints are 144px apart horizontally. Existing
 // continuous local corridor supports nine conditional eastward steps.
 // Facade estimates come from weak long-baseline projection, not door tiles.
 const corridorSteps=local.corridorSteps;
 if(!Number.isInteger(corridorSteps)||corridorSteps<1)return {status:'missing-local-evidence',reviewed:false};
 return {status:'needs-review',referenceDelta:[144,0],projectedFacadeDelta:[dx,dy],corridorDelta:[corridorSteps,0],horizontalDiscrepancy:Math.abs(dx-corridorSteps),verticalDiscrepancy:Math.abs(dy),referencePixelsPerConditionalHorizontalStep:144/corridorSteps,reviewed:false,routable:false,note:'Approximate reference frontages are not measured standing landmarks. The southern facade projection and local corridor disagree; no global transform accepted.'};
}
function render(coverage,local){
 const q=compare(coverage,local),colors={structure:'#8794a0',surface:'#b9ab85',vegetation:'#68965e',boundary:'#d2a16e','rail-feature':'#8294a4',transition:'#e2c45d'};
 const p=features.map(f=>'<polygon points="'+f.points.map(x=>x.join(',')).join(' ')+'" fill="'+colors[f.kind]+'" fill-opacity=".36" stroke="'+colors[f.kind]+'" stroke-width="3"><title>'+f.id+' · '+f.plane+' · '+f.note+'</title></polygon>').join('');
 const dots=landmarks.map(l=>'<circle cx="'+l.pixel[0]+'" cy="'+l.pixel[1]+'" r="5" fill="#fff"><title>'+l.id+' · '+l.note+'</title></circle>').join('');
 const detail=q.status==='needs-review'?'<p>Southern frontage comparison: reference 144px east; provisional gameplay facade projection '+q.projectedFacadeDelta[0].toFixed(2)+' columns and '+q.projectedFacadeDelta[1].toFixed(2)+' rows; local corridor '+q.corridorDelta[0]+' conditional east steps. Alignment not accepted.</p>':'<p>Local evidence unavailable for comparison.</p>';
 return '<section data-anville-reference-survey><h4>Reference feature survey — source pixels only</h4><p>'+features.length+' coarse feature regions · '+landmarks.length+' approximate landmarks · no imported collision tiles. Original map link above/below.</p><svg role="img" aria-label="Original coarse reference feature annotations, not a navigable map" viewBox="0 0 848 754" style="display:block;width:100%;max-width:520px;background:#27363e;margin:auto">'+p+dots+'</svg>'+detail+'<details><summary>Feature notes and separate planes</summary><ul>'+features.map(f=>'<li>'+f.id+' · '+f.plane+' · '+f.note+'</li>').join('')+'</ul></details>'+renderWikiPanel(local,colors)+'<small>Reference appearance only; no assets copied, no ground registration, no production routing.</small></section>';
}
return {source,features,landmarks,compare,render,wikiPanel,wikiFeatures,wikiCorridor};
});
