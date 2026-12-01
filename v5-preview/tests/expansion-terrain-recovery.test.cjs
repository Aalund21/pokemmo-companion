const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function section(id,cols,rows){const g={...T.create(cols,rows),revision:id+'-rev'};return {id,owner:'trainer',title:'Cave',region:'Unova',floor:'1F',width:cols*3,height:rows*3,tileGrid:g,markers:[],path:[],reconstruction:{method:'Reviewed gameplay mosaic',revision:g.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows},coverage:Array(cols*rows).fill(1)}}}
function fixture(){const a=section('a',4,4),b=section('b',4,4),d=section('draft',5,5);d.reconstruction.expansion={baseId:'a',baseRevision:'a-rev',sourceId:'b',sourceRevision:'b-rev',baseOffset:{col:1,row:0},sourceOffset:{col:0,row:1},baseCols:4,baseRows:4,sourceCols:4,sourceRows:4,added:63,outsideAdded:63,overlap:81,sharedComplete:9,note:'Reviewed',at:1000};return {a,b,d}}
const review=(d,a,b)=>A.expansionAnnotationReview(d,[a,b],T,true);
test('translated terrain requires explicit selection and preserves original sections and dynamic state',()=>{
 const {a,b,d}=fixture();b.tileGrid.cells[12]='cut-tree';b.tileGrid=T.obstacleEdit(b.tileGrid,{col:0,row:3},{mode:'permanent',replacement:'walk',note:'cleared'},1000);
 b.tileGrid.cells[13]='surf';d.tileGrid.cells[24]='blocked';const before=JSON.stringify([a,b,d]),r=review(d,a,b);assert.equal(r.rows.length,2);assert.deepEqual(r.rows[0].to,{col:0,row:4});assert.equal(r.rows[0].status,'Ready for review');
 assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[r.rows[0].key],false,T));
 const n=A.applyExpansionAnnotations(d,[a,b],[r.rows[0].key],true,T);assert.equal(n.tileGrid.cells[20],'cut-tree');assert.equal(n.tileGrid.cells[21],'unknown');assert.equal(n.tileGrid.cells[24],'blocked');assert.equal(n.tileGrid.obstacles,undefined);assert.equal(n.tileGrid.revision,d.tileGrid.revision);assert.equal(JSON.stringify([a,b,d]),before);assert.equal(review(n,a,b).rows.length,1);
});
test('source disagreements, partial coverage, changed source and existing terrain block transfer',()=>{
 const {a,b,d}=fixture();a.tileGrid.cells[4]='walk';b.tileGrid.cells[1]='grass';b.tileGrid.cells[12]='surf';b.reconstruction.coverage[12]=0.5;b.tileGrid.cells[13]='blocked';d.tileGrid.cells[21]='walk';
 const r=review(d,a,b);assert.deepEqual(r.rows.map(x=>x.status),['Conflicting source annotations','Conflicting source annotations','Incomplete image evidence','Conflicting draft terrain']);for(const x of r.rows)assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[x.key],true,T));
 b.tileGrid.cells[14]='grass';const x=review(d,a,b).rows.find(x=>x.label==='grass'&&x.from.row===3);b.tileGrid.cells[14]='walk';assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[x.key],true,T));
});
test('duplicate matching source candidates require one choice; missing original cannot authorize transfer',()=>{
 const {a,b,d}=fixture();a.tileGrid.cells[4]='grass';b.tileGrid.cells[1]='grass';const r=review(d,a,b);assert.equal(r.rows.length,2);assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],r.rows.map(x=>x.key),true,T));assert.throws(()=>A.applyExpansionAnnotations(d,[b],[r.rows[0].key],true,T));assert.equal(A.applyExpansionAnnotations(d,[a,b],[r.rows[0].key],true,T).tileGrid.cells[6],'grass');
});