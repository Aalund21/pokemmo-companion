const test=require('node:test'),assert=require('node:assert/strict'),R=require('../v5-recognition.js');
const sig=v=>Array(432).fill(v),rect={left:0,top:0,right:39,bottom:39},g={cols:40,rows:40};
test('eight samples share descriptor calculations on repeated textures, retaining ambiguous locations',()=>{
 const sample={id:'a',sessionId:'s',seconds:1,signatures:[20,100,20,100,20,100,20,100].map(sig)},samples=Array.from({length:8},(_,i)=>({...sample,id:String(i),seconds:i+1})),read=(x,y)=>sig((x+y)%2?20:100);
 const r=R.positionBatchReview(samples,g,read,rect);
 assert.equal(r.rows.length,8);assert.ok(r.rows.every(x=>x.result.status==='Ambiguous'));assert.equal(r.stats.tileReads,1600);assert.equal(r.stats.uniqueDescriptors,2);assert.equal(r.stats.comparisons,3);assert.ok(r.stats.reusedComparisons>90000);assert.ok(r.stats.peakCachedDistances<=65536);
 assert.deepEqual(r.rows,R.locatePositionBatch(samples,g,read,rect));
});
test('position matching skips incomplete evidence and rejects sparse invalid signatures',()=>{
 const small={cols:4,rows:4},rect={left:0,top:0,right:3,bottom:3},samples=[{id:'a',sessionId:'s',seconds:1,signatures:Array(8).fill(sig(50))}];
 const r=R.positionBatchReview(samples,small,()=>sig(50),rect,{eligible:()=>false});assert.equal(r.stats.tileReads,0);assert.equal(r.rows[0].result.status,'Insufficient visible surroundings');
 assert.throws(()=>R.positionBatchReview([{...samples[0],signatures:Array(8).fill(Array(432))}],small,()=>sig(50),rect));
 assert.throws(()=>R.positionBatchReview(samples,small,()=>sig(50),rect,{minMargin:NaN}));
});
test('new review session re-reads map and cannot carry previous image descriptors',()=>{
 const small={cols:4,rows:4},rect={left:0,top:0,right:3,bottom:3},s={id:'a',sessionId:'s',seconds:1,signatures:[10,40,70,100,130,160,190,220].map(sig)};
 const a=R.positionBatchReview([s],small,(x,y)=>sig((y*4+x)*15),rect),b=R.positionBatchReview([s],small,()=>sig(255),rect);assert.equal(a.stats.tileReads,16);assert.equal(b.stats.tileReads,16);assert.equal(b.rows[0].result.status,'No close match');assert.ok(a.rows[0].result.candidates[0].distance<b.rows[0].result.candidates[0].distance);
});
