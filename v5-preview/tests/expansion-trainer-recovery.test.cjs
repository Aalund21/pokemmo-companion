const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function section(id,cols,rows){const g={...T.create(cols,rows),revision:id+'-rev'};g.cells.fill('walk');return {id,owner:'trainer',title:'Cave',region:'Unova',floor:'1F',width:cols*3,height:rows*3,tileGrid:g,markers:[],path:[],reconstruction:{method:'Reviewed gameplay mosaic',revision:g.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows},coverage:Array(cols*rows).fill(1)}}}
function fixture(){const a=section('a',4,4),b=section('b',4,4),d=section('draft',5,5);d.reconstruction.expansion={baseId:'a',baseRevision:'a-rev',sourceId:'b',sourceRevision:'b-rev',baseOffset:{col:1,row:0},sourceOffset:{col:0,row:1},baseCols:4,baseRows:4,sourceCols:4,sourceRows:4,added:63,outsideAdded:63,overlap:81,sharedComplete:9,note:'Reviewed',at:1000};return {a,b,d}}
const add=(m,name,col,row,facing,range)=>{m.tileGrid=T.trainerEdit(m.tileGrid,name,{col,row},facing,range)};
const review=(d,a,b)=>A.expansionAnnotationReview(d,[a,b],T,'trainers');
test('trainer positions, directions and ranges translate as a set; completion does not transfer',()=>{
 const {a,b,d}=fixture();add(b,'Hiker',1,1,'east',2);add(b,'Hiker',2,1,'south',1);b.tileGrid.trainers[0].defeated=true;
 const before=JSON.stringify([a,b,d]),r=review(d,a,b);assert.equal(r.rows[0].status,'Ready for review');assert.deepEqual(r.rows[0].poses,[{col:1,row:2,facing:'east',range:2},{col:2,row:2,facing:'south',range:1}]);assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[r.rows[0].key],false,T));
 const n=A.applyExpansionAnnotations(d,[a,b],[r.rows[0].key],true,T);assert.equal(n.tileGrid.trainers[0].defeated,false);assert.equal(T.trainerRisk(n.tileGrid).has(13),true);assert.equal(review(n,a,b).rows[0].status,'Already present');assert.equal(JSON.stringify([a,b,d]),before);
});
test('unknown terrain, partial image and sightline outside original fail closed',()=>{
 const {a,b,d}=fixture();add(a,'Unknown',0,0,'east',1);d.tileGrid.cells[2]='unknown';add(b,'Partial',0,0,'south',1);b.reconstruction.coverage[4]=.5;add(b,'Outside',3,1,'east',1);
 const r=review(d,a,b);assert.deepEqual(r.rows.map(x=>x.status),['Terrain differs or unknown','Incomplete image evidence','Sightline extends beyond original section']);for(const x of r.rows)assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[x.key],true,T));
});
test('same trainer name with divergent observations blocks recovery, matching duplicates need one selection',()=>{
 const {a,b,d}=fixture();add(a,'Hiker',0,1,'north',1);add(b,'hiker',1,0,'south',1);let r=review(d,a,b);assert.ok(r.rows.every(x=>x.status==='Conflicting source annotations'));
 b.tileGrid.trainers=[];add(b,'Hiker',1,0,'east',1);r=review(d,a,b);assert.ok(r.rows.every(x=>x.status==='Conflicting source annotations'));
 a.tileGrid.trainers=[];add(a,'Hiker',0,1,'east',1);r=review(d,a,b);assert.ok(r.rows.every(x=>x.status==='Ready for review'));assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],r.rows.map(x=>x.key),true,T));b.tileGrid.trainers[0].poses[0].range=2;assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[r.rows[1].key],true,T));
});