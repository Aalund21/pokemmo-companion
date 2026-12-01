const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function section(id,ox,oy,cols,rows,opaque=()=>true){const width=cols*3,height=rows*3,g={...T.create(cols,rows),revision:id+'-rev'},pixels=new Uint8ClampedArray(width*height*4),coverage=[];
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const known=opaque(x,y);coverage.push(known?1:0);for(let j=0;j<3;j++)for(let i=0;i<3;i++)pixels.set([50+(x+ox)*13+i,60+(y+oy)*19+j,80+i*5,known?255:0],((y*3+j)*width+x*3+i)*4)}
 return {map:{id,owner:'trainer',region:'Unova',title:'Cave',floor:'1F',width,height,markers:[],path:[],tileGrid:g,reconstruction:{method:'Reviewed gameplay mosaic',revision:g.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows},coverage}},pixels}
}
const input={baseCol:0,baseRow:1,sourceCol:1,sourceRow:0,confirmed:true,note:'Verified shared physical tile',id:'new',revision:'new-rev',now:1000};
test('signed expansion creates distinct draft and preserves original geometry and base terrain',()=>{
 const a=section('a',2,2,4,4),b=section('b',1,3,4,4);a.map.tileGrid.cells[0]='walk';a.map.tileGrid.cells[15]='blocked';a.map.tileGrid.start={col:0,row:0};a.map.markers.push({kind:'Item',label:'Saved',x:.5,y:.5,routeCheckpoint:'original'});b.map.tileGrid.cells.fill('grass');const before=JSON.stringify([a.map,b.map]);
 const r=A.reconstructionExpansion(a.map,b.map,a.pixels,b.pixels,input,T),g=r.map.tileGrid;
 assert.equal(r.map.id,'new');assert.equal(g.revision,'new-rev');assert.equal(g.cols,5);assert.equal(g.rows,5);assert.deepEqual(r.expansion.baseOffset,{col:1,row:0});assert.deepEqual(r.expansion.sourceOffset,{col:0,row:1});assert.equal(g.cells[1],'walk');assert.equal(g.cells[19],'blocked');assert.equal(g.cells[5],'unknown');assert.equal(g.start,null);assert.equal(r.map.markers.length,0);assert.equal(r.expansion.sharedComplete,9);assert.equal(r.expansion.outsideAdded,63);assert.equal(r.baseTerrain,2);assert.equal(JSON.stringify([a.map,b.map]),before);assert.equal(A.reconstructionReview(r.map,T).counts.fullyObserved,23);
});
test('unobserved outside space stays transparent and does not create walkability',()=>{
 const a=section('a',2,2,4,4),b=section('b',1,3,4,4,(x,y)=>x!==0||y===2);
 const r=A.reconstructionExpansion(a.map,b.map,a.pixels,b.pixels,input,T);assert.equal(r.map.reconstruction.coverage[5],0);assert.equal(r.map.tileGrid.cells[5],'unknown');assert.equal(r.pixels[(3*r.map.width)*4+3],0);assert.equal(r.expansion.outsideAdded,36);
});
test('conflicting overlap, stale calibration, no extension, and unconfirmed operation fail closed',()=>{
 const a=section('a',2,2,4,4),b=section('b',1,3,4,4),run=(m=b.map,p=b.pixels,i=input)=>A.reconstructionExpansion(a.map,m,a.pixels,p,i,T);
 const p=b.pixels.slice();p[3*4]++;assert.throws(()=>run(b.map,p),/disagrees/);assert.throws(()=>run({...b.map,floor:'2F'}));assert.throws(()=>run(b.map,b.pixels,{...input,confirmed:false}));assert.throws(()=>run(b.map,b.pixels,{...input,id:'a'}));const same=section('c',2,2,4,4);assert.throws(()=>run(same.map,same.pixels,{...input,baseRow:0,sourceCol:0}),/No expansion/);assert.throws(()=>run({...b.map,tileGrid:{...b.map.tileGrid,revision:'stale'}}));
});
