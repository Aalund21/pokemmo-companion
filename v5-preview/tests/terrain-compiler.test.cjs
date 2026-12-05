const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-terrain-compiler.js'),M=require('../v5-built-in-area-maps.js');
const spec={areaId:'test:town',plane:'ground',minCol:-2,minRow:0,cols:8,rows:6};
const rect=(id,terrain,x,y,w,h,reviewed=false)=>({id,source:'synthetic review',terrain,points:[[x-.49,y-.49],[x+w-.51,y-.49],[x+w-.51,y+h-.51],[x-.49,y+h-.51]],reviewed,confirmed:reviewed});
test('Bulk polygon fill, candidate routing, strict grid isolation and coordinates',()=>{
 const q=C.compile({...spec,polygons:[rect('floor','walk',-2,0,8,6)]});
 assert.equal(q.counts.candidate,48);assert.equal(q.counts.reviewed,0);assert.equal(q.routable,false);
 assert.ok(C.asGrid(q).cells.every(x=>x==='unknown'));
 const p=C.preview(q,{col:-2,row:0},{col:5,row:5});
 assert.equal(p.steps.length,13);assert.equal(p.candidateCount,13);assert.equal(p.previewOnly,true);
 assert.ok(p.steps.slice(1).every((v,i)=>Math.abs(v.col-p.steps[i].col)+Math.abs(v.row-p.steps[i].row)===1));
});
test('Obstacle overlaps and conflicting standing evidence are review targets, never guessed clear',()=>{
 const q=C.compile({...spec,polygons:[rect('floor','walk',-2,0,8,6),rect('wall','blocked',1,0,1,6)],observed:[{col:1,row:1,source:'walk sample'}]});
 assert.equal(q.counts.conflict,6);assert.equal(q.reviewTargets.length,6);
 assert.equal(C.preview(q,{col:-2,row:0},{col:5,row:5}).steps.length,0);
 assert.ok(q.cells.find(c=>c.col===1&&c.row===1).observed);
});
test('Explicit corrections resolve exceptions but cannot silently contradict standing evidence',()=>{
 const q=C.compile({...spec,polygons:[rect('floor','walk',-2,0,8,6)],observed:[{col:0,row:0,source:'standing'}],corrections:[{col:0,row:0,terrain:'blocked',source:'obstruction claim',confirmed:true},{col:1,row:0,terrain:'walk',source:'reviewed floor',confirmed:true}]});
 assert.equal(q.counts.conflict,1);assert.equal(q.counts.reviewed,1);
 assert.equal(C.asGrid(q).cells.filter(x=>x==='walk').length,1);
});
test('Existing terrain access and encounter avoidance are reused',()=>{
 const q=C.compile({...spec,rows:1,polygons:[rect('a','walk',-2,0,2,1),rect('water','surf',0,0,3,1),rect('b','walk',3,0,3,1)]});
 assert.equal(C.preview(q,{col:-2,row:0},{col:5,row:0}).steps.length,0);
 assert.equal(C.preview(q,{col:-2,row:0},{col:5,row:0},{unlocked:['Surf']}).steps.length,8);
 assert.equal(C.preview(q,{col:-2,row:0},{col:5,row:0},{unlocked:['Surf'],avoidEncounters:true}).steps.length,0);
});
test('Invalid or unconfirmed edits are rejected',()=>{
 assert.throws(()=>C.compile({...spec,plane:''}));
 assert.throws(()=>C.compile({...spec,corrections:[{col:0,row:0,terrain:'walk',source:'test'}]}));
 assert.throws(()=>C.compile({...spec,observed:[{col:999,row:0,source:'test'}]}));
});
test('Anville pilot bulk maps existing appearance polygons, without claiming collision certification',()=>{
 const id='unova:anville-town',q=C.anvillePilot(M.anvilleExteriorCoverage(id,{id}));
 assert.equal(q.cells.length,621);assert.deepEqual(q.counts,{reviewed:0,candidate:132,unknown:484,conflict:5});
 assert.equal(q.complete,false);assert.equal(q.routable,false);
 assert.ok(C.asGrid(q).cells.every(x=>x==='unknown'));
});

test('Thin obstacle masks are detected between footprint samples and do not turn ordinary floor overlap into conflict',()=>{
 const fence={id:'thin-fence',source:'synthetic footprint',layer:'obstacle',terrain:'blocked',points:[[.16,-.49],[.18,-.49],[.18,5.49],[.16,5.49]]};
 const q=C.compile({...spec,polygons:[rect('floor','walk',-2,0,8,6),fence]});
 assert.equal(q.cells.filter(p=>p.terrain==='blocked').length,6);assert.equal(q.counts.conflict,0);
 assert.equal(C.preview(q,{col:-2,row:0},{col:5,row:5}).steps.length,0);
 const conflict=C.compile({...spec,polygons:[rect('floor','walk',-2,0,8,6),fence],observed:[{col:0,row:2,source:'standing'}]});
 assert.equal(conflict.counts.conflict,1);assert.equal(conflict.reviewGroups[0].observed,1);
 assert.equal(C.asGrid(conflict,true).cells[2*8+2],'unknown');
});
test('Concave floor notch and grouped missing regions are retained instead of silently filling holes',()=>{
 const q=C.compile({...spec,cols:3,rows:3,minCol:0,polygons:[{id:'notched',source:'synthetic',terrain:'walk',points:[[-.49,-.49],[2.49,-.49],[2.49,2.49],[.16,2.49],[.16,.05],[.12,.05],[.12,2.49],[-.49,2.49]]}]});
 assert.equal(q.cells.find(p=>p.col===0&&p.row===1).status,'unknown');
 assert.equal(q.reviewGroups.reduce((n,g)=>n+g.count,0),q.counts.unknown+q.counts.conflict);
 assert.ok(q.reviewGroups.every(g=>g.points.length===g.count));
});
test('Pilot controls reject invalid and blocked endpoints and render a candidate route',()=>{
 const q=C.compile({...spec,polygons:[rect('floor','walk',-2,0,8,6),{...rect('wall','blocked',1,2,1,1),layer:'obstacle'}]});
 let s=C.action(q,null,'pick','-2,0');
 assert.deepEqual(s.start,{col:-2,row:0});assert.equal(s.mode,'end');
 assert.equal(C.action(q,s,'pick','1,2'),null);
 s=C.action(q,s,'pick','5,5');assert.deepEqual(s.end,{col:5,row:5});
 assert.ok(C.renderPilot(q,s).includes('data-terrain-pilot-path'));
 assert.ok(C.renderPilot(q,s).includes('12 movements'));
 assert.equal(C.action(q,s,'pick','99,99'),null);
 assert.deepEqual(C.action(q,s,'swap','').start,{col:5,row:5});
 assert.equal(C.action(q,s,'clear','').start,null);
 assert.equal(C.preview(q,null,null).steps.length,0);
});
test('Anville pilot groups cover every unresolved tile and browser renderer is isolated to exterior',()=>{
 const id='unova:anville-town',route={id},q=C.anvillePilot(M.anvilleExteriorCoverage(id,route));
 assert.equal(q.reviewGroups.length,6);assert.deepEqual(q.reviewGroups.filter(g=>g.status==='conflict').map(g=>g.count),[4,1]);
 assert.equal(q.reviewGroups.reduce((n,g)=>n+g.count,0),489);
 const old=globalThis.V5TerrainCompiler;globalThis.V5TerrainCompiler=C;
 try{
  assert.ok(M.render(id,{selected:'town'},null,route).includes('data-terrain-pilot'));
  assert.ok(!M.render(id,{selected:'interior-sw'},null,route).includes('data-terrain-pilot'));
 }finally{if(old===undefined)delete globalThis.V5TerrainCompiler;else globalThis.V5TerrainCompiler=old}
});

test('Rectangle brush drafts many tiles at once, supports undo and cannot certify or overwrite reviewed terrain',()=>{
 const initial=C.compile({...spec,polygons:[rect('known','walk',-2,0,1,1,true)],observed:[{col:0,row:1,source:'standing'}]});
 let state=C.action(initial,null,'edit','');
 state=C.action(initial,state,'brush','blocked');
 state=C.action(initial,state,'pick','1,2');
 state=C.action(initial,state,'pick','-2,0');
 assert.ok(C.renderPilot(initial,state).includes('data-terrain-paint-selection'));
 state=C.action(initial,state,'paint','');
 assert.equal(state.stamps.length,1);
 assert.deepEqual([state.stamps[0].left,state.stamps[0].top,state.stamps[0].right,state.stamps[0].bottom],[-2,0,1,2]);
 const q=C.compile({...spec,polygons:[rect('known','walk',-2,0,1,1,true)],observed:[{col:0,row:1,source:'standing'}],proposals:state.stamps});
 assert.equal(q.counts.reviewed,1);assert.equal(q.counts.conflict,1);
 assert.equal(q.cells.filter(c=>c.terrain==='blocked').length,10);
 assert.equal(C.asGrid(q).cells.filter(c=>c==='blocked').length,0);
 assert.equal(C.action(q,state,'undo','').stamps.length,0);
 assert.equal(C.action(q,state,'reset-draft','').stamps.length,0);
 assert.equal(C.action(q,state,'paint',''),null);
});
test('Anville draft rectangles redraw from stored local state and candidate counts update',()=>{
 const id='unova:anville-town',route={id},coverage=M.anvilleExteriorCoverage(id,route),q=C.anvillePilot(coverage);
 let state=C.action(q,null,'edit','');
 state=C.action(q,state,'pick','-7,-15');state=C.action(q,state,'pick','-3,-11');
 state=C.action(q,state,'paint','');
 const updated=C.anvillePilot(coverage,state.stamps);
 assert.equal(updated.cells.filter(c=>c.drafted).length,25);
 assert.equal(updated.counts.reviewed,0);
 const old=globalThis.V5TerrainCompiler;globalThis.V5TerrainCompiler=C;
 try{
  const h=M.render(id,{selected:'town',terrainPilot:state},null,route);
  assert.ok(h.includes('data-terrain-draft-editor'));assert.ok(h.includes('1/40 draft rectangles'));
  assert.ok(h.includes(updated.counts.candidate+' candidate'));
 }finally{if(old===undefined)delete globalThis.V5TerrainCompiler;else globalThis.V5TerrainCompiler=old}
});
