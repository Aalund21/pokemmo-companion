'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../v5-recovery-session-review.js');
test('review belongs to exact draft and expires without persisted permission',()=>{
 const r=R.createReview(),d={sites:[],planned:true},input={draft:d};
 r.confirm(d,input,1000);assert.equal(r.valid(d,input,1001),true);
 assert.equal(r.valid({...d},input,1001),false);
 assert.equal(R.createReview().valid(d,input,1001),false);
 assert.equal(r.valid(d,input,301000),false);
 assert.equal(r.valid(d,input,1001),false);
 r.confirm(d,input,1000);assert.equal(r.valid(d,input,999),false);
});
test('selected evidence, progress, healer and stock changes invalidate review',()=>{
 const d={sites:[{id:'rock'}],stock:2},c={character:'A',checks:{},status:[],zones:[],storyReview:{run:'first'}},rocks=[{id:'rock',latestBreakAt:1},{id:'other',latestBreakAt:1}],healers=[{id:'center',duration:1}],patch='test';
 const snapshot=()=>R.snapshot(d,c,rocks,healers,patch),r=R.createReview(),reset=()=>r.confirm(d,snapshot(),1000);
 reset();rocks[1].latestBreakAt=2;assert.equal(r.valid(d,snapshot(),1001),true);
 for(const change of [()=>{rocks[0].latestBreakAt=2},()=>{d.stock--},()=>{c.checks.badge=true},()=>{c.storyReview.run='second'},()=>{healers[0].duration=2},()=>{c.character='B'}]){
  reset();change();assert.equal(r.valid(d,snapshot(),1001),false);
 }
 reset();assert.equal(r.valid(d,R.snapshot(d,c,rocks,healers,'new patch'),1001),false);
 reset();r.invalidate(d);assert.equal(r.valid(d,snapshot(),1001),false);
});
