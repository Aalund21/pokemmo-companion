const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function fixture(id,cols,start,coverage,repeated=false){
 const width=cols*3,height=3,g={...T.create(cols,1),revision:id+'-rev'},pixels=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<3;y++)for(let x=0;x<width;x++){const tile=Math.floor(x/3),v=repeated?0:tile+start;pixels.set([20+v*17+x%3*5,50+y*30,70,coverage[tile]?255:0],(y*width+x)*4)}
 return {map:{id,owner:'trainer',region:'Unova',title:'Cave',floor:'1F',width,height,tileGrid:g,reconstruction:{method:'Reviewed gameplay mosaic',revision:g.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows:1},coverage}},pixels}
}
test('unique offset prepares exact fill-only patch without editing either section',()=>{
 const a=fixture('a',5,0,[1,1,1,0,0]),b=fixture('b',4,1,[1,1,1,1]),before=JSON.stringify(a.map);
 const r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T);assert.equal(r.total,1);assert.equal(r.candidates[0].dx,1);assert.equal(r.candidates[0].sharedComplete,2);assert.equal(r.candidates[0].added,18);assert.equal(JSON.stringify(a.map),before);
 const p=A.reconstructionPatch(a.map,b.map,a.pixels,b.pixels,{...r.candidates[0],confirmed:true,note:'Checked shared tile',now:1000},T);assert.deepEqual(p.map.reconstruction.coverage,[1,1,1,1,1]);assert.equal(p.patch.added,18);
});
test('repeated imagery never becomes a unique automatic alignment',()=>{
 const a=fixture('a',5,0,[1,1,1,0,0],true),b=fixture('b',4,0,[1,1,1,1],true);
 const r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T);assert.ok(r.total>1);assert.ok(r.status.includes('Ambiguous'));assert.ok(r.candidates.some(x=>x.added>0));
});
test('source metadata and conflicting opaque overlap are rejected',()=>{
 const a=fixture('a',5,0,[1,1,1,0,0]),b=fixture('b',4,1,[1,1,1,1]);
 b.pixels[0]++;const r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T);assert.equal(r.candidates.length,0);
 assert.throws(()=>A.reconstructionAlignments(a.map,{...b.map,floor:'2F'},a.pixels,b.pixels,T));assert.throws(()=>A.reconstructionAlignments(a.map,{...b.map,reconstruction:{...b.map.reconstruction,coverage:[1,1,1,0]}},a.pixels,b.pixels,T));
});
