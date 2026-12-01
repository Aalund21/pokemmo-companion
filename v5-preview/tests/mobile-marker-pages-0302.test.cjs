const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js');
test('marker pages retain source indices after filtering; all matches remain accessible',()=>{
 const rows=Array.from({length:125},(_,i)=>({label:'Marker '+i,kind:i%2?'Item':'NPC',collected:i%4===1,required:i%5===0}));
 const p=A.markerPage(rows,{kind:'Item',page:1});assert.equal(p.total,62);assert.equal(p.pages,3);assert.equal(p.rows[0].index,61);assert.equal(p.rows[0].marker,rows[61]);assert.deepEqual(A.markerPage(rows,{kind:'Item',page:2}).rows.map(x=>x.index),[121,123]);
 assert.deepEqual(A.markerPage(rows,{kind:'Item',query:'marker 121',status:'collected'}).rows.map(x=>x.index),[121]);assert.equal(rows.length,125);
});
test('pagination clamps invalid and out-of-range pages without dropping records',()=>{
 const rows=Array.from({length:100},(_,i)=>i);assert.equal(A.atlasPage(rows,Infinity).index,0);assert.equal(A.atlasPage(rows,-1).index,0);assert.deepEqual(A.atlasPage(rows,99).rows,rows.slice(90));assert.equal(A.atlasPage([],9).pages,1);assert.throws(()=>A.atlasPage(rows,0,0));
});
test('trainer risk runs preserve exact union, do not cross rows, and deduplicate',()=>{
 const q=A.riskOverlayRuns([9,1,2,3,4,4,5,6,10],5,3);assert.deepEqual(q,[{row:0,col:1,length:4},{row:1,col:0,length:2},{row:1,col:4,length:1},{row:2,col:0,length:1}]);
 const expanded=q.flatMap(r=>Array.from({length:r.length},(_,i)=>r.row*5+r.col+i));assert.deepEqual(expanded,[1,2,3,4,5,6,9,10]);assert.throws(()=>A.riskOverlayRuns([15],5,3));
 const full=A.riskOverlayRuns(Array.from({length:40000},(_,i)=>i),200,200);assert.equal(full.length,200);
});
