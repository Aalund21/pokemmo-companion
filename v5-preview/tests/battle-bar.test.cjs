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

test('bounded timeline detects stable decreases and increases without claiming attack identity',()=>{
 const rows=[100,100,90,80,60,60,80,80].map((n,i)=>({seconds:i*.25,measurement:bar('f'.repeat(n)+'e'.repeat(100-n))}));
 const q=A.timeline(rows,{width:100,step:.25});
 assert.equal(q.changes.length,2);assert.equal(q.changes[0].kind,'decrease');assert.equal(q.changes[0].before,.25);assert.equal(q.changes[0].after,1);assert.equal(q.changes[0].minimumChangePixels,36);assert.equal(q.changes[0].reviewRequired,true);assert.equal(q.changes[1].kind,'increase');
 assert.equal(A.scanTimes(30,0,1,.25).length,5);assert.throws(()=>A.scanTimes(100,0,20,.1));assert.throws(()=>A.scanTimes(10,0,.1,.1));
});
test('unreadable samples, gaps and unstable endpoints cannot establish continuity',()=>{
 const make=(n,seconds)=>({seconds,measurement:n===null?null:bar('f'.repeat(n)+'e'.repeat(100-n))});
 const broken=[make(100,0),make(100,.25),make(null,.5),make(50,.75),make(50,1)];
 assert.equal(A.timeline(broken,{width:100,step:.25}).changes.length,0);
 assert.equal(A.timeline(broken,{width:100,step:.25}).rejected,1);
 assert.equal(A.timeline([make(100,0),make(100,.25),make(50,1),make(50,1.25)],{width:100,step:.25}).changes.length,0);
 assert.equal(A.timeline([make(100,0),make(100,.25),make(50,.5)],{width:100,step:.25}).changes.length,0);
 assert.equal(A.timeline([make(100,0),make(100,.25),make(98,.5),make(98,.75)],{width:100,step:.25}).changes.length,0);
 assert.throws(()=>A.timeline([make(100,0),make(90,0)],{width:100,step:.25}));
});

test('identity guard splits apparent switches and unreadable nameplates before measuring HP changes',()=>{
 const label=n=>{const px=new Uint8ClampedArray(32*16*4);for(let i=0;i<512;i++){const v=(i%32<n)?20:230;px.set([v,v,v,255],i*4)}return A.identitySignature(px)};
 const a=label(8),b=label(24),make=(n,i,s)=>({seconds:i*.25,measurement:bar('f'.repeat(n)+'e'.repeat(100-n)),signature:s});
 assert.equal(A.identityDistance(a,a),0);assert.equal(A.identityDistance(a,b)>.065,true);
 const rows=[make(100,0,a),make(100,1,a),make(50,2,b),make(50,3,b),make(20,4,b),make(20,5,b)];
 const q=A.guardedTimeline(rows,{width:100,step:.25});assert.equal(q.identityBoundaries.length,1);assert.equal(q.changes.length,1);assert.equal(q.changes[0].before,.75);assert.equal(q.changes[0].after,1);assert.equal(q.changes[0].identityGuard,true);
 const broken=A.guardedTimeline([make(100,0,a),make(100,1,a),make(70,2,null),make(50,3,a),make(50,4,a)],{width:100,step:.25});assert.equal(broken.changes.length,0);assert.equal(broken.identityUnreadable,1);
 assert.throws(()=>A.identitySignature(new Uint8ClampedArray(2048)));
 const flat=new Uint8ClampedArray(2048).fill(255);assert.throws(()=>A.identitySignature(flat));
});
