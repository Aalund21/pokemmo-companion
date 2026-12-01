const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function fixture(id,cols,coverage){const width=cols*3,height=3,grid={...T.create(cols,1),revision:id+'-rev'},pixels=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const k=(y*width+x)*4,t=Math.floor(x/3);pixels.set([20+(x%3)*40,50+y*30,70,coverage[t]?255:0],k)}
 const map={id,owner:'trainer',title:'Cave',region:'Unova',floor:'1F',width,height,markers:[{kind:'Item',label:'Saved',x:.5,y:.5}],path:[],tileGrid:grid,reconstruction:{method:'Reviewed gameplay mosaic',revision:grid.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows:1},coverage}};
 return {map,pixels}
}
const input={baseCol:0,baseRow:0,sourceCol:0,sourceRow:0,confirmed:true,note:'Manually checked shared tiles',now:1000};
test('fills gaps only and preserves target identity, geometry, annotations and original pixels',()=>{
 const a=fixture('a',4,[1,1,0,0]),b=fixture('b',3,[1,1,1]);a.map.tileGrid.cells[0]='walk';a.map.tileGrid.cells[2]='blocked';const before=JSON.stringify(a.map),original=a.pixels.slice();
 const r=A.reconstructionPatch(a.map,b.map,a.pixels,b.pixels,input,T);
 assert.deepEqual(r.map.reconstruction.coverage,[1,1,1,0]);assert.equal(r.patch.added,9);assert.equal(r.patch.completed,1);assert.equal(r.patch.sharedComplete,2);assert.equal(r.map.id,'a');assert.equal(r.map.tileGrid,a.map.tileGrid);assert.equal(r.map.markers,a.map.markers);assert.equal(r.map.tileGrid.cells[2],'blocked');assert.equal(r.map.tileGrid.cells[3],'unknown');assert.equal(JSON.stringify(a.map),before);assert.deepEqual(a.pixels,original);for(let i=0;i<original.length;i+=4)if(original[i+3]===255)assert.deepEqual(Array.from(r.pixels.slice(i,i+4)),Array.from(original.slice(i,i+4)));assert.equal(r.map.reconstruction.patches.length,1);assert.equal(A.reconstructionReview(r.map,T).counts.fullyObserved,3);
});
test('rejects conflicting overlap, mismatched floor, metadata, insufficient overlap and unconfirmed patch',()=>{
 const a=fixture('a',4,[1,1,0,0]),b=fixture('b',3,[1,1,1]),run=(m=b.map,p=b.pixels,i=input)=>A.reconstructionPatch(a.map,m,a.pixels,p,i,T);
 const altered=b.pixels.slice();altered[0]++;assert.throws(()=>run(b.map,altered),/disagrees/);assert.throws(()=>run({...b.map,floor:'2F'}));assert.throws(()=>run({...b.map,reconstruction:{...b.map.reconstruction,coverage:[1,1,0]}}));assert.throws(()=>run(b.map,b.pixels,{...input,baseCol:1}),/two completely/);assert.throws(()=>run(b.map,b.pixels,{...input,confirmed:false}));
 assert.throws(()=>run({...b.map,tileGrid:{...b.map.tileGrid,revision:'stale'}}));assert.equal(a.map.reconstruction.patches,undefined);
});
test('partial coverage is filled without inventing unobserved pixels or repeating an existing patch',()=>{
 const a=fixture('a',3,[1,1,0]),b=fixture('b',3,[1,1,1]);b.pixels[(8)*4+3]=0;b.map.reconstruction.coverage[2]=8/9;
 const r=A.reconstructionPatch(a.map,b.map,a.pixels,b.pixels,input,T);assert.equal(r.map.reconstruction.coverage[2],8/9);assert.equal(r.patch.completed,0);assert.equal(r.pixels[8*4+3],0);assert.throws(()=>A.reconstructionPatch(r.map,b.map,r.pixels,b.pixels,input,T),/No new opaque/);
});
