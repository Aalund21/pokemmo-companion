const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
const route={id:'a',region:'Unova',name:'Area A',trainers:[{id:'t',name:'Trainer',team:[]}],items:[{id:'i',name:'Potion',kind:'hidden',requires:[]}]};
const tk=JSON.stringify(['a','trainers','t']),ik=JSON.stringify(['a','items','i']);
const map={id:'m',region:'Unova',markers:[{kind:'Trainer',routeCheckpoint:tk,x:.1,y:.2},{kind:'Hidden item',routeCheckpoint:ik,x:.5,y:.5},{kind:'Item',x:.2,y:.2}]};
test('exact linked trainer and hidden collectible resolve independently of completion',()=>{
 const a=A.markerReference([route],[map],{[tk]:true},'m',0),b=A.markerReference([route],[map],{},'m',1);
 assert.equal(a.target.kind,'trainers');assert.equal(a.target.key,tk);assert.equal(a.done,true);
 assert.equal(b.target.kind,'items');assert.equal(b.target.key,ik);assert.equal(b.done,false);
});
test('unlinked, duplicate, incompatible, stale and absent links never open a guessed reference',()=>{
 assert.equal(A.markerReference([route],[map],{},'m',2).target,null);
 assert.equal(A.markerReference([route],[map],{},'missing',0).target,null);
 assert.equal(A.markerReference([route],[map],{},'m',.5).target,null);
 const dupe={...map,id:'copy'};assert.match(A.markerReference([route],[map,dupe],{},'m',0).status,/Duplicate/);
 const wrong={...map,region:'Kanto'};assert.equal(A.markerReference([route],[wrong],{},'m',0).target,null);
 const stale={...map,markers:[{...map.markers[0],candidateObjective:{revision:0}}]};assert.equal(A.markerReference([route],[stale],{},'m',0).target,null);
});
test('map taps are measured in screen pixels and retain all overlapping candidates',()=>{
 const markers=[{x:.1,y:.1},{x:.12,y:.1},{x:.6,y:.6}];
 assert.deepEqual(A.markerTapCandidates(markers,{x:.1,y:.1},500,200),[0,1]);
 assert.deepEqual(A.markerTapCandidates(markers,{x:.1,y:.1},2000,200),[0]);
 assert.deepEqual(A.markerTapCandidates(markers,{x:.9,y:.9},500,200),[]);
 assert.deepEqual(A.markerTapCandidates(markers,{x:.1,y:.1},0,200),[]);
 assert.deepEqual(A.markerTapCandidates(markers,{x:.1,y:.1},500,200,100),[]);
});
