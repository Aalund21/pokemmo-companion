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
test('only the explicitly identified Alpha target triggers capture completion or retry rules',()=>{
 const hunt={...r,kind:'Alpha',label:'Alpha Crobat'},species=[{id:169,name:'Crobat'},{id:42,name:'Golbat'}],input={id:'a1',at:2000,speciesId:169,confirmed:true,alphaTargetConfirmed:true,evidence:'Reviewed actual Alpha'};
 let rows=B.start([],hunt,input,species,now);
 assert.equal(rows[0].alphaTarget,true);
 assert.throws(()=>B.start([],hunt,{...input,speciesId:42},species,now),/identity/);
 const secondary=B.start([],hunt,{...input,speciesId:42,alphaTargetConfirmed:false},species,now);
 const caughtSecondary=B.finish(secondary,'a1',{at:3000,outcome:'caught',confirmed:true,evidence:'Reviewed catch'},now);
 assert.equal(B.personalHunt(hunt,caughtSecondary,[],now).waitForNext,false);
 rows=B.finish(rows,'a1',{at:3000,outcome:'player-lost',confirmed:true,evidence:'Reviewed defeat'},now);
 assert.equal(B.personalHunt(hunt,rows,[],now).state,'retry-available');
 assert.equal(B.personalHunt({...hunt,endedAt:5000},rows,[],now).state,'hunt-ended');
 const again=B.start(rows,hunt,{...input,id:'a2',at:4000},species,now);
 const caught=B.finish(again,'a2',{at:5000,outcome:'caught',confirmed:true,evidence:'Reviewed catch'},now);
 assert.equal(B.personalHunt(hunt,caught,[],now).waitForNext,true);
 assert.throws(()=>B.start(caught,hunt,{...input,id:'a3',at:6000},species,now),/already captured/);
});
test('explicit player fleeing waits two minutes but ambiguous escape and ordinary swarm do not imply cooldown',()=>{
 const hunt={...r,kind:'Alpha',label:'Crobat'},species=[{id:169,name:'Crobat'}],input={id:'a1',at:2000,speciesId:169,confirmed:true,alphaTargetConfirmed:true,evidence:'Reviewed Alpha'};
 const active=B.start([],hunt,input,species,now),finish=outcome=>B.finish(active,'a1',{at:3000,outcome,confirmed:true,evidence:'Reviewed result'},now);
 const rows=finish('player-fled'),q=B.personalHunt(hunt,rows,[],now);
 assert.equal(q.state,'retry-cooldown');assert.equal(q.retryAt,123000);
 assert.throws(()=>B.start(rows,hunt,{...input,id:'a2',at:122999},species,130000),/cooldown/);
 assert.equal(B.personalHunt(hunt,rows,[],123000).state,'retry-available');
 assert.equal(B.start(rows,hunt,{...input,id:'a2',at:123000},species,130000).length,2);
 assert.equal(B.personalHunt(hunt,finish('escaped'),[],now).state,'check-remaining');
 assert.equal(B.personalHunt(hunt,finish('fainted'),[],now).state,'retry-check');
 assert.equal(B.personalHunt({...hunt,kind:'Swarm'},rows,[],now).state,'check-remaining');
});

test('a battle already recorded before expiry is not automatically ended by sighting closure',()=>{
 const hunt={...r,kind:'Alpha',label:'Crobat',expiresAt:5000},species=[{id:169,name:'Crobat'}],input={id:'late',at:2000,speciesId:169,confirmed:true,alphaTargetConfirmed:true,evidence:'Reviewed Alpha'};
 const rows=B.start([],hunt,input,species,now);
 assert.equal(B.personalHunt(hunt,rows,[],4999).state,'in-battle');
 assert.equal(B.personalHunt(hunt,rows,[],5000).state,'in-battle-after-end');
 assert.equal(B.encounterWindow(hunt,rows[0],now).state,'battle-open-after-sighting-end');
 assert.throws(()=>B.start([],hunt,{...input,at:5000},species,now));
 const caught=B.finish(rows,'late',{at:6000,outcome:'caught',confirmed:true,evidence:'Reviewed actual capture'},now);
 assert.equal(B.encounterWindow(hunt,caught[0],now).state,'finished-after-sighting-end');
 assert.equal(B.personalHunt(hunt,caught,[],now).state,'completed');
 assert.equal(B.encounterWindow(hunt,caught[0],now).rankStatus,'not-verified');
 const lost=B.finish(rows,'late',{at:6000,outcome:'player-lost',confirmed:true,evidence:'Reviewed loss'},now);
 assert.equal(B.personalHunt(hunt,lost,[],now).state,'hunt-ended');
});
