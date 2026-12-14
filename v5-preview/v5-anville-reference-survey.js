/* Original coarse feature observations from the public Anville BW reference.
   Source pixel space only; not a collision map or a copy of artwork. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./v5-terrain-compiler.js'):root.V5TerrainCompiler);if(typeof module==='object'&&module.exports)module.exports=api;else root.V5AnvilleReferenceSurvey=api})(globalThis,function(C){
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
// Trial source-local grid, not a global map transform. Horizontal pitch
// corroborates the existing nine-step corridor; vertical pitch assumes
// two tiles per repeated 12px tree spacing (not yet gameplay-confirmed).
const trialGrid=Object.freeze({originX:179.5,originY:253,pitchX:7.5,pitchY:6,minCol:-5,minRow:-19,cols:27,rows:24});
// Project the recorded local doorway pitch ratio into the source image using
// the independent southern corridor frontage spacing as its horizontal scale.
// This transfers measured relative movement, not a certified global homography.
function measuredSourceGrid(doorway,corridor,offset= -3.75){
 const x=doorway?.pitchX,y=doorway?.pitchY,px=corridor?.horizontalPixelsPerConditionalStep;
 if(![x,y,px].every(v=>Number.isFinite(v)&&v>0)||corridor?.steps!==9||!Number.isFinite(offset)||offset< -7.5||offset>3.75)return null;
 const py=px*y/x;
 if(px<6||px>9||py<4||py>8)return null;
 return {...trialGrid,originX:trialGrid.originX+offset,pitchX:px,pitchY:py,alignment:'recording-scaled source-local hypothesis',measurement:{clip:doorway.clip,horizontal:x,vertical:y,referenceScale:px/x,corridorSteps:corridor.steps,offset},reviewed:false,routable:false};
}
const rect=(id,terrain,l,t,r,b)=>({id,terrain,points:[[l,t],[r,t],[r,b],[l,b]]});
const wikiGroundMasks=[
 // Rechecked the recovered 339x344 source directly. The continuous lawn
 // is one surface outline, not separate rectangles that create artificial
 // seams. Leave the railway-side structure and ledge top unclassified.
 {id:'continuous-town-lawn',terrain:'walk',points:[[137,248],[150,248],[150,201],[156,201],[156,192],[160,192],[160,159],[171,159],[171,153],[189,153],[189,145],[232,145],[232,137],[274,137],[274,146],[279,146],[279,270],[137,270]]},
 // Existing full-area panel: the lawn extends above the house on
 // both sides. Preserve the nearby fence and upper-bank exclusions.
 {id:'northwest-house-lawn',terrain:'walk',points:[[185,133],[211,133],[211,145],[198,145],[198,157],[185,157]]},
 {id:'northeast-house-lawn',terrain:'walk',points:[[235,132],[264,132],[269,146],[235,146]]},
 // Lower section ends before the cliff/fence line. North-east elevated
 // path is not projected into this ground plane.
 // Exclude entire apparent building silhouettes, shrubs, tree belt and
 // cliff/fence uncertainty from candidate routes; not certified collision.
 rect('north-house-envelope','blocked',198,145,233,191),
 rect('sw-house-envelope','blocked',161,204,197,249),
 rect('se-house-envelope','blocked',229,204,264,249),
 rect('sw-shrub-envelope','blocked',153,228,161,249),
 rect('se-shrub-envelope','blocked',264,228,273,248),
 rect('north-shrub-envelope','blocked',190,172,198,191),
 // Fixed small shrub/object appearances; exclude conservatively. Moving
 // people are not baked into permanent terrain or treated as confirmed walls.
 rect('northwest-small-shrub','blocked',163,169,174,183),
 rect('west-rail-wall-envelope','unknown',145,208,151,242),
 rect('north-ledge-foot-envelope','unknown',226,132,279,139),
 rect('east-dense-trees','blocked',279,145,338,274),
 rect('southern-cliff','blocked',135,280,338,310),
 rect('west-fence-envelope','unknown',145,271,180,279),
 rect('center-fence-envelope','unknown',197,271,218,279),
 rect('east-fence-envelope','unknown',227,271,269,279)
];
// Roofs and tree crowns are not ground collision boundaries. Apply a
// general edge rule to every rectangular house/shrub/tree silhouette,
// not just the seven mismatches. Only classify edge-intersecting cells
// as unknown; do not turn any obstacle into walkable terrain. Keep the
// baseline for comparison and use existing compiler exact-run drafts.
function silhouetteUncertainty(baseline,g,groundMasks=wikiGroundMasks){
 const masks=new Map(groundMasks.filter(p=>p.terrain==='blocked').map(p=>[p.id,p]));
 const silhouette=p=>/house-envelope$|shrub(?:-envelope)?$|dense-trees$/.test(p.id);
 const positions=baseline.cells.filter(c=>{
  if(c.status!=='candidate'||c.terrain!=='blocked')return false;
  const obstacles=c.sources.map(id=>masks.get(id)).filter(Boolean);
  if(!obstacles.length)return false;
  return obstacles.every(p=>{
   if(!silhouette(p))return false;
   const xs=p.points.map(v=>v[0]),ys=p.points.map(v=>v[1]);
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
   const x=g.originX+c.col*g.pitchX,y=g.originY+c.row*g.pitchY,dx=.4*g.pitchX,dy=.4*g.pitchY;
   // Same inset footprint as the existing compiler. Entirely inside
   // a rectangle stays a blocked candidate; touching/crossing the
   // silhouette is unresolved. No source-pixel rescaling involved.
   return !(x-dx>left&&x+dx<right&&y-dy>top&&y+dy<bottom);
  });
 });
 const runs=[];
 for(const p of positions){
  const last=runs[runs.length-1];
  if(last&&last[0]===p.row&&last[2]+1===p.col)last[2]=p.col;
  else runs.push([p.row,p.col,p.col]);
 }
 return {positions:positions.map(p=>({col:p.col,row:p.row,sources:p.sources.slice()})),runs};
}
// The Dec 5 10:01:45 recording at 85s and 105s shows the player
// standing on the lawn west of the eastern tree trunks. The recovered
// 339x344 overview places the crown boundary near x279 and trunk bases
// farther east. Trial x282 is the conservative 3px ground-contact
// adjustment; preserve the original canopy mask for comparison.
// These are appearance hypotheses, not registered or reviewed collision.
function groundContactMasks(){
 return wikiGroundMasks.map(p=>p.id==='continuous-town-lawn'?{...p,points:p.points.map(([x,y])=>[x===279?282:x,y])}:p.id==='east-dense-trees'?{...p,points:p.points.map(([x,y])=>[x===279?282:x,y])}:p);
}
function wikiCandidate(options={}){
 if(!C)return null;
 const groundMasks=options.groundContactTrial===true?groundContactMasks():wikiGroundMasks;
 const g=options.grid||trialGrid,polygons=groundMasks.map(p=>({id:p.id,terrain:p.terrain,source:options.groundContactTrial===true&&['continuous-town-lawn','east-dense-trees'].includes(p.id)?'Original overview + Dec 5 footage; provisional eastern ground-contact boundary':'Existing wiki panel object 74; coarse conservative appearance',layer:p.terrain==='walk'?'surface':'obstacle',points:p.points.map(([x,y])=>[(x-g.originX)/g.pitchX,(y-g.originY)/g.pitchY])}));
 const spec={areaId:wikiPanel.areaId,plane:'wiki-town-ground-hypothesis',minCol:g.minCol,minRow:g.minRow,cols:g.cols,rows:g.rows,polygons};
 const baseline=C.compile(spec),uncertainty=silhouetteUncertainty(baseline,g,groundMasks);
 const map=options.rawEnvelopes===true||!uncertainty.runs.length?baseline:C.compile({...spec,proposals:[{terrain:'unknown',source:'Reference silhouette boundary; ground collision unresolved',runs:uncertainty.runs}]});
 const path=C.preview(map,{col:0,row:0},{col:9,row:0});
 return {map,path,grid:g,baselineCounts:baseline.counts,boundaryUncertainty:uncertainty,groundContactTrial:options.groundContactTrial===true,reviewed:false,routable:false,alignment:g.alignment||'source-local hypothesis only'};
}
// Compare existing local motion to the trial grid under its explicitly
// assumed southwest-origin correspondence. Never inject observed cells,
// promote a mask, or create a route between source coordinate planes.
function southernCompatibility(q,local){
 const net=local?.southernNetwork,ex=net?.maps?.find(m=>m.id==='south-houses-exterior');
 if(!q?.map||!ex||!Array.isArray(ex.vertices)||!Array.isArray(ex.edges))return null;
 const m=q.map,lookup=(p)=>m.cells.find(c=>c.col===p.col&&c.row===p.row);
 const vertices=ex.vertices.map(p=>{const c=lookup(p);return {col:p.col,row:p.row,terrain:c?.terrain||'outside',status:!c?'outside':c.status==='candidate'&&c.terrain==='walk'?'compatible':c.terrain==='blocked'?'contradiction':'unresolved'}});
 const by=new Map(vertices.map(p=>[p.col+','+p.row,p]));
 const edges=ex.edges.map(e=>{const a=by.get(e.from.col+','+e.from.row),b=by.get(e.to.col+','+e.to.row),same=e.from.reference===ex.id&&e.to.reference===ex.id,cardinal=Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1;return {from:e.from,to:e.to,status:same&&cardinal&&a?.status==='compatible'&&b?.status==='compatible'?'compatible':'needs-review'}});
 const portals=(net.crossings||[]).map(e=>({id:e.id,from:e.from,to:e.to,existingCandidate:true,globalMatched:false}));
 const destinations=(local.items||[]).filter(i=>i.id==='rare-candy'||i.id==='ultra-ball').map(i=>({id:i.id,name:i.name,location:i.location,section:i.id==='rare-candy'?'interior-se':'north-grass',tile:null,verified:false}));
 return {vertices,edges,portals,destinations,compatibleVertices:vertices.filter(x=>x.status==='compatible').length,compatibleEdges:edges.filter(x=>x.status==='compatible').length,contradictions:vertices.filter(x=>x.status==='contradiction'),unresolved:vertices.filter(x=>x.status!=='compatible'),reviewed:false,routable:false};
}
// Use the existing northern standing/movement coverage. The source
// frontage suggests roughly (5,-10) in the southern trial grid. Search
// a bounded +/-2 tile neighborhood rather than force an exact match.
// Score compatibility, not alignment confidence: a broad open surface
// may fit many offsets. Keep each original coordinate system intact.
function northOffsetReview(q,coverage){
 if(!q?.map||!Array.isArray(coverage?.cells))return null;
 const cells=q.map.cells,by=new Map(cells.map(c=>[c.col+','+c.row,c]));
 const standing=coverage.cells.filter(c=>c.standingObserved);
 if(!standing.length||!standing.some(c=>c.col===0&&c.row===0))return null;
 const key=p=>p.col+','+p.row,unique=new Set(standing.map(key));if(unique.size!==standing.length)return null;
 const edges=standing.flatMap(p=>(p.directions||[]).filter(d=>d?.status==='observed movement'&&d.to&&unique.has(key(d.to))&&Math.abs(d.to.col-p.col)+Math.abs(d.to.row-p.row)===1).map(d=>({from:{col:p.col,row:p.row},to:d.to})));
 const candidates=[];
 for(let dy=-12;dy<=-8;dy++)for(let dx=3;dx<=7;dx++){
  const points=standing.map(p=>{const col=p.col+dx,row=p.row+dy,c=by.get(col+','+row),status=!c?'outside':c.status==='candidate'&&c.terrain==='walk'?'compatible':c.terrain==='blocked'?'contradiction':'unresolved';return {original:{col:p.col,row:p.row},col,row,status,sources:c?.sources||[]}});
  const states=new Map(points.map(p=>[key(p.original),p.status]));
  const compatibleEdges=edges.filter(e=>states.get(key(e.from))==='compatible'&&states.get(key(e.to))==='compatible').length;
  candidates.push({dx,dy,compatible:points.filter(p=>p.status==='compatible').length,contradictions:points.filter(p=>p.status==='contradiction').length,unknown:points.filter(p=>p.status==='unresolved').length,outside:points.filter(p=>p.status==='outside').length,compatibleEdges,points});
 }
 candidates.sort((a,b)=>b.compatible-a.compatible||a.contradictions-b.contradictions||b.compatibleEdges-a.compatibleEdges||Math.abs(a.dx-5)+Math.abs(a.dy+10)-Math.abs(b.dx-5)-Math.abs(b.dy+10)||a.dy-b.dy||a.dx-b.dx);
 const best=candidates[0],ties=candidates.filter(x=>x.compatible===best.compatible&&x.contradictions===best.contradictions&&x.compatibleEdges===best.compatibleEdges).length;
 // Group conflicting positions by existing mask provenance to review
 // a small number of terrain boundaries rather than redo tile surveys.
 const states=new Map(best.points.map(p=>[key(p.original),p.status]));
 const edgeReview=edges.map(e=>{
  const fromStatus=states.get(key(e.from)),toStatus=states.get(key(e.to));
  const endpoints=[fromStatus,toStatus];
  const status=endpoints.includes('outside')?'outside':endpoints.includes('contradiction')?'contradiction':endpoints.every(x=>x==='compatible')?'compatible':'unresolved';
  return {...e,fromStatus,toStatus,status};
 });
 const edgeCounts={compatible:0,contradiction:0,unresolved:0,outside:0};
 for(const e of edgeReview)edgeCounts[e.status]++;
 const groups=new Map();
 for(const p of best.points.filter(p=>p.status!=='compatible')){
  const k=p.sources.length?p.sources.filter(s=>s!=='Reference silhouette boundary; ground collision unresolved').slice().sort().join(' + '):p.status;
  const g=groups.get(k)||{source:k,positions:[]};g.positions.push({col:p.col,row:p.row,status:p.status,original:p.original});groups.set(k,g);
 }
 const rankedGroups=[...groups.values()].map(g=>{
  const affected=new Set(g.positions.map(p=>key(p.original)));
  // Count each directed edge once within a group even if both endpoints belong to it.
  const affectedEdges=edgeReview.filter(e=>e.status!=='compatible'&&(affected.has(key(e.from))||affected.has(key(e.to)))).length;
  return {...g,affectedEdges};
 }).sort((a,b)=>b.affectedEdges-a.affectedEdges||b.positions.length-a.positions.length||a.source.localeCompare(b.source));
 return {status:'needs-independent-alignment',tested:candidates.length,standing:standing.length,edges:edges.length,best,ties,edgeReview,edgeCounts,groups:rankedGroups,candidates:candidates.map(({points,...rest})=>rest),reviewed:false,routable:false,joined:false};
}
// The two railway surfaces occupy distinct elevations. Reuse the
// existing visual polygons, not the town collision grid or its routes.
function sourcePlaneCandidate(plane,shape,obstacles,alignment='trial display pitch only; scale, landings and registration unknown',g=trialGrid){
  const xs=shape.points.map(p=>p[0]),ys=shape.points.map(p=>p[1]),minCol=Math.floor((Math.min(...xs)-g.originX)/g.pitchX),maxCol=Math.ceil((Math.max(...xs)-g.originX)/g.pitchX),minRow=Math.floor((Math.min(...ys)-g.originY)/g.pitchY),maxRow=Math.ceil((Math.max(...ys)-g.originY)/g.pitchY);
  const masks=[{id:shape.id,terrain:'walk',points:shape.points},...obstacles];
  const map=C.compile({areaId:wikiPanel.areaId,plane,minCol,minRow,cols:maxCol-minCol+1,rows:maxRow-minRow+1,polygons:masks.map(p=>({id:p.id,terrain:p.terrain,layer:p.terrain==='walk'?'surface':'obstacle',source:'Existing source-pixel drawing; visual candidate only',points:p.points.map(([x,y])=>[(x-g.originX)/g.pitchX,(y-g.originY)/g.pitchY])}))});
  return {map,grid:g,reviewed:false,routable:false,alignment};
}
function railwayCandidates(layout,g=trialGrid){
 if(!C||!layout||layout.width!==wikiPanel.width||layout.height!==wikiPanel.height)return [];
 const lower=layout.surfaces?.find(p=>p.id==='station-lower-platform'),upper=layout.details?.find(p=>p.id==='upper-bridge');if(!lower||!upper)return [];
 // Exclude approximate fixture envelopes, not mobile NPCs. Railings
 // remain uncertain boundary bands, not certified obstacle tiles.
 return [
  sourcePlaneCandidate('station-lower-appearance',lower,[
   rect('bench-pair-north','blocked',30,294,44,303),
   rect('bench-pair-south','blocked',30,307,44,316),
   rect('station-sign','unknown',55,254,75,265),
   rect('station-bin','blocked',54.6,265.6,61.4,272.4),
   rect('trackside-boundary','unknown',75,256,80,329)
  ],g.alignment,g),
  sourcePlaneCandidate('bridge-upper-appearance',upper,[
   rect('north-railing','unknown',24,186,148,191),
   rect('south-railing','unknown',54,210,148,215),
   rect('stair-approach','unknown',24,210,54,219),
   rect('town-approach','unknown',145,187,151,213)
  ],g.alignment,g)
 ];
}
// The elevated northern paths and stair slope are not extensions of
// the town-ground tile plane. Keep them independent in the drawing.
function raisedCandidates(layout,g=trialGrid){
 if(!C||!layout||layout.width!==wikiPanel.width||layout.height!==wikiPanel.height)return [];
 const get=id=>layout.surfaces?.find(p=>p.id===id),grass=get('north-grass-clearing'),paving=get('north-paving'),stairs=get('station-stair-surface'),bank=get('north-bank-face'),trees=get('north-tree-belt');
 if(!grass||!paving||!stairs||!bank||!trees)return [];
 const uncertain=p=>({id:p.id,terrain:'unknown',points:p.points});
 const limits=[uncertain(bank),uncertain(trees),rect('north-cliff-edge','unknown',224,57,233,113),rect('north-fence-approach','unknown',252,111,280,118)];
 const shared=[rect('grass-paving-overlap','unknown',266,49,281,77)];
 // No stair step count or horizontal projection is established. The
 // footprint is drawn but every stair cell remains unclassified.
 return [
  sourcePlaneCandidate('north-clearing-appearance',grass,[...limits,...shared],g.alignment,g),
  sourcePlaneCandidate('north-paving-appearance',paving,[...limits,...shared],g.alignment,g),
  sourcePlaneCandidate('station-stairs-appearance',stairs,[{...uncertain(stairs),id:'unregistered-stair-slope'}],'stair footprint only; no game step count or landing alignment',g)
 ];
}
// Reuse the room surveys. North has a measured candidate lattice;
 // southern rooms have only a visual floor sampler until their local
 // movement references are registered to the full-room drawings.
function roomCandidate(drawing,northLattice,northReview){
 if(!C||!drawing||!['interior-n','interior-sw','interior-se'].includes(drawing.room))return null;
 const room=drawing.room,plane=room+'-appearance',floor=drawing.features.find(f=>f.kind==='floor');if(!floor||floor.points.length!==4)return null;
 const masks=features=>features.map(f=>({id:f.id,source:drawing.source,terrain:f.kind==='door'||f.id==='kitchen-rug'?'unknown':f.kind==='furniture'||f.kind==='wall'?'blocked':'walk',layer:f.kind==='door'||f.id==='kitchen-rug'||f.kind==='furniture'||f.kind==='wall'?'obstacle':'surface',points:f.points}));
 let spec,project,coordinateSpace;
 if(room==='interior-n'){
  if(!northLattice||!northReview)return null;
  const h=northLattice.transform,b=northLattice.window,src=northLattice.features.find(f=>f.kind==='floor').sourcePoints;
  const scale=(floor.points[1][0]-floor.points[0][0])/(src[1][0]-src[0][0]);
  const x0=floor.points[0][0]-scale*src[0][0],y0=floor.points[0][1]-scale*src[0][1];
  project=([x,y])=>{const z=h[6]*x+h[7]*y+h[8];return [x0+scale*(h[0]*x+h[1]*y+h[2])/z/2,y0+scale*(h[3]*x+h[4]*y+h[5])/z/2]};
  spec={minCol:b.minCol,minRow:b.minRow,cols:b.maxCol-b.minCol+1,rows:b.maxRow-b.minRow+1,polygons:masks(northLattice.features),observed:northReview.vertices.map(p=>({col:p.col,row:p.row,source:'Existing northern house standing observation; candidate only'}))};
  coordinateSpace='Existing northern candidate movement lattice';
 }else{
  // The four corners describe a trapezoidal visible floor. Rectify
  // only for display. Nine by seven subdivisions are a visual trial
  // based on the northern room extent hypothesis, NOT game dimensions.
  const [tl,tr,br,bl]=floor.points,cols=9,rows=7,w0=tr[0]-tl[0],w1=br[0]-bl[0],dy=bl[1]-tl[1];
  if(!(w0>0&&w1>0&&dy>0))return null;
  const unproject=([x,y])=>{const t=(y-tl[1])/dy,w=w0+(w1-w0)*t,l=tl[0]+(bl[0]-tl[0])*t;return [cols*(x-l)/w-.5,rows*t*w1/w-.5]};
  project=([x,y])=>{const u=(x+.5)/cols,v=(y+.5)/rows,t=v*w0/(w1-v*(w1-w0)),w=w0+(w1-w0)*t;return [tl[0]+(bl[0]-tl[0])*t+u*w,tl[1]+dy*t]};
  spec={minCol:-1,minRow:-1,cols:cols+2,rows:rows+2,polygons:masks(drawing.features).map(f=>({...f,points:f.points.map(unproject)}))};
  coordinateSpace='Room-local visual subdivisions, not measured game tiles';
 }
 const map=C.compile({areaId:wikiPanel.areaId,plane,...spec});
 return {map,project,coordinateSpace,reviewed:false,routable:false};
}
function renderRoomOverlay(q){
 if(!q)return '';
 const colors={walk:'#92e2a6',blocked:'#e39880',unknown:'#8898a0',conflict:'#edb15a'};
 return '<g data-anville-room-terrain-overlay data-terrain-plane="'+q.map.plane+'" pointer-events="none">'+q.map.cells.map(c=>{
  const kind=c.status==='conflict'?'conflict':c.terrain;
  const points=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>q.project([c.col+x,c.row+y]).join(',')).join(' ');
  return '<polygon data-anville-room-terrain-cell="'+c.col+','+c.row+'" data-terrain="'+kind+'" points="'+points+'" fill="'+(colors[kind]||colors.unknown)+'" fill-opacity="'+(kind==='unknown'?'.16':'.48')+'" stroke="#32424a" stroke-opacity=".65" stroke-width=".25"/>';
 }).join('')+'</g>';
}
// Same source pixels as the main town drawing. Reuse the compiled
// cells verbatim: no new classification or movement permissions.
function renderMapOverlay(q=wikiCandidate()){
 if(!q)return '';
 const g=q.grid,colors={walk:'#92e2a6',blocked:'#e39880',unknown:'#8898a0',conflict:'#edb15a'};
 return '<g data-anville-terrain-overlay data-terrain-plane="'+q.map.plane+'" pointer-events="none">'+q.map.cells.map(c=>{
  const kind=c.status==='conflict'?'conflict':c.terrain,x=g.originX+(c.col-.5)*g.pitchX,y=g.originY+(c.row-.5)*g.pitchY;
  return '<rect data-anville-terrain-cell="'+c.col+','+c.row+'" data-terrain="'+kind+'" x="'+x+'" y="'+y+'" width="'+g.pitchX+'" height="'+g.pitchY+'" fill="'+(colors[kind]||colors.unknown)+'" fill-opacity="'+(kind==='unknown'?'.16':'.53')+'" stroke="#32424a" stroke-opacity=".65" stroke-width=".35"/>';
 }).join('')+'</g>';
}
// Conditional visual route between known house sections, using the
// existing trial mask and the existing offset review. This is NOT a
// connection of the two recorded movement components or a player route.
function houseApproachCandidate(coverage,destination){
 if(!['rare-candy','weekend-trades'].includes(destination))return null;
 const q=wikiCandidate(),n=q&&northOffsetReview(q,coverage);
 if(!n||n.ties!==1)return null;
 const origin=n.best.points.find(p=>p.original.col===0&&p.original.row===0&&p.status==='compatible');
 if(!origin)return null;
 const start={col:origin.col,row:origin.row},end={col:destination==='rare-candy'?9:0,row:0};
 const path=C.preview(q.map,start,end);
 if(!path.steps.length)return null;
 const g=q.grid;
 return {destination,start,end,points:path.steps.map(p=>[g.originX+p.col*g.pitchX,g.originY+p.row*g.pitchY]),reviewed:false,routable:false,previewOnly:true,note:'From approximate northern house frontage; trial grid route only. Movie 7, 15–43s, shows a continuous trip to the southwestern house, but exact movements and common tile origin remain unresolved.'};
}
function renderHouseApproach(q){
 if(!q||q.points.length<2)return '';
 const p=q.points,first=p[0],last=p[p.length-1];
 return '<g data-anville-house-approach="'+q.destination+'" pointer-events="none"><title>Conditional reference route, not walking directions</title><polyline points="'+p.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#26343d" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+p.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#ffe292" stroke-width="2.5" stroke-dasharray="4 3" stroke-linecap="round" stroke-linejoin="round"/>'+[[first,'S'],[last,'D']].map(([xy,t])=>'<circle cx="'+xy[0]+'" cy="'+xy[1]+'" r="4.8" fill="#ffe292" stroke="#26343d"/><text x="'+xy[0]+'" y="'+(xy[1]+2.1)+'" font-size="6" text-anchor="middle" font-weight="bold" fill="#26343d">'+t+'</text>').join('')+'</g>';
}
function renderWikiCandidate(local,coverage){
 const q=wikiCandidate();if(!q)return '';
 const m=q.map,g=q.grid,audit=southernCompatibility(q,local),north=northOffsetReview(q,coverage),colors={walk:'#b9ab85',blocked:'#677583',unknown:'#27363e',conflict:'#cb884b'};
 const x=c=>c-g.minCol,y=r=>r-g.minRow;
 const cells=m.cells.map(c=>'<rect x="'+x(c.col)+'" y="'+y(c.row)+'" width=".96" height=".96" fill="'+(colors[c.status==='conflict'?'conflict':c.terrain]||colors.unknown)+'"><title>Source-local '+c.col+','+c.row+' · '+c.terrain+' · '+c.status+'</title></rect>').join('');
 const route=q.path.steps.length>1?'<polyline points="'+q.path.steps.map(p=>(x(p.col)+.5)+','+(y(p.row)+.5)).join(' ')+'" fill="none" stroke="#f8db72" stroke-width=".24" stroke-linejoin="round"/>':'';
 const existing=audit?audit.vertices.map(p=>'<circle cx="'+(x(p.col)+.5)+'" cy="'+(y(p.row)+.5)+'" r=".18" fill="'+(p.status==='compatible'?'#80e1b3':'#ed9e70')+'"><title>Existing motion candidate · '+p.status+'</title></circle>').join(''):'';
 const northern=north?'<details data-north-offset-review><summary>Northern alignment review · '+north.best.compatible+'/'+north.standing+' compatible</summary><p>'+north.tested+' offsets tested around northern house; best trial offset ('+north.best.dx+', '+north.best.dy+'). '+north.best.compatibleEdges+'/'+north.edges+' recorded movements fit the masks; '+north.edgeCounts.unresolved+' unresolved, '+north.edgeCounts.contradiction+' contradictory and '+north.edgeCounts.outside+' outside-grid directed movements. '+north.best.contradictions+' obstacle contradictions, '+north.best.unknown+' unknown, '+north.best.outside+' outside. '+north.ties+' equally ranked best offset(s). Compatibility is not independent landmark registration.</p><ul>'+north.groups.map(g=>'<li>'+g.source+' · '+g.positions.length+' unresolved positions affecting '+g.affectedEdges+' directed movements: '+g.positions.map(p=>p.col+','+p.row).join('; ')+'</li>').join('')+'</ul><small>No coordinate join or new walking edges created. Original positions remain unchanged.</small></details>':'';
 const northDots=north?north.best.points.filter(p=>p.status!=='compatible'&&p.status!=='outside').map(p=>'<circle cx="'+(x(p.col)+.5)+'" cy="'+(y(p.row)+.5)+'" r=".24" stroke="#ffb38a" stroke-width=".13" fill="none"><title>North trial unresolved · '+p.original.col+','+p.original.row+'</title></circle>').join(''):'';
 const details=audit?'<p data-southern-mask-compatibility>'+audit.compatibleVertices+'/'+audit.vertices.length+' existing local positions and '+audit.compatibleEdges+'/'+audit.edges.length+' existing directed movements compatible with trial masks. '+audit.unresolved.length+' positions require review. This is conditional on the assumed origin.</p><details><summary>Existing doorway and item evidence (no new pins)</summary><ul>'+audit.portals.map(p=>'<li>'+p.id+' · existing separate-plane candidate; global join unverified</li>').join('')+audit.destinations.map(p=>'<li>'+p.name+' · '+p.location+' · exact tile unknown</li>').join('')+'</ul></details>':'';
 return '<section data-wiki-candidate-terrain><h4>Reference-derived candidate grid — trial scale</h4><p>'+m.counts.candidate+' candidate · '+m.counts.unknown+' unknown · '+m.counts.conflict+' conflicting · '+m.counts.reviewed+ ' reviewed cells. '+q.boundaryUncertainty.positions.length+' silhouette-edge cells kept unknown rather than falsely classified as blocked.</p><svg role="img" aria-label="Source-local candidate terrain, not verified collision" viewBox="0 0 '+m.cols+' '+m.rows+'" style="display:block;width:100%;max-width:420px;margin:auto">'+cells+route+existing+northDots+'</svg><p>Tan: possible walking surface. Gray: excluded obstacle envelope, not confirmed collision. Dark: unclassified. '+(q.path.steps.length?'Gold: '+(q.path.steps.length-1)+'-step candidate southern corridor using the existing tile path engine.':'Southern corridor is not connected under these assumptions.')+'</p><small>Trial pitch '+g.pitchX+' × '+g.pitchY+' source pixels, unverified origin and vertical scale. No inferred encounter grass, elevated routes, trigger tiles or global joins. Do not use for production navigation.</small>'+details+northern+'</section>';
}
function renderWikiPanel(local,colors,coverage){
 const q=wikiCorridor(local);
 const polygons=wikiFeatures.map(f=>'<polygon points="'+f.points.map(p=>p.join(',')).join(' ')+'" fill="'+colors[f.kind]+'" fill-opacity=".4" stroke="'+colors[f.kind]+'" stroke-width="1.2"><title>'+f.id+' · '+f.plane+' · '+f.note+'</title></polygon>').join('');
 const line=q?'<polyline data-existing-corridor-overlay points="'+q.points.map(p=>p.x+','+p.y).join(' ')+'" fill="none" stroke="#ffda73" stroke-width="2" stroke-dasharray="3 2"/>'+q.points.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="1.7" fill="#ffda73"/>').join(''):'';
 return '<section data-anville-wiki-panel><h4>Recovered existing PokeMMO wiki panel</h4><p>Page 1 · image object 74 · 339 × 344 pixels · '+wikiFeatures.length+' reference feature regions.</p><svg role="img" aria-label="Original coarse feature diagram from the previously supplied wiki map" viewBox="0 0 339 344" style="display:block;width:100%;max-width:420px;margin:auto;background:#27363e">'+polygons+line+'</svg>'+(q?'<p>Gold: existing nine-step eastward corridor, schematically overlaid between approximate house frontages. Conditional horizontal scale '+q.horizontalPixelsPerConditionalStep.toFixed(2)+' source pixels per step. No standing coordinates or vertical scale certified.</p>':'<p>Existing corridor evidence unavailable for overlay.</p>')+'<small>Artwork not embedded. Source pixels are separate from the alternate BW map and game tile grid.</small>'+renderWikiCandidate(local,coverage)+'</section>';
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
 return '<section data-anville-reference-survey><h4>Reference feature survey — source pixels only</h4><p>'+features.length+' coarse feature regions · '+landmarks.length+' approximate landmarks · no imported collision tiles. Original map link above/below.</p><svg role="img" aria-label="Original coarse reference feature annotations, not a navigable map" viewBox="0 0 848 754" style="display:block;width:100%;max-width:520px;background:#27363e;margin:auto">'+p+dots+'</svg>'+detail+'<details><summary>Feature notes and separate planes</summary><ul>'+features.map(f=>'<li>'+f.id+' · '+f.plane+' · '+f.note+'</li>').join('')+'</ul></details>'+renderWikiPanel(local,colors,coverage)+'<small>Reference appearance only; no assets copied, no ground registration, no production routing.</small></section>';
}
function anvilleSouthernCorridor(areaId,route){
 if(areaId!=='unova:anville-town'||route?.id!==areaId)return null;
 const rows=[[69.7,.001,0,-.001,.001,187,187],[71.233,32.953,-.022,33.202,-.033,187,187],[71.5,68.528,-.031,69.151,-.049,34,34],[71.767,103.501,-.018,104.836,-.073,38,38],[72.033,136.779,-.016,138.564,-.081,53,54],[72.3,170.261,-.016,172.025,-.081,60,64],[72.5,197.131,-.003,199.131,-.072,190,192],[72.767,232.933,.027,234.932,-.081,193,211],[73.1,267.166,.081,269.005,-.089,279,279],[75.967,301.949,.134,304.044,-.105,297,297]];
 const samples=rows.map(([time,x,y,fx,fy,held,total],col)=>({col,row:0,time,ground:[x,y],facade:[fx,fy],held,total,stopped:col===0||col===9,tileVerified:false}));
 const pitch=33.5,edges=samples.slice(1).map((p,i)=>({from:{col:i,row:0},to:{col:i+1,row:0},observations:[{source:'My Movie 7.mov continuous southern corridor',start:samples[i].time,end:p.time,confidence:'conditional relative step count from optical flow; intermediate stops not observed'}],routable:false}));
 return {reference:'south-houses-exterior',source:'My Movie 7.mov',sampleRate:15,framePairs:97,samples,edges,pitch,netGround:[301.949,.134],netFacade:[304.044,-.105],minConsensus:[.6363636364,.7708333333],minTracks:[21,33],estimatedSteps:9,reverseObserved:false,globalExteriorMatched:false,tileVerified:false,routable:false};
}
// Derived source-local evidence recovered from historical 4e8d53a; no artwork or certified tiles.
const alignmentEvidence={"doorway":{"pitchX":33.66988888888889,"pitchY":27.11032665214435,"clip":"My Movie 6.mov"},"layout":{"width":339,"height":344,"surfaces":[{"id":"north-paving","points":[[267,49],[268,39],[276,34],[282,34],[291,39],[294,61],[304,65],[306,87],[302,96],[287,98],[283,79],[279,56],[267,55]]},{"id":"station-stair-surface","points":[[27,218],[54,219],[54,255],[25,255]]},{"id":"station-lower-platform","points":[[16,256],[78,256],[78,329],[16,329]]},{"id":"north-bank-face","points":[[258,77],[279,77],[279,102],[267,102],[267,113],[258,113]]},{"id":"north-tree-belt","points":[[266,0],[339,0],[339,147],[326,147],[326,140],[308,140],[308,101],[300,101],[304,81],[309,42],[297,28],[281,15],[266,15]]},{"id":"north-grass-clearing","points":[[232,49],[251,49],[259,55],[279,55],[280,76],[258,76],[258,113],[230,113],[230,80]]}],"details":[{"id":"upper-bridge","points":[[24,187],[148,187],[148,213],[24,213]]}]},"north":{"cells":[{"col":2,"row":-7,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-7}}]},{"col":3,"row":-7,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":4,"row":-7}}]},{"col":4,"row":-7,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":5,"row":-7}}]},{"col":5,"row":-7,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":6,"row":-7}}]},{"col":6,"row":-7,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":7,"row":-7}}]},{"col":7,"row":-7,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":8,"row":-7}}]},{"col":8,"row":-7,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":8,"row":-6}}]},{"col":3,"row":-6,"standingObserved":true,"directions":[]},{"col":8,"row":-6,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":8,"row":-5}}]},{"col":3,"row":-5,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-6}},{"status":"observed movement","to":{"col":4,"row":-5}}]},{"col":4,"row":-5,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":5,"row":-5}},{"status":"observed movement","to":{"col":3,"row":-5}}]},{"col":5,"row":-5,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":6,"row":-5}},{"status":"observed movement","to":{"col":4,"row":-5}}]},{"col":6,"row":-5,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":7,"row":-5}},{"status":"observed movement","to":{"col":5,"row":-5}}]},{"col":7,"row":-5,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":8,"row":-5}},{"status":"observed movement","to":{"col":6,"row":-5}}]},{"col":8,"row":-5,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":7,"row":-5}}]},{"col":3,"row":-4,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-5}}]},{"col":3,"row":-3,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-4}}]},{"col":3,"row":-2,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-3}}]},{"col":3,"row":-1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-2}},{"status":"observed movement","to":{"col":3,"row":0}}]},{"col":4,"row":-1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-1}}]},{"col":5,"row":-1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":4,"row":-1}}]},{"col":-3,"row":0,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-2,"row":0}}]},{"col":-2,"row":0,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-1,"row":0}},{"status":"observed movement","to":{"col":-3,"row":0}}]},{"col":-1,"row":0,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":0,"row":0}}]},{"col":0,"row":0,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":1,"row":0}},{"status":"observed movement","to":{"col":0,"row":1}}]},{"col":1,"row":0,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":2,"row":0}},{"status":"observed movement","to":{"col":0,"row":0}}]},{"col":2,"row":0,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":0}},{"status":"observed movement","to":{"col":1,"row":0}}]},{"col":3,"row":0,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":3,"row":-1}},{"status":"observed movement","to":{"col":2,"row":0}}]},{"col":-3,"row":1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-2,"row":1}}]},{"col":-2,"row":1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-1,"row":1}}]},{"col":-1,"row":1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":0,"row":1}}]},{"col":0,"row":1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":0,"row":0}},{"status":"observed movement","to":{"col":1,"row":1}},{"status":"observed movement","to":{"col":0,"row":2}}]},{"col":1,"row":1,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":1,"row":2}}]},{"col":-3,"row":2,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-3,"row":1}}]},{"col":0,"row":2,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":0,"row":1}},{"status":"observed movement","to":{"col":0,"row":3}}]},{"col":1,"row":2,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":1,"row":3}}]},{"col":-3,"row":3,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-3,"row":2}}]},{"col":-2,"row":3,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-3,"row":3}}]},{"col":-1,"row":3,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":-2,"row":3}}]},{"col":0,"row":3,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":0,"row":2}},{"status":"observed movement","to":{"col":-1,"row":3}}]},{"col":1,"row":3,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":1,"row":4}}]},{"col":0,"row":4,"standingObserved":true,"directions":[]},{"col":1,"row":4,"standingObserved":true,"directions":[{"status":"observed movement","to":{"col":0,"row":4}}]}]},"south":{"maps":[{"id":"south-houses-exterior","vertices":[{"col":0,"row":0},{"col":-1,"row":0},{"col":-2,"row":0},{"col":-3,"row":0},{"col":-4,"row":0},{"col":-5,"row":0},{"col":-5,"row":1},{"col":-4,"row":1},{"col":-3,"row":1},{"col":-2,"row":1},{"col":-1,"row":1},{"col":0,"row":1},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0},{"col":8,"row":0},{"col":9,"row":0},{"col":3,"row":-1}],"edges":[{"from":{"reference":"south-houses-exterior","col":0,"row":0},"to":{"reference":"south-houses-exterior","col":-1,"row":0}},{"from":{"reference":"south-houses-exterior","col":-1,"row":0},"to":{"reference":"south-houses-exterior","col":-2,"row":0}},{"from":{"reference":"south-houses-exterior","col":-2,"row":0},"to":{"reference":"south-houses-exterior","col":-3,"row":0}},{"from":{"reference":"south-houses-exterior","col":-3,"row":0},"to":{"reference":"south-houses-exterior","col":-4,"row":0}},{"from":{"reference":"south-houses-exterior","col":-4,"row":0},"to":{"reference":"south-houses-exterior","col":-5,"row":0}},{"from":{"reference":"south-houses-exterior","col":-5,"row":0},"to":{"reference":"south-houses-exterior","col":-5,"row":1}},{"from":{"reference":"south-houses-exterior","col":-5,"row":1},"to":{"reference":"south-houses-exterior","col":-4,"row":1}},{"from":{"reference":"south-houses-exterior","col":-4,"row":1},"to":{"reference":"south-houses-exterior","col":-3,"row":1}},{"from":{"reference":"south-houses-exterior","col":-3,"row":1},"to":{"reference":"south-houses-exterior","col":-2,"row":1}},{"from":{"reference":"south-houses-exterior","col":-2,"row":1},"to":{"reference":"south-houses-exterior","col":-1,"row":1}},{"from":{"reference":"south-houses-exterior","col":-1,"row":1},"to":{"reference":"south-houses-exterior","col":0,"row":1}},{"from":{"reference":"south-houses-exterior","col":0,"row":1},"to":{"reference":"south-houses-exterior","col":0,"row":0}},{"from":{"reference":"south-houses-exterior","col":0,"row":0},"to":{"reference":"south-houses-exterior","col":1,"row":0}},{"from":{"reference":"south-houses-exterior","col":1,"row":0},"to":{"reference":"south-houses-exterior","col":2,"row":0}},{"from":{"reference":"south-houses-exterior","col":2,"row":0},"to":{"reference":"south-houses-exterior","col":3,"row":0}},{"from":{"reference":"south-houses-exterior","col":3,"row":0},"to":{"reference":"south-houses-exterior","col":4,"row":0}},{"from":{"reference":"south-houses-exterior","col":4,"row":0},"to":{"reference":"south-houses-exterior","col":5,"row":0}},{"from":{"reference":"south-houses-exterior","col":5,"row":0},"to":{"reference":"south-houses-exterior","col":6,"row":0}},{"from":{"reference":"south-houses-exterior","col":6,"row":0},"to":{"reference":"south-houses-exterior","col":7,"row":0}},{"from":{"reference":"south-houses-exterior","col":7,"row":0},"to":{"reference":"south-houses-exterior","col":8,"row":0}},{"from":{"reference":"south-houses-exterior","col":8,"row":0},"to":{"reference":"south-houses-exterior","col":9,"row":0}},{"from":{"reference":"south-houses-exterior","col":3,"row":-1},"to":{"reference":"south-houses-exterior","col":3,"row":0}},{"from":{"reference":"south-houses-exterior","col":3,"row":0},"to":{"reference":"south-houses-exterior","col":2,"row":0}},{"from":{"reference":"south-houses-exterior","col":2,"row":0},"to":{"reference":"south-houses-exterior","col":1,"row":0}},{"from":{"reference":"south-houses-exterior","col":1,"row":0},"to":{"reference":"south-houses-exterior","col":0,"row":0}}]},{"id":"southwest-interior-mat","vertices":[{"col":0,"row":0},{"col":0,"row":-1},{"col":3,"row":-1},{"col":3,"row":-2},{"col":2,"row":-2},{"col":1,"row":-1},{"col":2,"row":-1}],"edges":[{"from":{"reference":"southwest-interior-mat","col":0,"row":0},"to":{"reference":"southwest-interior-mat","col":0,"row":-1}},{"from":{"reference":"southwest-interior-mat","col":3,"row":-1},"to":{"reference":"southwest-interior-mat","col":3,"row":-2}},{"from":{"reference":"southwest-interior-mat","col":0,"row":-1},"to":{"reference":"southwest-interior-mat","col":1,"row":-1}},{"from":{"reference":"southwest-interior-mat","col":1,"row":-1},"to":{"reference":"southwest-interior-mat","col":2,"row":-1}},{"from":{"reference":"southwest-interior-mat","col":2,"row":-1},"to":{"reference":"southwest-interior-mat","col":3,"row":-1}}]},{"id":"southeast-interior-mat","vertices":[{"col":0,"row":0},{"col":0,"row":-1},{"col":3,"row":-1},{"col":3,"row":-2},{"col":2,"row":-2},{"col":1,"row":-1},{"col":2,"row":-1}],"edges":[{"from":{"reference":"southeast-interior-mat","col":0,"row":0},"to":{"reference":"southeast-interior-mat","col":0,"row":-1}},{"from":{"reference":"southeast-interior-mat","col":3,"row":-1},"to":{"reference":"southeast-interior-mat","col":3,"row":-2}},{"from":{"reference":"southeast-interior-mat","col":3,"row":-2},"to":{"reference":"southeast-interior-mat","col":2,"row":-2}},{"from":{"reference":"southeast-interior-mat","col":0,"row":-1},"to":{"reference":"southeast-interior-mat","col":1,"row":-1}},{"from":{"reference":"southeast-interior-mat","col":1,"row":-1},"to":{"reference":"southeast-interior-mat","col":2,"row":-1}},{"from":{"reference":"southeast-interior-mat","col":2,"row":-1},"to":{"reference":"southeast-interior-mat","col":3,"row":-1}}]}],"crossings":[{"id":"sw-house-entry","from":{"reference":"south-houses-exterior","col":0,"row":0},"to":{"reference":"southwest-interior-mat","col":0,"row":0}},{"id":"sw-house-exit","from":{"reference":"southwest-interior-mat","col":0,"row":0},"to":{"reference":"south-houses-exterior","col":0,"row":0}},{"id":"se-house-entry","from":{"reference":"south-houses-exterior","col":9,"row":0},"to":{"reference":"southeast-interior-mat","col":0,"row":0}},{"id":"se-house-exit","from":{"reference":"southeast-interior-mat","col":0,"row":0},"to":{"reference":"south-houses-exterior","col":9,"row":0}}]}};
const planeNames={'wiki-town-ground-hypothesis':'Town ground','station-lower-appearance':'Station platform','bridge-upper-appearance':'Bridge','north-clearing-appearance':'North clearing','north-paving-appearance':'North path','station-stairs-appearance':'Stair footprint'};
function alignmentGroundReview(route,offset=-3.75,options={}){
 const local=anvilleSouthernCorridor(route?.id,route);if(!local)return null;
 const corridor=wikiCorridor({corridorSteps:local.estimatedSteps,edges:local.edges}),grid=measuredSourceGrid(alignmentEvidence.doorway,corridor,offset);
 if(!grid)return null;
 const ground=wikiCandidate({grid,groundContactTrial:options.canopyEnvelope!==true});
 return {grid,corridor,ground,north:northOffsetReview(ground,alignmentEvidence.north),south:southernCompatibility(ground,{southernNetwork:alignmentEvidence.south,items:route.items||[]}),reviewed:false,routable:false};
}
// Compare the relative front-base midpoints independently of terrain-mask
// fit. The 339x344 reference is perspective art, not a registered tile
// map; these are approximate frontage anchors, not observed standing tiles.
function frontageAlignment(grid,north){
 if(!grid||!north?.candidates?.length)return null;
 const front=id=>{
  const f=wikiFeatures.find(v=>v.id===id),bottom=Math.max(...f.points.map(p=>p[1]));
  const edge=f.points.filter(p=>p[1]===bottom);
  return {x:edge.reduce((s,p)=>s+p[0],0)/edge.length,y:bottom};
 };
 const south=front('southwest-house-base'),target=front('north-house-base'),delta={x:target.x-south.x,y:target.y-south.y};
 const candidates=north.candidates.map(c=>{
  const errorX=c.dx*grid.pitchX-delta.x,errorY=c.dy*grid.pitchY-delta.y;
  return {dx:c.dx,dy:c.dy,errorX,errorY,residual:Math.hypot(errorX,errorY),compatibleEdges:c.compatibleEdges,contradictions:c.contradictions};
 }).sort((a,b)=>a.residual-b.residual||a.dy-b.dy||a.dx-b.dx);
 const best=candidates[0],terrainFit=candidates.find(c=>c.dx===north.best.dx&&c.dy===north.best.dy);
 return {south,target,delta,best,terrainFit,candidates,disagree:best.dx!==terrainFit.dx||best.dy!==terrainFit.dy,reviewed:false,routable:false,joined:false};
}
function alignmentReview(route,offset=-3.75,options={}){
 const q=alignmentGroundReview(route,offset,options);if(!q)return null;
 const {ground,...rest}=q;
 return {...rest,frontage:frontageAlignment(q.grid,q.north),planes:[ground,...railwayCandidates(alignmentEvidence.layout,q.grid),...raisedCandidates(alignmentEvidence.layout,q.grid)].filter(Boolean)};
}
// Bounded horizontal phase comparison only. Requiring no recorded conflicts
// takes precedence over maximizing compatibility; unknown cells stay unknown.
// Equal fits are reported as a set, not interpreted as exact registration.
let phaseAuditCache=null;
function alignmentPhaseAudit(route){
 if(route?.id!=='unova:anville-town')return null;
 if(phaseAuditCache)return phaseAuditCache;
 const candidates=[];
 for(let i=0;i<=45;i++){
  const offset=-7.5+i*.25,q=alignmentGroundReview({id:route.id},offset);
  if(!q?.north||!q?.south)return null;
  const n=q.north.edgeCounts,s=q.south;
  const safe=n.contradiction===0&&n.outside===0&&s.contradictions.length===0&&s.vertices.every(v=>v.status!=='outside');
  candidates.push(Object.freeze({offset,northCompatible:n.compatible,northTotal:q.north.edges,northContradictions:n.contradiction,northUnresolved:n.unresolved,northOutside:n.outside,southCompatible:s.compatibleEdges,southTotal:s.edges.length,southContradictions:s.contradictions.length,southUnresolved:s.unresolved.length,safe,score:n.compatible+s.compatibleEdges}));
 }
 const eligible=candidates.filter(p=>p.safe),bestScore=eligible.length?Math.max(...eligible.map(p=>p.score)):null,best=eligible.filter(p=>p.score===bestScore);
 // Choose the midpoint member of the tied set as a convenient trial.
 // This neither ranks tied phases scientifically nor changes the default.
 const trial=best.length?best[Math.floor(best.length/2)].offset:null;
 phaseAuditCache=Object.freeze({candidates:Object.freeze(candidates),best:Object.freeze(best),trial,reviewed:false,routable:false,joined:false});
 return phaseAuditCache;
}
function alignmentPreview(review,plane,start,end){
 const p=review?.planes.find(x=>x.map.plane===plane);if(!p)return null;
 const valid=v=>v&&p.map.cells.some(c=>c.col===v.col&&c.row===v.row&&c.terrain==='walk'&&c.status==='candidate');
 return valid(start)&&valid(end)?C.preview(p.map,start,end):null;
}
// The full source image can be inspected; only compiled walk candidates can preview a route.
function alignmentHit(review,plane,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=339||y<0||y>=344)return null;
 const p=review?.planes.find(v=>v.map.plane===plane);if(!p)return null;
 const g=review.grid,col=Math.floor((x-g.originX)/g.pitchX+.5),row=Math.floor((y-g.originY)/g.pitchY+.5);
 const cell=p.map.cells.find(c=>c.col===col&&c.row===row);
 return {col,row,terrain:cell?.terrain||'unknown',status:cell?.status||'unclassified',candidate:cell?.terrain==='walk'&&cell?.status==='candidate',reviewed:false,routable:false};
}
function movementReviewSummary(review){
 const n=review?.north;if(!n)return '';
 const c=n.edgeCounts;
 const safe=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 return '<details data-anville-movement-priority><summary>Directed movement review priorities</summary><p>'+c.compatible+' compatible · '+c.contradiction+' contradictory · '+c.unresolved+' unresolved · '+c.outside+' outside. Review higher-impact boundaries first; observations do not certify a route.</p>'+n.groups.map(g=>'<p>'+safe(g.source||'Unclassified boundary')+' · '+g.positions.length+' positions · '+g.affectedEdges+' affected directed movements</p>').join('')+'</details>';
}
function alignmentMovementPoints(review){
 return [...(review?.north?.best?.points||[]).map(p=>({...p,component:'North'})),...(review?.south?.vertices||[]).map(p=>({...p,component:'South',original:{col:p.col,row:p.row}}))];
}
function alignmentSelectedEvidence(review,plane,selected){
 if(plane!==review?.planes[0]?.map.plane||!selected)return [];
 return alignmentMovementPoints(review).filter(p=>p.col===selected.col&&p.row===selected.row);
}
const localReviewImage=url=>typeof url==='string'&&/^blob:[^\s<>"'&]+$/.test(url)?url:'';
function alignmentOffsetAction(offset,action){
 if(!['left','right','reset'].includes(action))return null;
 const current=Number.isFinite(offset)?Math.max(-7.5,Math.min(3.75,offset)):-3.75;
 return action==='reset'?-3.75:Math.max(-7.5,Math.min(3.75,current+(action==='left'?-.25:.25)));
}
function alignmentDiagram(review,plane,{movement=false,start=null,end=null,imageUrl='',showGrid=true,selected=null}={}){
 const p=review?.planes.find(x=>x.map.plane===plane);if(!p)return '';
 const g=review.grid,xy=v=>[g.originX+v.col*g.pitchX,g.originY+v.row*g.pitchY],route=alignmentPreview(review,plane,start,end);
 const paths=wikiFeatures.map(f=>'<polygon points="'+f.points.map(p=>p.join(',')).join(' ')+'" fill="#8094a0" fill-opacity=".12" stroke="#8094a0" stroke-width=".5"/>').join('');
 let grid='';for(let x=(g.originX-g.pitchX/2)%g.pitchX;x<=339;x+=g.pitchX)grid+='<path d="M'+x+' 0V344"/>';for(let y=(g.originY-g.pitchY/2)%g.pitchY;y<=344;y+=g.pitchY)grid+='<path d="M0 '+y+'H339"/>';
 const colors={compatible:'#48df80',contradiction:'#ff635b',unresolved:'#ffd34d',outside:'#b2b2b2'};
 const points=movement&&p===review.planes[0]?alignmentMovementPoints(review):[];
 const dots=points.map(v=>{const [x,y]=xy(v);return '<circle data-anville-review-movement="'+v.status+'" cx="'+x+'" cy="'+y+'" r="1.7" fill="'+(colors[v.status]||colors.outside)+'" stroke="#17252d" stroke-width=".55"><title>'+v.component+' local '+v.original.col+', '+v.original.row+' → trial '+v.col+', '+v.row+' · '+v.status+'</title></circle>'}).join('');
 const corridor=p===review.planes[0]&&review.corridor?'<polyline data-anville-conditional-corridor points="'+review.corridor.points.map(v=>v.x+','+v.y).join(' ')+'" fill="none" stroke="#f8bf55" stroke-width="1.4" stroke-dasharray="3 2"><title>Nine conditional east steps; no verified tile registration or reverse edge</title></polyline>':'';
 const marker=selected?'<circle data-anville-review-selected cx="'+xy(selected)[0]+'" cy="'+xy(selected)[1]+'" r="2.3" fill="none" stroke="white" stroke-width="1"/>':'';
 const endpointMarkers=[[start,'start','#48df80'],[end,'end','#69b5ff']].filter(([v])=>v&&p.map.cells.some(c=>c.col===v.col&&c.row===v.row&&c.terrain==='walk'&&c.status==='candidate')).map(([v,key,color])=>'<rect data-anville-review-marker="'+key+'" x="'+(xy(v)[0]-g.pitchX/2)+'" y="'+(xy(v)[1]-g.pitchY/2)+'" width="'+g.pitchX+'" height="'+g.pitchY+'" fill="none" stroke="'+color+'" stroke-width="1"><title>Preview '+key+'</title></rect>').join('');
 const line=route?.steps.length?'<polyline data-anville-review-path points="'+route.steps.map(v=>xy(v).join(',')).join(' ')+'" fill="none" stroke="#ffe292" stroke-width="1.6"/>':'';
 return '<svg data-anville-review-svg role="img" aria-label="Unverified source-local alignment and terrain hypotheses; tap to inspect a position" viewBox="0 0 339 344" style="display:block;width:100%;max-width:420px;margin:auto;background:#27363e">'+(localReviewImage(imageUrl)?'<image data-anville-local-raster href="'+localReviewImage(imageUrl)+'" width="339" height="344" preserveAspectRatio="none"/>':paths)+renderMapOverlay(p)+(showGrid?'<g data-anville-review-full-grid stroke="#9baeb9" stroke-width=".3" opacity=".7">'+grid+'</g>':'')+corridor+dots+line+endpointMarkers+marker+'</svg>'+(corridor?'<p>Nine conditional east steps shown in fixed source pixels; not a verified route.</p>':'')+(route?'<p>'+route.status+' · '+Math.max(0,route.steps.length-1)+' candidate moves.</p>':'');
}
function alignmentPreferences(value){
 const x=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 return {plane:Object.hasOwn(planeNames,x.plane)?x.plane:'wiki-town-ground-hypothesis',offset:typeof x.offset==='number'&&Number.isFinite(x.offset)?Math.round(Math.max(-7.5,Math.min(3.75,x.offset))*4)/4:-3.75,grid:x.grid!==false,movement:x.movement===true};
}
const alignmentProfileTokens=new WeakMap();let alignmentProfileSequence=0;
function alignmentProfile(){
 if(typeof V!=='function')return null;
 const ui=V()?.ui;return ui&&typeof ui==='object'?ui:null;
}
function alignmentProfileToken(ui){
 if(!ui)return '';
 if(!alignmentProfileTokens.has(ui))alignmentProfileTokens.set(ui,String(++alignmentProfileSequence));
 return alignmentProfileTokens.get(ui);
}
function persistAlignmentPreferences(ui,token,value,saveFn){
 if(!ui||!token||alignmentProfileToken(ui)!==token)return false;
 const next=alignmentPreferences(value);
 if(JSON.stringify(alignmentPreferences(ui.anvilleAlignmentV5))!==JSON.stringify(next)){
  ui.anvilleAlignmentV5=next;saveFn?.();
 }
 return true;
}
function saveAlignmentHost(host){
 const ui=alignmentProfile();
 return persistAlignmentPreferences(ui,host.dataset.anvilleReviewProfile,{plane:host.querySelector('[data-anville-review-plane]').value,offset:Number(host.querySelector('[data-anville-review-offset]').value),grid:host.querySelector('[data-anville-review-grid]').checked,movement:host.querySelector('[data-anville-review-show]').checked},typeof save==='function'?save:null);
}
function alignmentPanel(route,imageUrl=''){
 if(route?.id!=='unova:anville-town')return '';
 const ui=alignmentProfile(),prefs=alignmentPreferences(ui?.anvilleAlignmentV5),token=alignmentProfileToken(ui);
 return '<details data-anville-measured-review'+(token?' data-anville-review-profile="'+token+'"':'')+(localReviewImage(imageUrl)?' data-anville-review-image="'+localReviewImage(imageUrl)+'"':'')+'><summary>Measured grid and recorded movement (experimental)</summary><p>'+(localReviewImage(imageUrl)?'Private original image; source-local hypotheses only.':'Source-local schematic only; no game artwork.')+' No verified tile origin or production routing. Grid preferences are saved per character; preview endpoints remain temporary.</p><label>Surface <select data-anville-review-plane>'+Object.entries(planeNames).map(([k,v])=>'<option value="'+k+'"'+(prefs.plane===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Horizontal offset <input data-anville-review-offset type="range" min="-7.5" max="3.75" step=".25" value="'+prefs.offset+'"></label><div class="flex"><button type="button" data-anville-review-offset-action="left">Grid left</button><button type="button" data-anville-review-offset-action="right">Grid right</button><button type="button" data-anville-review-offset-action="reset">Reset alignment</button></div><label><input type="checkbox" data-anville-review-grid'+(prefs.grid?' checked':'')+'> Show full-image grid</label><label><input type="checkbox" data-anville-review-show'+(prefs.movement?' checked':'')+'> Show recorded movement (town ground)</label><div data-anville-review-result></div></details>';
}
function bindAlignmentReview(){
 if(typeof document==='undefined')return;
 const state=new WeakMap(),selector='[data-anville-measured-review]';
 function paint(host,rebuild){
  const plane=host.querySelector('[data-anville-review-plane]').value,offset=Number(host.querySelector('[data-anville-review-offset]').value),movement=host.querySelector('[data-anville-review-show]').checked;
  let s=state.get(host);const target=host.querySelector('[data-anville-review-result]');
  if(!s||s.offset!==offset||s.plane!==plane||rebuild){
   const review=alignmentReview({id:'unova:anville-town'},offset),p=review?.planes.find(x=>x.map.plane===plane);if(!p){target.textContent='Alignment unavailable';return}
   s={review,plane,offset};state.set(host,s);
   const options='<option value="">Choose candidate cell</option>'+p.map.cells.filter(c=>c.status==='candidate'&&c.terrain==='walk').map(c=>'<option value="'+c.col+','+c.row+'">'+c.col+', '+c.row+'</option>').join('');
   target.innerHTML='<p>Offset '+offset.toFixed(2)+' source px · pitch '+review.grid.pitchX.toFixed(3)+' × '+review.grid.pitchY.toFixed(3)+' px. Changing surface or offset clears endpoints.</p><label>Preview start <select data-anville-review-start>'+options+'</select></label><label>Preview destination <select data-anville-review-end>'+options+'</select></label><button type="button" data-anville-review-clear>Clear preview</button><div data-anville-review-diagram></div><p role="status" data-anville-review-selection>Tap the image to inspect any cell, or choose preview endpoints above.</p><div data-anville-review-selection-actions></div><div data-anville-review-priorities></div>';
  }
  const point=k=>{const v=target.querySelector('[data-anville-review-'+k+']')?.value;if(!v)return null;const [col,row]=v.split(',').map(Number);return {col,row}};
  const q=s.review,n=q.north,t=q.south;
  target.querySelector('[data-anville-review-diagram]').innerHTML=alignmentDiagram(q,plane,{movement,start:point('start'),end:point('end'),imageUrl:host.dataset.anvilleReviewImage||'',showGrid:host.querySelector('[data-anville-review-grid]').checked,selected:s.selected})+(movement&&plane==='wiki-town-ground-hypothesis'?'<p>North '+n.best.compatible+'/'+n.standing+' compatible, '+n.best.contradictions+' contradictions, '+n.best.unknown+' unresolved; south '+t.compatibleVertices+'/'+t.vertices.length+' compatible, '+t.unresolved.length+' unresolved. Green compatible, red contradiction, yellow unresolved. Fit is not registration.</p>':'');
  const priorities=target.querySelector('[data-anville-review-priorities]');const priorityHtml=movement&&plane==='wiki-town-ground-hypothesis'?movementReviewSummary(q):'';if(priorities.dataset.rendered!==priorityHtml){priorities.dataset.rendered=priorityHtml;priorities.innerHTML=priorityHtml}
  const status=target.querySelector('[data-anville-review-selection]'),actions=target.querySelector('[data-anville-review-selection-actions]'),v=s.selected;
  const observations=movement?alignmentSelectedEvidence(q,plane,v):[];
  status.textContent=v?'Column '+v.col+', row '+v.row+' · '+v.terrain+' ('+v.status+')'+(v.candidate?' · candidate only':' · inspect only')+(observations.length?' · Recorded comparisons: '+observations.map(p=>p.component+' '+p.status+' (local '+p.original.col+', '+p.original.row+')').join('; '):''):'Tap the image to inspect any cell, or choose preview endpoints above.';
  const controls=v?.candidate?'<button type="button" data-anville-review-endpoint="start">Use as preview start</button> <button type="button" data-anville-review-endpoint="end">Use as preview destination</button>':'';if(actions.dataset.rendered!==controls){actions.dataset.rendered=controls;actions.innerHTML=controls}
 }
 document.addEventListener('toggle',e=>{const h=e.target;if(h.matches?.(selector)&&h.open&&!state.has(h))paint(h,true)},true);
 document.addEventListener('change',e=>{const h=e.target.closest?.(selector);if(h&&h.open){if(e.target.matches?.('[data-anville-review-plane],[data-anville-review-offset],[data-anville-review-grid],[data-anville-review-show]'))saveAlignmentHost(h);paint(h,false)}});
 document.addEventListener('click',e=>{const h=e.target.closest?.(selector),s=h&&state.get(h);if(!h?.open||!s)return;const svg=e.target.closest?.('[data-anville-review-svg]'),b=e.target.closest?.('[data-anville-review-endpoint]');const offsetButton=e.target.closest?.('[data-anville-review-offset-action]');if(offsetButton){const input=h.querySelector('[data-anville-review-offset]'),next=alignmentOffsetAction(Number(input.value),offsetButton.dataset.anvilleReviewOffsetAction);if(next!==null){input.value=String(next);saveAlignmentHost(h);paint(h,false)}return}if(e.target.closest?.('[data-anville-review-clear]')){s.selected=null;for(const key of ['start','end'])h.querySelector('[data-anville-review-'+key+']').value='';paint(h,false);return}if(svg){const rect=svg.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;s.selected=alignmentHit(s.review,s.plane,(e.clientX-rect.left)*339/rect.width,(e.clientY-rect.top)*344/rect.height);paint(h,false)}else if(b&&s.selected?.candidate&&['start','end'].includes(b.dataset.anvilleReviewEndpoint)){const endpoint=h.querySelector('[data-anville-review-'+b.dataset.anvilleReviewEndpoint+']');endpoint.value=s.selected.col+','+s.selected.row;paint(h,false)}});
}

function historicalReference(route){
 const corridor=anvilleSouthernCorridor(route?.id,route);if(!corridor)return '';
 return '<details data-anville-historical-reference><summary>Historical alignment evidence (reference only)</summary><p>Derived from earlier owner recordings. The nine eastward steps are conditional, not independently measured stops, and have no verified reverse direction, global alignment or collision. The local map atlas remains the place to inspect calibrated imagery.</p><p><a href="'+source.url+'" target="_blank" rel="noopener noreferrer">Original public reference (not embedded)</a></p>'+render(null,{corridorSteps:corridor.estimatedSteps,edges:corridor.edges})+alignmentPanel(route)+'</details>';
}
bindAlignmentReview();
return {alignmentPhaseAudit,alignmentPreferences,alignmentProfileToken,persistAlignmentPreferences,historicalReference,alignmentReview,alignmentPreview,alignmentHit,movementReviewSummary,alignmentMovementPoints,alignmentSelectedEvidence,alignmentOffsetAction,alignmentDiagram,alignmentPanel,source,features,landmarks,compare,render,wikiPanel,wikiFeatures,wikiCorridor,wikiCandidate,trialGrid,measuredSourceGrid,southernCompatibility,northOffsetReview,silhouetteUncertainty,renderMapOverlay,railwayCandidates,raisedCandidates,roomCandidate,renderRoomOverlay,houseApproachCandidate,renderHouseApproach};
});
