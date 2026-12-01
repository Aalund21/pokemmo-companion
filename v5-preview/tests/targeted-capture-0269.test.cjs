const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js');
test('exact row spans do not include holes or unrelated tiles',()=>{
 const map={id:'test',region:'Kanto',title:'Example',floor:'1F',tileGrid:{cols:3,rows:3,cells:['unknown','unknown','blocked','unknown','blocked','blocked','unknown','unknown','unknown'],portals:[],revision:'r1'}};
 const q=A.captureQueue(map,{observed:[]},{validate:g=>g});
 assert.equal(q.tasks.length,1);assert.equal(q.tasks[0].count,6);
 assert.deepEqual(q.tasks[0].tileSpans,[{row:1,from:1,to:2},{row:2,from:1,to:1},{row:3,from:1,to:3}]);
 assert.match(A.captureText(q),/Kanto \/ Example \/ 1F/);assert.match(A.captureText(q),/Row 2: column 1/);assert.match(A.captureText(q),/r1/);
});
test('source image candidates cannot become calibrated tiles',()=>{
 const r={id:'hoenn:test',region:'Hoenn',name:'Test',visualMapEvidence:{panelDetails:[{id:'p1',label:'4F',width:100,height:80,landmarks:[{label:'Stairs',x:20,y:30,kind:'stairs'},{label:'Bad',x:100,y:30,kind:'stairs'}]}]}};
 const q=A.landmarkRequests(r);assert.equal(q.length,1);assert.equal(q[0].tile,null);assert.equal(q[0].sourcePixel.x,20);assert.match(q[0].instruction,/destination/);assert.deepEqual(A.landmarkRequests({}),[]);
});
