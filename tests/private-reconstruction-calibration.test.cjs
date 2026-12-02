const test=require('node:test'),assert=require('node:assert/strict'),L=require('../v5-preview/v5-private-atlas-link.js'),A=require('../v5-preview/v5-atlas.js'),T=require('../v5-preview/v5-tile-path.js');
function fixture(){
 const ref={routeId:'kanto:test',file:'test.pdf',page:1,object:2,label:'1F',width:32,height:32,confirmed:true};ref.key=JSON.stringify([ref.routeId,ref.file,ref.page,ref.object,ref.label,ref.width,ref.height]);
 const m={id:'m',width:32,height:32,blob:new Blob(['a']),visualReference:ref};
 const panel={width:32,height:32,sha256:'0'.repeat(64),grid:{x:0,y:0,size:16,cols:2,rows:2,labels:['floor','floor','unknown','wall']},landmarks:[]};
 return {m,panel,b:{id:m.id,blob:m.blob,panel}};
}
test('candidate alignment creates only unknown full-image tiles after explicit review',()=>{const {m,panel,b}=fixture();assert.equal(L.calibration(panel).full,true);assert.equal(L.calibration(panel).unknown,1);const p=L.alignment(b,m,A,T);assert.throws(()=>A.applyVisualGrid(m,p,{confirmed:false,note:'review',revision:'1'},T));const next=A.applyVisualGrid(m,p,{confirmed:true,note:'reviewed boundaries',revision:'1'},T);assert.deepEqual(next.tileGrid.cells,Array(4).fill('unknown'));assert.throws(()=>L.alignment(b,next,A,T),/protected/);assert.throws(()=>L.alignment(b,{...m,blob:new Blob(['b'])},A,T),/checksum/);});
test('offset and cropped grids retain exact overlay coordinates but cannot become full-image navigation grids',()=>{const {m,panel,b}=fixture();panel.grid={x:8,y:0,size:16,cols:1,rows:2,labels:['floor','wall']};assert.deepEqual([L.calibration(panel).x,L.calibration(panel).right],[8,8]);assert.deepEqual(L.lines(panel)[0],[250,0,250,1000]);assert.throws(()=>L.alignment(b,m,A,T),/offset/);});
test('review highlights only unknown matching cells with current confirmed grid and no terrain mutations',()=>{const {m,b}=fixture(),p=L.alignment(b,m,A,T),next=A.applyVisualGrid(m,p,{confirmed:true,note:'review',revision:'1'},T);next.tileGrid.cells[1]='blocked';const x=L.candidateSelection(b,next,{left:0,top:0,right:1,bottom:1,label:'floor'},A,T);assert.deepEqual(x.indices,[0]);assert.equal(x.known,1);assert.equal(next.tileGrid.cells[0],'unknown');assert.throws(()=>L.candidateSelection(b,next,{left:0,top:0,right:1,bottom:1,label:'unknown'},A,T));assert.equal(L.reviewable(b,{...next,tileGrid:{...next.tileGrid,revision:'2'}},A,T),null);});

test('private candidate review requires explicit individually checked cells and never overwrites known terrain',()=>{
 const {m,b}=fixture(),p=L.alignment(b,m,A,T),next=A.applyVisualGrid(m,p,{confirmed:true,note:'observed alignment',revision:'1'},T);
 const input={left:0,top:0,right:1,bottom:1,label:'floor'},draft={input,selection:L.candidateSelection(b,next,input,A,T)};
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[0],terrain:'walk',confirmed:false},A,T));
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[2],terrain:'walk',confirmed:true},A,T));
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[0,0],terrain:'walk',confirmed:true},A,T));
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[0],terrain:'unknown',confirmed:true},A,T));
 const updated=L.reviewedSelection(b,next,draft,{indices:[1],terrain:'blocked',confirmed:true},A,T);
 assert.deepEqual(updated.cells,['unknown','blocked','unknown','unknown']);
 assert.deepEqual(next.tileGrid.cells,Array(4).fill('unknown'));
 assert.throws(()=>L.reviewedSelection(b,{...next,tileGrid:updated},draft,{indices:[0],terrain:'walk',confirmed:true},A,T),/changed/);
 assert.throws(()=>L.reviewedSelection(b,{...next,blob:new Blob(['b'])},draft,{indices:[0],terrain:'walk',confirmed:true},A,T));
});
