const test=require('node:test'),assert=require('node:assert/strict'),S=require('../v5-hunt-statistics.js');
const now=100000,location={region:'Unova',areaId:'unova:test',gridId:'grid1',revision:'rev1',floor:'1F',col:4,row:5,channel:1};
const hunt={id:'hunt1',kind:'Alpha',speciesId:25,reviewStatus:'accepted',windowVerified:true,firstSeenAt:1000,activeUntil:90000,scope:'shared',scopeVerified:true,scopeVersion:'review1',location};
const row={sightingId:'hunt1',encounterKey:'enc1',receiptId:'receipt1',member:'player1',reviewerId:'reviewer1',reviewStatus:'accepted',identityVerified:true,encounterLinkVerified:true,shareAggregate:true,speciesId:25,location,startedAt:2000,endedAt:3000,outcome:'caught',level:50,levelVerified:true,moveIds:[1,2,2,999],movesVerified:true,captureVerified:true,originalTrainer:true,alpha:true,captureKey:'capture1',ivs:{hp:31},privateNote:'never public'};
const summarize=(rows,h=hunt)=>S.summarize(h,rows,[1,2,3],now);
test('shared stats deduplicate reviewed encounters and include only consented verified facts',()=>{
 const other={...row,receiptId:'receipt2',encounterKey:'enc2',member:'player2',location:{...location,channel:4},outcome:'fainted',captureVerified:false,level:51,moveIds:[3]};
 const q=summarize([row,{...row,receiptId:'duplicate-receipt'},other,{...row,sightingId:'other-hunt'}]);
 assert.equal(q.reviewedEncounters,2);assert.equal(q.distinctParticipants,2);assert.equal(q.verifiedCaptures,1);
 assert.deepEqual(q.observedLevels,[50,51]);assert.deepEqual(q.observedMoveIds,[1,2,3]);assert.deepEqual(q.observedChannels,[1,4]);
 assert.equal(q.rankEligible,false);
 for(const key of ['member','reviewerId','receiptId','captureKey','ivs','privateNote'])assert.equal(Object.hasOwn(q,key),false);
 assert.ok(!JSON.stringify(q).includes('player1'));
});
test('unreviewed, wrong location, wrong species, out-of-window and nonconsenting evidence is excluded',()=>{
 const invalid=[{reviewStatus:'pending'},{identityVerified:false},{encounterLinkVerified:false},{shareAggregate:false},{reviewerId:'player1'},{speciesId:26},{endedAt:90000},{startedAt:999},{location:{...location,col:3}}];
 for(const p of invalid){const q=summarize([{...row,...p}]);assert.equal(q.reviewedEncounters,0);assert.equal(q.rejectedRecords,1)}
 assert.equal(summarize([{...row,location:{...location,channel:3}}],{...hunt,scopeVerified:false}).reviewedEncounters,0);
 assert.throws(()=>summarize([row],{...hunt,windowVerified:false}));
});
test('conflicting battle records and reused captured individuals cannot inflate capture totals',()=>{
 let q=summarize([row,{...row,level:51}]);assert.equal(q.reviewedEncounters,0);assert.equal(q.conflictingRecords,1);
 q=summarize([row,{...row,encounterKey:'enc2',receiptId:'receipt2'}]);assert.equal(q.verifiedCaptures,0);assert.equal(q.conflictingRecords,1);
 q=summarize([{...row,captureVerified:false,levelVerified:false,movesVerified:false}]);assert.equal(q.reviewedEncounters,1);assert.equal(q.verifiedCaptures,0);assert.deepEqual(q.observedLevels,[]);assert.deepEqual(q.observedMoveIds,[]);
});
test('a reused review receipt cannot establish two different encounters',()=>{
 const q=summarize([row,{...row,encounterKey:'enc2',captureKey:'capture2'}]);
 assert.equal(q.reviewedEncounters,0);assert.equal(q.verifiedCaptures,0);assert.equal(q.conflictingRecords,2);
});

test('late battle history requires verified continuous encounter begun before closure',()=>{
 const late={...row,endedAt:90000};
 assert.equal(summarize([late]).reviewedEncounters,0);
 const q=summarize([{...late,continuityVerified:true}]);
 assert.equal(q.reviewedEncounters,1);assert.equal(q.reviewedLateEncounters,1);assert.equal(q.verifiedLateCaptures,1);assert.equal(q.rankEligible,false);
 assert.equal(summarize([{...late,continuityVerified:true,startedAt:90000}]).reviewedEncounters,0);
 assert.throws(()=>summarize([row],{...hunt,endedAt:2500}));
 const early={...hunt,endedAt:2500,endVerified:true};
 assert.equal(summarize([row],early).reviewedEncounters,0);
 assert.equal(summarize([{...row,continuityVerified:true}],early).verifiedLateCaptures,1);
});
