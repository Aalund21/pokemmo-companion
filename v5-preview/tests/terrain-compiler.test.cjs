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
 assert.equal(q.cells.length,621);assert.deepEqual(q.counts,{reviewed:0,candidate:132,unknown:485,conflict:4});
 assert.equal(q.complete,false);assert.equal(q.routable,false);
 assert.ok(C.asGrid(q).cells.every(x=>x==='unknown'));
});
