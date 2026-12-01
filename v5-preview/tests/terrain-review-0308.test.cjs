const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),R=require('../v5-recognition.js');
test('atomic terrain review matches individual edits and keeps unrelated map state',()=>{
 const g=T.create(100,100);g.cells[9999]='walk';g.start={col:99,row:99};g.portals=[{col:99,row:99,kind:'Exit',label:'Exit'}];
 const scan={candidates:Array.from({length:400},(_,i)=>({col:i%100,row:Math.floor(i/100),label:i%2?'grass':'walk'}))},ids=scan.candidates.map((_,i)=>i);
 const before=JSON.stringify(g),next=T.applyReviewedTerrain(g,scan,ids,true),prior=R.applyTerrainCandidates(g,scan,ids,T.edit);
 assert.deepEqual(next,prior);assert.equal(JSON.stringify(g),before);assert.equal(next.cells.filter(x=>x!=='unknown').length,401);assert.deepEqual(next.portals,g.portals);
});
test('invalid or stale candidate aborts whole batch without changing source grid',()=>{
 const g=T.create(4,2),scan={candidates:[{col:0,row:0,label:'walk'},{col:1,row:0,label:'grass'},{col:0,row:0,label:'blocked'},{col:5,row:0,label:'walk'},{col:2,row:0,label:'unknown'}]};g.cells[1]='blocked';const before=JSON.stringify(g);
 for(const ids of [[0,1],[0,2],[0,3],[0,4],[0,0],[],[99]])assert.throws(()=>T.applyReviewedTerrain(g,scan,ids,true));assert.throws(()=>T.applyReviewedTerrain(g,scan,[0],false));assert.equal(JSON.stringify(g),before);
 assert.equal(T.applyReviewedTerrain(g,scan,[0],true).cells[0],'walk');
});
test('unselected or merely suggested tiles stay unknown and cannot create a route',()=>{
 const g=T.create(3,1);g.cells=['walk','unknown','walk'];g.start={col:0,row:0};g.end={col:2,row:0};const scan={candidates:[{col:1,row:0,label:'walk'}]};
 assert.equal(T.find(g).steps.length,0);assert.equal(T.find(T.applyReviewedTerrain(g,scan,[0],true)).steps.length,3);assert.equal(g.cells[1],'unknown');
});