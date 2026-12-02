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

test('large repetitive sections stop at a bounded pair budget rather than silently choosing an offset',()=>{
 const cols=30,rows=30,width=cols*3,height=rows*3;
 function m(id){const g={...T.create(cols,rows),revision:id+'-rev'},p=new Uint8ClampedArray(width*height*4);for(let i=0;i<p.length;i+=4)p.set([20,50,70,255],i);return {map:{id,owner:'trainer',region:'Unova',title:'Cave',floor:'1F',width,height,tileGrid:g,reconstruction:{method:'Reviewed gameplay mosaic',revision:g.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows},coverage:Array(cols*rows).fill(1)}},pixels:p}}
 const a=m('a'),b=m('b'),r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T);assert.ok(r.status.includes('manual alignment'));assert.equal(r.checked,0);assert.equal(r.candidates.length,0);assert.equal(r.pairCount,810000);
});
test('signed two-dimensional offsets preserve orientation and exact shared tile anchors',()=>{
 function section(id,ox,oy,cols,rows,opaque){const width=cols*3,height=rows*3,g={...T.create(cols,rows),revision:id},p=new Uint8ClampedArray(width*height*4),coverage=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const known=opaque(x,y);coverage.push(known?1:0);for(let j=0;j<3;j++)for(let i=0;i<3;i++)p.set([50+(x+ox)*13+i,60+(y+oy)*19+j,80+i*5,known?255:0],((y*3+j)*width+x*3+i)*4)}
  return {map:{id,owner:'trainer',region:'Unova',title:'Cave',floor:'1F',width,height,tileGrid:g,reconstruction:{method:'Reviewed gameplay mosaic',revision:g.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows},coverage}},pixels:p}
 }
 const a=section('a',2,2,4,4,(x,y)=>y<2),b=section('b',1,3,4,4,()=>true),r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T);
 assert.equal(r.total,1);assert.equal(r.candidates[0].dx,-1);assert.equal(r.candidates[0].dy,1);assert.equal(r.candidates[0].sharedComplete,3);assert.equal(r.candidates[0].added,54);
});


test('expansion-only imagery is identified even when all original tiles are fully observed',()=>{
 const a=fixture('a',3,0,[1,1,1]),b=fixture('b',4,1,[1,1,1,1]);
 const r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T),c=r.candidates[0];
 assert.equal(r.total,1);assert.equal(c.dx,1);assert.equal(c.added,0);assert.equal(c.outsideAdded,18);assert.equal(c.totalAdded,18);assert.equal(c.expandedCols,5);assert.equal(c.expandedRows,1);assert.equal(c.expansionFits,true);assert.match(r.status,/expansion imagery/);
 const e=A.reconstructionExpansion(a.map,b.map,a.pixels,b.pixels,{...c,id:'draft',revision:'draft-rev',note:'Reviewed synthetic alignment',confirmed:true,now:1000},T);
 assert.equal(e.expansion.outsideAdded,c.outsideAdded);assert.equal(e.map.tileGrid.cols,c.expandedCols);assert.deepEqual(e.map.reconstruction.coverage,[1,1,1,1,1]);
});
test('transparent pixels outside bounds do not count as expansion imagery',()=>{
 const a=fixture('a',3,0,[1,1,1]),b=fixture('b',4,1,[1,1,0,0]);
 const r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T),c=r.candidates[0];
 assert.equal(c.outsideAdded,0);assert.equal(c.totalAdded,0);assert.match(r.status,/no new imagery/);
});
test('leftward expansion reports new pixels and signed coordinates accurately',()=>{
 const a=fixture('a',3,2,[1,1,1]),b=fixture('b',4,0,[1,1,1,1]);
 const r=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T),c=r.candidates[0];
 assert.equal(c.dx,-2);assert.equal(c.outsideAdded,18);assert.equal(c.added,0);assert.equal(c.expandedCols,5);
});


test('batch ranking surfaces unique usable overlaps ahead of ambiguous and failed searches without changing inputs',()=>{
 const a=fixture('a',3,0,[1,1,1]),b=fixture('b',4,1,[1,1,1,1]);
 const exact=A.reconstructionAlignments(a.map,b.map,a.pixels,b.pixels,T);
 const rows=[{id:'bad',error:'Unreadable'},{id:'ambiguous',result:{...exact,total:2}},{id:'exact',result:exact},{id:'duplicate',result:{...exact,candidates:[{...exact.candidates[0],added:0,outsideAdded:0}]}},{id:'oversize',result:{...exact,candidates:[{...exact.candidates[0],expansionFits:false}]}}];
 const before=JSON.stringify(rows),ranked=A.reconstructionSourceRank(rows);assert.deepEqual(ranked.map(x=>x.id),['exact','ambiguous','duplicate','oversize','bad']);assert.equal(ranked[0].gain,18);assert.equal(ranked[3].gain,0);assert.equal(JSON.stringify(rows),before);assert.throws(()=>A.reconstructionSourceRank([...rows,rows[0]]));assert.throws(()=>A.reconstructionSourceRank(Array.from({length:9},(_,i)=>({id:String(i)}))));
});
