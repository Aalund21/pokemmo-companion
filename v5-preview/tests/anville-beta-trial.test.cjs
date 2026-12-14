const test=require('node:test'),assert=require('node:assert/strict'),M=require('../v5-built-in-area-maps.js');
const id='unova:anville-town',route={id};
test('Anville built-in trials use existing reachable paths and preserve separate planes',()=>{
 const rows=M.anvilleBetaPresets(route);assert.equal(rows.length,4);
 for(const p of rows){const state=M.anvilleExteriorPreviewAction(id,route,{},'preset',p.id),q=M.anvilleExteriorPreview(id,route,state,true,true);assert.equal(q.status,'Recorded candidate path');assert.equal(q.movementCount,p.movementCount);assert.equal(q.routable,false);assert.equal(q.segments.length,p.doors+1);}
 assert.equal(M.anvilleExteriorPreviewAction(id,route,{},'preset','invented'),null);
 assert.deepEqual(M.anvilleBetaPresets({id:'other'}),[]);
 const panel=M.anvilleRecordedPreviewPanel(route,{});
 assert.match(panel,/data-anville-beta-trial/);assert.match(panel,/data-anville-recorded-preview open/);assert.match(panel,/Southwest house to southeast house/);assert.match(panel,/no import needed/);
 const state=M.anvilleExteriorPreviewAction(id,route,{},'preset','south-houses'),html=M.anvilleRecordedPreviewPanel(route,state);
 assert.equal((html.match(/data-anville-trial-segment=/g)||[]).length,3);assert.match(html,/Current section/);assert.match(html,/not all walkable tiles/);
});
test('stair evidence does not create tile steps or reverse edges',()=>{const x=M.anvilleStairTrial(route);assert.equal(x.positions.length,6);assert.equal(x.positions[0].seconds,47.5);assert.equal(x.positions.at(-1).seconds,60.5);assert.ok(x.positions.every((p,i)=>!i||p.projection>x.positions[i-1].projection));assert.equal(x.tileCount,null);assert.equal(x.routable,false);assert.equal(x.collisionVerified,false);assert.equal(M.anvilleStairTrial({id:'other'}),null);});

test('all trial presets highlight exactly the active segment, including doorway-only instructions',()=>{
 for(const p of M.anvilleBetaPresets(route)){
  let state=M.anvilleExteriorPreviewAction(id,route,{},'preset',p.id);
  const q=M.anvilleExteriorPreview(id,route,state,true,true),directions=M.anvillePreviewDirections(q);
  for(let i=0;i<=directions.length;i++){
   const html=M.anvilleRecordedPreviewPanel(route,state);
   assert.equal((html.match(/Current section/g)||[]).length,i<directions.length?1:0,p.id+' instruction '+i);
   assert.doesNotMatch(html,/NaN|undefined/);
   assert.equal((html.match(/data-anville-trial-segment=/g)||[]).length,q.segments.length);
   if(i<directions.length)state=M.anvilleExteriorPreviewAction(id,route,state,'progress','next');
  }
 }
});

test('Anville original scalable art preserves proportions and labels NPC and raid areas without claiming exact tiles',()=>{
 const expected=['hidden-ultra-ball','den-area','station-service','bridge-figures','north-house-npcs','southwest-trades','rare-candy-gift'];
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.match(h,/max-width:848px/);
   assert.deepEqual([...h.matchAll(/data-anville-visual-feature="([^"]+)"/g)].map(v=>v[1]),landmarks?expected:[]);
   assert.equal((h.match(/data-position-certainty="area-only"/g)||[]).length,landmarks?7:0);
   if(landmarks){assert.match(h,/Meloetta raid den area — raised earthen platform observed; upper surface partly occluded, exact entrance unknown/);assert.match(h,/Three bridge figures observed — grouping only/);assert.match(h,/Hidden Ultra Ball area — search marker, not a visible ground item/);}
   if(selected.startsWith('interior-'))assert.equal((h.match(/data-anville-room-npc data-position-certainty="observed-approximate"/g)||[]).length,landmarks?(selected==='interior-se'?1:2):0);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Anville environment illustration retains five rail approaches and native proportions',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.equal((h.match(/data-anville-shed-bay=/g)||[]).length,5);
   assert.equal((h.match(/data-anville-rail-trace/g)||[]).length,5);
   assert.match(h,/id="av-roof"[^>]*><rect[^>]*fill="#777d7d"/);
   assert.match(h,/id="av-house-roof"[^>]*data-anville-roof-panels[^>]*><rect[^>]*fill="#555d96"/);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Anville structure illustration preserves source-local anchors and visually separates elevations',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.equal((h.match(/data-anville-house-depth-art=/g)||[]).length,3);
   assert.equal((h.match(/data-anville-viaduct-art/g)||[]).length,1);
   assert.equal((h.match(/data-anville-platform-depth-art/g)||[]).length,1);
   assert.equal((h.match(/data-anville-shed-bay=/g)||[]).length,5);
   assert.match(h,/data-anville-surface="station-lower-platform"[^>]*fill="url\(#av-station-stone\)"/);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Anville Movie 8 appearance pass distinguishes bridge and station objects from geometry',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.match(h,/id="av-bridge" width="23"/);
   assert.equal((h.match(/data-anville-footage-rail=/g)||[]).length,2);
   assert.equal((h.match(/data-anville-footage-stair-rails/g)||[]).length,1);
   assert.match(h,/data-anville-footage-prop="blue-station-sign"/);
   assert.match(h,/data-anville-footage-prop="dark-round-bin"/);
   assert.deepEqual([...h.matchAll(/data-anville-bridge-figure="([^"]+)"/g)].map(x=>x[1]),landmarks?['green-bow','brown-hat','green-cap']:[]);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Movie 7 house artwork retains existing house footprints and recorded furniture',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.equal((h.match(/data-anville-footage-house=/g)||[]).length,3);
   assert.equal((h.match(/data-anville-house-awning/g)||[]).length,3);
   assert.equal((h.match(/data-anville-house-window=/g)||[]).length,6);
   assert.match(h,/id="av-house-roof"[^>]*width="8" height="13"/);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   if(selected.startsWith('interior-')){
    assert.match(h,/#86d3df/);
    assert.match(h,/#68504b/);
    assert.match(h,/#ab424b/);
   }
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Dec 5 daylight footage shows a raised raid platform, stairs and railway shed windows without asserting exact coordinates',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.equal((h.match(/data-anville-den-footage-art/g)||[]).length,landmarks?1:0);
   assert.equal((h.match(/data-anville-den-stair-art/g)||[]).length,landmarks?1:0);
   assert.equal((h.match(/data-anville-shed-window=/g)||[]).length,4);
   assert.equal((h.match(/data-anville-roof-vent=/g)||[]).length,5);
   assert.doesNotMatch(h,/illustrative den icon/);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Dec 5 railway footage preserves turntable, both trains and platform furniture across map views',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.equal((h.match(/data-anville-footage-turntable/g)||[]).length,1);
   assert.deepEqual([...h.matchAll(/data-anville-footage-train="([^"]+)"/g)].map(x=>x[1]),['display','station']);
   assert.equal((h.match(/data-anville-train-roof-vent/g)||[]).length,3);
   assert.equal((h.match(/data-anville-train-green-band/g)||[]).length,1);
   assert.equal((h.match(/data-anville-footage-benches/g)||[]).length,1);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Anville source-informed terrain keeps surface geometry and decorates original fence runs',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.equal((h.match(/data-anville-terrain-bank-lips/g)||[]).length,1);
   assert.equal((h.match(/data-anville-footage-fence=/g)||[]).length,7);
   assert.equal((h.match(/data-anville-flower-patch=/g)||[]).length,5);
   assert.equal((h.match(/data-anville-footage-hedge=/g)||[]).length,3);
   assert.match(h,/id="av-forest"[^>]*data-anville-forest-style="evergreen"[^>]*width="25" height="30"/);
   assert.match(h,/data-anville-surface="yard-apron"[^>]*fill="url\(#av-yard-sand\)"/);
   assert.match(h,/data-anville-surface="north-paving"[^>]*fill="url\(#av-yard-sand\)"/);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Dec 5 recorded NPC arrangement uses bridge span and platform edge, without exact tile claims',()=>{
 for(const selected of ['town','station','rail-yard','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const landmarks of [true,false]){
   const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
   assert.deepEqual([...h.matchAll(/data-anville-bridge-figure="[^"]+" data-position-certainty="observed-approximate" transform="translate\(([^)]+)\)"/g)].map(x=>x[1]),landmarks?['-31 -6','15 -6','52 -6']:[]);
   assert.equal(h.includes('data-anville-station-figure data-position-certainty="observed-approximate" transform="translate(25 -2)"'),landmarks);
   assert.equal((h.match(/data-position-certainty="area-only"/g)||[]).length,landmarks?7:0);
   assert.match(h,/preserveAspectRatio="xMidYMid meet" viewBox="0 0 339 344"/);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
 }
});
test('Anville illustrated map uses the measured trial grid with separate candidate surfaces',()=>{
 const previous=globalThis.V5AnvilleReferenceSurvey;
 globalThis.V5AnvilleReferenceSurvey=require('../v5-anville-reference-survey.js');
 try{
  const views={'town':['wiki-town-ground-hypothesis'],'south-edge':['wiki-town-ground-hypothesis'],'rail-yard':['bridge-upper-appearance'],'station':['station-lower-appearance','station-stairs-appearance'],'north-grass':['north-clearing-appearance','north-paving-appearance']};
  for(const [selected,planes] of Object.entries(views)){
   for(const offset of [-7.5,-3.75,0,3.75]){
    for(const grid of [true,false]){
     const q=M.anvilleMainGridReview(route,selected,{offset,grid});
     assert.equal(q.reviewed,false);assert.equal(q.routable,false);
     assert.equal(q.prefs.offset,offset);assert.deepEqual(q.planes,planes);
     assert.ok(q.pitch[0]>7.5&&q.pitch[0]<7.6&&q.pitch[1]>6&&q.pitch[1]<6.1);
     assert.equal(q.markup.includes('data-anville-main-full-grid'),grid);
     assert.doesNotMatch(q.markup,/NaN|undefined/);
     assert.equal((q.markup.match(/data-anville-terrain-overlay/g)||[]).length,planes.length);
    }
   }
   const a=M.anvilleMainGridReview(route,selected,{offset:-3.75,grid:true}),b=M.anvilleMainGridReview(route,selected,{offset:-3.5,grid:true});
   assert.ok(a.markup!==b.markup);
   for(const zoom of [1,1.5,2,3]){
    const h=M.render(id,{selected,terrainOverlay:true,viewport:{zoom},overviewFirst:true},null,route);
    assert.match(h,/data-anville-main-grid-host=/);assert.match(h,/data-anville-main-grid-layer/);
    assert.match(h,/data-anville-main-grid-action="left"/);
    assert.match(h,/data-anville-main-grid-action="right"/);
    assert.match(h,/data-anville-main-grid-action="reset"/);
    assert.match(h,/data-anville-main-grid-action="toggle"/);
    assert.match(h,/unverified origin/);
   }
   assert.doesNotMatch(M.render(id,{selected,terrainOverlay:false},null,route),/data-anville-main-grid-host/);
  }
  for(const selected of ['interior-n','interior-sw','interior-se']){
   const h=M.render(id,{selected,terrainOverlay:true},null,route);
   assert.doesNotMatch(h,/data-anville-main-grid-host/);
   assert.doesNotMatch(h,/data-anville-main-full-grid/);
  }
 }finally{if(previous===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=previous;}
});
test('Anville recorded movement comparisons share the illustrated trial grid without joining elevations',()=>{
 const previous=globalThis.V5AnvilleReferenceSurvey;
 globalThis.V5AnvilleReferenceSurvey=require('../v5-anville-reference-survey.js');
 try{
  for(const selected of ['town','south-edge','rail-yard','station','north-grass']){
   const ground=['town','south-edge'].includes(selected);
   for(const offset of [-7.5,-3.75,0,3.75])for(const grid of [true,false])for(const movement of [true,false]){
    const q=M.anvilleMainGridReview(route,selected,{offset,grid,movement});
    assert.equal(q.movementAvailable,ground);
    assert.equal(q.reviewed,false);assert.equal(q.routable,false);
    assert.equal(q.markup.includes('data-anville-main-movement-layer'),ground&&movement);
    assert.equal(q.markup.includes('data-anville-main-conditional-corridor'),ground&&movement);
    assert.equal(q.markup.includes('data-anville-main-full-grid'),grid);
    assert.equal((q.markup.match(/data-anville-main-movement="/g)||[]).length,q.movementCount);
    if(ground&&movement)assert.ok(q.movementCount>0);
    else assert.equal(q.movementCount,0);
    assert.doesNotMatch(q.markup,/NaN|undefined/);
   }
   const h=M.render(id,{selected,terrainOverlay:true,overviewFirst:true},null,route);
   assert.equal(h.includes('data-anville-main-grid-action="movement"'),ground);
   if(ground)assert.match(h,/data-anville-main-movement-legend hidden/);
  }
 }finally{if(previous===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=previous;}
});
test('Northern clearing has independently observed approach and return section connections',()=>{
 const g=M.anvilleSectionGraph(id,route);
 assert.equal(g.nodes.length,9);assert.equal(g.edges.length,16);
 for(const a of g.nodes)for(const b of g.nodes){
  const q=M.anvilleSectionSequence(id,route,a.id,b.id);
  assert.equal(q.sections[0]?.id,a.id);assert.equal(q.sections.at(-1)?.id,b.id);
  assert.equal(q.routable,false);assert.equal(q.tileVerified,false);
  assert.ok(q.transitions.every(e=>e.fromTile===null&&e.toTile===null&&e.routable===false));
 }
 assert.deepEqual(M.anvilleSectionSequence(id,route,'gear','north-grass').sections.map(n=>n.id),['gear','station','bridge','town','north-grass']);
 const arrival=g.edges.find(e=>e.id==='town-north-grass'),departure=g.edges.find(e=>e.id==='north-grass-town');
 assert.deepEqual([arrival.start,arrival.end,departure.start,departure.end],[69,77,101,109]);
 for(const n of g.nodes.filter(n=>n.view)){
  const previews=M.anvilleDestinationPreviews(id,route,n.view);
  for(const key of ['raid-approach','ultra-ball-search']){
   const q=previews.find(d=>d.id===key);
   assert.equal(q.destinationView,'north-grass');assert.ok(q.transitionCount!==null);assert.equal(q.routable,false);
  }
 }
 const h=M.render(id,{selected:'town',destination:'raid-approach',overviewFirst:true},null,route);
 assert.match(h,/Dormant den interaction observed/);
 assert.match(h,/data-anville-active-destination="raid-approach"/);
});
test('Anville destination preview highlights only the next recorded section or selected destination area',()=>{
 for(const view of ['town','rail-yard','station','north-grass','south-edge','interior-n','interior-sw','interior-se']){
  for(const d of M.anvilleDestinationPreviews(id,route,view)){
   for(const landmarks of [true,false]){
    const q=M.anvilleDestinationFocus(route,view,d.id);
    const h=M.render(id,{selected:view,destination:d.id,landmarks,overviewFirst:true},null,route);
    assert.equal(q.view,d.nextView||d.destinationView);
    assert.equal(q.kind,d.nextView?'next-section':'selected-destination');
    assert.equal(q.routable,false);assert.equal(q.tileVerified,false);assert.equal(q.previewOnly,true);
    assert.ok(h.includes('data-anville-focus-view="'+q.view+'"'));
    assert.equal((h.match(/data-anville-section-focus=/g)||[]).length,1);
    assert.match(h,/approximate area, not a walking path/);
    assert.equal(h.includes('data-anville-next-exit="true"'),view.startsWith('interior-')&&!!d.nextView);
    assert.doesNotMatch(h,/NaN|undefined/);
   }
  }
  for(const destination of [undefined,'invalid']){
   assert.equal(M.anvilleDestinationFocus(route,view,destination),null);
   assert.doesNotMatch(M.render(id,{selected:view,destination,overviewFirst:true},null,route),/data-anville-section-focus=/);
  }
 }
});
test('Full recorded staircase ascent is a separate lane and does not certify reverse tile edges',()=>{
 const q=M.anvilleStairTrial(route);
 assert.deepEqual(q.ascentPositions.map(p=>p.seconds),[83,85,88,91,94,97,99]);
 assert.equal(q.sectionAscentObserved,true);assert.equal(q.sectionDescentObserved,true);
 assert.ok(q.descentLane!==q.ascentLane);assert.equal(q.reverseTileEdges,0);
 assert.equal(q.tileCount,null);assert.equal(q.collisionVerified,false);assert.equal(q.routable,false);
 const h=M.anvilleRecordedPreviewPanel(route,{});
 assert.match(h,/data-anville-stair-ascent/);assert.match(h,/data-anville-stair-descent/);
 assert.match(h,/do not establish reversed tile edges/);
});
test('Staircase direction symbols are area-only and recording samples remain separate',()=>{
 const prior=globalThis.V5AnvilleReferenceSurvey;
 globalThis.V5AnvilleReferenceSurvey=require('../v5-anville-reference-survey.js');
 try{
  for(const selected of ['town','south-edge','rail-yard','station','north-grass','interior-n','interior-sw','interior-se'])for(const terrainOverlay of [true,false])for(const zoom of [1,1.5,2,3]){
   const h=M.render(id,{selected,terrainOverlay,viewport:{zoom},overviewFirst:true},null,route);
   const expected=terrainOverlay&&['station','rail-yard'].includes(selected);
   assert.equal(h.includes('data-anville-stair-lane-overlay'),expected);
   assert.equal(h.includes('data-anville-stair-lane-legend'),expected);
   assert.equal(h.includes('data-anville-stair-direction="descent"'),expected);
   assert.equal(h.includes('data-anville-stair-direction="ascent"'),expected);
   assert.doesNotMatch(h,/NaN|undefined/);
  }
  const d=M.anvilleStairEvidenceDiagram(route);
  assert.equal((d.match(/data-anville-stair-descent-sample=/g)||[]).length,6);
  assert.equal((d.match(/data-anville-stair-ascent-sample=/g)||[]).length,7);
  assert.match(d,/chronological order, evenly spaced for readability only/);
  assert.match(d,/Neither lane establishes exact game tiles/);
  assert.equal(M.anvilleStairEvidenceDiagram({id:'other'}),'');
  assert.equal(M.anvilleStairLaneOverlay({id:'other'},'station'),'');
 }finally{if(prior===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=prior;}
});
test('All horizontal grid phases preserve unknowns and expose an optional low-conflict trial without changing the default',()=>{
 const prior=globalThis.V5AnvilleReferenceSurvey;
 const S=require('../v5-anville-reference-survey.js');globalThis.V5AnvilleReferenceSurvey=S;
 try{
  const audit=S.alignmentPhaseAudit(route);
  assert.equal(audit.candidates.length,46);
  assert.deepEqual(audit.best.map(p=>p.offset),[-.5,-.25,0,.25,.5,.75,1]);
  assert.equal(audit.trial,.25);assert.equal(audit.reviewed,false);assert.equal(audit.routable,false);assert.equal(audit.joined,false);
  assert.ok(audit.best.every(p=>p.safe&&p.northCompatible===51&&p.northTotal===56&&p.northContradictions===0&&p.northUnresolved===5&&p.southCompatible===25&&p.southTotal===25&&p.southUnresolved===0));
  const original=audit.candidates.find(p=>p.offset===-3.75);
  assert.equal(original.northContradictions,4);assert.equal(original.southCompatible,21);
  assert.equal(S.alignmentPreferences({}).offset,-3.75);assert.equal(S.alignmentPhaseAudit({id:'other'}),null);
  for(const selected of ['town','south-edge','rail-yard','station','north-grass','interior-n','interior-sw','interior-se']){
   const q=M.anvilleMainGridReview(route,selected,{offset:.25}),h=M.render(id,{selected,terrainOverlay:true,overviewFirst:true},null,route);
   const ground=['town','south-edge'].includes(selected);
   assert.equal(h.includes('data-anville-main-grid-action="low-conflict"'),ground);
   assert.equal(h.includes('data-anville-phase-audit'),ground);
   if(ground){assert.equal(q.phaseAudit.trial,.25);assert.match(h,/46 offsets compared · 7 tied low-conflict offsets/);assert.match(h,/North 49\/56 compatible directed movements, 4 contradictions/);assert.match(h,/South 21\/25 compatible directed movements/);}
  }
 }finally{if(prior===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=prior;}
});

test('Recorded direction arrows preserve both independent components, unresolved edges and view separation',()=>{
 const prior=globalThis.V5AnvilleReferenceSurvey;
 const S=require('../v5-anville-reference-survey.js');globalThis.V5AnvilleReferenceSurvey=S;
 try{
  for(const offset of [-3.75,.25]){
   for(const view of ['town','south-edge','rail-yard','station','north-grass'])for(const movement of [false,true]){
    const q=M.anvilleMainGridReview(route,view,{offset,movement});
    const show=movement&&['town','south-edge'].includes(view);
    assert.equal(q.markup.includes('data-anville-recorded-edges'),show);
    assert.equal(q.routable,false);assert.equal(q.reviewed,false);
    if(!show)continue;
    const edges=[...q.markup.matchAll(/data-anville-recorded-edge="([^"]+)" data-edge-status="([^"]+)" data-edge-from="([^"]+)" data-edge-to="([^"]+)"/g)].map(m=>({component:m[1],status:m[2],from:m[3],to:m[4]}));
    assert.equal(edges.length,81);
    assert.equal(edges.filter(e=>e.component==='north').length,56);
    assert.equal(edges.filter(e=>e.component==='south').length,25);
    assert.equal(new Set(edges.map(e=>e.component+':'+e.from+'>'+e.to)).size,81);
    const source=S.alignmentReview(route,offset);
    for(const e of source.north.edgeReview){
     const from=(e.from.col+source.north.best.dx)+','+(e.from.row+source.north.best.dy);
     const to=(e.to.col+source.north.best.dx)+','+(e.to.row+source.north.best.dy);
     assert.ok(edges.some(a=>a.component==='north'&&a.from===from&&a.to===to&&a.status===e.status));
    }
    for(const e of source.south.edges)assert.ok(edges.some(a=>a.component==='south'&&a.from===e.from.col+','+e.from.row&&a.to===e.to.col+','+e.to.row));
    if(offset===.25){
     assert.equal(edges.filter(e=>e.status==='compatible').length,76);
     assert.equal(edges.filter(e=>e.status==='unresolved').length,5);
     assert.equal(edges.filter(e=>e.status==='contradiction').length,0);
    }
    assert.doesNotMatch(q.markup,/NaN|undefined/);
   }
  }
 }finally{if(prior===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=prior;}
});

test('Anville December 5 raid shelf and two lawn figures refine appearance without claiming standing tiles',()=>{
 for(const selected of ['town','south-edge','north-grass','rail-yard','station','interior-n','interior-sw','interior-se'])for(const landmarks of [false,true]){
  const h=M.render(id,{selected,landmarks,overviewFirst:true},null,route);
  assert.equal(h.includes('data-anville-visual-feature="den-area" data-position-certainty="area-only" transform="translate(246 55)"'),landmarks);
  assert.doesNotMatch(h,/data-anville-visual-feature="den-area" data-position-certainty="area-only" transform="translate\(281 43\)"/);
  assert.equal(h.includes('data-anville-den-shelf-placement="approximate"'),landmarks);
  const figures=[...h.matchAll(/data-anville-exterior-npc="([^"]+)" data-position-certainty="observed-approximate" data-source-time="[^"]+" transform="translate\(([^)]+)\)"/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(figures,landmarks?[['rail-yard-lawn','162 158'],['south-house-lawn','200 267']]:[]);
  assert.doesNotMatch(h,/NaN|undefined/);
 }
});
test('Low-conflict ground overlay isolates four unresolved positions in two boundary groups without certifying new edges',()=>{
 const prior=globalThis.V5AnvilleReferenceSurvey;globalThis.V5AnvilleReferenceSurvey=require('../v5-anville-reference-survey.js');
 try{
  for(const view of ['town','south-edge','rail-yard','station','north-grass'])for(const movement of [true,false]){
   const q=M.anvilleMainGridReview(route,view,{offset:.25,movement});
   const ground=['town','south-edge'].includes(view),show=ground&&movement;
   assert.equal(q.markup.includes('data-anville-boundary-cells'),show);
   assert.equal((q.markup.match(/data-anville-boundary-cell=/g)||[]).length,show?4:0);
   assert.equal(q.reviewed,false);assert.equal(q.routable,false);
   if(ground){
    assert.equal(q.boundaries.unresolved,5);
    assert.deepEqual(q.boundaries.groups.map(g=>[g.source,g.affectedEdges]),[['continuous-town-lawn + sw-house-envelope',4],['continuous-town-lawn + north-house-envelope',1]]);
    if(movement)assert.equal((q.markup.match(/data-anville-recorded-edge=/g)||[]).length,81);
   }else assert.equal(q.boundaries,null);
  }
 }finally{if(prior===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=prior;}
});

test('Anville ground review reports the independent frontage disagreement without promoting navigation',()=>{
 const prior=globalThis.V5AnvilleReferenceSurvey;globalThis.V5AnvilleReferenceSurvey=require('../v5-anville-reference-survey.js');
 try{
  const q=M.anvilleMainGridReview(route,'town',{offset:.25,movement:true});
  assert.equal(q.frontage.disagree,true);assert.equal(q.frontage.best.dy,-10);assert.equal(q.frontage.terrainFit.dy,-9);
  assert.equal(q.routable,false);assert.equal(q.reviewed,false);
  for(const view of ['station','north-grass','rail-yard'])assert.equal(M.anvilleMainGridReview(route,view,{offset:.25,movement:true}).frontage,null);
 }finally{if(prior===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=prior;}
});
test('Anville evergreen and house-shadow artwork is present without obscuring the landscape or changing map dimensions',()=>{
 for(const selected of ['town','south-edge','north-grass','rail-yard','station','interior-n','interior-sw','interior-se'])for(const landmarks of [true,false]){
  const h=M.render(route.id,{selected,landmarks,overviewFirst:true},null,route);
  assert.equal((h.match(/data-anville-evergreen-art/g)||[]).length,4);
  assert.match(h,/data-anville-forest-style="evergreen"/);
  assert.match(h,/data-anville-house-shadows pointer-events="none" data-position-certainty="appearance-only"/);
  assert.doesNotMatch(h,/<text[^>]*>(?:Turntable|Raised bank)<\/text>/);
  assert.match(h,/viewBox="0 0 339 344"/);
  assert.equal((h.match(/data-anville-visual-feature=/g)||[]).length,landmarks?7:0);
 }
});
test('Anville house material detail preserves three original houses and their interactive doors',()=>{
 for(const selected of ['town','south-edge','north-grass','rail-yard','station','interior-n','interior-sw','interior-se'])for(const landmarks of [true,false]){
  const h=M.render(route.id,{selected,landmarks,overviewFirst:true},null,route);
  assert.equal((h.match(/data-anville-door-trim/g)||[]).length,3);
  assert.equal((h.match(/data-anville-roof-trim/g)||[]).length,3);
  assert.match(h,/id="av-house-siding"/);
  assert.match(h,/data-anville-roof-panels/);
  for(const name of ['north','southwest','southeast'])assert.match(h,new RegExp('data-anville-map-detail="'+name+'-house-door"'));
  assert.match(h,/viewBox="0 0 339 344"/);
 }
});
test('Anville shed, cliffs, den and miniature characters retain appearance-only placement and section controls',()=>{
 for(const selected of ['town','south-edge','north-grass','rail-yard','station','interior-n','interior-sw','interior-se'])for(const landmarks of [true,false]){
  const h=M.render(route.id,{selected,landmarks,overviewFirst:true},null,route);
  assert.match(h,/data-anville-shed-material="masonry"/);
  assert.match(h,/id="av-shed-wall"/);
  assert.equal((h.match(/data-anville-shed-window=/g)||[]).length,4);
  assert.equal((h.match(/data-anville-roof-vent=/g)||[]).length,5);
  assert.match(h,/data-anville-cliff-material="stratified-earth"/);
  assert.match(h,/data-anville-cliff-fringe/);
  assert.equal(h.includes('data-anville-den-material="earth-and-turf"'),landmarks);
  assert.equal(h.includes('data-anville-den-stair-art'),landmarks);
  if(landmarks)assert.match(h,/data-anville-npc-detail/);
  assert.match(h,/viewBox="0 0 339 344"/);
  for(const name of ['north','southwest','southeast'])assert.match(h,new RegExp('data-anville-map-detail="'+name+'-house-door"'));
  assert.doesNotMatch(h,/NaN|undefined/);
 }
});
test('Anville detailed rail materials and interiors preserve existing section geometry',()=>{
 for(const selected of ['town','south-edge','north-grass','rail-yard','station','interior-n','interior-sw','interior-se'])for(const landmarks of [true,false]){
  const h=M.render(route.id,{selected,landmarks,overviewFirst:false},null,route);
  assert.equal((h.match(/data-anville-detailed-track/g)||[]).length,6);
  assert.equal((h.match(/<g data-anville-rail-trace>/g)||[]).length,5);
  assert.match(h,/data-anville-ground-material="short-grass"/);
  assert.match(h,/data-anville-fence-material="wood"/);
  if(selected.startsWith('interior'))assert.match(h,/data-anville-furniture-detail/);
  assert.doesNotMatch(h,/NaN|undefined/);
 }
});
