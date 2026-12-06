const test=require('node:test'),assert=require('node:assert/strict'),M=require('../v5-built-in-area-maps.js');
const id='unova:anville-town',route={id};
test('Anville overview only opens with exact canonical area',()=>{
 assert.equal(M.available(id,null,route),true);
 assert.equal(M.available(id,null,{id:'unova:route-8'}),false);
 assert.equal(M.available(id),false);
 assert.equal(M.render('kanto:anville-town',{},null,route),'');
 assert.equal(M.activeRoom(id,'invalid',null,route).id,'rail-yard');
 assert.equal(M.available('unova:striaton-city'),true);
});
test('Anville exterior covers five approximate zones without a routing claim',()=>{
 const h=M.render(id,{},null,route);
 assert.equal((h.match(/data-anville-zone=/g)||[]).length,5);
 assert.match(h,/not a verified tile map/);
 assert.match(h,/Not available for tile routing/);
 assert.match(h,/hidden Ultra Ball/);
 assert.match(h,/Depot Agent/);
 assert.match(h,/Nimbasa Gear Station/);
 assert.doesNotMatch(h,/<img|blob:/);
});
test('Anville zone selection and landmark toggle are independent',()=>{
 const h=M.render(id,{selected:'town',landmarks:false},null,route);
 assert.match(h,/data-builtin-room="town" aria-pressed="true"/);
 assert.doesNotMatch(h,/data-anville-landmarks/);
 assert.match(h,/Three exterior references linked at four matched standing positions/);
 assert.match(M.render(id,{},null,route),/data-anville-landmarks/);
 assert.equal(M.room(id,'town',null,route).name,'Town paths and houses');
});

test('Measured feature bounds are isolated, within source image, and non-routable',()=>{
 const l=M.anvilleLayout(id,route);
 assert.equal(l.width,339);assert.equal(l.height,344);
 assert.equal(l.routable,false);
 assert.equal(l.features.length,10);
 assert.equal(new Set(l.features.map(f=>f.id)).size,10);
 assert.ok(l.features.every(f=>!f.positionVerified&&f.x>=0&&f.y>=0&&f.x+f.w<=l.width&&f.y+f.h<=l.height));
 assert.equal(l.features.filter(f=>f.kind==='building').length,3);
 assert.equal(l.review.length,6);
 assert.equal(M.anvilleLayout(id,{id:'unova:route-8'}),null);
 l.features[0].x=-1;
 assert.ok(M.anvilleLayout(id,route).features[0].x>=0);
});
test('Landmark labels can be hidden without losing base geometry or inventing an item pin',()=>{
 const h=M.render(id,{landmarks:false},null,route);
 assert.equal((h.match(/data-anville-feature=/g)||[]).length,10);
 assert.match(h,/viewBox="0 0 339 344"/);
 assert.match(h,/No exact item pin/);
 assert.doesNotMatch(h,/data-anville-landmarks/);
 assert.match(h,/Remaining map verification \(6\)/);
});

test('Anville surface traces retain image-space provenance and never certify traversability',()=>{
 const l=M.anvilleLayout(id,route);
 assert.equal(l.surfaces.length,20);assert.equal(l.tracks.length,5);
 assert.equal(new Set(l.surfaces.map(s=>s.id)).size,20);
 assert.ok(l.surfaces.every(s=>!s.positionVerified&&s.points.length>=3&&s.points.every(([x,y])=>x>=0&&y>=0&&x<=l.width&&y<=l.height)));
 assert.ok(l.tracks.every(t=>t.every(([x,y])=>x>=0&&y>=0&&x<=l.width&&y<=l.height)));
 l.surfaces[0].points[0][0]=-10;l.tracks[0][0][0]=-10;
 assert.ok(M.anvilleLayout(id,route).surfaces[0].points[0][0]>=0);
 assert.ok(M.anvilleLayout(id,route).tracks[0][0][0]>=0);
 assert.equal(l.routable,false);
});
test('Anville renders source surface outlines, not movement arrows or guessed routes',()=>{
 const h=M.render(id,{landmarks:false},null,route);
 assert.equal((h.match(/data-anville-surface=/g)||[]).length,20);
 assert.equal((h.match(/data-anville-rail-trace/g)||[]).length,5);
 assert.match(h,/rail lines are visual references, not routes/);
 assert.match(h,/Grass, fences, roofs, banks and rail lines show visible features only/);
 assert.match(h,/stroke-dasharray="2 3" opacity=".65"/);
 assert.match(h,/Gameplay capture plan \(5\)/);
 assert.match(h,/counted east\/west and north\/south single-tile moves/);
 assert.equal(M.anvilleLayout(id,route).capture.length,5);
});

const point=(col,row)=>({col,row});
const movement=(recordId,start,steps,extra={})=>({id:recordId,areaId:id,floor:'Exterior',confirmed:true,source:'synthetic test only',origin:'station-anchor',plane:'station-apron',start,steps,...extra});
test('Anville survey never infers reverse steps, adjacent connections or unknown endpoints',()=>{
 const records=[movement('a',point(0,0),'EEN'),movement('b',point(2,-1),'W')];
 const q=M.anvilleSurvey(id,records);
 assert.equal(q.vertices.length,5);assert.equal(q.edges.length,4);
 assert.equal(q.complete,false);assert.equal(q.routable,false);
 const forward=M.anvilleSurveyPath(id,records,point(0,0),point(1,-1));
 assert.deepEqual(forward.steps,[point(0,0),point(1,0),point(2,0),point(2,-1),point(1,-1)]);
 assert.equal(forward.previewOnly,true);
 assert.equal(M.anvilleSurveyPath(id,records,point(1,-1),point(1,0)).status,'No observed directed path');
 assert.equal(M.anvilleSurveyPath(id,records,point(2,-1),point(0,0)).steps.length,0);
 assert.equal(M.anvilleSurveyPath(id,records,point(8,8),point(0,0)).status,'Unobserved endpoint');
});
test('Anville survey rejects incompatible origins, floors, unreviewed steps and duplicate IDs',()=>{
 const a=movement('a',point(0,0),'E');
 for(const b of [movement('b',point(1,0),'W',{origin:'different'}),movement('b',point(1,0),'W',{plane:'raised-platform'}),movement('b',point(1,0),'W',{plane:''}),movement('b',point(1,0),'W',{floor:'1F'}),movement('b',point(1,0),'W',{confirmed:false}),movement('b',point(200,0),'E'),movement('b',point(0,0),'X'),movement('b',point(1,0),'W',{areaId:'unova:route-8'}),a])
  assert.throws(()=>M.anvilleSurvey(id,[a,b]));
 assert.throws(()=>M.anvilleSurvey('unova:route-8',[a]));
});
test('Anville survey retains unique record provenance and only adds observed reverse edges',()=>{
 const a=movement('a',point(0,0),'EW'),b=movement('b',point(0,0),'E');
 const q=M.anvilleSurvey(id,[a,b]);
 assert.deepEqual(q.edges[0].records,['a','b']);
 assert.equal(q.edges.length,2);
 assert.equal(M.anvilleSurveyPath(id,[a],point(1,0),point(0,0)).steps.length,2);
 assert.equal(M.anvilleSurvey(id,[]).edges.length,0);
 assert.equal(M.anvilleSurvey(id,[]).origin,null);
});

const section=(name,floor,plane)=>({id:name,areaId:id,floor,origin:name+'-anchor',plane,records:[movement(name+'-record',point(0,0),'EW',{floor,origin:name+'-anchor',plane})]});
const endpoint=(s,col,row=0)=>({section:s.id,floor:s.floor,origin:s.origin,plane:s.plane,col,row});
const transition=(name,from,to,extra={})=>({id:name,areaId:id,confirmed:true,source:'synthetic',kind:'door',access:'observed-only',from,to,...extra});
test('Network keeps identical coordinates in different rooms isolated and connects only reviewed doors',()=>{
 const outside=section('outside','Exterior','ground'),house=section('house','1F','room');
 const sections=[outside,house],door=transition('door',endpoint(outside,1),endpoint(house,0));
 const q=M.anvilleSurveyNetwork(id,sections,[door]);
 assert.equal(q.vertices.length,4);assert.equal(q.edges.length,5);
 assert.equal(q.complete,false);assert.equal(q.routable,false);
 const p=M.anvilleNetworkPath(id,sections,[door],endpoint(outside,0),endpoint(house,1));
 assert.equal(p.steps.length,4);assert.equal(p.crossings.length,1);
 assert.equal(p.crossings[0].kind,'door');assert.deepEqual(p.crossings[0].records,['door']);
 assert.equal(p.previewOnly,true);
 assert.equal(M.anvilleNetworkPath(id,sections,[],endpoint(outside,0),endpoint(house,0)).steps.length,0);
 assert.equal(M.anvilleNetworkPath(id,sections,[door],endpoint(house,0),endpoint(outside,0)).steps.length,0);
 const back=transition('back',door.to,door.from);
 assert.equal(M.anvilleNetworkPath(id,sections,[door,back],endpoint(house,0),endpoint(outside,0)).steps.length,3);
});
test('Network requires exact endpoints, provenance and independent transition access review',()=>{
 const a=section('ground','Exterior','lower'),b=section('raised','Exterior','upper'),sections=[a,b];
 const t=transition('stairs',endpoint(a,1),endpoint(b,0),{kind:'stairs'});
 for(const invalid of [{...t,to:endpoint(b,2)},{...t,to:{...t.to,plane:'wrong'}},{...t,confirmed:false},{...t,to:endpoint(a,0)},{...t,id:a.records[0].id},{...t,areaId:'unova:route-8'}])
  assert.throws(()=>M.anvilleSurveyNetwork(id,sections,[invalid]));
 assert.throws(()=>M.anvilleSurveyNetwork(id,sections,[t,{...t,id:'other',access:'conditional'}]));
 assert.throws(()=>M.anvilleSurveyNetwork(id,[a,{...b,records:a.records}],[t]));
 assert.equal(M.anvilleNetworkPath(id,sections,[t],{...endpoint(a,0),origin:'wrong'},endpoint(b,1)).status,'Unobserved endpoint');
 for(const access of ['conditional','unknown']){
  const x={...t,access};assert.equal(M.anvilleSurveyNetwork(id,sections,[x]).edges.length,5);
  assert.equal(M.anvilleNetworkPath(id,sections,[x],endpoint(a,0),endpoint(b,1)).steps.length,0);
 }
 const p=M.anvilleNetworkPath(id,sections,[t,{...t,id:'repeat'}],endpoint(a,0),endpoint(b,1));
 assert.deepEqual(p.crossings[0].records,['stairs','repeat']);
});

test('Current Anville destinations are area references, never exact pins or routes',()=>{
 const rows=M.anvilleReferences(id,route),h=M.render(id,{},null,route);
 assert.equal(rows.length,3);
 assert.ok(rows.every(x=>x.tile===null&&!x.positionVerified&&!x.routable));
 assert.equal(M.anvilleReferences(id,{id:'unova:route-8'}).length,0);
 assert.match(h,/Meloetta permanent raid den/);
 assert.match(h,/Mt\. Silver unlocked/);
 assert.match(h,/Fly destination/);
 assert.match(h,/Officially added; unlock and landing tile unverified/);
 assert.match(h,/No map pins or routes are generated/);
 assert.match(h,/rel="noopener noreferrer"/);
 assert.match(M.anvilleLayout(id,route).capture[0].instruction,/landing tile/);
 assert.match(M.anvilleLayout(id,route).capture[4].instruction,/no raid completion needed/);
 rows[0].sources.pop();
 assert.equal(M.anvilleReferences(id,route)[0].sources.length,2);
});

test('Historical walkthrough provides ordered reference stops without completion or routing claims',()=>{
 const tasks=M.anvilleMapTasks(id,route),h=M.render(id,{},null,route);
 assert.deepEqual(tasks.walkthrough.map(x=>x.id),['arrive','rare-candy','ultra-ball','depart']);
 assert.ok(tasks.walkthrough.every(x=>!x.positionVerified&&!x.routable));
 assert.match(h,/Historical item walkthrough \(4 stops\)/);
 assert.match(h,/not a live route, exact path or recorded completion/);
 assert.match(h,/Southeast house — Rare Candy/);
 assert.match(h,/Northern grass — hidden Ultra Ball/);
 assert.equal(M.anvilleReferences(id,route).find(x=>x.id==='fly-arrival').sources.length,2);
});
test('Verification targets are individually scoped and unresolved targets have no invented zone',()=>{
 const tasks=M.anvilleMapTasks(id,route),h=M.render(id,{},null,route);
 assert.equal(tasks.verification.length,11);
 assert.ok(tasks.verification.every(x=>!x.verified));
 assert.equal(tasks.verification.filter(x=>x.status==='Gameplay observed; exact tiles unverified').length,9);
 assert.deepEqual(tasks.verification.filter(x=>!x.zone).map(x=>x.id),['fly','den','traders']);
 assert.ok(tasks.verification.filter(x=>x.zone).every(x=>M.room(id,x.zone,null,route)));
 assert.match(h,/Map verification targets · 0 of 11 verified/);
 assert.match(h,/Inspecting a section does not mark anything verified/);
 assert.equal((h.match(/data-anville-target=/g)||[]).length,11);
 assert.equal((h.match(/Section not located/g)||[]).length,3);
 assert.deepEqual(M.anvilleMapTasks(id,{id:'unova:route-8'}),{walkthrough:[],verification:[]});
 tasks.verification[0].verified=true;
 assert.equal(M.anvilleMapTasks(id,route).verification[0].verified,false);
});

test('Owner recording provides nine partially observed targets without certifying tiles',()=>{
 const e=M.anvilleVideoEvidence(id,route),t=M.anvilleMapTasks(id,route);
 assert.equal(e.length,10);
 assert.equal(t.verification.filter(x=>x.observations.length).length,9);
 assert.ok(e.every(x=>!x.tileVerified&&!x.routable&&x.start>=0&&x.end<=233));
 assert.deepEqual(t.verification.filter(x=>!x.observations.length).map(x=>x.id),['fly','traders']);
 assert.equal(t.verification.find(x=>x.id==='arrival').observations.length,2);
 assert.match(t.verification.find(x=>x.id==='den').observations[0].note,/dormant/);
 assert.match(t.verification.find(x=>x.id==='grass').observations[0].note,/pickup not established/);
 assert.equal(M.anvilleVideoEvidence(id,{id:'unova:route-8'}).length,0);
 assert.match(M.render(id,{},null,route),/9 targets have recorded gameplay evidence/);
});
test('All three separately observed house views are selectable without claiming calibrated tiles',()=>{
 for(const k of ['interior-sw','interior-se','interior-n']){
  assert.ok(M.room(id,k,null,route));
  const h=M.render(id,{selected:k},null,route);
  assert.ok(h.includes('data-anville-interior="'+k+'"'));
  assert.match(h,/doorway both directions observed/);
  assert.match(h,/not walkability or exact tiles/);
 }
 assert.match(M.render(id,{selected:'interior-se'},null,route),/Rare Candy gift observed/);
 assert.doesNotMatch(M.render(id,{},null,route),/data-anville-interior="/);
 assert.equal(M.anvilleLayout(id,route).interiors.length,3);
 assert.equal(M.anvilleLayout(id,route).routable,false);
});

test('Recorded directional connections retain separate timestamps and no invented endpoints',()=>{
 const rows=M.anvilleObservedTransitions(id,route);
 assert.equal(rows.length,12);
 assert.equal(rows.filter(x=>x.kind==='door').length,6);
 assert.equal(rows.filter(x=>x.kind==='train').length,2);
 assert.equal(rows.filter(x=>x.kind==='stairs').length,2);
 assert.ok(rows.every(x=>x.fromTile===null&&x.toTile===null&&!x.tileVerified&&!x.routable));
 assert.ok(rows.every(x=>rows.some(y=>y.from===x.to&&y.to===x.from&&y.id!==x.id)));
 assert.equal(M.anvilleObservedTransitions(id,{id:'unova:route-8'}).length,0);
 assert.match(M.render(id,{},null,route),/Observed section transitions \(12\)/);
});

test('Depot Agent corridor has independently checked source-frame samples, not guessed tile counts',()=>{
 const q=M.anvilleInteriorTrace(id,'interior-se');
 assert.equal(q.width,1000);assert.equal(q.height,456);
 assert.equal(q.samples.length,4);assert.equal(q.furniture.length,8);
 assert.ok(q.samples.every(s=>s.checkMaxPixels<=1.8&&s.corners.length===4&&s.check.length===3));
 assert.ok(q.samples[0].aligned[1]>q.samples[1].aligned[1]);
 assert.ok(q.samples[3].aligned[1]>q.samples[2].aligned[1]);
 assert.equal(q.samples[1].aligned[1],q.samples[2].aligned[1]);
 assert.equal(q.tileCount,null);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleInteriorTrace(id,'interior-sw'),null);
 assert.equal(M.anvilleInteriorTrace('unova:route-8','interior-se'),null);
 q.samples[0].aligned[1]=-10;
 assert.equal(M.anvilleInteriorTrace(id,'interior-se').samples[0].aligned[1],313.4);
});
test('Measured corridor overlay is restricted to southeastern interior and respects landmark visibility',()=>{
 const h=M.render(id,{selected:'interior-se'},null,route);
 assert.match(h,/data-anville-calibration="interior-se"/);
 assert.equal((h.match(/data-anville-motion-sample=/g)||[]).length,4);
 assert.match(h,/tile spacing and count unknown/);
 assert.match(h,/not a global error bound/);
 assert.match(h,/No walkable grid or NPC interaction tile generated/);
 const off=M.render(id,{selected:'interior-se',landmarks:false},null,route);
 assert.doesNotMatch(off,/data-anville-motion-sample=/);
 assert.equal((off.match(/data-anville-room-feature=/g)||[]).length,8);
 assert.doesNotMatch(M.render(id,{selected:'interior-sw'},null,route),/data-anville-calibration=/);
});

test('Conditional tile pitch diagnostic preserves competing dimensions and rejects certification',()=>{
 const q=M.anvillePitchDiagnostic(id,'interior-se');
 assert.deepEqual(q.horizontal.candidates,[9,10,11,12]);
 assert.deepEqual(q.vertical.candidates,[5,6,7]);
 assert.equal(q.combinations,12);
 assert.ok(Math.abs(q.horizontal.observedFraction-.102426)<.00001);
 assert.ok(Math.abs(q.vertical.observedFraction-.171463)<.00001);
 assert.ok(q.matAgreement<.004);
 assert.ok(q.npcCrossAxisDrift>.03);
 assert.equal(q.gridOrigin,null);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(q.pointSensitivityPixels,3);
 assert.equal(M.anvillePitchDiagnostic(id,'interior-sw'),null);
 assert.equal(M.anvillePitchDiagnostic('unova:route-8','interior-se'),null);
 const h=M.render(id,{selected:'interior-se'},null,route);
 assert.match(h,/Candidate tile spacing — 12 unresolved combinations/);
 assert.match(h,/Neither the one-tile assumption nor integer floor extent is established/);
 assert.match(h,/No candidate grid or path is generated/);
});

test('Independent northern house movement isolates camera displacement and retains uncertainty',()=>{
 const q=M.anvilleNorthMovement(id,'interior-n');
 assert.equal(q.frameWidth,1000);assert.equal(q.frameHeight,460);
 assert.equal(q.spacingPixels,35);assert.equal(q.relativeDisplacementPixels,-105);
 assert.equal(q.ratio,3);assert.deepEqual(q.stepHypotheses,[3]);
 assert.ok(q.min<3&&q.max>3&&q.min>2&&q.max<4);
 assert.equal(q.sameRoomOnly,true);assert.equal(q.tileCount,null);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleNorthMovement(id,'interior-se'),null);
 assert.equal(M.anvilleNorthMovement('unova:route-8','interior-n'),null);
 const h=M.render(id,{selected:'interior-n'},null,route);
 assert.match(h,/data-anville-north-motion/);
 assert.match(h,/not independently counted tile by tile/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-north-motion/);
});

test('Northern exit trace uses fixed camera references and remains non-routable',()=>{
 const q=M.anvilleNorthExitTrace(id,'interior-n');
 assert.equal(q.frameWidth,1000);assert.equal(q.frameHeight,460);
 assert.equal(q.samples.length,4);assert.equal(q.relativeDisplacementPixels,62);
 assert.equal(q.direction,'south');assert.equal(q.checks.length,3);
 assert.ok(q.checks.every(x=>x.shifts.length===4&&x.shifts.every(s=>s[0]===0&&s[1]===0)));
 assert.ok(q.samples.every((s,i)=>!i||s.foot[1]>q.samples[i-1].foot[1]));
 assert.equal(q.furniture.length,8);
 assert.equal(q.tileCount,null);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleNorthExitTrace(id,'interior-se'),null);
 assert.equal(M.anvilleNorthExitTrace('unova:route-8','interior-n'),null);
 const h=M.render(id,{selected:'interior-n'},null,route);
 assert.match(h,/data-anville-north-exit/);
 assert.equal((h.match(/data-anville-north-exit-sample/g)||[]).length,4);
 assert.match(h,/not independently counted tile stops/);
 const off=M.render(id,{selected:'interior-n',landmarks:false},null,route);
 assert.doesNotMatch(off,/data-anville-north-exit-sample/);
 assert.equal((off.match(/data-anville-north-feature/g)||[]).length,8);
});

test('Station paving registration checks independent seam intersections without claiming game tiles',()=>{
 const q=M.anvilleStationSlabs(id,route);
 assert.equal(q.frames.length,2);assert.equal(q.cols,2);assert.equal(q.rows,2);
 assert.ok(q.frames.every(f=>f.checkErrors.length===5&&f.maxError<.05));
 assert.ok(q.maxHeldOutError>.04&&q.maxHeldOutError<.05);
 assert.ok(q.relativeDelta[0]<-1&&q.relativeDelta[1]<-.6);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);assert.equal(q.gridOrigin,null);
 assert.equal(M.anvilleStationSlabs(id,{id:'unova:route-8'}),null);
 const h=M.render(id,{selected:'station'},null,route);
 assert.match(h,/data-anville-station-slabs/);
 assert.equal((h.match(/data-anville-station-sample/g)||[]).length,2);
 assert.match(h,/not a straight-line route/);
 assert.doesNotMatch(M.render(id,{selected:'station',landmarks:false},null,route),/data-anville-station-sample/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-station-slabs/);
});

test('Counted stopped steps fit each local axis and close the return loop',()=>{
 const directions=[null,'E','E','W','W','S','S','N','N'];let x=10,y=20;
 const stops=directions.map((dir,i)=>{if(dir==='E')x+=30;if(dir==='W')x-=30;if(dir==='S')y+=18;if(dir==='N')y-=18;return {time:i,dir,point:[x,y]}});
 const input={confirmed:true,plane:'interior-se',source:'synthetic test',stops};
 const q=M.anvilleCalibrateStops(id,input);
 assert.equal(q.pitchX,30);assert.equal(q.pitchY,18);assert.deepEqual(q.origin,[10,20]);
 assert.equal(q.accepted,true);assert.equal(q.maxResidual,0);assert.equal(q.stepResidual,0);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 const bad=stops.map(s=>({...s,point:s.point.slice()}));bad[3].point[1]+=10;
 assert.equal(M.anvilleCalibrateStops(id,{...input,stops:bad}).accepted,false);
 assert.throws(()=>M.anvilleCalibrateStops(id,{...input,confirmed:false}));
 assert.throws(()=>M.anvilleCalibrateStops(id,{...input,plane:'unknown'}));
 assert.throws(()=>M.anvilleCalibrateStops(id,{...input,stops:stops.slice(0,8)}));
 assert.throws(()=>M.anvilleCalibrateStops('unova:route-8',input));
 assert.throws(()=>M.anvilleCalibrateStops(id,{...input,stops:stops.map(s=>({...s,time:0}))}));
});

test('Anville section overview connects only independently recorded transitions',()=>{
 const g=M.anvilleSectionGraph(id,route);
 assert.equal(g.nodes.length,8);assert.equal(g.edges.length,14);
 assert.ok(g.edges.every(e=>g.nodes.some(n=>n.id===e.from)&&g.nodes.some(n=>n.id===e.to)&&!e.tileVerified));
 assert.equal(g.routable,false);assert.equal(g.tileVerified,false);
 const p=M.anvilleSectionSequence(id,route,'gear','se');
 assert.deepEqual(p.sections.map(n=>n.id),['gear','station','bridge','town','south','se']);
 assert.equal(p.transitions.length,5);assert.equal(p.previewOnly,true);
 assert.deepEqual(M.anvilleSectionSequence(id,route,'se','gear').sections.map(n=>n.id),['se','south','town','bridge','station','gear']);
 assert.equal(M.anvilleSectionSequence(id,route,'gear','den').sections.length,0);
 assert.equal(M.anvilleSectionGraph(id,{id:'unova:route-8'}),null);
 const h=M.render(id,{selected:'interior-se'},null,route);
 assert.match(h,/data-anville-section-graph/);
 assert.equal((h.match(/data-anville-section-node=/g)||[]).length,8);
 assert.equal((h.match(/data-anville-section-link=/g)||[]).length,7);
 assert.match(h,/Recorded approach sequence/);
 assert.match(h,/Not live directions/);
});

test('Shared calibration queue includes Anville footage without fabricating new timestamps',()=>{
 const area={...route,name:'Anville Town',region:'Unova'};
 const q=M.calibrationQueue([area],null);
 assert.equal(q.length,17);
 assert.equal(q.filter(x=>x.kind==='Local surface').length,5);
 assert.equal(q.filter(x=>x.kind==='Passage').length,12);
 assert.ok(q.every(x=>x.areaId===id&&x.clip==='Owner gameplay · Dec 5'&&!x.verified&&x.start<=x.end));
 assert.equal(q[0].priority,1);
 assert.ok(q.filter(x=>x.priority===1).some(x=>x.label.includes('Lower station')));
 assert.ok(q.filter(x=>x.priority===1).some(x=>x.label.includes('Depot Agent')));
 assert.equal(M.calibrationQueue([{id:'unova:unknown'}],null).length,0);
});
test('Interior selection does not falsely select or describe an exterior zone',()=>{
 const h=M.render(id,{selected:'interior-se'},null,route);
 assert.match(h,/data-anville-section-status/);
 assert.doesNotMatch(h,/<h3>Rail yard<\/h3>/);
 assert.match(h,/data-builtin-room="interior-se" aria-pressed="true"/);
 assert.doesNotMatch(h,/data-builtin-room="rail-yard" aria-pressed="true"/);
 assert.match(M.render(id,{selected:'station'},null,route),/data-anville-station-slabs/);
});

test('Northern house second recording supports a closed conditional movement loop',()=>{
 const q=M.anvilleNorthLoop(id,'interior-n');
 assert.equal(q.samples.length,12);assert.equal(q.path.length,13);
 assert.deepEqual(q.samples.map(x=>x.dir),['W','W','W','N','N','N','E','E','E','S','S','S']);
 assert.equal(q.closed,true);assert.equal(q.path[12].col,0);assert.equal(q.path[12].row,0);
 assert.equal(q.horizontal.min,90);assert.equal(q.horizontal.max,93.2);
 assert.equal(q.vertical.min,71);assert.equal(q.vertical.max,76.2);
 assert.ok(q.shadowRatio>.95&&q.shadowRatio<.97);
 assert.equal(q.closure.held,43);assert.equal(q.closure.total,43);
 assert.ok(q.samples.every(s=>s.held<=s.total&&s.start<s.end));
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleNorthLoop(id,'interior-se'),null);
 assert.equal(M.anvilleNorthLoop('unova:route-8','interior-n'),null);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/data-anville-north-loop/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-north-loop/);
 q.samples[0].delta[0]=0;
 assert.equal(M.anvilleNorthLoop(id,'interior-n').samples[0].delta[0],-91.3);
});

test('Northern house perspective lattice aligns appearance and separates uncertain samples',()=>{
 const q=M.anvilleNorthLattice(id,'interior-n');
 assert.equal(q.samples.length,13);assert.equal(q.fitInliers,12);
 assert.ok(q.maxInlierResidual<2);assert.equal(q.outlier.time,16);
 assert.ok(q.outlier.residual>14);assert.equal(q.features.length,11);
 assert.equal(q.npcs.length,2);assert.equal(q.cells.length,99);
 assert.equal(q.cells.filter(x=>x.status==='candidate-observed').length,11);
 assert.equal(q.cells.filter(x=>x.status==='registration-outlier').length,1);
 assert.ok(q.cells.every(x=>x.terrain==='unknown'&&!x.routable));
 assert.ok(q.features.every(x=>!x.positionVerified&&x.collision==='unknown'&&x.points.every(p=>p.every(Number.isFinite))));
 assert.equal(q.roomDimensions,null);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleNorthLattice(id,'interior-se'),null);
 assert.equal(M.anvilleNorthLattice('unova:route-8','interior-n'),null);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/data-anville-north-lattice/);
 assert.doesNotMatch(M.render(id,{selected:'interior-sw'},null,route),/data-anville-north-lattice/);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/All terrain stays unknown/);
 q.features[0].sourcePoints[0][0]=0;
 assert.equal(M.anvilleNorthLattice(id,'interior-n').features[0].sourcePoints[0][0],470);
});

test('Northern house independent repeat preserves weak samples and distinguishes doorway standing from motion',()=>{
 const q=M.anvilleNorthRepeatReview(id,'interior-n');
 assert.equal(q.samples.length,14);assert.equal(q.corroborated,11);
 assert.deepEqual(q.samples.filter(s=>s.status==='weak registration').map(s=>s.time),[42,44]);
 assert.equal(q.samples.find(s=>s.time===46).status,'intermediate motion');
 assert.ok(q.samples.every(s=>!s.tileVerified));
 assert.ok(Math.abs(q.exit.find(s=>s.time===55).projected[1]-1)<.04);
 assert.ok(Math.abs(q.exit.find(s=>s.time===56).projected[1]-2)<.02);
 assert.equal(q.exit.find(s=>s.time===57.2).stopped,false);
 assert.ok(q.exit.find(s=>s.time===57.2).projected[1]>2&&q.exit.find(s=>s.time===57.2).projected[1]<3);
 assert.equal(q.exit.find(s=>s.time===59).projected,null);
 assert.equal(q.triggerTile,null);assert.equal(q.outsideTile,null);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleNorthRepeatReview(id,'interior-se'),null);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/data-anville-north-repeat/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-north-repeat/);
 assert.equal(M.anvilleNorthLattice(id,'interior-n').features.find(f=>f.id==='door-mat').sourcePoints[2][1],410);
});

test('Northern house tile review combines observed positions without assuming collision or complete room dimensions',()=>{
 const q=M.anvilleNorthTileReview(id,'interior-n');
 assert.equal(q.cells.length,99);assert.equal(q.vertices.length,14);assert.equal(q.edges.length,14);
 assert.equal(q.cells.filter(c=>c.status==='candidate standing position').length,14);
 assert.equal(q.cells.filter(c=>c.status==='registration outlier').length,0);
 assert.ok(q.cells.every(c=>c.terrain==='unknown'&&!c.routable));
 assert.ok(q.edges.every(e=>Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1&&e.observations.length));
 assert.deepEqual(q.dimensionHypothesis.rows,[7,8]);assert.equal(q.dimensionHypothesis.verified,false);
 assert.equal(q.triggerTile,null);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleNorthTileReview(id,'interior-se'),null);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/data-anville-north-tile-review/);
});
test('Northern house candidate doorway path only follows observed directed edges',()=>{
 const start={col:0,row:-3},end={col:0,row:2},q=M.anvilleNorthCandidatePath(id,'interior-n',start,end);
 assert.deepEqual(q.steps,Array.from({length:6},(_,i)=>({col:0,row:i-3})));
 assert.equal(q.evidence.length,5);assert.equal(q.previewOnly,true);
 assert.equal(M.anvilleNorthCandidatePath(id,'interior-n',end,start).steps.length,0);
 assert.equal(M.anvilleNorthCandidatePath(id,'interior-n',{col:-3,row:-2},end).steps.length,10);
 assert.equal(M.anvilleNorthCandidatePath(id,'interior-n',{col:-3,row:-3},end).steps.length,9);
 assert.equal(M.anvilleNorthCandidatePath(id,'interior-n',{col:1,row:1},end).status,'Unobserved endpoint');
 assert.equal(M.anvilleNorthCandidatePath(id,'interior-se',start,end).steps.length,0);
 assert.equal(M.anvilleNorthCandidatePath(id,'interior-n',null,end).steps.length,0);
});

test('Exterior north-house alignment preserves sampled positions and independent cross-checks',()=>{
 const q=M.anvilleExteriorLattice(id,route);
 assert.equal(q.samples.length,22);assert.equal(q.fitCount,20);
 assert.equal(q.positions.length,13);assert.equal(q.edges.length,9);
 assert.ok(q.maxFitResidual<.33);
 assert.deepEqual(q.samples.filter(s=>s.status==='intermediate motion').map(s=>s.time),[150,170]);
 assert.deepEqual(q.crossChecks.map(s=>s.time),[100,112,132]);
 assert.ok(q.crossChecks.every(s=>s.residual<1.3&&!s.tileVerified));
 assert.ok(q.edges.every(e=>Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1&&!e.routable));
 assert.equal(q.features.length,6);
 assert.ok(q.features.every(f=>f.collision==='unknown'&&!f.positionVerified));
 assert.equal(q.doorway.arrivalTile,null);assert.equal(q.doorway.triggerTile,null);
 assert.equal(q.doorway.registeredToLocalLattice,false);
 assert.equal(q.globalOrigin,null);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleExteriorLattice(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-exterior-lattice/);
 assert.match(M.render(id,{selected:'north-grass'},null,route),/data-anville-exterior-lattice/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-exterior-lattice/);
});

test('Southern exterior grid retains local standing samples without filling intervening steps',()=>{
 const q=M.anvilleSouthernLattice(id,route);
 assert.equal(q.samples.length,8);assert.equal(q.positions.length,7);
 assert.ok(q.maxFitResidual<1.3);assert.equal(q.adjacent.length,3);
 assert.ok(q.adjacent.every(e=>Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1&&!e.routable));
 assert.deepEqual(q.arrival,{time:59,col:0,row:-1,positionVerified:false});
 assert.deepEqual(q.excluded.map(s=>s.time),[72,76]);
 assert.equal(q.globalOrigin,null);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleSouthernLattice(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-southern-lattice/);
});
test('Exterior overlap disagreement blocks a stitched map and doorway endpoint',()=>{
 const q=M.anvilleExteriorStitchReview(id,route);
 assert.equal(q.sharedOverlap,96);assert.equal(q.variants.length,3);
 assert.deepEqual(q.variants.map(s=>s.via),[100,112,132]);
 assert.ok(q.originSpread>3.5&&q.arrivalSpread>3.5);
 assert.deepEqual(q.proposedArrival,[-3,5]);assert.equal(q.accepted,false);
 assert.equal(q.directArrival.accepted,false);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleExteriorLattice(id,route).doorway.arrivalTile,null);
 assert.equal(M.anvilleExteriorStitchReview(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/Exterior overlap review — not merged/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-southern-lattice/);
});

test('Manual exterior anchor comparisons support a visual hypothesis without overriding the merge gate',()=>{
 const q=M.anvilleExteriorAnchorReview(id,route);
 assert.equal(q.pairCount,4);assert.equal(q.anchorCount,5);
 assert.ok(q.comparisons.every(f=>f.anchors.length===5));
 assert.deepEqual(q.translation,[-3,6]);assert.ok(q.maxResidual>.15&&q.maxResidual<.4);
 assert.equal(q.accepted,false);assert.equal(q.reviewOnly,true);assert.equal(q.routable,false);
 assert.equal(M.anvilleExteriorStitchReview(id,route).accepted,false);
 assert.equal(M.anvilleExteriorAnchorReview(id,{id:'unova:route-8'}),null);
});
test('Combined exterior preview preserves local origins and never creates cross-grid edges',()=>{
 const q=M.anvilleExteriorComposite(id,route);
 assert.equal(q.positions.length,20);assert.equal(q.features.length,9);
 assert.equal(q.positions.filter(p=>p.source==='north').length,13);
 assert.equal(q.positions.filter(p=>p.source==='south').length,7);
 assert.ok(q.positions.filter(p=>p.source==='south').every(p=>p.col===p.local[0]-3&&p.row===p.local[1]+6));
 assert.deepEqual(q.doorwayCandidate,[-3,5]);assert.deepEqual(q.connections,[]);
 assert.equal(q.worldCoordinates,null);assert.equal(q.accepted,false);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleExteriorLattice(id,route).doorway.arrivalTile,null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-exterior-composite/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-exterior-composite/);
});

test('Bridge review registers three local deck views without joining the lower rail elevation',()=>{
 const q=M.anvilleBridgeReview(id,route);
 assert.deepEqual(q.frames.map(f=>f.time),[30,56,198]);
 assert.equal(q.checkCount,4);assert.ok(q.maxCheckDiscrepancy<.018);
 assert.ok(q.frames.every(f=>f.deckPosition.every(x=>x>=0&&x<=1)&&!f.positionVerified));
 assert.ok(q.frames[1].deckPosition[0]>.9);
 assert.ok(q.frames[2].deckPosition[1]>.75);
 assert.equal(q.referenceFeatures.length,4);assert.equal(q.npcs.length,3);
 assert.ok(q.referenceFeatures.every(f=>f.collision==='unknown'&&!f.positionVerified));
 assert.equal(q.observations.length,4);assert.equal(q.tileCount,null);
 assert.equal(q.globalOrigin,null);assert.equal(q.transitionTiles,null);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleBridgeReview(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'rail-yard'},null,route),/data-anville-bridge-review/);
 assert.doesNotMatch(M.render(id,{selected:'town'},null,route),/data-anville-bridge-review/);
});

test('Stair review preserves independently recorded ascent and descent without joining railway plane',()=>{
 const q=M.anvilleStairReview(id,route);
 assert.equal(q.ascent.length,4);assert.equal(q.descent.length,5);
 assert.equal(q.monotonicAscent,true);assert.equal(q.monotonicDescent,true);
 assert.ok([...q.ascent,...q.descent].every(s=>s.projectedProgress>0&&s.projectedProgress<1&&!s.stopped&&!s.positionVerified));
 assert.deepEqual(q.observedConnections.map(e=>[e.from,e.to]),[['station-lower','station-stairs'],['station-stairs','bridge-upper'],['bridge-upper','station-stairs'],['station-stairs','station-lower']]);
 assert.equal(q.separateRailPlane,true);assert.equal(q.tileCount,null);
 assert.equal(q.worldHeight,null);assert.equal(q.triggerTiles,null);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleStairReview(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'station'},null,route),/data-anville-stair-review/);
 assert.match(M.render(id,{selected:'rail-yard'},null,route),/data-anville-stair-review/);
 assert.doesNotMatch(M.render(id,{selected:'town'},null,route),/data-anville-stair-review/);
});

test('Southwestern house registers three views and keeps moving NPCs separate from collision',()=>{
 const q=M.anvilleSouthwestReview(id,'interior-sw');
 assert.deepEqual(q.samples.map(f=>f.time),[128,132,138]);
 assert.equal(q.features.length,9);assert.equal(q.heldOutCount,4);
 assert.ok(q.maxMatDiscrepancy<.012);
 assert.ok(q.samples.every(s=>s.npcPositions.length===2&&!s.positionVerified));
 assert.ok(q.features.every(f=>f.collision==='unknown'&&!f.positionVerified));
 assert.equal(q.roomDimensions,null);assert.equal(q.doorway.exteriorTile,null);
 assert.equal(q.doorway.interiorTrigger,null);assert.equal(q.routable,false);
 assert.equal(M.anvilleSouthwestReview(id,'interior-se'),null);
 assert.match(M.render(id,{selected:'interior-sw'},null,route),/data-anville-southwest-review/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-southwest-review/);
});

test('Anville overview provides selectable zones and houses with honest section statuses',()=>{
 const q=M.anvilleSectionStatus(id,route);
 assert.equal(q.length,8);assert.ok(q.every(s=>!s.tileVerified&&!s.routable));
 assert.equal(q.find(s=>s.id==='town').stage,'Aligned candidate grid');
 assert.equal(q.find(s=>s.id==='south-edge').stage,'Approximate overview');
 assert.equal(M.anvilleSectionStatus(id,{id:'unova:route-8'}).length,0);
 const h=M.render(id,{selected:'town'},null,route);
 for(const v of ['interior-n','interior-sw','interior-se'])assert.ok(h.includes('data-builtin-room="'+v+'" data-anville-house-target'));
 assert.match(h,/data-anville-section-status/);
 assert.ok(h.indexOf('data-anville-exterior-composite')<h.indexOf('data-anville-exterior-lattice'));
 assert.match(h,/data-anville-map-evidence/);
 assert.equal(M.anvilleFollowupCapture(id,route).length,5);
 assert.match(h,/data-anville-followup/);
 const n=M.render(id,{selected:'interior-n'},null,route);
 assert.ok(n.indexOf('data-builtin-view="anville-exterior"')<n.indexOf('data-anville-interior="interior-n"'));
 assert.doesNotMatch(n,/data-anville-exterior-composite/);
});

test('Anville contextual section links use observed directional records and keep external travel separate',()=>{
 const town=M.anvilleSectionLinks(id,route,'town');
 assert.deepEqual(town.map(x=>x.view),['rail-yard','interior-n','south-edge']);
 assert.ok(town.every(x=>!x.routable&&!x.tileVerified&&!x.external));
 for(const room of ['interior-sw','interior-se','interior-n']){
  const links=M.anvilleSectionLinks(id,route,room);
  assert.equal(links.length,1);assert.equal(links[0].view,room==='interior-n'?'town':'south-edge');assert.equal(links[0].kind,'door');
 }
 const station=M.anvilleSectionLinks(id,route,'station');
 assert.equal(station[0].view,'rail-yard');assert.equal(station[1].view,null);
 assert.equal(station[1].external,true);
 assert.equal(M.anvilleSectionLinks(id,route,'north-grass').length,0);
 assert.deepEqual(M.anvilleSectionLinks(id,route,'south-edge').map(x=>x.view),['interior-sw','interior-se','town']);
 assert.equal(M.anvilleSectionLinks(id,{id:'unova:route-8'},'town').length,0);
 const h=M.render(id,{selected:'interior-n'},null,route);
 assert.match(h,/data-anville-next-sections/);
 assert.match(h,/data-builtin-room="town">Town paths · door/);
 assert.ok(h.indexOf('data-anville-north-tile-review')<h.indexOf('data-anville-interior-measurements'));
 assert.match(M.render(id,{selected:'station'},null,route),/Nimbasa Gear Station · train \(external area\)/);
 assert.match(M.render(id,{selected:'south-edge'},null,route),/data-builtin-room="town">Town paths · walk/);
});

test('Follow-up exterior calibration retains candidate steps, rejected sample and matching doorway reference',()=>{
 const q=M.anvilleDoorwayCalibration(id,route);
 assert.equal(q.samples.length,19);assert.equal(q.positions.length,10);assert.equal(q.edges.length,16);
 assert.ok(q.pitchX>33&&q.pitchX<34);assert.ok(q.verticalResidual<.36);
 assert.equal(q.samples.find(s=>s.time===2).stoppedCandidate,false);
 assert.ok(q.edges.every(e=>e.start!==2&&e.end!==2&&!e.routable&&Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1));
 assert.equal(q.returns.length,3);assert.ok(q.returns.every(s=>Math.hypot(...s.delta)<.16));
 assert.equal(q.outside.length,2);assert.ok(q.outside.every(s=>s.referenceAgreement<.27&&!s.tileVerified));
 assert.equal(q.interiorTrigger,null);assert.equal(q.globalOrigin,null);assert.equal(q.indoorObservation.localTile,null);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleDoorwayCalibration(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-doorway-calibration/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-doorway-calibration/);
});

test('Movie 7 doorway review uses stationary samples and rejects facade aliasing',()=>{
 const q=M.anvilleHouseDoorReview(id,route);
 assert.equal(q.doors.length,2);
 assert.ok(q.doors[0].maxAgreement<.16);
 assert.ok(q.doors[1].maxAgreement<.27);
 assert.deepEqual(q.doors[0].entryWindow,[1,3]);assert.deepEqual(q.doors[0].exitWindow,[10,12]);
 assert.deepEqual(q.doors[1].entryWindow,[56,58]);assert.deepEqual(q.doors[1].exitWindow,[64,66]);
 assert.ok(q.doors.every(d=>d.interiorTrigger===null&&!d.routable&&!d.tileVerified));
 assert.equal(q.corridor.length,6);assert.ok(q.corridor.every(s=>!s.stopped&&!s.edgeCertified));
 assert.deepEqual(q.rejected.map(s=>s.time),[16,74]);
 assert.equal(q.sharedOrigin,null);assert.deepEqual(q.crossGridEdges,[]);
 assert.equal(M.anvilleDoorwayCalibration(id,route).outside[1].time,15);
 assert.equal(M.anvilleHouseDoorReview(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-house-door-review/);
 assert.match(M.render(id,{selected:'interior-sw'},null,route),/data-anville-house-door-review/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-house-door-review/);
});

test('Movie 8 links the southeast exterior reference across recordings without joining elevations',()=>{
 const q=M.anvilleMovie8Review(id,route);
 assert.equal(q.southeast.samples.length,8);assert.ok(q.southeast.maxAgreement<.05);
 assert.equal(q.southeast.samples.filter(s=>s.clip==='My Movie 7.mov').length,3);
 assert.deepEqual(q.southeast.exitWindow,[12,14]);assert.equal(q.southeast.entryWindow,null);
 assert.equal(q.southeast.interiorTrigger,null);
 assert.equal(q.lower.samples.length,4);assert.ok(q.lower.maxAgreement<.02);
 assert.equal(q.lower.sweep.length,5);assert.ok(q.lower.sweep.every(s=>!s.stopVerified));
 assert.equal(q.bridge.samples.length,8);assert.equal(q.bridge.candidatePositions,5);
 assert.ok(q.bridge.maxResidual<.7);assert.ok(q.bridge.samples.every(s=>!s.stopVerified));
 assert.equal(q.visits.length,11);assert.ok(q.visits.every((v,i)=>i===0||v.plane!==q.visits[i-1].plane));
 assert.equal(q.stairCount,null);assert.equal(q.sharedOrigin,null);assert.equal(q.transitionTiles,null);
 assert.deepEqual(q.edges,[]);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleMovie8Review(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-southeast-followup/);
 assert.match(M.render(id,{selected:'interior-se'},null,route),/data-anville-southeast-followup/);
 assert.match(M.render(id,{selected:'rail-yard'},null,route),/data-anville-movie8-stairs/);
 assert.match(M.render(id,{selected:'station'},null,route),/data-anville-movie8-stairs/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-movie8-stairs/);
});

test('Movie 1 northern room overlay excludes weak and noninteger samples without changing path evidence',()=>{
 const q=M.anvilleNorthFollowupReview(id,'interior-n');
 assert.equal(q.decodedThrough,105);assert.equal(q.samples.length,8);
 assert.equal(q.positions.length,5);
 assert.deepEqual(q.positions.map(s=>[s.col,s.row]),[[4,-4],[2,-4],[2,-5],[1,-4],[0,-4]]);
 assert.deepEqual(q.samples.filter(s=>!s.candidate).map(s=>s.time),[12,21,24]);
 assert.ok(q.samples.filter(s=>s.candidate).every(s=>s.residual<=.2&&s.held/s.total>=.55));
 assert.equal(q.sourceAnchors.length,4);assert.equal(q.matChecks.length,2);
 assert.equal(q.autoMatch.accepted,false);assert.deepEqual(q.edges,[]);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.deepEqual(q.interactions[0].times,[63,69]);assert.equal(q.interactions[0].collision,'unknown');
 assert.equal(M.anvilleNorthFollowupReview(id,'interior-sw'),null);
 const h=M.render(id,{selected:'interior-n'},null,route);
 assert.equal((h.match(/data-anville-followup-candidate/g)||[]).length,5);
 assert.match(h,/Goods are arranged on the shelves in a very orderly fashion/);
 assert.doesNotMatch(M.render(id,{selected:'interior-sw'},null,route),/data-anville-followup-candidate/);
});

test('Late Movie 1 southern rooms retain separate references and reject unreliable automatic fits',()=>{
 const sw=M.anvilleSouthernRoomFollowup(id,'interior-sw'),se=M.anvilleSouthernRoomFollowup(id,'interior-se');
 assert.equal(sw.samples.length,4);assert.equal(se.samples.length,4);
 assert.deepEqual(sw.doorwayReturn,[117,150]);
 assert.deepEqual(sw.samples[0].point,sw.samples[3].point);
 assert.equal(sw.excluded.length,7);assert.equal(se.excluded.length,9);
 assert.equal(se.maxMatDiscrepancy,2.343);
 assert.ok(se.samples.every(s=>s.anchors.length===4&&s.checks.length===2));
 for(const q of [sw,se]){assert.deepEqual(q.edges,[]);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);assert.ok(q.samples.every(s=>!s.positionVerified))}
 assert.equal(M.anvilleSouthernRoomFollowup(id,'interior-n'),null);
 assert.match(M.render(id,{selected:'interior-sw'},null,route),/data-anville-southern-room-followup="interior-sw"/);
 assert.match(M.render(id,{selected:'interior-se'},null,route),/data-anville-southern-room-followup="interior-se"/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-southern-room-followup/);
});

test('Unified candidate maps preserve distinct local references and repeated interval provenance',()=>{
 const maps=M.anvilleCandidateMaps(id,route);
 assert.deepEqual(maps.map(m=>[m.vertices.length,m.edges.length,m.intervalCount]),[[14,14,22],[11,18,21],[21,25,34],[16,16,19]]);
 assert.ok(maps.every(m=>!m.routable&&!m.tileVerified&&m.edges.every(e=>e.from.reference===m.id&&e.to.reference===m.id&&!e.routable)));
 assert.equal(M.anvilleCandidateMaps(id,{id:'unova:route-8'}).length,0);
 const ref='north-house-exterior-followup',p=(col,row)=>({reference:ref,col,row});
 const q=M.anvilleLocalCandidatePath(id,route,p(3,0),p(0,3));
 assert.equal(q.steps.length,7);assert.equal(q.evidence.length,6);assert.equal(q.previewOnly,true);
 assert.deepEqual(q.steps.map(s=>[s.col,s.row]),[[3,0],[2,0],[1,0],[0,0],[0,1],[0,2],[0,3]]);
 assert.equal(M.anvilleLocalCandidatePath(id,route,p(-1,0),p(-3,0)).status,'No recorded candidate path');
 assert.equal(M.anvilleLocalCandidatePath(id,route,p(0,0),{reference:'north-interior',col:0,row:0}).status,'Separate local references');
 assert.equal(M.anvilleLocalCandidatePath(id,route,p(0,0),p(9,9)).status,'Unobserved endpoint');
 assert.equal(M.anvilleLocalCandidatePath(id,route,null,p(0,0)).steps.length,0);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-local-path-preview/);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-local-movement/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-local-path-preview/);
});

test('Movie 8 tail keeps player and other characters separate and retains observed interactions',()=>{
 const q=M.anvilleMovie8NorthRoom(id,'interior-n');
 assert.equal(q.finalSegmentFrames,46);assert.equal(q.sampleRate,2);
 assert.deepEqual(q.entryWindow,[135,137]);
 assert.equal(q.entryObservation.indoorTrigger,null);assert.equal(q.entryObservation.exteriorTile,null);
 assert.equal(q.samples.length,4);assert.equal(q.maxMatDiscrepancy,2.906);
 assert.ok(q.samples.every(s=>s.anchors.length===4&&s.checks.length===2&&!s.positionVerified&&s.alignedFoot[0]!==s.otherCharacter[0]));
 assert.deepEqual(q.interactions.map(x=>x.id),['rear-bookshelf','rear-cabinet']);
 assert.ok(q.interactions.every(x=>!x.positionVerified&&!x.itemGranted));
 assert.deepEqual(q.edges,[]);assert.equal(q.globalOrigin,null);assert.equal(q.routable,false);
 assert.equal(M.anvilleMovie8NorthRoom(id,'interior-sw'),null);
 const h=M.render(id,{selected:'interior-n'},null,route);
 assert.match(h,/data-anville-movie8-north-room/);assert.match(h,/photo collections/);assert.match(h,/cabinet full of Pokémon goods/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-movie8-north-room/);
});

test('Cross-recording origin hypothesis distinguishes fitted bias from independent support and never joins routes',()=>{
 const q=M.anvilleExteriorReferenceJoin(id,route);
 assert.deepEqual(q.translation,{col:0,row:1});
 assert.equal(q.comparisons.length,7);assert.equal(q.supportedCount,3);
 assert.equal(q.independentSupportedLocations,2);
 assert.deepEqual(q.comparisons.filter(s=>s.usedForBias).map(s=>s.time),[60,80]);
 assert.deepEqual(q.comparisons.filter(s=>s.supportsHypothesis&&!s.usedForBias).map(s=>s.time),[84]);
 assert.ok(q.maxSupportedResidual<.22);
 assert.equal(q.overlay.length,11);assert.equal(q.overlay.filter(s=>s.overlap).length,4);
 assert.ok(q.overlay.every(s=>!s.tileVerified));
 assert.equal(q.otherReferenceChecks.length,2);
 assert.equal(q.sharedOrigin,null);assert.deepEqual(q.crossGridEdges,[]);
 assert.equal(q.routable,false);assert.equal(q.tileVerified,false);
 assert.equal(M.anvilleExteriorReferenceJoin(id,{id:'unova:route-8'}),null);
 const h=M.render(id,{selected:'town'},null,route);
 assert.match(h,/data-anville-reference-join/);
 assert.equal((h.match(/data-anville-join-overlay/g)||[]).length,11);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-reference-join/);
});

test('Closer northern exterior comparisons support a provisional three-reference overlay without merging movement',()=>{
 const q=M.anvilleExteriorNorthernJoin(id,route);
 assert.deepEqual(q.translation,{col:3,row:-5});
 assert.equal(q.comparisons.length,12);assert.equal(q.supportedCount,7);
 assert.deepEqual(q.supportedLocations,[100,112,132,140]);
 assert.ok(q.maxSupportedResidual<2.5);
 assert.equal(q.overlay.length,21);assert.ok(q.overlay.every(p=>!p.tileVerified));
 assert.deepEqual(q.priorOffset,[-3,6]);assert.deepEqual(q.impliedOffset,[-3,6]);
 assert.equal(q.consistentWithEarlierOffset,true);
 assert.equal(q.sharedOrigin,null);assert.deepEqual(q.crossGridEdges,[]);
 assert.equal(q.routable,false);assert.equal(q.tileVerified,false);
 assert.equal(M.anvilleExteriorNorthernJoin(id,{id:'unova:route-8'}),null);
 const h=M.render(id,{selected:'town'},null,route);
 assert.equal((h.match(/data-anville-join-overlay/g)||[]).length,11);
 assert.equal((h.match(/data-anville-northern-join-overlay/g)||[]).length,21);
 assert.equal(M.anvilleLocalCandidatePath(id,route,{reference:'exterior-140s',col:0,row:0},{reference:'north-house-exterior-followup',col:3,row:-5}).status,'Separate local references');
});

test('Provisional exterior coverage audit deduplicates overlaps without adding movement edges',()=>{
 const q=M.anvilleExteriorGapReview(id,route);
 assert.equal(q.sourcePositionCount,48);assert.equal(q.positions.length,43);
 assert.equal(q.overlaps.length,5);assert.equal(q.sourceEdgeCount,59);assert.equal(q.edges.length,56);
 assert.deepEqual(q.components.map(c=>c.positions.length),[43]);
 assert.deepEqual(q.bridgeCandidates.map(g=>g.distance),[]);
 assert.ok(q.bridgeCandidates.every(g=>!g.movementVerified));
 assert.equal(q.missingReverse.length,30);
 assert.ok(q.missingReverse.every(e=>!e.movementVerified));
 assert.deepEqual(q.crossGridEdges,[]);assert.equal(q.sharedOrigin,null);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleExteriorGapReview(id,{id:'unova:route-8'}),null);
 const h=M.render(id,{selected:'town'},null,route);
 assert.equal((h.match(/data-anville-review-gap/g)||[]).length,0);
 assert.match(h,/data-anville-gap-audit/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-gap-audit/);
});

test('Dense northern approach extends the local directed graph with independently compared sample positions',()=>{
 const q=M.anvilleNorthernApproachReview(id,route);
 assert.equal(q.samples.length,11);assert.equal(q.positions.length,7);assert.equal(q.edges.length,5);
 assert.deepEqual(q.nearReferenceHeld,[35,48]);
 assert.ok(q.samples.every(s=>Math.hypot(s.direct.projected[0]-s.col,s.direct.projected[1]-s.row)<.06));
 assert.ok(q.samples.filter(s=>s.near).every(s=>s.near.held/s.near.total>=.55&&Math.hypot(s.near.projected[0]-s.col,s.near.projected[1]-s.row)<.06));
 assert.ok(q.edges.every(e=>Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1&&!e.routable));
 assert.equal(q.routable,false);assert.equal(q.tileVerified,false);
 const p=(col,row)=>({reference:'exterior-140s',col,row}),path=M.anvilleLocalCandidatePath(id,route,p(2,4),p(0,-1));
 assert.deepEqual(path.steps.map(s=>[s.col,s.row]),[[2,4],[1,4],[0,4],[0,3],[0,2],[0,1],[0,0],[0,-1]]);
 assert.equal(path.evidence.length,7);assert.equal(path.previewOnly,true);
 assert.equal(M.anvilleLocalCandidatePath(id,route,p(0,-1),p(2,4)).status,'No recorded candidate path');
 assert.equal(M.anvilleNorthernApproachReview(id,{id:'unova:route-8'}),null);
});

test('Dense northern perimeter resolves missing corridor turns with independently checked eastern positions',()=>{
 const q=M.anvilleNorthernPerimeterReview(id,route);
 assert.equal(q.samples.length,24);assert.equal(q.edges.length,20);
 assert.deepEqual(q.nearReferences.map(r=>r.time),[157,163]);
 assert.ok(q.samples.every(s=>Math.hypot(s.direct.projected[0]-s.col,s.direct.projected[1]-s.row)<.03));
 assert.ok(q.samples.filter(s=>s.near).every(s=>s.near.held/s.near.total>=.55&&Math.hypot(s.near.projected[0]-s.col,s.near.projected[1]-s.row)<.03));
 assert.ok(q.samples.every(s=>s.direct.held/s.direct.total>=.55||s.near&&s.near.held/s.near.total>=.55));
 assert.ok(q.edges.every(e=>!e.routable&&Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1));
 assert.ok(q.edges.every(e=>!q.excluded.includes(e.start)&&!q.excluded.includes(e.end)));
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 const p=(col,row)=>({reference:'exterior-140s',col,row}),path=M.anvilleLocalCandidatePath(id,route,p(-1,-2),p(0,0));
 assert.equal(path.steps.length,14);assert.equal(path.evidence.length,13);assert.equal(path.previewOnly,true);
 assert.deepEqual(path.steps.map(s=>[s.col,s.row]),[[-1,-2],[0,-2],[1,-2],[2,-2],[3,-2],[4,-2],[5,-2],[5,-1],[5,0],[4,0],[3,0],[2,0],[1,0],[0,0]]);
 assert.equal(M.anvilleLocalCandidatePath(id,route,p(0,0),p(-1,-2)).status,'No recorded candidate path');
 assert.equal(M.anvilleNorthernPerimeterReview(id,{id:'unova:route-8'}),null);
});

test('Dense southern review retains local movements while excluding drifting western sweep',()=>{
 const q=M.anvilleSouthernDenseReview(id,route);
 assert.equal(q.samples.length,20);assert.equal(q.positions.length,11);assert.equal(q.edges.length,10);
 assert.deepEqual(q.nearReference,{time:86,held:23,total:39});
 assert.ok(q.samples.every(s=>Math.hypot(s.direct.projected[0]-s.col,s.direct.projected[1]-s.row)<.08));
 assert.ok(q.samples.every(s=>s.direct.held/s.direct.total>=.55||s.near&&s.near.held/s.near.total>=.55));
 assert.ok(q.samples.filter(s=>s.near).every(s=>Math.hypot(s.near.projected[0]-s.col,s.near.projected[1]-s.row)<.08));
 assert.ok(q.edges.every(e=>!e.routable&&Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1&&!q.excluded.includes(e.start)&&!q.excluded.includes(e.end)));
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 const p=(col,row)=>({reference:'exterior-60s',col,row}),path=M.anvilleLocalCandidatePath(id,route,p(0,0),p(0,3));
 assert.deepEqual(path.steps.map(s=>[s.col,s.row]),[[0,0],[1,0],[1,1],[1,2],[1,3],[0,3]]);
 assert.equal(path.evidence.length,5);assert.equal(path.previewOnly,true);
 assert.equal(M.anvilleLocalCandidatePath(id,route,p(0,3),p(0,0)).status,'No recorded candidate path');
 assert.equal(M.anvilleSouthernDenseReview(id,{id:'unova:route-8'}),null);
 const audit=M.anvilleExteriorGapReview(id,route,false);
 assert.deepEqual(audit.bridgeCandidates[0].from,{col:3,row:0});assert.deepEqual(audit.bridgeCandidates[0].to,{col:3,row:-1});
 assert.equal(audit.bridgeCandidates[0].movementVerified,false);
});

test('Final exterior gap records repeat endpoint evidence without inventing a crossing',()=>{
 const q=M.anvilleFinalExteriorGapReview(id,route);
 assert.deepEqual(q.gap,{from:{col:3,row:0},to:{col:3,row:-1}});
 assert.equal(q.comparison.samples.length,6);
 assert.equal(q.comparison.samples.filter(s=>s.accepted).length,5);
 assert.deepEqual(q.comparison.samples.filter(s=>!s.accepted).map(s=>s.time),[133]);
 assert.ok(q.comparison.maxSpread<.27);
 assert.equal(q.reviewedApproaches.length,2);
 assert.equal(q.observedCrossing,false);assert.equal(q.reverseObserved,false);
 assert.deepEqual(q.edges,[]);assert.equal(q.sharedOrigin,null);
 assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.ok(!M.anvilleFollowupCapture(id,route).some(x=>x.id==='final-east-gap'));
 assert.match(q.capture.instruction,/east three single steps/);
 assert.match(q.capture.instruction,/one north step/);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-final-gap-check/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-final-gap-check/);
 assert.equal(M.anvilleFinalExteriorGapReview(id,{id:'unova:route-8'}),null);
 assert.equal(M.anvilleExteriorGapReview(id,route).bridgeCandidates.length,0);
});

test('Player destination previews use the selected section and preserve historical access uncertainty',()=>{
 const q=M.anvilleDestinationPreviews(id,route,'interior-n');
 assert.equal(q.length,5);
 assert.deepEqual(q.map(d=>d.id),['rare-candy','weekend-trades','train-operations','turntable','return-train']);
 assert.deepEqual(q[0].steps.map(s=>s.id),['north','town','south','se']);
 assert.equal(q[0].nextView,'town');assert.equal(q[0].destinationView,'interior-se');assert.equal(q[0].transitionCount,3);
 assert.equal(q[2].transitionCount,0);assert.equal(q[2].nextView,null);
 assert.deepEqual(q[4].steps.map(s=>s.id),['north','town','bridge','station']);
 assert.ok(q.every(d=>d.previewOnly&&!d.tileVerified&&!d.routable&&d.originView==='interior-n'));
 assert.deepEqual(M.anvilleDestinationPreviews(id,route,'station')[0].steps.map(s=>s.id),['station','bridge','town','south','se']);
 for(const v of ['north-grass','unknown']){
  const u=M.anvilleDestinationPreviews(id,route,v);
  assert.ok(u.every(d=>d.originView===null&&d.steps.length===0&&d.nextView===null&&d.transitionCount===null));
 }
 assert.deepEqual(M.anvilleDestinationPreviews(id,{id:'unova:route-8'},'town'),[]);
 const h=M.render(id,{selected:'interior-n'},null,route);
 assert.match(h,/data-anville-destinations/);
 assert.equal((h.match(/data-anville-destination="/g)||[]).length,5);
 assert.match(h,/data-builtin-room="town">Inspect next section/);
 assert.match(h,/data-builtin-room="interior-se">Inspect destination map/);
 assert.match(h,/From the selected map section, not your detected position/);
 const u=M.render(id,{selected:'north-grass'},null,route);
 assert.doesNotMatch(u,/Inspect next section/);
 assert.match(u,/Selected view has no recorded connection/);
 assert.match(u,/summary>Local exterior measurements<\/summary>/);
 assert.match(h,/summary>Doorway, movement and interaction evidence<\/summary>/);
});

test('Selected destination follows map inspection, not live position or completion',()=>{
 let state=M.anvilleDestinationAction(id,route,{selected:'station'},'choose','rare-candy');
 assert.deepEqual(state,{selected:'station',destination:'rare-candy'});
 const initial=M.render(id,state,null,route);
 assert.match(initial,/data-anville-active-destination="rare-candy"/);
 assert.match(initial,/4 remaining section changes in this preview/);
 assert.match(initial,/data-anville-destination-action="next"/);
 const sequence=[state.selected];
 for(let i=0;i<4;i++){state=M.anvilleDestinationAction(id,route,state,'next');sequence.push(state.selected)}
 assert.deepEqual(sequence,['station','rail-yard','town','south-edge','interior-se']);
 assert.equal(state.destination,'rare-candy');
 assert.equal(M.anvilleDestinationAction(id,route,state,'next'),null);
 const arrived=M.render(id,state,null,route);
 assert.match(arrived,/In-game arrival, interaction and collection are not confirmed/);
 assert.doesNotMatch(arrived,/data-anville-destination-action="next"/);
 assert.deepEqual(M.anvilleDestinationAction(id,route,state,'clear'),{selected:'interior-se',destination:null});
 assert.doesNotMatch(M.render(id,{...state,destination:null},null,route),/data-anville-active-destination/);
 const unlinked={selected:'north-grass',destination:'rare-candy'};
 assert.match(M.render(id,unlinked,null,route),/No recorded approach from this selected map/);
 assert.equal(M.anvilleDestinationAction(id,route,unlinked,'next'),null);
 assert.deepEqual(M.anvilleDestinationAction(id,route,unlinked,'inspect'),{selected:'interior-se',destination:'rare-candy'});
 assert.equal(M.anvilleDestinationAction(id,route,state,'choose','unknown'),null);
 assert.equal(M.anvilleDestinationAction(id,route,state,'invented'),null);
 assert.equal(M.anvilleDestinationAction(id,route,{selected:'town',destination:'unknown'},'next'),null);
 assert.doesNotMatch(M.render(id,{selected:'town',destination:'<script>'},null,route),/<script>/);
 assert.equal(M.anvilleDestinationAction('unova:route-8',route,state,'clear'),null);
 assert.equal(M.anvilleDestinationAction(id,{id:'unova:route-8'},state,'clear'),null);
});
test('Route library destination click wiring persists only the selected area and rejects invalid actions',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');
 assert.match(source,/destination:m\.destination/);
 const start=source.indexOf("document.addEventListener('click',e=>{\n const b=e.target.closest('[data-builtin-room]"),end=source.indexOf("\nfunction focusTravel(",start);
 assert.ok(start>=0&&end>start);
 const listeners=[],u={id,focusMode:'map',builtInMapByAreaV5:{[id]:{selected:'station'},'unova:route-8':{selected:'other'}}};
 let saves=0,renders=0;const focusCalls=[],heading={focus:options=>focusCalls.push({options,tabIndex:heading.tabIndex})},selectors=[];
 new Function('document','prefs','V5BuiltInAreaMaps','V5Atlas','rs','builtInMapPrefs','sub','save','rerender',source.slice(start,end))({addEventListener:(name,fn)=>listeners.push(fn),querySelector:selector=>{selectors.push(selector);return heading}},()=>u,M,null,[route,{id:'unova:route-8'}],(s,area)=>s.builtInMapByAreaV5[area],'Route library',()=>saves++,()=>renders++);
 const click=(action,choice)=>listeners[0]({target:{closest:()=>({dataset:{anvilleDestinationAction:action,anvilleDestinationId:choice},hasAttribute:x=>x==='data-anville-destination-action'})}});
 click('choose','rare-candy');click('next');click('next');click('next');click('next');
 click('next');click('choose','invalid');
 assert.deepEqual(u.builtInMapByAreaV5[id],{selected:'interior-se',destination:'rare-candy'});
 assert.equal(saves,5);assert.equal(renders,5);
 u.focusMode='overview';click('clear');u.focusMode='map';
 u.id='unova:route-8';click('choose','rare-candy');u.id=id;
 assert.equal(saves,5);assert.equal(renders,5);
 assert.deepEqual(u.builtInMapByAreaV5['unova:route-8'],{selected:'other'});
 click('clear');assert.deepEqual(u.builtInMapByAreaV5[id],{selected:'interior-se',destination:null});
 assert.equal(saves,6);assert.equal(renders,6);
 assert.deepEqual(selectors,[...Array(5).fill('[data-anville-active-destination] h4'),'[data-anville-destinations] h4']);
 assert.equal(focusCalls.length,6);assert.ok(focusCalls.every(x=>x.tabIndex===-1&&x.options.preventScroll===true));
});

test('Reviewed crossing records distinguish success, blocked attempts and uncertainty without certifying alignment',()=>{
 const step=(direction,i,outcome,col,row)=>({direction,start:i*2,end:i*2+1,outcome,beforeStop:true,afterStop:true,observed:col===null?null:{col,row}});
 const east=[step('E',0,'moved',1,0),step('E',1,'moved',2,0),step('E',2,'moved',3,0)];
 const base={id:'synthetic-crossing',source:'Synthetic test only',target:'final-east-gap',reviewed:true,origin:'north-house-exterior-followup',plane:'town-ground',anchorMatched:true};
 const check=(attempts,overrides={})=>M.anvilleReviewCrossing(id,route,{...base,attempts,...overrides});
 const forward=check([...east,step('N',3,'moved',3,-1)]);
 assert.equal(forward.observedCrossing,true);assert.equal(forward.reverseObserved,false);
 assert.equal(forward.edges.length,4);assert.equal(forward.sharedOrigin,null);
 assert.deepEqual(forward.crossGridEdges,[]);assert.equal(forward.routable,false);assert.equal(forward.tileVerified,false);
 const both=check([...east,step('N',3,'moved',3,-1),step('S',4,'moved',3,0)]);
 assert.equal(both.edges.length,5);assert.equal(both.reverseObserved,true);
 const blocked=check([...east,step('N',3,'blocked',3,0)]);
 assert.equal(blocked.observedCrossing,false);assert.equal(blocked.edges.length,3);
 assert.equal(blocked.blocked.length,1);assert.equal(blocked.blocked[0].permanent,false);
 assert.deepEqual(blocked.blocked[0].target,{col:3,row:-1});
 const uncertain=check([...east,step('N',3,'uncertain',null,null)]);
 assert.equal(uncertain.status,'Crossing unresolved');assert.equal(uncertain.edges.length,3);assert.equal(uncertain.blocked.length,0);
 const reverseBlocked=check([...east,step('N',3,'moved',3,-1),step('S',4,'blocked',3,-1)]);
 assert.equal(reverseBlocked.observedCrossing,true);assert.equal(reverseBlocked.reverseObserved,false);
 assert.equal(reverseBlocked.edges.length,4);assert.equal(reverseBlocked.blocked.length,1);
 assert.throws(()=>check([...east,step('N',3,'blocked',3,0),step('S',4,'moved',3,1)]));
 assert.throws(()=>check([...east,step('N',3,'moved',4,0)]));
 assert.throws(()=>check([...east,step('N',3,'moved',3,-1)],{anchorMatched:false}));
 assert.throws(()=>check([...east,step('N',3,'moved',3,-1)],{reviewed:false}));
 assert.throws(()=>check([...east,step('N',3,'moved',3,-1)],{plane:'bridge-upper'}));
 assert.throws(()=>check([...east,{...step('N',3,'moved',3,-1),start:3}]));
 assert.throws(()=>check([...east,{...step('N',3,'moved',3,-1),afterStop:false}]));
 assert.throws(()=>check([east[0],step('E',1,'blocked',1,0),east[2],step('N',3,'moved',3,-1)]));
 assert.equal(M.anvilleExteriorGapReview(id,route).bridgeCandidates.length,0);
});


test('Final owner recording retains local north/south evidence without certifying older origin',()=>{
 const q=M.anvilleFinalExteriorGapReview(id,route),a=q.followup;
 assert.equal(a.localNorthSouthObserved,true);
 assert.equal(a.candidateTileCount,1);
 assert.equal(a.olderAnchorMatched,true);
 assert.equal(a.globalJoinVerified,false);
 assert.equal(a.routable,false);
 assert.ok(a.northDisplacement.every(([x,y])=>Math.abs(x)<.3&&y < -26&&y > -28));
 assert.ok(a.crossingFitHeld.every(([n,d])=>n/d<.55));
 assert.equal(q.observedCrossing,false);
 assert.deepEqual(q.edges,[]);
 assert.equal(M.anvilleExteriorGapReview(id,route).bridgeCandidates.length,0);
 const html=M.render(id,{selected:'town'},null,route);
 assert.match(html,/data-anville-final-local-crossing/);
 assert.match(html,/older northern survey now matches at one shared stationary anchor/);
 assert.doesNotMatch(html,/Stand immediately outside the northern house doorway as at the start of Movie 6/);
});

test('Completed capture is not requested again and independent local return stays separate from shared graph',()=>{
 const q=M.anvilleFinalExteriorGapReview(id,route);
 assert.deepEqual(q.followup.patchRepeat.exactPeakCounts,[18,18]);
 assert.deepEqual(q.followup.patchRepeat.returns,[36.25,40]);
 assert.ok(q.followup.patchRepeat.minCorrelation.every(x=>x>=.86));
 const h=M.render(id,{selected:'town'},null,route);
 assert.match(h,/data-anville-local-crossing-diagram/);
 assert.match(h,/those older clips did not contain a continuous crossing/);
 assert.doesNotMatch(h,/Stand immediately outside the northern house doorway as at the start of Movie 6/);
 assert.equal(M.anvilleExteriorGapReview(id,route).components.length,1);
 assert.deepEqual(q.edges,[]);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-local-crossing-diagram/);
});

test('Anville overview zoom and pan stay bounded and independent from map selection',()=>{
 const base=M.anvilleViewport();
 assert.deepEqual(base,{zoom:1,x:169.5,y:172});
 assert.deepEqual(M.anvilleViewport({zoom:99,x:NaN,y:Infinity}),base);
 let v=base;for(let i=0;i<6;i++)v=M.anvilleViewport(v,'in');
 assert.equal(v.zoom,3);
 for(let i=0;i<20;i++){v=M.anvilleViewport(v,'right');v=M.anvilleViewport(v,'up')}
 assert.equal(v.x,339-339/6);assert.equal(v.y,344/6);
 const h=M.render(id,{selected:'town',destination:'rare-candy',viewport:v},null,route);
 assert.match(h,/300% · exterior overview only/);
 assert.match(h,/data-anville-active-destination="rare-candy"/);
 assert.match(h,/data-anville-viewport="right" disabled/);
 assert.match(h,/data-anville-viewport="up" disabled/);
 assert.match(h,/data-builtin-room="town" aria-pressed="true"/);
 assert.deepEqual(M.anvilleViewport(v,'reset'),base);
 assert.match(M.render(id,{},null,route),/data-builtin-view="anville-exterior" viewBox="0 0 339 344"/);
 assert.equal(M.anvilleExteriorGapReview(id,route).components.length,1);
});
test('Anville viewport event persists independently and ignores invalid or foreign area commands',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');
 const start=source.indexOf("document.addEventListener('click',e=>{\n const b=e.target.closest('[data-builtin-room]"),end=source.indexOf("\nfunction focusTravel(",start);
 assert.match(source,/viewport:m\.anvilleViewport/);
 const listeners=[],u={id,focusMode:'map',builtInMapByAreaV5:{[id]:{selected:'station',destination:'rare-candy'},'unova:route-8':{selected:'other'}}};
 let saves=0,renders=0;
 new Function('document','prefs','V5BuiltInAreaMaps','V5Atlas','rs','builtInMapPrefs','sub','save','rerender',source.slice(start,end))({addEventListener:(name,fn)=>listeners.push(fn)},()=>u,M,null,[route,{id:'unova:route-8'}],(s,area)=>s.builtInMapByAreaV5[area],'Route library',()=>saves++,()=>renders++);
 const click=action=>listeners[0]({target:{closest:()=>({dataset:{anvilleViewport:action},hasAttribute:x=>x==='data-anville-viewport'})}});
 click('in');click('right');click('bogus');
 assert.equal(saves,2);assert.equal(renders,2);
 assert.equal(u.builtInMapByAreaV5[id].anvilleViewport.zoom,1.5);
 assert.equal(u.builtInMapByAreaV5[id].selected,'station');assert.equal(u.builtInMapByAreaV5[id].destination,'rare-candy');
 u.id='unova:route-8';click('in');u.id=id;
 u.focusMode='overview';click('reset');u.focusMode='map';
 assert.equal(saves,2);assert.equal(renders,2);
 assert.deepEqual(u.builtInMapByAreaV5['unova:route-8'],{selected:'other'});
 click('reset');assert.deepEqual(u.builtInMapByAreaV5[id].anvilleViewport,M.anvilleViewport());
});

test('Reuploaded Movie 6 aligns final recording and joins provisional exterior without certifying world tiles',()=>{
 const q=M.anvilleAlignedCrossing(id,route);
 assert.equal(q.matches.length,8);assert.ok(q.matches.every(m=>m.offset[0]===0&&m.offset[1]===0&&m.accepted>=10));
 assert.equal(q.observedCrossing,true);assert.equal(q.reverseObserved,true);assert.equal(q.edges.length,5);
 assert.equal(q.olderNorthernSurveyMatched,true);assert.equal(q.globalJoinVerified,false);assert.equal(q.routable,false);
 const ref='north-house-exterior-followup',p=(col,row)=>({reference:ref,col,row});
 assert.deepEqual(M.anvilleLocalCandidatePath(id,route,p(3,0),p(3,-1)).steps.map(p=>[p.col,p.row]),[[3,0],[3,-1]]);
 assert.deepEqual(M.anvilleLocalCandidatePath(id,route,p(3,-1),p(3,0)).steps.map(p=>[p.col,p.row]),[[3,-1],[3,0]]);
 const a=M.anvilleExteriorGapReview(id,route);assert.equal(a.components.length,1);assert.equal(a.bridgeCandidates.length,0);assert.equal(a.sharedOrigin,null);assert.deepEqual(a.crossGridEdges,[]);
 assert.equal(M.anvilleExteriorGapReview(id,route,false).components.length,2);
 assert.equal(M.anvilleAlignedCrossing(id,{id:'unova:route-8'}),null);
});

test('Reopened northern survey matches final crossing and previews only explicitly anchored directed movement',()=>{
 const a=M.anvilleNorthernAnchorMatch(id,route);
 assert.equal(a.matched,true);assert.equal(a.matches.length,12);assert.equal(a.distinctAnchors,1);
 assert.ok(a.maxResidual<.12&&a.minHeldRatio>.87);assert.ok(a.matches.every(m=>m.accepted));
 assert.deepEqual(a.translation,{col:3,row:-5});
 const p=M.anvilleAnchoredCandidatePath(id,route,{reference:a.newer.reference,col:0,row:0},{reference:a.old.reference,col:0,row:0});
 assert.equal(p.steps.length,9);assert.equal(p.evidence.length,8);assert.equal(p.anchor.movement,false);assert.equal(p.routable,false);
 assert.deepEqual(p.steps[0],{col:0,row:0});assert.deepEqual(p.steps[8],{col:3,row:-5});
 assert.ok(p.steps.slice(1).every((v,i)=>Math.abs(v.col-p.steps[i].col)+Math.abs(v.row-p.steps[i].row)===1));
 assert.ok(M.anvilleAnchoredCandidatePath(id,route,a.newer,{reference:'exterior-60s',col:0,row:0}).steps.length>0);
 assert.equal(M.anvilleAnchoredCandidatePath(id,route,a.newer,{reference:a.old.reference,col:9,row:9}).steps.length,0);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-anchored-preview/);
 assert.equal(M.anvilleNorthernAnchorMatch(id,{id:'unova:route-8'}),null);
});

test('Southern survey has three distinct matched standing positions and supports explicit multi-anchor preview',()=>{
 const a=M.anvilleSouthernAnchorMatch(id,route);
 assert.equal(a.matched,true);assert.equal(a.distinctAnchors,3);assert.equal(a.matches.length,12);
 assert.ok(a.maxResidual<.05&&a.minHeldRatio>.85);
 assert.deepEqual(a.translation,{col:0,row:1});
 assert.ok(a.anchors.every(a=>a.matched&&a.newer.row===a.old.row+1));
 const p=M.anvilleAnchoredCandidatePath(id,route,{reference:'exterior-60s',col:0,row:-1},{reference:'exterior-140s',col:0,row:0});
 assert.equal(p.steps.length,9);assert.equal(p.evidence.length,8);assert.equal(p.anchors.length,2);assert.ok(p.anchors.every(a=>a.movement===false));
 assert.ok(p.steps.slice(1).every((v,i)=>Math.abs(v.col-p.steps[i].col)+Math.abs(v.row-p.steps[i].row)===1));
 assert.equal(p.routable,false);assert.equal(p.previewOnly,true);
 assert.equal(M.anvilleSouthernAnchorMatch(id,{id:'unova:route-8'}),null);
 assert.equal(M.anvilleAnchoredCandidatePath(id,route,{reference:'exterior-60s',col:9,row:9},{reference:'exterior-140s',col:0,row:0}).steps.length,0);
});

test('Aligned exterior coverage separates terrain appearance, occupancy, and directed movement evidence',()=>{
 const q=M.anvilleExteriorCoverage(id,route);
 assert.equal(q.observedStandingCount,43);assert.equal(q.observedDirectedCount,56);
 assert.equal(q.confirmedBlockedCount,0);assert.equal(q.complete,false);assert.equal(q.routable,false);
 assert.equal(q.cells.length,621);assert.equal(q.features.length,9);
 assert.equal(q.cells.filter(c=>c.standingObserved).length,43);
 assert.ok(q.cells.every(c=>c.collision==='unknown'&&!c.routable));
 assert.ok(q.cells.filter(c=>!c.standingObserved).every(c=>!c.directions.length&&!c.references.length));
 assert.ok(q.cells.some(c=>c.appearance.some(f=>f.kind==='path')&&!c.standingObserved));
 assert.ok(q.cells.some(c=>c.appearance.some(f=>f.kind==='structure')&&c.collision==='unknown'));
 assert.equal(q.cells.flatMap(c=>c.directions).filter(d=>d.status==='observed movement').length,56);
 assert.equal(q.reviewTargets.length,116);
 assert.deepEqual([1,2,3].map(p=>q.reviewTargets.filter(t=>t.priority===p).length),[46,40,30]);
 assert.ok(q.reviewTargets.every((t,i)=>i===0||t.priority>=q.reviewTargets[i-1].priority));
 const doorway=q.cells.find(c=>c.col===0&&c.row===0);
 assert.equal(doorway.standingObserved,true);
 assert.equal(doorway.directions.find(d=>d.direction==='E').status,'observed movement');
 const crossing=q.cells.find(c=>c.col===3&&c.row===0);
 assert.equal(crossing.directions.find(d=>d.direction==='N').status,'observed movement');
 assert.equal(q.cells.find(c=>c.col===3&&c.row===-1).directions.find(d=>d.direction==='S').status,'observed movement');
 assert.equal(M.anvilleExteriorCoverage(id,{id:'unova:route-8'}),null);
 const h=M.render(id,{selected:'town'},null,route);
 assert.match(h,/data-anville-exterior-coverage/);assert.match(h,/collision unknown/);
 assert.equal((h.match(/data-anville-coverage-cell=/g)||[]).length,q.cells.length);
 assert.doesNotMatch(M.render(id,{selected:'station'},null,route),/data-anville-exterior-coverage/);
});

test('Northern house exit joins only observed local endpoints and retains distinct coordinate planes',()=>{
 const q=M.anvilleNorthDoorConnection(id,route);
 assert.equal(q.observed,true);assert.equal(q.routable,false);assert.equal(q.entryMatched,true);assert.equal(q.triggerTile,null);
 assert.deepEqual(q.from,{reference:'north-interior',col:0,row:2});
 assert.deepEqual(q.to,{reference:'north-house-exterior-followup',col:0,row:0});
 assert.deepEqual(q.matStop,[56,57]);assert.deepEqual(q.landing,[58.4,59]);
 const p=M.anvilleNorthDoorPath(id,route,{reference:'north-interior',col:0,row:-3},{reference:'exterior-140s',col:0,row:0});
 assert.equal(p.segments.length,2);assert.equal(p.crossings.length,1);assert.equal(p.movementCount,13);
 assert.deepEqual(p.segments.map(s=>s.plane),['north-interior','town-ground']);
 assert.deepEqual(p.segments.map(s=>s.steps.length),[6,9]);
 assert.equal(p.routable,false);
 assert.equal(M.anvilleNorthDoorPath(id,route,q.to,q.from).segments.length,2);
 assert.equal(M.anvilleNorthDoorPath(id,route,{...q.from,col:99},q.to).segments.length,0);
 assert.equal(M.anvilleNorthDoorConnection(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/data-anville-north-door-connection/);
 assert.match(M.render(id,{selected:'town'},null,route),/13 recorded candidate walking movements/);
 assert.doesNotMatch(M.render(id,{selected:'station'},null,route),/data-anville-north-door-connection/);
});

test('Northern house reverse entry uses independently matched stationary endpoints and does not reverse interior walks',()=>{
 const q=M.anvilleNorthDoorEntry(id,route);
 assert.equal(q.observed,true);assert.equal(q.routable,false);assert.equal(q.triggerTile,null);
 assert.equal(q.matMatches.length,16);assert.ok(q.matMatches.every(m=>m.accepted&&m.residual<.06));
 assert.equal(q.outsideMatches.filter(m=>m.accepted).length,4);
 assert.deepEqual(q.outsideMatches.filter(m=>!m.accepted).map(m=>m.oldTime),[.6,.6]);
 assert.equal(q.distinctMatchedEndpoints,2);
 assert.deepEqual(q.from,{reference:'north-house-exterior-followup',col:0,row:0});
 assert.deepEqual(q.to,{reference:'north-interior',col:0,row:2});
 const p=M.anvilleNorthDoorPath(id,route,q.from,q.to);
 assert.equal(p.movementCount,0);assert.equal(p.crossings.length,1);
 assert.equal(p.crossings[0].id,'north-house-entry');
 assert.deepEqual(p.segments.map(s=>s.plane),['town-ground','north-interior']);
 assert.equal(M.anvilleNorthDoorPath(id,route,q.from,{reference:'north-interior',col:0,row:0}).segments.length,0);
 assert.equal(M.anvilleNorthDoorEntry(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/data-anville-north-door-entry/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-north-door-entry/);
});

test('Repeated northern interior corner walking retains original fit outlier and closes candidate loop',()=>{
 const q=M.anvilleNorthCornerReview(id,'interior-n');
 assert.equal(q.rawFitStillOutlier,true);assert.equal(q.tileVerified,false);
 assert.equal(q.sameCamera.length,8);assert.ok(q.sameCamera.every(m=>m.zeroOffsetCount===20&&m.minCorrelation>=.93));
 assert.equal(q.intervals.length,3);assert.equal(q.intervals.filter(e=>e.from.row===-3&&e.to.col===-2).length,2);
 const path=M.anvilleNorthCandidatePath(id,'interior-n',{col:-3,row:-2},{col:0,row:2});
 assert.equal(path.steps.length,10);assert.deepEqual(path.steps[1],{col:-3,row:-3});
 assert.ok(path.evidence[0][0].confidence.includes('camera shifted'));
 assert.equal(M.anvilleNorthCandidatePath(id,'interior-n',{col:0,row:2},{col:0,row:0}).steps.length,0);
 assert.equal(M.anvilleNorthCornerReview(id,'interior-se'),null);
});

test('Southern facade review places two approximate front landmarks without creating walkable tiles or doorway edges',()=>{
 const q=M.anvilleSouthernFacadeReview(id,route);
 assert.equal(q.time,92);assert.equal(q.facades.length,2);
 assert.equal(q.extrapolated,true);assert.equal(q.collision,'unknown');
 assert.ok(q.groundFits.every(f=>f.held/f.total>.55));
 assert.ok(q.facades.every(f=>f.maxFitDifference<.18&&f.triggerTile===null&&f.landingTile===null&&!f.routable&&!f.standingObserved));
 assert.deepEqual(q.facades.map(f=>f.id),['interior-sw','interior-se']);
 assert.ok(q.facades[0].points.every(p=>p.col<0));
 assert.ok(q.facades[1].points.every(p=>p.col>0));
 const c=M.anvilleExteriorCoverage(id,route);
 assert.equal(c.facades.length,2);assert.equal(c.bounds.maxRow,11);
 assert.equal(c.observedStandingCount,43);assert.equal(c.observedDirectedCount,56);
 assert.equal(M.anvilleSouthernFacadeReview(id,{id:'unova:route-8'}),null);
 const html=M.render(id,{selected:'town'},null,route);
 assert.match(html,/data-anville-southern-facade="interior-sw"/);assert.match(html,/data-anville-southern-facade="interior-se"/);
 assert.match(html,/approximate southern house fronts from 92s, not entrance tiles/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-southern-facade=/);
});

test('Railway passage review preserves separate elevations and records repeats without inferring stair tiles',()=>{
 const q=M.anvilleRailwayPassages(id,route);
 assert.deepEqual(q.planes.map(p=>p.id),['station-lower','station-stairs','bridge-upper','rail-below']);
 assert.equal(q.planes.find(p=>p.id==='rail-below').connected,false);
 assert.equal(q.separateRailPlane,true);assert.equal(q.exactLandingCount,0);
 assert.equal(q.repeatWindows.length,10);
 assert.deepEqual(q.passages.map(p=>[p.id,p.samples.length,p.repeatWindows.length]),[['stairs-up',4,5],['stairs-down',5,5]]);
 assert.ok(q.passages.every(p=>p.observed&&p.monotonic&&p.departureTile===null&&p.arrivalTile===null&&p.stairTileCount===null&&!p.routable));
 assert.ok(q.repeatWindows.every(p=>!p.exactTransition&&p.kind==='alternate section visits'));
 assert.deepEqual(q.passages[0].segments.map(s=>[s.from,s.to]),[['station-lower','station-stairs'],['station-stairs','bridge-upper']]);
 assert.deepEqual(q.passages[1].segments.map(s=>[s.from,s.to]),[['bridge-upper','station-stairs'],['station-stairs','station-lower']]);
 assert.equal(q.complete,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleRailwayPassages(id,{id:'unova:route-8'}),null);
 for(const selected of ['station','rail-yard'])assert.match(M.render(id,{selected},null,route),/data-anville-railway-passages/);
 assert.doesNotMatch(M.render(id,{selected:'town'},null,route),/data-anville-railway-passages/);
});
test('Passage readiness distinguishes candidate door endpoints from uncalibrated section and elevation links',()=>{
 const q=M.anvillePassageReadiness(id,route);
 assert.equal(q.length,14);assert.equal(q.filter(p=>p.level==='matched candidate endpoints').length,2);
 assert.equal(q.filter(p=>p.level==='recorded elevation passage').length,2);
 assert.equal(q.filter(p=>p.level==='recorded section passage').length,6);assert.equal(q.filter(p=>p.level==='matched local doorway references').length,4);
 assert.ok(q.every(p=>p.previewOnly&&!p.routable&&p.missing.length));
 assert.ok(q.filter(p=>!['n-in','n-out'].includes(p.id)).every(p=>p.departure===null&&p.arrival===null));
 assert.deepEqual(q.find(p=>p.id==='n-in').arrival,{reference:'north-interior',col:0,row:2});
 assert.deepEqual(q.find(p=>p.id==='n-out').arrival,{reference:'north-house-exterior-followup',col:0,row:0});
 assert.equal(q.find(p=>p.id==='stairs-up').repeatWindowCount,5);
 assert.equal(M.anvillePassageReadiness(id,{id:'unova:route-8'}).length,0);
 assert.match(M.render(id,{selected:'station'},null,route),/data-anville-passage-status="stairs-up"/);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-passage-status="n-in"/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-passage-status="n-in"/);
});

test('Selectable exterior preview follows directed edges and explicit zero-movement anchor switches',()=>{
 const q=M.anvilleExteriorPreview(id,route,{start:'exterior-60s:0,-1',end:'exterior-140s:0,0'});
 assert.equal(q.points.length,48);assert.equal(q.movementCount,8);assert.equal(q.anchors.length,2);
 assert.equal(q.steps.length,9);assert.equal(q.evidence.length,8);
 assert.deepEqual(q.steps[0],{col:0,row:0});assert.deepEqual(q.steps[8],{col:3,row:-5});
 assert.ok(q.steps.slice(1).every((p,i)=>Math.abs(p.col-q.steps[i].col)+Math.abs(p.row-q.steps[i].row)===1));
 assert.equal(q.previewOnly,true);assert.equal(q.routable,false);
 const south=M.anvilleExteriorPreview(id,route,{start:'exterior-60s:0,-1',end:'exterior-60s:0,0'});
 assert.deepEqual(south.steps,[{col:0,row:0},{col:0,row:1}]);
 const overlap=M.anvilleExteriorPreview(id,route,{start:'north-house-exterior-followup:0,2',end:'exterior-60s:0,1'});
 assert.ok(overlap.anchors.length>0||overlap.steps.length===0);
 assert.equal(M.anvilleExteriorPreview(id,route,{start:'exterior-140s:0,0',end:'bogus'}).end,null);
 const h=M.render(id,{selected:'town',exteriorPreview:{start:q.start.key,end:q.end.key}},null,route);
 assert.match(h,/data-anville-preview-line/);assert.match(h,/8 movements · 2 matched reference switches/);
 assert.match(h,/data-anville-preview-action="pick"/);
 assert.match(M.render(id,{selected:'interior-n'},null,route),/data-anville-preview-controls/);
});
test('Exterior path selection persists safely and rejects unknown endpoints and foreign sections',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');
 const start=source.indexOf("document.addEventListener('click',e=>{\n const b=e.target.closest('[data-builtin-room]"),end=source.indexOf("\nfunction focusTravel(",start);
 assert.match(source,/exteriorPreview:m\.anvilleExteriorPreview/);
 const listeners=[],state={selected:'town',destination:'rare-candy'},u={id,focusMode:'map',builtInMapByAreaV5:{[id]:state}};
 let saves=0,renders=0,focused=0;
 new Function('document','prefs','V5BuiltInAreaMaps','V5Atlas','rs','builtInMapPrefs','sub','save','rerender',source.slice(start,end))({addEventListener:(name,fn)=>listeners.push(fn),querySelector:()=>({focus:()=>focused++})},()=>u,M,null,[route],(s,area)=>s.builtInMapByAreaV5[area],'Route library',()=>saves++,()=>renders++);
 const click=(action,value='')=>listeners[0]({target:{closest:()=>({dataset:{anvillePreviewAction:action,anvillePreviewValue:value},hasAttribute:x=>x==='data-anville-preview-action'})}});
 click('pick','exterior-60s:0,-1');click('pick','exterior-140s:0,0');
 assert.deepEqual(state.anvilleExteriorPreview,{start:'exterior-60s:0,-1',end:'exterior-140s:0,0',mode:'start'});
 click('swap');assert.equal(state.anvilleExteriorPreview.start,'exterior-140s:0,0');
 click('pick','bogus');state.selected='station';click('clear');state.selected='town';
 assert.equal(saves,3);assert.equal(renders,3);assert.equal(focused,3);assert.equal(state.destination,'rare-candy');
 click('clear');assert.deepEqual(state.anvilleExteriorPreview,{start:null,end:null,mode:'start'});
 assert.equal(M.anvilleExteriorPreviewAction('unova:route-8',{id:'unova:route-8'},null,'clear'),null);
});

test('Shared route preview traverses independently observed northern doorway without flattening coordinate planes',()=>{
 const state={start:'north-interior:0,-3',end:'exterior-140s:0,0'},q=M.anvilleExteriorPreview(id,route,state,true);
 assert.equal(q.points.length,62);assert.equal(q.movementCount,13);assert.equal(q.crossings.length,1);
 assert.equal(q.crossings[0].id,'north-house-exit');assert.equal(q.steps.length,0);
 assert.deepEqual(q.segments.map(s=>[s.plane,s.steps.length]),[['north-interior',6],['town-ground',9]]);
 assert.ok(q.segments.every(s=>s.steps.slice(1).every((p,i)=>Math.abs(p.col-s.steps[i].col)+Math.abs(p.row-s.steps[i].row)===1)));
 assert.equal(q.routable,false);assert.equal(q.previewOnly,true);
 const entry=M.anvilleExteriorPreview(id,route,{start:'north-house-exterior-followup:0,0',end:'north-interior:0,2'},true);
 assert.equal(entry.crossings[0].id,'north-house-entry');assert.equal(entry.movementCount,0);
 assert.equal(entry.segments.length,2);
 assert.equal(M.anvilleExteriorPreview(id,route,{start:'north-house-exterior-followup:0,0',end:'north-interior:0,0'},true).segments.length,0);
 const inside=M.render(id,{selected:'interior-n',exteriorPreview:state},null,route),outside=M.render(id,{selected:'town',exteriorPreview:state},null,route);
 assert.match(inside,/data-anville-interior-preview-line/);assert.doesNotMatch(inside,/data-anville-preview-line/);
 assert.match(outside,/data-anville-preview-line/);assert.doesNotMatch(outside,/data-anville-interior-preview-line/);
 assert.match(inside,/13 movements · 1 matched reference switches · 1 doorway transition/);
 assert.match(outside,/Exit northern house/);
 assert.match(inside,/data-anville-preview-value="north-interior:0,2"/);
 assert.match(M.render(id,{selected:'interior-sw',exteriorPreview:state},null,route),/data-anville-preview-controls/);
});
test('Shared endpoint selections persist across exterior and northern house views',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');
 const start=source.indexOf("document.addEventListener('click',e=>{\n const b=e.target.closest('[data-builtin-room]"),end=source.indexOf("\nfunction focusTravel(",start);
 const listeners=[],state={selected:'interior-n'},u={id,focusMode:'map',builtInMapByAreaV5:{[id]:state}};let saves=0;
 new Function('document','prefs','V5BuiltInAreaMaps','V5Atlas','rs','builtInMapPrefs','sub','save','rerender',source.slice(start,end))({addEventListener:(name,fn)=>listeners.push(fn)},()=>u,M,null,[route],(s,area)=>s.builtInMapByAreaV5[area],'Route library',()=>saves++,()=>{});
 const click=(value)=>listeners[0]({target:{closest:()=>({dataset:{anvillePreviewAction:'pick',anvillePreviewValue:value},hasAttribute:x=>x==='data-anville-preview-action'})}});
 click('north-interior:0,-3');state.selected='town';click('exterior-140s:0,0');
 assert.deepEqual(state.anvilleExteriorPreview,{start:'north-interior:0,-3',end:'exterior-140s:0,0',mode:'start'});
 state.selected='station';click('north-interior:0,2');assert.equal(saves,2);
});

test('Grouped instructions preserve cardinal movement counts and separate door transitions',()=>{
 const state={start:'north-interior:0,-3',end:'exterior-140s:0,0'},q=M.anvilleExteriorPreview(id,route,state,true);
 const d=M.anvillePreviewDirections(q);
 assert.deepEqual(d.map(x=>[x.kind,x.direction||x.id,x.count]),[['walk','South',5],['door','north-house-exit',0],['walk','East',3],['walk','North',5]]);
 assert.equal(d.reduce((n,x)=>n+x.count,0),q.movementCount);
 assert.equal(d[1].nextPlane,'town-ground');
 assert.equal(M.anvillePreviewDirections({...q,segments:[{plane:'town-ground',steps:[{col:0,row:0},{col:1,row:1}]}],crossings:[]}).length,0);
 const entry=M.anvilleExteriorPreview(id,route,{start:'north-house-exterior-followup:0,0',end:'north-interior:0,2'},true);
 assert.equal(M.anvillePreviewDirections(entry)[0].id,'north-house-entry');
 assert.equal(M.anvillePreviewDirections(M.anvilleExteriorPreview(id,route,{},true)).length,0);
 assert.match(M.render(id,{selected:'town',exteriorPreview:state},null,route),/Walk south 5 steps/);
 assert.match(M.render(id,{selected:'town',exteriorPreview:state},null,route),/Inspect current instruction map/);
});
test('Manual instruction progress persists across views but resets when route changes',()=>{
 const initial={start:'north-interior:0,-3',end:'exterior-140s:0,0'},q=M.anvilleExteriorPreview(id,route,initial,true);
 const act=(state,value)=>M.anvilleExteriorPreviewAction(id,route,state,'progress',value);
 let state=act(initial,'next');assert.equal(state.progress.index,1);
 assert.equal(M.anvillePreviewProgress(q,state).index,1);
 assert.match(M.render(id,{selected:'interior-n',exteriorPreview:state},null,route),/Instruction 2 of 4: Exit northern house/);
 for(let i=0;i<6;i++)state=act(state,'next');
 assert.equal(state.progress.index,4);assert.equal(M.anvillePreviewProgress(q,state).done,true);
 assert.equal(act(state,'back').progress.index,3);assert.equal(act(state,'reset').progress.index,0);
 assert.equal(act(state,'bogus'),null);assert.equal(act({},'next'),null);
 assert.equal(M.anvillePreviewProgress(q,{progress:{signature:'stale',index:4}}).index,0);
 assert.equal(M.anvilleExteriorPreviewAction(id,route,state,'swap').progress,undefined);
 assert.equal(M.anvilleExteriorPreviewAction(id,route,state,'pick','north-interior:0,2').progress,undefined);
 assert.equal(M.anvilleExteriorPreviewAction(id,route,state,'mode','end').progress.index,4);
});

test('Instruction highlights distinguish manually checked, current and remaining walking segments and doorway endpoints',()=>{
 const initial={start:'north-interior:0,-3',end:'exterior-140s:0,0'},q=M.anvilleExteriorPreview(id,route,initial,true);
 const h=state=>M.anvillePreviewHighlights(q,state),act=(state,value)=>M.anvilleExteriorPreviewAction(id,route,state,'progress',value);
 assert.deepEqual(h(initial).walks.map(w=>w.status),['current','remaining','remaining']);
 assert.equal(h(initial).checkedSteps,0);assert.equal(h(initial).remainingSteps,13);
 let state=act(initial,'next');
 assert.deepEqual(h(state).walks.map(w=>w.status),['checked','remaining','remaining']);
 assert.equal(h(state).checkedSteps,5);assert.equal(h(state).remainingSteps,8);
 assert.equal(h(state).doors[0].status,'current');
 assert.deepEqual(h(state).doors[0].departure,{plane:'north-interior',col:0,row:2});
 assert.deepEqual(h(state).doors[0].arrival,{plane:'town-ground',col:0,row:0});
 for(const selected of ['town','interior-n']){
  const html=M.render(id,{selected,exteriorPreview:state},null,route);
  assert.match(html,/data-anville-current-door/);assert.match(html,/5 of 13 walking steps manually checked/);
 }
 state=act(state,'next');assert.deepEqual(h(state).walks.map(w=>w.status),['checked','current','remaining']);
 assert.equal(h(state).doors[0].status,'checked');
 const outside=M.render(id,{selected:'town',exteriorPreview:state},null,route);
 assert.match(outside,/data-anville-walk-status="current"/);assert.match(outside,/data-anville-walk-status="remaining"/);
 assert.doesNotMatch(outside,/data-anville-current-door/);
 state=act(act(state,'next'),'next');assert.equal(h(state).done,true);
 assert.equal(h(state).checkedSteps,13);assert.equal(h(state).remainingSteps,0);
 assert.ok(h(state).walks.every(w=>w.status==='checked'));assert.equal(h(state).manualOnly,true);
 assert.equal(h(act(state,'back')).remainingSteps,5);
 assert.equal(h(act(state,'reset')).remainingSteps,13);
 assert.equal(h({progress:{signature:'stale',index:4}}).checkedSteps,0);
});

test('Dense western approach recovers only corroborated stopped tile and preserves off-lattice evidence',()=>{
 const q=M.anvilleSouthernWestReview(id,route);
 assert.deepEqual(q.samples.filter(s=>s.accepted).map(s=>s.time),[68,69.5]);
 assert.equal(q.unresolved.length,8);
 assert.deepEqual(q.positions,[{col:-2,row:2,times:[69.5]}]);
 assert.ok(q.samples.filter(s=>!s.accepted).every(s=>s.col===null&&s.row===null&&s.maxResidual>.1));
 assert.ok(q.samples.filter(s=>s.accepted).every(s=>s.fits.length===3&&s.maxResidual<=.1));
 assert.equal(q.routable,false);
 const p=M.anvilleExteriorPreview(id,route,{start:'exterior-60s:-1,2',end:'exterior-60s:-2,2'});
 assert.deepEqual(p.steps,[{col:-1,row:3},{col:-2,row:3}]);
 assert.ok(!M.anvilleCandidateMaps(id,route).find(m=>m.id==='exterior-60s').edges.some(e=>e.from.col===-2&&e.from.row===2&&e.to.col===-1&&e.to.row===2));
 assert.equal(M.anvilleSouthernWestReview(id,{id:'unova:route-8'}),null);
});

test('Western relative loop returns to matched origin without certifying the drifting global fit',()=>{
 const q=M.anvilleWesternLoopReview(id,route);
 assert.equal(q.globalFitResolved,false);assert.equal(q.reverseWalkingObserved,false);assert.equal(q.routable,false);
 assert.equal(q.positions.length,4);assert.equal(q.edges.length,5);assert.equal(q.intervals.length,7);
 assert.ok(Math.hypot(...q.closure.delta)<.03&&q.closure.held/q.closure.total>.9);
 assert.ok(q.intervals.every(e=>e.forward.held/e.forward.total>.7&&e.reverseFit.held/e.reverseFit.total>.65));
 assert.ok(q.repeats.every(e=>e.held/e.total>.95));
 assert.ok(Math.abs(q.grouped.west.delta[0]/2+q.grouped.east.delta[0]/3)<.2);
 assert.equal(M.anvilleSouthernWestReview(id,route).unresolved.length,8);
 const p=M.anvilleExteriorPreview(id,route,{start:'exterior-60s:-2,2',end:'exterior-60s:0,0'});
 assert.deepEqual(p.steps,[{col:-2,row:3},{col:-3,row:3},{col:-3,row:2},{col:-3,row:1},{col:-2,row:1},{col:-1,row:1},{col:0,row:1}]);
 assert.equal(p.routable,false);
 assert.equal(M.anvilleWesternLoopReview(id,{id:'unova:route-8'}),null);
});

test('Anville completion review prioritizes existing footage and avoids repeating completed anchors',()=>{
 const q=M.anvilleCompletionReview(id,route);
 assert.deepEqual(q.summary,{exteriorPositions:43,exteriorEdges:56,missingDirections:116,confirmedBlocked:0,sectionDirections:14,matchedEndpointPairs:2});
 assert.equal(q.complete,false);assert.equal(q.routable,false);
 assert.deepEqual(q.groups.map(g=>g.id),['southern-doors','railway','west-grid','north-return','landmarks','release-qa']);
 assert.deepEqual(q.groups[0].clips,['My Movie 1.mov','My Movie 7.mov','My Movie 8.mov']);
 assert.equal(q.groups[0].observed,4);assert.equal(q.groups[0].matched,0);
 assert.equal(q.groups[1].observed,2);assert.equal(q.groups[1].matched,0);
 assert.equal(q.groups[3].observed,14);
 assert.ok(q.groups[3].needed.includes('No need to repeat'));
 assert.equal(M.anvilleFollowupCapture(id,route).filter(g=>g.kind==='footage-first').length,2);
 assert.equal(M.anvilleCompletionReview(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/Existing clips to reopen: My Movie 1.mov, My Movie 7.mov, My Movie 8.mov/);
});
test('Expanded path graph has no unsupported coordinate jumps or cross-plane instructions',()=>{
 const points=M.anvilleExteriorPreview(id,route,{},true).points;
 let supported=0,unsupported=0,crossings=0;
 for(const a of points)for(const b of points){
  const q=M.anvilleExteriorPreview(id,route,{start:a.key,end:b.key},true);
  if(!q.segments.length){unsupported++;continue}
  supported++;if(q.crossings.length)crossings++;
  if(q.routable||q.segments.length!==q.crossings.length+1||q.segments[0].plane!==a.plane||q.segments[q.segments.length-1].plane!==b.plane||q.segments.reduce((n,s)=>n+s.steps.length-1,0)!==q.movementCount||q.segments.some(s=>s.steps.slice(1).some((p,i)=>Math.abs(p.col-s.steps[i].col)+Math.abs(p.row-s.steps[i].row)!==1))||M.anvillePreviewDirections(q).reduce((n,d)=>n+d.count,0)!==q.movementCount)throw Error('Invalid candidate route '+a.key+' -> '+b.key);
 }
 assert.equal(points.length,62);assert.equal(supported+unsupported,3844);assert.ok(crossings>0);
});

test('Reopened southern house footage independently matches local outside and mat references without global placement',()=>{
 const q=M.anvilleSouthernDoorMatches(id,route);
 assert.deepEqual(q.map(d=>[d.id,d.exteriorMatches.filter(m=>m.accepted).length,d.matMatches.filter(m=>m.accepted).length]),[['sw',5,6],['se',4,4]]);
 assert.ok(q.every(d=>d.localMatched&&!d.globalExteriorMatched&&!d.routable&&d.exactTrigger===null));
 assert.equal(q[0].exteriorMatches.filter(m=>!m.accepted).length,2);
 assert.ok(q.flatMap(d=>d.matMatches).every(m=>m.accepted&&m.residual<.06));
 assert.deepEqual(q[1].entry,{movie:1,outside:184,mat:187,window:[184,187]});
 assert.deepEqual(q[1].exit,{movie:8,mat:11,outside:15,window:[11,15]});
 const p=M.anvillePassageReadiness(id,route).filter(p=>p.level==='matched local doorway references');
 assert.equal(p.length,4);assert.ok(p.every(p=>p.departure===null&&p.arrival===null&&p.localEndpoints&&!p.localEndpoints.globalExteriorMatched));
 assert.equal(M.anvilleExteriorPreview(id,route,{},true).points.length,62);
 assert.equal(M.anvilleSouthernDoorMatches(id,{id:'unova:route-8'}).length,0);
 assert.match(M.render(id,{selected:'interior-sw'},null,route),/data-anville-southern-door-matches/);
 assert.match(M.render(id,{selected:'interior-se'},null,route),/4 accepted exterior comparisons · 4 accepted mat comparisons/);
 assert.doesNotMatch(M.render(id,{selected:'interior-n'},null,route),/data-anville-southern-door-matches/);
});

test('Southwestern outside loop retains local closure and conditional cardinal counts without town join',()=>{
 const q=M.anvilleSouthwestOutsideLoop(id,route);
 assert.equal(q.positions.length,12);assert.equal(q.edges.length,12);assert.equal(q.localLoopClosed,true);
 assert.equal(q.edges.map(e=>e.direction).join(''),'WWWWWSEEEEEN');
 assert.ok(Math.hypot(...q.closure.delta)<.022&&q.closure.held/q.closure.total>.95);
 assert.ok(q.edges.every(e=>Math.abs(e.to.col-e.from.col)+Math.abs(e.to.row-e.from.row)===1&&!e.routable));
 assert.equal(q.globalExteriorMatched,false);assert.equal(q.tileVerified,false);assert.equal(q.routable,false);
 assert.equal(M.anvilleSouthwestOutsideLoop(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-sw-outside-loop/);
 assert.doesNotMatch(M.render(id,{selected:'interior-se'},null,route),/data-anville-sw-outside-loop/);
});
test('Reopened staircase approach comparisons reject moving views and preserve unknown exact landings',()=>{
 const q=M.anvilleStairApproachMatches(id,route);
 assert.deepEqual(q.lower.samples.filter(s=>s.accepted).map(s=>s.time),[59.5,60.5,65,66,115]);
 assert.deepEqual(q.upper.samples.filter(s=>s.accepted).map(s=>s.time),[46.5,47]);
 assert.equal(q.firstLandingMatched,false);assert.equal(q.stairTileCount,null);assert.equal(q.routable,false);
 assert.ok(q.lower.samples.filter(s=>!s.accepted).length>0&&q.upper.samples.filter(s=>!s.accepted).length>0);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true).points.length,62);
 assert.match(M.render(id,{selected:'station'},null,route),/data-anville-stair-approaches/);
 assert.equal(M.anvilleStairApproachMatches(id,{id:'unova:route-8'}),null);
});

test('Southern interior stationary-camera movement keeps independent local origins and excludes detours',()=>{
 const sw=M.anvilleSouthernInteriorMovement(id,route,'interior-sw'),se=M.anvilleSouthernInteriorMovement(id,route,'interior-se');
 assert.deepEqual([sw.positions,sw.directedEdges,se.positions,se.directedEdges],[5,2,5,3]);
 for(const q of [sw,se]){
  assert.equal(q.globalJoinVerified,false);assert.equal(q.collision,'unknown');assert.equal(q.routable,false);
  assert.equal(q.weakJoin.accepted,false);assert.ok(q.weakJoin.held/q.weakJoin.total<.6);
  assert.ok(q.maps.every(m=>m.observations.every(o=>o.stationaryCamera)));
  assert.ok(q.maps.every(m=>m.edges.every(e=>Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1&&!e.routable)));
  assert.equal(q.maps[0].edges.length,1);
  assert.deepEqual(q.maps[0].edges[0].to,{col:0,row:-1});
  assert.match(M.render(id,{selected:q.room},null,route),/data-anville-southern-interior-movement/);
 }
 assert.equal(sw.excluded.length,1);assert.equal(sw.maps[1].edges.length,1);
 assert.equal(se.maps[1].edges.length,2);assert.deepEqual(se.maps[1].edges[1].to,{col:-1,row:-1});
 assert.equal(M.anvilleExteriorPreview(id,route,{},true).points.length,62);
 assert.equal(M.anvilleSouthernInteriorMovement(id,route,'interior-n'),null);
 assert.doesNotMatch(M.render(id,{selected:'town'},null,route),/data-anville-southern-interior-movement/);
});

test('Southern local floor joins compensate horizontal camera shifts without inferring reverse or detour edges',()=>{
 for(const [room,steps,count] of [['interior-sw',[35,33,35],5],['interior-se',[34,34,35],6]]){
  const q=M.anvilleSouthernInteriorJoin(id,route,room);
  assert.equal(q.localJoinCandidate,true);assert.equal(q.globalJoinVerified,false);assert.equal(q.routable,false);
  assert.equal(q.positions.length,7);assert.equal(q.edges.length,count);assert.deepEqual(q.stepWidths,steps);
  assert.deepEqual(q.translation,{col:3,row:-1});
  assert.ok(q.samples.every(s=>s.matShifts.every(x=>Math.abs(x-s.nearFootShift)<=2)));
  const known=new Set(q.positions.map(p=>p.col+','+p.row));
  assert.ok(q.edges.every(e=>known.has(e.from.col+','+e.from.row)&&known.has(e.to.col+','+e.to.row)&&Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1));
  assert.equal(q.edges.filter(e=>e.from.row===-1&&e.to.row===-1).length,3);
  assert.match(M.render(id,{selected:room},null,route),/data-anville-southern-interior-join/);
 }
 assert.equal(M.anvilleSouthernInteriorJoin(id,route,'interior-n'),null);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true).points.length,62);
});

test('Continuous southern corridor has two matched endpoints and nine conditional eastward steps, not nine independently stopped tiles',()=>{
 const q=M.anvilleSouthernCorridor(id,route);
 assert.equal(q.framePairs,97);assert.equal(q.sampleRate,15);
 assert.equal(q.estimatedSteps,9);assert.equal(q.edges.length,9);assert.equal(q.samples.length,10);
 assert.equal(q.samples.filter(p=>p.stopped).length,2);
 assert.ok(Math.abs(q.netGround[0]/q.pitch-9)<.02);
 assert.ok(Math.abs(q.netFacade[0]-q.netGround[0])<3);
 assert.ok(q.samples.every(p=>Math.abs(p.ground[1])<.2&&Math.abs(p.facade[1])<.2));
 assert.ok(q.samples.every(p=>Math.abs(p.ground[0]-p.col*q.pitch)<5));
 assert.equal(q.reverseObserved,false);assert.equal(q.globalExteriorMatched,false);assert.equal(q.routable,false);
});
test('Southern component joins both matched local doors and both room previews without joining northern coordinates',()=>{
 const n=M.anvilleSouthernLocalNetwork(id,route);
 assert.deepEqual([n.vertices,n.edges,n.crossings.length],[36,36,4]);
 assert.equal(n.globalExteriorMatched,false);assert.equal(n.routable,false);
 const state={start:'southwest-interior-mat:0,0',end:'southeast-interior-mat:2,-2'};
 const p=M.anvilleExteriorPreview(id,route,state,true,true);
 assert.equal(p.points.length,98);assert.equal(p.movementCount,15);assert.equal(p.crossings.length,2);
 assert.deepEqual(p.segments.map(s=>s.plane),['southwest-interior-mat','south-houses-exterior','southeast-interior-mat']);
 assert.deepEqual(M.anvillePreviewDirections(p).map(d=>[d.kind,d.direction||d.id,d.count]),[['door','sw-house-exit',0],['walk','East',9],['door','se-house-entry',0],['walk','North',1],['walk','East',3],['walk','North',1],['walk','West',1]]);
 assert.equal(M.anvilleExteriorPreview(id,route,{start:'southeast-interior-mat:0,0',end:'southwest-interior-mat:0,0'},true,true).segments.length,0);
 assert.equal(M.anvilleExteriorPreview(id,route,{start:'north-interior:0,2',end:'southwest-interior-mat:0,0'},true,true).segments.length,0);
 for(const selected of ['south-edge','interior-sw','interior-se']){
  const html=M.render(id,{selected,exteriorPreview:state},null,route);
  assert.match(html,/data-anville-southern-local-network/);assert.match(html,/data-anville-southern-route-warning/);assert.match(html,/Walk east 9 steps/);
 }
 assert.equal(M.anvilleSouthernLocalNetwork(id,{id:'unova:route-8'}),null);
});
test('All expanded Anville route pairs retain separate planes and recorded cardinal edges',()=>{
 const points=M.anvilleExteriorPreview(id,route,{},true,true).points;
 let supported=0,unsupported=0;
 for(const a of points)for(const b of points){
  const q=M.anvilleExteriorPreview(id,route,{start:a.key,end:b.key},true,true);
  if(!q.segments.length){unsupported++;continue}
  supported++;
  if(q.routable||q.segments.length!==q.crossings.length+1||q.segments[0].plane!==a.plane||q.segments[q.segments.length-1].plane!==b.plane||q.segments.reduce((n,s)=>n+s.steps.length-1,0)!==q.movementCount||q.segments.some(s=>s.steps.slice(1).some((p,i)=>Math.abs(p.col-s.steps[i].col)+Math.abs(p.row-s.steps[i].row)!==1))||M.anvillePreviewDirections(q).reduce((n,d)=>n+d.count,0)!==q.movementCount)throw Error('Invalid candidate route '+a.key+' -> '+b.key);
 }
 assert.equal(points.length,98);assert.equal(supported+unsupported,9604);assert.ok(supported>0&&unsupported>0);
});

test('Passage readiness reuses existing local networks and approach evidence without certifying them',()=>{
 const rows=M.anvillePassageReadiness(id,route),local=rows.filter(p=>p.localPreview),stairs=rows.filter(p=>p.approachEvidence);
 assert.equal(local.length,4);assert.equal(stairs.length,2);
 for(const p of local){
  assert.equal(p.localPreview.positions,7);assert.equal(p.localPreview.directedMovements,p.id.startsWith('sw')?5:6);
  assert.equal(p.localPreview.conditional,true);assert.notEqual(p.localPreview.from.reference,p.localPreview.to.reference);
  assert.equal(p.departure,null);assert.equal(p.arrival,null);assert.ok(!p.missing.includes('interior walking grid'));
  assert.ok(p.missing.includes('town grid alignment'));assert.equal(p.routable,false);
 }
 for(const p of stairs){
  assert.equal(p.approachEvidence.lowerMatches,5);assert.equal(p.approachEvidence.upperMatches,2);
  assert.equal(p.approachEvidence.firstLandingMatched,false);assert.deepEqual(p.approachEvidence.descentWindow,[47,59.5]);
  assert.ok(p.missing.includes('exact upper and lower landing tiles'));assert.equal(p.routable,false);
 }
 assert.match(M.render(id,{selected:'interior-sw'},null,route),/Existing local preview: 7 interior positions, 5 directed movements/);
 assert.match(M.render(id,{selected:'station'},null,route),/Existing repeated approach matches: 5 lower, 2 upper/);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Path failure distinguishes unjoined components and missing directed movement',()=>{
 const state={start:'north-interior:0,2',end:'southwest-interior-mat:0,0'};
 const gap=M.anvilleExteriorPreview(id,route,state,true,true);
 assert.equal(gap.status,'No recorded directed path');assert.equal(gap.diagnosis.kind,'unjoined-components');
 assert.equal(gap.diagnosis.reverseSupported,false);assert.equal(gap.diagnosis.sourceComponentPositions,62);
 assert.equal(gap.diagnosis.destinationComponentPositions,35);assert.equal(gap.diagnosis.reachablePositions,36);
 assert.equal(gap.segments.length,0);assert.equal(gap.routable,false);
 assert.match(M.render(id,{selected:'interior-n',exteriorPreview:state},null,route),/data-anville-route-gap="unjoined-components"/);
 const directed={start:'north-interior:0,2',end:'north-interior:0,0'};
 const q=M.anvilleExteriorPreview(id,route,directed,true,true);
 assert.equal(q.diagnosis.kind,'missing-directed-movement');assert.equal(q.diagnosis.reverseSupported,true);
 assert.equal(q.diagnosis.sourceComponentPositions,q.diagnosis.destinationComponentPositions);
 assert.equal(q.segments.length,0);assert.equal(q.routable,false);
 const reverse=M.anvilleExteriorPreview(id,route,{start:directed.end,end:directed.start},true,true);
 assert.ok(reverse.segments.length>0);assert.equal(reverse.diagnosis,undefined);assert.equal(reverse.routable,false);
 const html=M.render(id,{selected:'interior-n',exteriorPreview:directed},null,route);
 assert.match(html,/data-anville-route-gap="missing-directed-movement"/);
 assert.match(html,/reverse direction has a recorded candidate path/);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).diagnosis,undefined);
});

test('Single missing reverse walks are review targets only, never route edges',()=>{
 const state={start:'north-interior:0,0',end:'north-house-exterior-followup:-1,0'};
 const q=M.anvilleExteriorPreview(id,route,state,true,true);
 assert.equal(q.segments.length,0);assert.equal(q.routable,false);
 assert.deepEqual(q.diagnosis.reviewTargets,[{from:'north-house-exterior-followup:0,0',to:'north-house-exterior-followup:-1,0',direction:'west',reference:'north-house-exterior-followup',kind:'unobserved reverse walk',movementVerified:false,routable:false}]);
 const t=q.diagnosis.reviewTargets[0];
 assert.ok(M.anvilleExteriorPreview(id,route,{start:t.to,end:t.from},true,true).segments.length>0);
 assert.equal(M.anvilleExteriorPreview(id,route,{start:t.from,end:t.to},true,true).segments.length,0);
 assert.ok(M.anvilleExteriorPreview(id,route,{start:state.start,end:t.from},true,true).segments.length>0);
 assert.ok(M.anvilleExteriorPreview(id,route,{start:t.to,end:state.end},true,true).segments.length>0);
 assert.match(M.render(id,{selected:'town',exteriorPreview:state},null,route),/data-anville-single-step-review/);
 assert.deepEqual(M.anvilleExteriorPreview(id,route,{start:'north-interior:0,2',end:'southwest-interior-mat:0,0'},true,true).diagnosis.reviewTargets,[]);
});

test('Area-wide verification ranking matches individual missing-path diagnostics',()=>{
 const rank=M.anvilleVerificationRanking(id,route);
 assert.equal(rank.positions,98);assert.equal(rank.totalPairs,9604);
 assert.equal(rank.supportedPairs,2435);assert.equal(rank.unsupportedPairs,7169);assert.equal(rank.affectedPairs,335);
 assert.equal(rank.targets.length,42);assert.equal(rank.targets[0].potentialNewPairs,48);
 assert.ok(rank.targets.every((t,i)=>!t.routable&&!t.movementVerified&&(!i||rank.targets[i-1].potentialNewPairs>=t.potentialNewPairs)));
 const points=M.anvilleExteriorPreview(id,route,{},true,true).points,counts=new Map();
 let affected=0,supported=0;
 for(const a of points)for(const b of points){
  const q=M.anvilleExteriorPreview(id,route,{start:a.key,end:b.key},true,true);
  if(q.segments.length)supported++;
  const targets=q.diagnosis?.reviewTargets||[];
  if(targets.length)affected++;
  for(const t of targets){const k=t.from+'>'+t.to;counts.set(k,(counts.get(k)||0)+1)}
 }
 assert.equal(supported,rank.supportedPairs);assert.equal(affected,rank.affectedPairs);
 assert.equal(counts.size,rank.targets.length);
 assert.ok(rank.targets.every(t=>counts.get(t.from+'>'+t.to)===t.potentialNewPairs));
 assert.equal(rank.routable,false);
 assert.equal(M.anvilleVerificationRanking(id,{id:'unova:route-8'}),null);
 assert.match(M.render(id,{selected:'town'},null,route),/data-anville-verification-ranking/);
 assert.match(M.render(id,{selected:'town'},null,route),/48 potential new pairs/);
});

test('Recovered Movie 8 continuous descent records paused views without guessing tile count',()=>{
 const q=M.anvilleStairApproachMatches(id,route),t=q.descentTrace;
 assert.equal(t.sampleRate,4);assert.equal(t.stops.length,6);assert.equal(t.intervals.length,5);
 assert.equal(t.stops[0].plane,'bridge-upper');assert.equal(t.stops[5].plane,'station-lower');
 assert.ok(t.stops.slice(1,5).every(p=>p.plane==='station-stairs'));
 assert.ok(t.stops.every(p=>p.exactTile===null&&!p.tileVerified));
 assert.ok(t.intervals.every((p,i)=>p.from===t.stops[i].id&&p.to===t.stops[i+1].id&&p.approximateCameraY<0&&p.gameSteps===null&&!p.routable));
 assert.equal(t.intervals.reduce((n,p)=>n+p.approximateCameraY,0),-178.5);
 assert.equal(t.gameStepCount,null);assert.equal(t.triggerTiles,null);assert.equal(t.reverseInferred,false);
 const readiness=M.anvillePassageReadiness(id,route);
 assert.equal(readiness.find(p=>p.id==='stairs-down').approachEvidence.descentMotionIntervals,5);
 assert.equal(readiness.find(p=>p.id==='stairs-up').approachEvidence.descentMotionIntervals,null);
 assert.ok(readiness.filter(p=>p.kind==='stairs').every(p=>p.departure===null&&p.arrival===null&&!p.routable));
 assert.match(M.render(id,{selected:'station'},null,route),/data-anville-descent-trace/);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Final southwestern approach extends the existing local candidate network only',()=>{
 const a=M.anvilleSouthwestApproach(id,route);
 assert.equal(a.samples.length,5);assert.equal(a.edges.length,4);
 assert.equal(a.earlierJoinResolved,false);assert.equal(a.globalExteriorMatched,false);assert.equal(a.routable,false);
 assert.ok(a.edges.every(e=>!e.routable&&Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)===1));
 const p=M.anvilleExteriorPreview(id,route,{start:'south-houses-exterior:3,-1',end:'southwest-interior-mat:0,0'},true,true);
 assert.deepEqual(M.anvillePreviewDirections(p).map(d=>[d.kind,d.direction||d.id,d.count]),[['walk','South',1],['walk','West',3],['door','sw-house-entry',0]]);
 assert.equal(p.routable,false);assert.equal(M.anvilleSouthwestApproach(id,{id:'unova:route-8'}),null);
});

test('Full exterior appearance includes fence gaps, grass, bridge and house entrances without tile claims',()=>{
 const l=M.anvilleLayout(id,route);
 assert.equal(l.details.length,17);
 assert.equal(l.details.filter(d=>d.kind==='door').length,3);
 assert.equal(l.details.filter(d=>d.kind==='fence').length,9);
 assert.ok(l.details.every(d=>!d.positionVerified&&d.points.every(([x,y])=>x>=0&&x<=339&&y>=0&&y<=344)));
 const h=M.render(id,{selected:'town'},null,route);
 assert.equal((h.match(/data-anville-map-detail=/g)||[]).length,17);
 assert.match(h,/data-anville-surface="north-grass-clearing"/);
 assert.match(h,/data-anville-map-detail="upper-bridge"/);
 assert.equal(l.routable,false);
});

test('All three room drawings reuse their own recorded floor furniture and doorway geometry',()=>{
 const rooms=['interior-n','interior-sw','interior-se'].map(k=>M.anvilleRoomDrawing(k));
 assert.deepEqual(rooms.map(q=>q.features.length),[11,10,14]);
 assert.deepEqual(rooms.map(q=>q.npcs.length),[2,2,1]);
 assert.equal(new Set(rooms.map(q=>JSON.stringify(q.features))).size,3);
 for(const q of rooms){
  assert.equal(q.routable,false);
  assert.equal(q.features.filter(f=>f.kind==='floor').length,1);
  assert.equal(q.features.filter(f=>f.kind==='door').length,1);
  assert.ok(q.features.every(f=>!f.positionVerified&&f.points.every(p=>p.every(v=>Number.isFinite(v)&&v>=0&&v<=100))));
  const h=M.render(id,{selected:q.room},null,route);
  assert.match(h,new RegExp('data-anville-room-drawing="'+q.room+'"'));
  assert.equal((h.match(/data-anville-room-outline=/g)||[]).length,q.features.length);
 }
 assert.equal(M.anvilleRoomDrawing('unknown'),null);
});

test('Visual terrain markings distinguish open surfaces and railway levels without claiming collision',()=>{
 const l=M.anvilleLayout(id,route),by=Object.fromEntries(l.surfaces.map(s=>[s.id,s]));
 assert.equal(by['station-lower-platform'].appearance,'open-surface');
 assert.equal(by['station-lower-platform'].level,'station-lower');
 assert.equal(by['station-deck'].level,'bridge-upper');
 assert.equal(by['station-stair-surface'].appearance,'level-transition');
 assert.equal(by['station-rail-corridor'].appearance,'rail-only');
 assert.equal(by['north-grass-clearing'].level,'raised-north');
 assert.equal(by['north-house-footprint'].appearance,'obstacle-outline');
 assert.ok(l.surfaces.concat(l.details).every(f=>f.collision==='unknown'&&!f.positionVerified));
 const html=M.render(id,{selected:'town'},null,route);
 assert.match(html,/data-anville-map-key/);
 assert.match(html,/data-map-level="station-lower"/);
 assert.match(html,/data-map-level="bridge-upper"/);
 for(const room of ['interior-n','interior-sw','interior-se']){
  const q=M.anvilleRoomDrawing(room);
  assert.equal(q.features.find(f=>f.id==='floor').appearance,'open-surface');
  assert.equal(q.features.find(f=>f.kind==='door').appearance,'entrance');
  assert.ok(q.features.every(f=>f.collision==='unknown'&&!f.positionVerified));
 }
 assert.equal(M.anvilleRoomDrawing('interior-sw').features.find(f=>f.id==='kitchen-rug').appearance,'unreviewed');
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Visual map labels known NPC item and travel sections without asserting exact positions',()=>{
 const l=M.anvilleLayout(id,route);
 assert.equal(l.sectionLandmarks.length,7);
 assert.ok(l.sectionLandmarks.every(p=>p.tile===null&&!p.positionVerified&&M.room(id,p.section,null,route)));
 const h=M.render(id,{selected:'town'},null,route);
 assert.equal((h.match(/data-anville-section-label=/g)||[]).length,7);
 assert.match(h,/Numbers mark approximate sections, not exact interaction tiles/);
 assert.match(h,/Depot Agent \/ Rare Candy/);
 assert.match(h,/Fly arrival tile remains unplaced/);
 assert.doesNotMatch(M.render(id,{selected:'town',landmarks:false},null,route),/data-anville-section-label=/);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Refined source appearance retains rail fan platform furniture and separate fence gaps',()=>{
 const l=M.anvilleLayout(id,route),surfaces=Object.fromEntries(l.surfaces.map(x=>[x.id,x])),details=Object.fromEntries(l.details.map(x=>[x.id,x]));
 assert.equal(l.tracks.length,5);
 assert.deepEqual(l.tracks[2],[[98,36],[98,113]]);
 assert.deepEqual(details['south-fence-center'].points,[[198,275],[216,275]]);
 assert.equal(surfaces['station-lower-platform'].level,'station-lower');
 assert.equal(surfaces['rail-building'].appearance,'obstacle-outline');
 const html=M.render(id,{selected:'town'},null,route);
 assert.match(html,/data-anville-platform-furniture/);
 assert.equal((html.match(/data-anville-rail-trace/g)||[]).length,5);
 assert.equal(l.routable,false);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Recorded southeastern house drawing separates walls rug furniture and moving agent',()=>{
 const q=M.anvilleRoomDrawing('interior-se');
 assert.equal(q.features.filter(f=>f.kind==='wall').length,3);
 assert.equal(q.features.find(f=>f.id==='rug').appearance,'open-surface');
 assert.equal(q.features.find(f=>f.id==='kitchen').appearance,'obstacle-outline');
 assert.equal(q.npcs.length,1);
 assert.ok(q.npcs[0][0]>50&&q.npcs[0][1]>50);
 assert.match(q.source,/Movie 8/);
 const h=M.render(id,{selected:'interior-se'},null,route);
 assert.match(h,/Approximate observed NPC position; may move/);
 assert.match(h,/data-anville-room-outline="rear-wall"/);
 const station=M.render(id,{selected:'station'},null,route);
 assert.match(station,/data-anville-platform-sign/);
 assert.match(station,/data-anville-platform-bin/);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Map passage controls reuse recorded connections and highlight the next destination section',()=>{
 for(const [selected,expected] of [['station',['stairs-up']],['rail-yard',['bridge-town','stairs-down']],['town',['town-bridge','n-in','town-south']],['interior-n',['n-out']],['interior-sw',['sw-out']],['interior-se',['se-out']],['north-grass',[]],['south-edge',['sw-in','se-in','south-town']]]){
  const html=M.render(id,{selected,destination:'rare-candy'},null,route);
  assert.deepEqual([...html.matchAll(/data-anville-map-passage="([^"]+)"/g)].map(m=>m[1]),expected);
  const links=M.anvilleSectionLinks(id,route,selected);
  for(const key of expected){
   const link=links.find(l=>l.id===key);
   assert.ok(link&&!link.routable&&!link.tileVerified);
   assert.ok(html.includes('data-anville-map-passage="'+key+'" data-builtin-room="'+link.view+'"'));
  }
 }
 const town=M.render(id,{selected:'town',destination:'rare-candy'},null,route);
 assert.match(town,/data-anville-map-passage="town-south"[^]*?<circle[^>]* r="9" fill="#ffe292"/);
 assert.ok(town.indexOf('data-anville-destinations')<town.indexOf('summary>Passage verification evidence'));
 const north=M.render(id,{selected:'interior-n'},null,route);
 assert.ok(north.indexOf('data-anville-map-passage="n-out"')>north.indexOf('data-anville-room-drawing="interior-n"'));
 assert.equal(M.anvillePassageReadiness(id,route).length,14);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Southern exterior is connected in both independently recorded directions without merging tile components',()=>{
 const g=M.anvilleSectionGraph(id,route);
 assert.equal(g.edges.find(e=>e.id==='town-south').source,'My Movie 7.mov');
 assert.equal(g.edges.find(e=>e.id==='south-town').source,'My Movie 8.mov');
 assert.deepEqual(M.anvilleDestinationPreviews(id,route,'south-edge')[0].steps.map(x=>x.id),['south','se']);
 assert.equal(M.anvilleDestinationPreviews(id,route,'south-edge')[0].transitionCount,1);
 assert.equal(M.anvilleExteriorPreview(id,route,{start:'north-house-exterior-followup:0,0',end:'south-houses-exterior:0,0'},true,true).diagnosis.kind,'unjoined-components');
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('All connected map origins and destinations can be followed through the existing click handler',()=>{
 const source=require('node:fs').readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');
 const start=source.indexOf("document.addEventListener('click',e=>{\n const b=e.target.closest('[data-builtin-room]"),end=source.indexOf("\nfunction focusTravel(",start);
 assert.ok(start>=0&&end>start);
 const u={id,focusMode:'map',builtInMapByAreaV5:{[id]:{selected:'station'}}},listeners=[];
 let saves=0,renders=0;
 new Function('document','prefs','V5BuiltInAreaMaps','V5Atlas','rs','builtInMapPrefs','sub','save','rerender',source.slice(start,end))({addEventListener:(name,fn)=>listeners.push(fn),querySelector:()=>null},()=>u,M,null,[route],(s,area)=>s.builtInMapByAreaV5[area],'Route library',()=>saves++,()=>renders++);
 const state=u.builtInMapByAreaV5[id],click=(dataset,attr)=>listeners[0]({target:{closest:()=>({dataset,hasAttribute:x=>x===attr})}});
 const views=['station','rail-yard','town','south-edge','interior-n','interior-sw','interior-se'];
 const destinations=M.anvilleDestinationPreviews(id,route,'station');
 let cases=0,clicks=0;
 for(const from of views)for(const d of destinations){
  state.selected=from;state.destination=null;
  const expected=M.anvilleDestinationPreviews(id,route,from).find(p=>p.id===d.id);
  assert.ok(expected.transitionCount!==null);
  click({anvilleDestinationAction:'choose',anvilleDestinationId:d.id},'data-anville-destination-action');clicks++;
  for(let j=0;j<expected.transitionCount;j++){
   const next=M.anvilleDestinationPreviews(id,route,state.selected).find(p=>p.id===d.id),html=M.render(id,state,null,route);
   assert.ok(html.indexOf('data-anville-active-destination')<html.indexOf('data-builtin-view="anville-exterior"'));
   assert.equal((html.match(/data-anville-active-destination=/g)||[]).length,1);
   const link=M.anvilleSectionLinks(id,route,state.selected).find(l=>l.view===next.nextView);
   assert.ok(link);
   assert.ok(html.includes('data-anville-map-passage="'+link.id+'" data-builtin-room="'+next.nextView+'"'));
   // Exercise map hotspot clicks rather than only the Next button.
   click({builtinRoom:next.nextView},'data-builtin-room');clicks++;
   assert.equal(state.selected,next.nextView);
   assert.equal(state.destination,d.id);
  }
  assert.equal(state.selected,d.destinationView);
  assert.ok(M.render(id,state,null,route).includes('In-game arrival, interaction and collection are not confirmed'));
  const before=saves;click({anvilleDestinationAction:'next'},'data-anville-destination-action');assert.equal(saves,before);
  click({anvilleDestinationAction:'clear'},'data-anville-destination-action');clicks++;
  assert.equal(state.destination,null);cases++;
 }
 assert.equal(cases,35);assert.equal(saves,clicks);assert.equal(renders,clicks);
 const north=M.render(id,{selected:'interior-n',destination:'rare-candy'},null,route);
 assert.match(north,/data-anville-map-passage="n-out"[^]*?<polygon[^>]*fill="#ffe292" fill-opacity="\.85"/);
 const here=M.render(id,{selected:'interior-n',destination:'train-operations'},null,route);
 assert.match(here,/data-anville-map-passage="n-out"[^]*?<polygon[^>]*fill="#eacb80" fill-opacity="\.35"/);
});

test('Room artwork uses compact labels and one exit label while retaining detailed titles',()=>{
 for(const selected of ['interior-n','interior-sw','interior-se']){
  const html=M.render(id,{selected},null,route);
  const svg=html.match(/<svg[^>]*data-anville-room-drawing="[^"]+"[^>]*>[\s\S]*?<\/svg>/)[0];
  const labels=[...svg.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map(v=>v[1]);
  assert.equal(labels.filter(x=>x==='Exit').length,1);
  assert.ok(labels.every(x=>x.length<=7));
  assert.match(svg,/<title>[^<]*[Bb]ed<\/title>/);
  assert.match(svg,/<title>Inspect exterior outside this doorway; exact trigger unverified<\/title>/);
  const hidden=M.render(id,{selected,landmarks:false},null,route).match(/<svg[^>]*data-anville-room-drawing="[^"]+"[^>]*>[\s\S]*?<\/svg>/)[0];
  assert.deepEqual([...hidden.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map(v=>v[1]),['Exit']);
 }
});

test('Illustrated map styling uses the existing source outlines and preserves interactive targets',()=>{
 const h=M.render(id,{selected:'town',landmarks:true},null,route);
 assert.equal((h.match(/data-anville-artwork-defs/g)||[]).length,1);
 assert.equal((h.match(/data-anville-art-house=/g)||[]).length,3);
 assert.equal((h.match(/data-anville-surface=/g)||[]).length,20);
 for(const fill of ['av-grass','av-paving','av-forest','av-bank','av-roof','av-house-roof'])assert.ok(h.includes('fill="url(#'+fill+')"'));
 assert.equal((h.match(/data-anville-house-target=/g)||[]).length,3);
 assert.match(h,/data-anville-zone="town"[^]*?<rect[^>]*stroke="transparent"/);
 const draft=M.render(id,{selected:'town',terrainOverlay:true},null,route);
 assert.match(draft,/data-anville-zone="town"[^]*?<rect[^>]*stroke="#ffe292"/);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
 assert.equal(M.anvilleSectionGraph(id,route).edges.length,14);
});

test('Illustrated room details are clipped to surveyed furniture and leave existing maps unchanged',()=>{
 for(const selected of ['interior-n','interior-sw','interior-se']){
  const drawing=M.anvilleRoomDrawing(selected),html=M.render(id,{selected},null,route);
  const svg=html.match(/<svg[^>]*data-anville-room-drawing="[^"]+"[^>]*>[\s\S]*?<\/svg>/)[0];
  assert.equal((svg.match(/data-anville-room-outline=/g)||[]).length,drawing.features.length);
  assert.equal((svg.match(/data-anville-room-art=/g)||[]).length,drawing.features.filter(f=>f.kind==='furniture').length);
  for(const f of drawing.features.filter(f=>f.kind==='furniture')){
   const clip='av-room-'+selected+'-'+f.id;
   assert.ok(svg.includes('<clipPath id="'+clip+'"><polygon points="'+f.points.map(p=>p.join(',')).join(' ')+'"'));
   assert.ok(svg.includes('data-anville-room-art="'+f.id+'" clip-path="url(#'+clip+')" pointer-events="none"'));
  }
  assert.ok(svg.includes('fill="url(#av-room-'+selected+'-floor)"'));
  assert.ok(svg.includes('data-anville-interior-art-defs'));
  assert.ok(!svg.includes('>Storage</text>'));
  assert.match(svg,/data-anville-map-passage="[^"]+-out"/);
  assert.match(M.render(id,{selected,terrainOverlay:true},null,route),/>Storage<\/text>/);
 }
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Illustrated railway scenery retains its original surfaces and separate elevation passages',()=>{
 for(const selected of ['station','rail-yard','town']){
  const h=M.render(id,{selected},null,route);
  for(const name of ['bridge','stair','engine','car','turntable'])assert.ok(h.includes('data-anville-'+name+'-art'));
  assert.equal((h.match(/data-anville-surface=/g)||[]).length,20);
  assert.equal((h.match(/data-anville-rail-trace/g)||[]).length,5);
  assert.ok(h.includes('fill="url(#av-bridge)"'));
 }
 const station=M.render(id,{selected:'station',destination:'rare-candy'},null,route);
 assert.ok(station.includes('data-anville-map-passage="stairs-up" data-builtin-room="rail-yard"'));
 assert.equal(M.anvilleSectionGraph(id,route).edges.length,14);
 assert.equal(M.anvilleExteriorPreview(id,route,{},true,true).points.length,98);
});

test('Shared map artwork supports unrelated areas with independent SVG namespaces',()=>{
 const points=[[2,3],[12,3],[12,8],[2,8]],feature={id:'guest-furniture',kind:'furniture',artworkType:'bed',points};
 const a=M.mapInteriorArtwork({},'new-town-house'),b=M.mapInteriorArtwork({},'other-town-house');
 assert.ok(a.defs.includes('id="new-town-house-floor"'));
 assert.equal(b.fill({kind:'floor'}),'url(#other-town-house-floor)');
 assert.ok(a.furniture(feature).includes('clip-path="url(#new-town-house-guest-furniture)"'));
 assert.ok(b.furniture(feature).includes('clip-path="url(#other-town-house-guest-furniture)"'));
 for(const type of ['bed','tv','kitchen','plant','bin','storage'])assert.ok(a.furniture({...feature,artworkType:type}));
 assert.equal(a.furniture({...feature,artworkType:'unknown'}),'');
 assert.equal(a.furniture({...feature,points:[[0,0],[0,0],[0,0]]}),'');
 assert.equal(a.furniture({...feature,points:[[0,0],[1,NaN],[2,3]]}),'');
 assert.equal(a.furniture({...feature,kind:'surface'}),'');
 const house={id:'guest-house',kind:'structure',artworkType:'house',points:[[2,4],[6,1],[10,4],[10,17],[2,17]]};
 const exterior=M.mapExteriorArtwork({surfaces:[house]},'new-town');
 assert.ok(exterior.defs.includes('id="new-town-grass"'));
 assert.ok(exterior.houses.includes('data-map-art-house="guest-house"'));
 assert.ok(exterior.houses.includes('fill="url(#new-town-house-roof)"'));
 for(const [kind,pattern] of [['ground','grass'],['paving','paving'],['bank','bank'],['vegetation','forest'],['bridge','bridge']])assert.equal(exterior.fill({kind}),'url(#new-town-'+pattern+')');
 assert.equal(exterior.fill({kind:'structure',artworkType:'rail-roof'}),'url(#new-town-roof)');
 assert.equal(exterior.fill({kind:'unknown'}),undefined);
 assert.equal(M.mapExteriorArtwork({surfaces:[{...house,points:[]}]},'other-town').houses,'');
 assert.throws(()=>M.mapInteriorArtwork({},'bad"namespace'));
 assert.throws(()=>M.mapExteriorArtwork({surfaces:[]},'bad"namespace'));
 assert.deepEqual(feature.points,points);
 assert.equal(M.anvilleSectionGraph(id,route).edges.length,14);
});

test('Recorded winter Route 8 views reuse the shared exterior artwork without adding map regions',()=>{
 const route8={id:'unova:route-8'};
 for(const [selected,count] of [['r8-sign',5],['r8-pond',7],['r8-gate',6]]){
  const h=M.render(route8.id,{selected},null,route8);
  const plain=M.render(route8.id,{selected,landmarks:false},null,route8);
  assert.equal((h.match(/data-route8-surface=/g)||[]).length,count);
  assert.ok(h.includes('id="route8-'+selected+'-snow"'));
  assert.ok(h.includes('patternTransform="scale(3.5)"'));
  assert.ok(h.includes('fill="url(#route8-'+selected+'-forest)"'));
  assert.ok(h.includes('Separate camera viewpoints have no shared tile origin'));
  assert.deepEqual(h.match(/data-route8-surface="[^"]+" points="[^"]+"/g),plain.match(/data-route8-surface="[^"]+" points="[^"]+"/g));
  assert.doesNotMatch(h,/data-anville-art-house|data-anville-map-passage|<img/);
 }
 const pond=M.render(route8.id,{selected:'r8-pond'},null,route8);
 assert.ok(pond.includes('fill="url(#route8-r8-pond-water)"'));
 assert.ok(M.render(route8.id,{selected:'r8-gate'},null,route8).includes('fill="#475368"'));
 const anville=M.render(id,{selected:'town'},null,route);
 assert.doesNotMatch(anville,/route8-r8-|patternTransform="scale\(3.5\)"|#dce8ee/);
 assert.equal(M.anvilleSectionGraph(id,route).edges.length,14);
});

test('Anville room changes restore keyboard focus to the selected map section button',()=>{
 const source=require('node:fs').readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');
 const start=source.indexOf("document.addEventListener('click',e=>{\n const b=e.target.closest('[data-builtin-room]"),end=source.indexOf("\nfunction focusTravel(",start);
 assert.ok(start>=0&&end>start);
 const u={id,focusMode:'map'},state={selected:'town'},listeners=[],focuses=[],selectors=[];
 let saves=0,renders=0;
 const button={tabIndex:0,focus(options){focuses.push({options,render:renders,tabIndex:this.tabIndex})}};
 new Function('document','prefs','V5BuiltInAreaMaps','V5Atlas','rs','builtInMapPrefs','sub','save','rerender',source.slice(start,end))({addEventListener:(name,fn)=>listeners.push(fn),querySelector:selector=>{selectors.push(selector);return button}},()=>u,M,null,[route],()=>state,'Route library',()=>saves++,()=>renders++);
 const click=room=>listeners[0]({target:{closest:()=>({dataset:{builtinRoom:room},hasAttribute:x=>x==='data-builtin-room'})}});
 const sections=['interior-n','town','interior-sw','south-edge','interior-se','south-edge','rail-yard','station','north-grass'];
 for(const room of sections){
  click(room);assert.equal(state.selected,room);
  assert.equal(selectors.at(-1),'button[data-builtin-room="'+room+'"][aria-pressed="true"]');
  assert.deepEqual(focuses.at(-1),{options:{preventScroll:true},render:renders,tabIndex:0});
  assert.ok(M.render(id,state,null,route).includes('data-builtin-room="'+room+'" aria-pressed="true"'));
 }
 assert.equal(saves,sections.length);assert.equal(renders,sections.length);assert.equal(focuses.length,sections.length);
 click('not-a-room');assert.equal(renders,sections.length);assert.equal(focuses.length,sections.length);
 u.focusMode='overview';click('town');assert.equal(renders,sections.length);assert.equal(focuses.length,sections.length);
});
