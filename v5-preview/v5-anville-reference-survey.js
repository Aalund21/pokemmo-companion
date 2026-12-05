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
 return '<section data-anville-reference-survey><h4>Reference feature survey — source pixels only</h4><p>'+features.length+' coarse feature regions · '+landmarks.length+' approximate landmarks · no imported collision tiles. Original map link above/below.</p><svg role="img" aria-label="Original coarse reference feature annotations, not a navigable map" viewBox="0 0 848 754" style="display:block;width:100%;max-width:520px;background:#27363e;margin:auto">'+p+dots+'</svg>'+detail+'<details><summary>Feature notes and separate planes</summary><ul>'+features.map(f=>'<li>'+f.id+' · '+f.plane+' · '+f.note+'</li>').join('')+'</ul></details><small>Reference appearance only; no assets copied, no ground registration, no production routing.</small></section>';
}
return {source,features,landmarks,compare,render};
});
