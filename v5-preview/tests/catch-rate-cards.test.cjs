const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../v5-catch-rate-cards.js');
const opts={encounter:'wild',hp:100,status:'none'};
test('shows species rating distinctly and compares basic balls using the stated model',()=>{
 a.match(C.baseLabel(255),/255 \/ 255/);
 a.match(C.baseLabel(255),/not a percentage/);
 a.deepEqual(C.compare(255,opts).rows.map(r=>r.score),[85,127,170]);
 a.deepEqual(C.compare(180,{...opts,status:'sleep'}).rows.map(r=>r.score),[120,180,240]);
 a.ok(C.compare(45,{...opts,hp:10}).rows[0].chance>C.compare(45,opts).rows[0].chance);
});
test('no estimates on missing, special or invalid inputs, and no guarantee at model ceiling',()=>{
 a.equal(C.compare(255,{...opts,encounter:'special'}).state,'unsupported');
 a.equal(C.compare(255,{...opts,encounter:''}).state,'choose');
 for(const i of [null,0,-1,256,'45'])a.equal(C.compare(i,opts).state,'missing-rate');
 for(const hp of ['',null,0,101])a.equal(C.compare(255,{...opts,hp}).state,'bad-input');
 const r=C.compare(255,{...opts,hp:1,status:'sleep'});
 a.equal(r.rows[0].ceiling,true);
 a.match(C.result(r),/not guaranteed/);
 a.doesNotMatch(C.result(r),/100\.0%/);
});
