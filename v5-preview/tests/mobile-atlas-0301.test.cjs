const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js');
test('terrain runs preserve every classified tile and arrow, never merge across rows',()=>{
 const cells=['walk','walk','unknown','north','north','walk','walk','walk','unknown','south'],q=A.terrainOverlayRuns(cells,5,2);
 assert.deepEqual(q.runs,[{row:0,col:0,length:2,terrain:'walk'},{row:0,col:3,length:2,terrain:'north'},{row:1,col:0,length:3,terrain:'walk'},{row:1,col:4,length:1,terrain:'south'}]);assert.deepEqual(q.directions,[{col:3,row:0,terrain:'north'},{col:4,row:0,terrain:'north'},{col:4,row:1,terrain:'south'}]);
 const restored=Array(cells.length).fill('unknown');for(const r of q.runs)for(let c=r.col;c<r.col+r.length;c++)restored[r.row*5+c]=r.terrain;assert.deepEqual(restored,cells);
});
test('large unknown and uniform grids avoid a per-cell fill element',()=>{
 const empty=A.terrainOverlayRuns(Array(40000).fill('unknown'),200,200),uniform=A.terrainOverlayRuns(Array(40000).fill('walk'),200,200);
 assert.equal(empty.runs.length,0);assert.equal(uniform.runs.length,200);assert.equal(empty.gridLines,402);assert.equal(uniform.directions.length,0);
 assert.throws(()=>A.terrainOverlayRuns([],200,200));assert.throws(()=>A.terrainOverlayRuns(Array(201).fill('walk'),201,1));
});
test('mixed obstacle and portal terrain preserved, source array unchanged',()=>{
 const cells=['cut-tree','smash-rock','walk','Entrance','surf','blocked'],before=JSON.stringify(cells),q=A.terrainOverlayRuns(cells,3,2);assert.deepEqual(q.runs.map(r=>r.terrain),cells);assert.equal(JSON.stringify(cells),before);
});
