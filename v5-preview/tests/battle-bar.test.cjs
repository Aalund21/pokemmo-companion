const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-bar.js');
const green=[70,200,80],red=[210,60,60],empty=[40,40,40],unknown=[250,250,250];
function bar(columns,height=3,fill=green){const width=columns.length,rgba=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const c=columns[x]==='f'?fill:columns[x]==='e'?empty:unknown;rgba.set([...c,255],(y*width+x)*4)}return A.measure({width,height,rgba,filled:[fill],empty})}
test('measures contiguous bar endpoints and carries uncertainty through color changes',()=>{
 const b=bar('f'.repeat(80)+'e'.repeat(20)),a=bar('f'.repeat(25)+'?'.repeat(2)+'e'.repeat(73),3,red);
 assert.equal(b.accepted,true);assert.equal(b.estimate,80);assert.equal(a.min,25);assert.equal(a.max,27);assert.equal(a.estimate,26);
 const p=A.pair(b,a);assert.equal(p.before,80);assert.equal(p.after,26);assert.equal(p.tolerance,2);assert.equal(p.isolated,false);assert.equal(p.beforeFull,false);assert.equal(p.afterFainted,false);
});
test('rejects ambiguous or noncontiguous bars and incompatible measurement pairs',()=>{
 assert.equal(bar('f'.repeat(30)+'e'.repeat(10)+'f'.repeat(10)+'e'.repeat(50)).accepted,false);
 assert.equal(bar('?'.repeat(100)).accepted,false);assert.equal(bar('f'.repeat(40)+'?'.repeat(20)+'e'.repeat(40)).accepted,false);
 assert.equal(bar('f'.repeat(100)).estimate,100);assert.equal(bar('e'.repeat(100)).estimate,0);
 assert.throws(()=>A.pair(bar('f'.repeat(100)),bar('e'.repeat(80))));
 assert.throws(()=>A.measure({width:10,height:1,rgba:new Uint8ClampedArray(40),filled:[empty],empty}));
});

test('local video pair requires ordered finite times within recording',()=>{
 const q=A.videoPairTimes(30,0,20.5);assert.equal(q.before,0);assert.equal(q.after,20.5);assert.equal(q.duration,30);
 for(const args of [[30,5,5],[30,5,4],[30,0,30],[30,-1,5],[30,1,1.01],[Infinity,1,5],[30,NaN,5],[30,1,Infinity]])assert.throws(()=>A.videoPairTimes(...args));
});
