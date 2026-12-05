const test=require('node:test'),a=require('node:assert/strict'),M=require('../v5-preview/v5-private-review.js');
const source={region:'Unova',area:'Synthetic',label:'1F',file:'Synthetic.pdf',page:1,object:2,width:20,height:19,sha256:'a'.repeat(64)};
const base={panels:[{...source,id:M.identity(source)}]};
const packet=()=>({schema:'private-unova-map-evidence-v1',panels:[{source:{...source},tile_verified:false,passages_verified:false,surfaces:[{appearance:'Visible floor',collision:'unknown',elevation:'unverified',polygon:[[0,0],[19,0],[19,18]]}],landmarks:[{id:'a',appearance:'Door graphic',pixel:[19,18],identity_verified:false,destination:null}],visual_blocks:{block_px:10,cells:[[0,0,'unknown'],[10,10,'visible']]}}]});
test('private surface review binds to exact source and cannot enable navigation',()=>{const raw=packet(),before=JSON.stringify(base);const x=M.evidence(raw,base);a.equal(x.byPanel.size,1);a.equal(x.regions,1);a.equal(x.blocks,2);a.equal(x.landmarks,1);a.equal(x.navigationVerified,false);a.equal(JSON.stringify(base),before);raw.panels[0].surfaces[0].polygon[0][0]=5;a.equal(x.byPanel.get(M.identity(source)).surfaces[0].polygon[0][0],0)});
test('reject stale identity, wrong floor, duplicate source and navigation claims',()=>{for(const change of [p=>p.source.sha256='b'.repeat(64),p=>p.source.label='2F',p=>p.tile_verified=true,p=>p.passages_verified=true,p=>p.surfaces[0].collision='walk',p=>p.landmarks[0].destination='2F',p=>p.landmarks[0].identity_verified=true,p=>p.surfaces[0].polygon[0]=[20,0],p=>p.visual_blocks.cells.push([10,10,'water'])]){const x=packet();change(x.panels[0]);a.throws(()=>M.evidence(x,base))}const x=packet();x.panels.push(x.panels[0]);a.throws(()=>M.evidence(x,base))});

test('regional surface packets preserve separate areas and exact source identity',()=>{
 const other={...source,region:'Sinnoh',area:'Synthetic mountain',sha256:'b'.repeat(64)};
 const multi=packet();multi.schema='private-map-surface-evidence-v1';multi.panels.push({...packet().panels[0],source:other});
 const local={panels:[...base.panels,{...other,id:M.identity(other)}]};
 const attached=M.evidence(multi,local);a.equal(attached.byPanel.size,2);
 a.deepEqual(M.evidenceCoverage(local,attached),[{region:'Unova',panels:1,reviewed:1,outlines:1,blocks:2,landmarks:1},{region:'Sinnoh',panels:1,reviewed:1,outlines:1,blocks:2,landmarks:1}]);
 a.equal(M.evidenceCoverage(local,null)[1].reviewed,0);
 multi.schema='private-unova-map-evidence-v1';a.throws(()=>M.evidence(multi,local));
});

test('identical imported grid overlay is recognized; shifted, altered or partial copies are not',()=>{
 const p={...source,grid:{x:0,y:0,size:10,cols:2,rows:1,labels:['a','b']}},r={visual:{size:10,cells:[[10,0,'b'],[0,0,'a']]}};
 a.equal(M.sameVisualGrid(p,r),true);
 a.equal(M.sameVisualGrid(p,{visual:{size:10,cells:[[0,0,'b'],[10,0,'a']]}}),false);
 a.equal(M.sameVisualGrid(p,{visual:{size:10,cells:[[0,0,'a']]}}),false);
 a.equal(M.sameVisualGrid({...p,grid:{...p.grid,x:1}},r),false);
});
test('surface inspection reports overlaps and source blocks, not walkability',()=>{
 const r=M.evidence(packet(),base).byPanel.get(M.identity(source));
 const result=M.evidenceAt(source,r,19,18);
 a.deepEqual(result.surfaces,['Visible floor']);a.equal(result.block,'visible');a.deepEqual(result.marks,['Door graphic']);
 a.deepEqual(M.evidenceAt(source,r,-1,0),{surfaces:[],block:null,marks:[]});
 a.deepEqual(M.evidenceAt(source,r,0,18).surfaces,[]);
});

test('offset candidate grid copies remain bound to the original image coordinates',()=>{
 const raw=packet(),sourceGrid={x:8,y:3,size:10,cols:1,rows:1,labels:['visible']};
 const local={panels:[{...base.panels[0],grid:sourceGrid}]};
 raw.panels[0].visual_blocks={block_px:10,origin_x:8,origin_y:3,cells:[[8,3,'visible']]};
 const x=M.evidence(raw,local).byPanel.get(M.identity(source));
 a.equal(M.sameVisualGrid(local.panels[0],x),true);
 a.equal(M.evidenceAt(source,x,8,3).block,'visible');a.equal(M.evidenceAt(source,x,7,3).block,null);
 raw.panels[0].visual_blocks.cells=[[9,3,'visible']];a.throws(()=>M.evidence(raw,local));
 raw.panels[0].visual_blocks.cells=[[8,3,'visible']];raw.panels[0].visual_blocks.origin_x=18;a.throws(()=>M.evidence(raw,local));
 raw.panels[0].visual_blocks.origin_x=-1;a.throws(()=>M.evidence(raw,local));
 raw.panels[0].visual_blocks.origin_x=8;raw.panels[0].visual_blocks.origin_y=19;a.throws(()=>M.evidence(raw,local));
});

test('calibration worksheet keeps exact image origins and all gameplay cells unknown',()=>{
 const p={...source,grid:{x:2,y:3,size:4,cols:3,rows:2,labels:['floor','floor','wall','floor','wall','floor']}};
 const w=M.calibrationWorksheet(p);a.equal(w.navigationVerified,false);a.equal(w.cells.length,6);a.deepEqual(w.cells[5].pixel,[10,7]);a.ok(w.cells.every(c=>c.terrain==='unknown'&&!c.verified));a.equal(M.identity(w.source),M.identity(p));
 const q=M.captureWalk(p,'floor',{col:1,row:1});a.equal(q.hypothesis.reachableCandidates,3);a.equal(q.hypothesis.matching,4);a.deepEqual(q.hypothesis.unvisited,[{col:3,row:2}]);a.equal(q.hypothesis.moves,4);a.equal(q.hypothesis.verified,false);a.deepEqual(q.hypothesis.steps[0],q.hypothesis.steps.at(-1));
 for(let i=1;i<q.hypothesis.steps.length;i++){const b=q.hypothesis.steps[i-1],c=q.hypothesis.steps[i];a.equal(Math.abs(b.col-c.col)+Math.abs(b.row-c.row),1);a.equal(p.grid.labels[(c.row-1)*3+c.col-1],'floor')}
 a.throws(()=>M.captureWalk(p,'floor',{col:3,row:1}));a.throws(()=>M.captureWalk(p,'unknown',{col:1,row:1}));a.throws(()=>M.captureWalk({...p,grid:null},'floor',{col:1,row:1}));
});

test('movement observations preserve directional conflicts, room state and source identity without enabling navigation',()=>{
 const p={...source,grid:{x:2,y:3,size:4,cols:3,rows:2,labels:['floor','floor','wall','floor','wall','floor']}},w=M.calibrationWorksheet(p);
 const raw={schema:'private-map-movement-review-v1',source:w.source,grid:w.grid,alignmentConfirmed:true,alignmentEvidence:'Clip A 0–5s',state:'Before puzzle',observations:[{from:{col:1,row:1},to:{col:2,row:1},outcome:'Moved',reference:'Clip A 6s',note:'One step east'},{from:{col:2,row:1},to:{col:3,row:1},outcome:'Blocked',reference:'Clip A 7s',note:'Stayed in place'},{from:{col:2,row:1},to:{col:3,row:1},outcome:'Moved',reference:'Clip A 9s',note:'Moved later'}]};
 const q=M.movementReview(p,raw);a.equal(q.conflicts,1);a.equal(q.directions.length,2);a.equal(q.occupied,3);a.equal(q.unobserved,3);a.equal(q.navigationVerified,false);a.deepEqual(q.packet,raw);
 a.throws(()=>M.movementReview(p,{...raw,alignmentConfirmed:false}));
 a.throws(()=>M.movementReview(p,{...raw,grid:{...raw.grid,x:3}}));
 a.throws(()=>M.movementReview(p,{...raw,source:{...raw.source,sha256:'b'.repeat(64)}}));
 a.throws(()=>M.movementReview(p,{...raw,observations:[...raw.observations,raw.observations[0]]}));
 a.throws(()=>M.movementReview(p,{...raw,observations:[{...raw.observations[0],to:{col:3,row:2}}]}));
});

test('movement imports merge exact state, preserve conflicts and reject an entire invalid bundle',()=>{
 const p={...source,grid:{x:2,y:3,size:4,cols:3,rows:2,labels:['floor','floor','wall','floor','wall','floor']}},w=M.calibrationWorksheet(p);
 const raw={schema:'private-map-movement-review-v1',source:w.source,grid:w.grid,alignmentConfirmed:true,alignmentEvidence:'Clip A 0–5s',state:'Before puzzle',observations:[{from:{col:1,row:1},to:{col:2,row:1},outcome:'Moved',reference:'Clip A 6s',note:'One step east'}]};
 const one=M.movementImport({panels:[p]},raw),id=M.identity(p);a.equal(one.get(id).occupied,2);
 const duplicate=M.movementImport({panels:[p]},raw,one);a.equal(duplicate.get(id).packet.observations.length,1);
 const blocked={...raw,observations:[{...raw.observations[0],outcome:'Blocked',reference:'Clip B 2s',note:'Stopped'}]};
 const both=M.movementImport({panels:[p]},blocked,one);a.equal(both.get(id).conflicts,1);a.equal(one.get(id).conflicts,0);
 const cells=M.movementCoverage(p,both.get(id));a.equal(cells[0].observedOccupancy,true);a.equal(cells[0].conflict,true);a.equal(cells[1].observedOccupancy,true);a.equal(cells[1].conflict,true);a.equal(cells.filter(c=>c.observedOccupancy).length,both.get(id).occupied);a.ok(cells.every(c=>c.terrain==='unknown'&&!c.verified));
 a.throws(()=>M.movementImport({panels:[p]},{...raw,state:'After puzzle'},one));a.throws(()=>M.movementImport({panels:[p]},{schema:'private-map-movement-bundle-v1',reviews:[raw,raw]},one));
 a.throws(()=>M.movementImport({panels:[p]},{...raw,source:{...raw.source,sha256:'b'.repeat(64)}},one));
 a.equal(one.get(id).packet.observations.length,1);
});
