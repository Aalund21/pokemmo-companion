const test=require('node:test'),assert=require('node:assert/strict'),B=require('../v5-encounter-review.js');
const now=100000,r={id:'swarm1',kind:'Swarm',observedAt:1000,expiresAt:null,endedAt:null};
const catch1={id:'enc1',sightingId:r.id,startedAt:2000,endedAt:3000,status:'ended',outcome:'caught'};
const input={result:'exhausted',confirmed:true,at:4000};
test('a single catch does not automatically exhaust a swarm',()=>{
 const q=B.personalHunt(r,[catch1],[],now);assert.equal(q.state,'check-remaining');assert.equal(q.catches,1);assert.equal(q.waitForNext,false);
});
test('completed personal hunt stays complete without closing the shared event',()=>{
 const rows=B.reviewPersonalHunt([],r,[catch1],input,now),q=B.personalHunt(r,[catch1],rows,now);
 assert.equal(q.state,'completed');assert.equal(q.waitForNext,true);assert.equal(q.competitive,false);assert.equal(r.endedAt,null);
 assert.equal(B.personalHunt(r,[catch1],[],now).waitForNext,false);
 assert.equal(B.personalHunt({...r,id:'swarm2',observedAt:5000},[catch1],rows,now).state,'not-recorded');
 assert.equal(B.personalHunt({...r,kind:'Raid'},[],rows,now),null);
});
test('personal status requires confirmation and actual time; can correct a mistake',()=>{
 const rows=B.reviewPersonalHunt([],r,[],input,now);
 assert.equal(B.reviewPersonalHunt(rows,r,[],input,now),rows);
 for(const p of [{confirmed:false},{at:999},{at:now+1}])assert.throws(()=>B.reviewPersonalHunt([],r,[],{...input,...p},now));
 assert.throws(()=>B.reviewPersonalHunt([],r,[{...catch1,status:'active'}],input,now));
 assert.throws(()=>B.reviewPersonalHunt(rows,r,[],{...input,at:3999},now));
 const next=B.reviewPersonalHunt(rows,r,[],{...input,result:'remaining',at:5000},now);
 assert.equal(B.personalHunt(r,[],next,now).waitForNext,false);
 assert.equal(B.personalHunt({...r,endedAt:6000},[],next,now).state,'hunt-ended');
});