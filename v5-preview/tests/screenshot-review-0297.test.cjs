const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-recognition.js'),C=require('../v5-recording-context.js');
const now=Date.UTC(2026,11,1),base={digest:'a'.repeat(64),width:1000,height:500,crop:{x:0,y:0,w:1,h:1},kind:'label',value:'Party screen',confirmed:true};
const make=(x={},rows=[])=>A.screenshotReview({...base,...x},[],[],rows,now);
test('still review stores no raw pixels or filename and requires explicit confirmation',()=>{
 const r=make({filename:'private.png',pixels:[1,2,3]});assert.equal(r.method,'Manually reviewed still screenshot');assert.equal(r.filename,undefined);assert.equal(r.pixels,undefined);assert.equal(r.seconds,undefined);
 assert.throws(()=>make({confirmed:false}));assert.throws(()=>make({digest:'not a hash'}));assert.throws(()=>make({width:20000}));assert.throws(()=>make({crop:{x:.9,y:0,w:.5,h:1}}));
});
test('duplicate image, crop and category is rejected even if relabeled',()=>{
 const a=make();assert.throws(()=>make({value:'Different label'},[a]),/already reviewed/);
 const b=make({crop:{x:0,y:0,w:.5,h:1}},[a]),c=make({digest:'b'.repeat(64)},[a,b]);const s=A.screenshotSummary([a,b,c]);assert.equal(s.images,2);assert.equal(s.observations,3);assert.equal(s.groups[0].images,2);
});
test('screenshot template requires explicit dimensions and refuses conflicting identical signature',()=>{
 const a=make(),sig=Array(432).fill(10),context=C.context({device:'iPhone',layout:'portrait',weather:'unknown',season:'unknown'},1000,500);
 const t=A.screenshotTemplate(a,sig,context,[],'1');assert.equal(t.source,'Reviewed still screenshot');assert.equal(A.classify(sig,C.filter([t],context),a.crop).status,'Candidate');
 assert.equal(C.filter([t],{...context,width:999}).length,0);
 assert.throws(()=>A.screenshotTemplate(a,sig,null,[],'2'));assert.throws(()=>A.screenshotTemplate(a,sig,{...context,width:999},[],'2'));assert.throws(()=>A.screenshotTemplate(a,sig,context,[t],'2'),/already exists/);
 assert.throws(()=>A.screenshotTemplate(make({value:'Different label'}),sig,context,[t],'2'),/conflicting label/);
});
