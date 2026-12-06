const test=require('node:test'),assert=require('node:assert/strict'),S=require('../v5-anville-reference-survey.js'),M=require('../v5-built-in-area-maps.js');
const id='unova:anville-town',r={id},c=M.anvilleExteriorCoverage(id,r),local={corridorSteps:M.anvilleSouthernCorridor(id,r).edges.length};
test('Actual reference survey is bounded, separate-plane and appearance only',()=>{assert.equal(S.features.length,13);assert.equal(S.landmarks.length,5);assert.ok(S.features.every(f=>!f.reviewed&&f.points.every(([x,y])=>x>=0&&x<=848&&y>=0&&y<=754)));assert.equal(new Set(S.features.map(f=>f.plane)).size,5);});
test('Reference and gameplay frontage comparison remains unresolved',()=>{const q=S.compare(c,local);assert.equal(q.status,'needs-review');assert.equal(q.corridorDelta[0],9);assert.equal(q.referencePixelsPerConditionalHorizontalStep,16);assert.ok(q.horizontalDiscrepancy>1);assert.ok(q.verticalDiscrepancy>1);assert.equal(q.reviewed,false);assert.equal(q.routable,false);assert.equal(S.compare(null,local).status,'missing-local-evidence');assert.ok(S.render(c,local).includes('Alignment not accepted'));});

test('Recovered existing wiki panel remains distinct and reuses only the recorded east corridor',()=>{
 const evidence=M.anvilleSouthernCorridor(id,r),input={corridorSteps:evidence.estimatedSteps,edges:evidence.edges};
 assert.equal(S.wikiPanel.imageObject,74);assert.equal(S.wikiPanel.width,339);assert.equal(S.wikiPanel.height,344);
 assert.equal(S.wikiFeatures.length,14);assert.ok(S.wikiFeatures.every(f=>!f.reviewed&&f.points.every(([x,y])=>x>=0&&x<=339&&y>=0&&y<=344)));
 const q=S.wikiCorridor(input);assert.equal(q.steps,9);assert.equal(q.points.length,10);assert.equal(q.horizontalPixelsPerConditionalStep,68/9);
 assert.equal(q.reviewed,false);assert.equal(q.routable,false);
 assert.equal(S.wikiCorridor({corridorSteps:9,edges:[]}),null);assert.equal(S.wikiCorridor({corridorSteps:9,edges:evidence.edges.slice().reverse()}),null);
 const html=S.render(c,input);assert.ok(html.includes('data-anville-wiki-panel'));assert.ok(html.includes('data-existing-corridor-overlay'));assert.ok(!html.includes('<img'));
});

test('Compile actual reference masks with existing terrain engine but do not promote them',()=>{
 const q=S.wikiCandidate();assert.equal(q.map.plane,'wiki-town-ground-hypothesis');
 assert.equal(q.map.cols*q.map.rows,648);assert.equal(q.map.counts.reviewed,0);assert.ok(q.map.counts.candidate>100);
 assert.equal(q.reviewed,false);assert.equal(q.routable,false);assert.equal(q.map.routable,false);
 assert.equal(q.path.steps.length,10);assert.equal(q.path.previewOnly,true);assert.equal(q.path.routable,false);
 assert.ok(q.map.cells.some(c=>c.terrain==='blocked'));assert.ok(q.map.cells.some(c=>c.status==='unknown'));
 assert.ok(q.map.cells.every(c=>c.terrain!=='grass'));
 assert.ok(S.render(c,local).includes('data-wiki-candidate-terrain'));
});

test('Existing southern movement, doors and item evidence are compared without promoting trial geometry',()=>{
 const net=M.anvilleSouthernLocalNetwork(id,r),q=S.wikiCandidate(),input={...local,southernNetwork:net,items:[{id:'rare-candy',name:'Rare Candy',location:'Depot Agent in southeast house'},{id:'ultra-ball',name:'Ultra Ball',location:'Grass north of town'}]};
 const audit=S.southernCompatibility(q,input);
 assert.equal(audit.vertices.length,22);assert.equal(audit.edges.length,25);assert.equal(audit.portals.length,4);
 assert.equal(audit.destinations.length,2);assert.ok(audit.destinations.every(p=>p.tile===null&&!p.verified));
 assert.equal(audit.reviewed,false);assert.equal(audit.routable,false);assert.equal(q.map.counts.reviewed,0);
 assert.ok(audit.compatibleVertices>=15);assert.ok(audit.compatibleEdges>=14);
 assert.equal(S.southernCompatibility(q,{}),null);
 assert.ok(S.render(c,input).includes('data-southern-mask-compatibility'));
});

test('Northern reference search exposes discrepancies without joining the existing maps',()=>{
 const q=S.wikiCandidate({rawEnvelopes:true}),n=S.northOffsetReview(q,c);
 assert.equal(n.tested,25);assert.equal(n.standing,43);assert.equal(n.best.dx,5);assert.equal(n.best.dy,-9);
 assert.equal(n.best.compatible,36);assert.equal(n.best.contradictions,7);
 assert.equal(n.best.unknown,0);assert.equal(n.best.outside,0);
 assert.equal(n.groups.reduce((sum,g)=>sum+g.positions.length,0),7);
 assert.equal(n.joined,false);assert.equal(n.reviewed,false);assert.equal(n.routable,false);
 assert.ok(n.best.compatibleEdges<n.edges);assert.equal(S.northOffsetReview(q,null),null);
 assert.equal(S.northOffsetReview(q,{cells:[]}),null);
 assert.ok(S.render(c,local).includes('data-north-offset-review'));
 assert.equal(q.map.counts.reviewed,0);
});

test('Silhouette uncertainty is geometric, general and never opens blocked tiles',()=>{
 const raw=S.wikiCandidate({rawEnvelopes:true}),q=S.wikiCandidate(),u=q.boundaryUncertainty;
 assert.ok(u.positions.length>7);assert.equal(q.map.counts.reviewed,0);
 assert.equal(q.map.counts.unknown,raw.map.counts.unknown+u.positions.length);
 assert.equal(q.map.counts.candidate,raw.map.counts.candidate-u.positions.length);
 const indices=new Set(u.positions.map(p=>p.col+','+p.row));
 assert.ok(q.map.cells.every((p,i)=>indices.has(p.col+','+p.row)?p.status==='unknown'&&p.terrain==='unknown'&&raw.map.cells[i].terrain==='blocked':p.terrain===raw.map.cells[i].terrain&&p.status===raw.map.cells[i].status));
 assert.equal(q.path.steps.length,10);
 const n=S.northOffsetReview(q,c),baseline=S.northOffsetReview(raw,c);
 assert.equal(n.best.compatible,baseline.best.compatible);
 assert.ok(n.best.contradictions<baseline.best.contradictions);
 assert.equal(n.joined,false);assert.equal(n.routable,false);
 const southern=S.southernCompatibility(q,{southernNetwork:M.anvilleSouthernLocalNetwork(id,r)});
 assert.equal(southern.compatibleVertices,22);assert.equal(southern.compatibleEdges,25);
 assert.ok(S.render(c,local).includes('silhouette-edge cells kept unknown'));
});

test('Prioritize review groups by impacted directed movements without changing geometry',()=>{
 const q=S.wikiCandidate(),n=S.northOffsetReview(q,c);
 assert.equal(n.edgeReview.length,n.edges);
 assert.equal(Object.values(n.edgeCounts).reduce((a,b)=>a+b,0),n.edges);
 assert.equal(n.edgeCounts.compatible,n.best.compatibleEdges);
 assert.equal(n.edgeCounts.unresolved,10);
 assert.equal(n.edgeCounts.contradiction,0);
 assert.equal(n.edgeCounts.outside,0);
 assert.ok(n.groups.every((g,i)=>g.affectedEdges>=0&&(!i||n.groups[i-1].affectedEdges>=g.affectedEdges)));
 assert.ok(n.edgeReview.filter(e=>e.status==='compatible').every(e=>e.fromStatus==='compatible'&&e.toStatus==='compatible'));
 assert.equal(q.map.counts.reviewed,0);assert.equal(n.joined,false);
 assert.ok(S.render(c,local).includes('directed movements'));
});
test('Incomplete movement target is ignored and group impact never double counts an edge',()=>{
 const cells=[];for(let row=-14;row<=-6;row++)for(let col=1;col<=9;col++)cells.push({col,row,status:'unknown',terrain:'unknown',sources:['roof']});
 const evidence={cells:[{col:0,row:0,standingObserved:true,directions:[{status:'observed movement',to:{col:1,row:0}},{status:'observed movement'}]},{col:1,row:0,standingObserved:true,directions:[{status:'observed movement',to:{col:0,row:0}}]}]};
 const q=S.northOffsetReview({map:{cells}},evidence);
 assert.equal(q.edges,2);assert.equal(q.edgeCounts.unresolved,2);assert.equal(q.groups.length,1);assert.equal(q.groups[0].affectedEdges,2);assert.equal(q.routable,false);
});

test('Town drawing reuses every candidate terrain cell at its source pixel location',()=>{
 const q=S.wikiCandidate(),g=q.grid,overlay=S.renderMapOverlay();
 assert.equal((overlay.match(/data-anville-terrain-cell=/g)||[]).length,q.map.cells.length);
 for(const c of q.map.cells){
  const kind=c.status==='conflict'?'conflict':c.terrain,x=g.originX+(c.col-.5)*g.pitchX,y=g.originY+(c.row-.5)*g.pitchY;
  assert.ok(overlay.includes('data-anville-terrain-cell="'+c.col+','+c.row+'" data-terrain="'+kind+'" x="'+x+'" y="'+y+'" width="'+g.pitchX+'" height="'+g.pitchY+'"'));
 }
 const prev=globalThis.V5AnvilleReferenceSurvey;
 try{
  globalThis.V5AnvilleReferenceSurvey=S;
  const on=M.render(id,{selected:'town',terrainOverlay:true},null,r),off=M.render(id,{selected:'town',terrainOverlay:false},null,r);
  assert.ok(on.includes(overlay));assert.ok(on.includes('data-anville-overlay-key'));
  assert.ok(on.includes('data-builtin-layer="terrainOverlay" aria-pressed="true"'));
  assert.ok(off.includes('data-builtin-layer="terrainOverlay" aria-pressed="false"'));
  assert.ok(!off.includes('data-anville-terrain-cell='));
  assert.ok(on.indexOf(overlay)>on.indexOf('data-builtin-view="anville-exterior"'));
  assert.ok(M.render(id,{selected:'town',terrainOverlay:true,viewport:{zoom:2,x:180,y:200}},null,r).includes(overlay));
  assert.equal(M.anvilleExteriorPreview(id,r,{},true,true).points.length,98);
 }finally{globalThis.V5AnvilleReferenceSurvey=prev}
 assert.equal(q.map.counts.reviewed,0);assert.equal(q.routable,false);
});

test('Clear northern lawn pockets fill only existing unclassified source cells',()=>{
 const q=S.wikiCandidate(),by=new Map(q.map.cells.map(c=>[c.col+','+c.row,c]));
 for(const k of ['2,-19','3,-19','2,-18']){assert.equal(by.get(k).terrain,'walk');assert.equal(by.get(k).status,'candidate')}
 assert.equal(q.map.cells.filter(c=>c.terrain==='walk').length,177);
 assert.equal(q.map.cells.filter(c=>c.terrain==='blocked').length,224);
 assert.equal(q.map.counts.unknown,247);assert.equal(q.map.counts.reviewed,0);
 assert.equal(q.path.steps.length,10);assert.equal(q.routable,false);
});

test('Railway terrain reuses visible surfaces on two separate unverified elevations',()=>{
 const layout=M.anvilleLayout(id,r),qs=S.railwayCandidates(layout);
 assert.equal(qs.length,2);
 assert.equal(qs[0].map.plane,'station-lower-appearance');
 assert.equal(qs[1].map.plane,'bridge-upper-appearance');
 assert.equal(qs[0].map.cells.length,140);
 assert.equal(qs[1].map.cells.length,108);
 assert.equal(qs[0].map.cells.filter(c=>c.terrain==='walk').length,64);
 assert.equal(qs[0].map.cells.filter(c=>c.terrain==='blocked').length,14);
 assert.equal(qs[1].map.cells.filter(c=>c.terrain==='walk').length,30);
 assert.ok(qs.every(q=>q.map.counts.reviewed===0&&!q.routable&&!q.map.routable));
 assert.equal(S.railwayCandidates(null).length,0);
 const prev=globalThis.V5AnvilleReferenceSurvey;
 try{
 globalThis.V5AnvilleReferenceSurvey=S;
 for(const [selected,q] of [['station',qs[0]],['rail-yard',qs[1]]]){
  const html=M.render(id,{selected,terrainOverlay:true},null,r);
  assert.ok(html.includes(S.renderMapOverlay(q)));
  assert.ok(!html.includes(S.renderMapOverlay(S.wikiCandidate())));
  assert.ok(!M.render(id,{selected,terrainOverlay:false},null,r).includes('data-anville-terrain-cell='));
 }
 }finally{globalThis.V5AnvilleReferenceSurvey=prev}
 assert.equal(M.anvilleExteriorPreview(id,r,{},true,true).points.length,98);
});

test('Interior terrain grids reuse the room drawings and preserve the existing northern movement lattice',()=>{
 const prev=globalThis.V5AnvilleReferenceSurvey;
 try{
 globalThis.V5AnvilleReferenceSurvey=S;
 for(const [room,walk,blocked,unknown,observed] of [['interior-n',39,28,32,14],['interior-sw',22,33,44,0],['interior-se',28,57,14,0]]){
  const q=S.roomCandidate(M.anvilleRoomDrawing(room),M.anvilleNorthLattice(id,room),M.anvilleNorthTileReview(id,room));
  assert.equal(q.map.cells.length,99);
  assert.equal(q.map.cells.filter(c=>c.terrain==='walk').length,walk);
  assert.equal(q.map.cells.filter(c=>c.terrain==='blocked').length,blocked);
  assert.equal(q.map.cells.filter(c=>c.terrain==='unknown').length,unknown);
  assert.equal(q.map.cells.filter(c=>c.observed).length,observed);
  assert.equal(q.map.counts.reviewed,0);
  assert.equal(q.routable,false);
  assert.ok(q.map.cells.every(c=>[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].every(([x,y])=>q.project([c.col+x,c.row+y]).every(Number.isFinite))));
  const overlay=S.renderRoomOverlay(q);
  assert.equal((overlay.match(/data-anville-room-terrain-cell=/g)||[]).length,99);
  const on=M.render(id,{selected:room,terrainOverlay:true},null,r);
  assert.ok(on.includes(overlay));
  assert.ok(on.includes('data-anville-room-terrain-key'));
  assert.ok(!on.includes('data-anville-terrain-cell='));
  assert.ok(!M.render(id,{selected:room,terrainOverlay:false},null,r).includes('data-anville-room-terrain-cell='));
 }
 }finally{globalThis.V5AnvilleReferenceSurvey=prev}
 assert.equal(M.anvilleExteriorPreview(id,r,{},true,true).points.length,98);
});

test('Raised northern surfaces and stairs retain separate trial coordinate planes',()=>{
 const layout=M.anvilleLayout(id,r),qs=S.raisedCandidates(layout);
 assert.equal(qs.length,3);
 assert.equal(qs[0].map.plane,'north-clearing-appearance');
 assert.equal(qs[1].map.plane,'north-paving-appearance');
 assert.equal(qs[2].map.plane,'station-stairs-appearance');
 assert.equal(qs[0].map.cells.length,108);
 assert.equal(qs[1].map.cells.length,91);
 assert.equal(qs[2].map.cells.length,48);
 assert.equal(qs[0].map.cells.filter(c=>c.terrain==='walk').length,31);
 assert.equal(qs[1].map.cells.filter(c=>c.terrain==='walk').length,15);
 assert.ok(qs[2].map.cells.every(c=>c.terrain==='unknown'));
 assert.ok(qs.every(q=>q.map.counts.reviewed===0&&!q.routable&&!q.map.routable));
 assert.equal(S.raisedCandidates(null).length,0);
 const prev=globalThis.V5AnvilleReferenceSurvey;
 try{
 globalThis.V5AnvilleReferenceSurvey=S;
 const north=M.render(id,{selected:'north-grass',terrainOverlay:true},null,r);
 assert.ok(north.includes(S.renderMapOverlay(qs[0])));
 assert.ok(north.includes(S.renderMapOverlay(qs[1])));
 assert.ok(!north.includes(S.renderMapOverlay(qs[2])));
 assert.ok(!north.includes(S.renderMapOverlay(S.wikiCandidate())));
 const station=M.render(id,{selected:'station',terrainOverlay:true},null,r);
 assert.ok(station.includes(S.renderMapOverlay(qs[2])));
 assert.ok(!station.includes(S.renderMapOverlay(qs[0])));
 assert.ok(!M.render(id,{selected:'north-grass',terrainOverlay:false},null,r).includes('data-anville-terrain-cell='));
 }finally{globalThis.V5AnvilleReferenceSurvey=prev}
 const passages=M.anvillePassageReadiness(id,r);
 assert.equal(passages.length,14);
 assert.ok(passages.every(p=>!p.routable));
 assert.equal(M.anvilleExteriorPreview(id,r,{},true,true).points.length,98);
});

test('Conditional house approach uses only the existing terrain mask and never joins the movement components',()=>{
 const grid=S.wikiCandidate(),origin=M.anvilleExteriorCoverage(id,r);
 assert.equal(S.houseApproachCandidate(origin,'unknown'),null);
 assert.equal(S.houseApproachCandidate(null,'rare-candy'),null);
 const prev=globalThis.V5AnvilleReferenceSurvey;
 try{
 globalThis.V5AnvilleReferenceSurvey=S;
 for(const [destination,col] of [['rare-candy',9],['weekend-trades',0]]){
  const q=S.houseApproachCandidate(origin,destination);
  assert.equal(q.start.col,5);assert.equal(q.start.row,-9);
  assert.equal(q.end.col,col);assert.equal(q.end.row,0);
  assert.ok(q.points.length>1&&q.previewOnly&&!q.reviewed&&!q.routable);
  const cells=q.points.map(([x,y])=>grid.map.cells.find(c=>c.col===(x-grid.grid.originX)/grid.grid.pitchX&&c.row===(y-grid.grid.originY)/grid.grid.pitchY));
  assert.ok(cells.every(c=>c?.terrain==='walk'&&c.status==='candidate'));
  assert.ok(M.render(id,{selected:'town',terrainOverlay:true,destination},null,r).includes(S.renderHouseApproach(q)));
  assert.ok(!M.render(id,{selected:'town',terrainOverlay:false,destination},null,r).includes('data-anville-house-approach='));
  assert.ok(!M.render(id,{selected:'station',terrainOverlay:true,destination},null,r).includes('data-anville-house-approach='));
 }
 }finally{globalThis.V5AnvilleReferenceSurvey=prev}
 const p=M.anvilleExteriorPreview(id,r,{start:'north-house-exterior-followup:0,0',end:'south-houses-exterior:0,0'},true,true);
 assert.equal(p.status,'No recorded directed path');
 assert.equal(p.diagnosis.kind,'unjoined-components');
 assert.equal(p.points.length,98);
});
