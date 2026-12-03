const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-alpha-rank-evidence.js');
const now=100000,location={region:'Unova',areaId:'unova:test',gridId:'g1',revision:'r1',floor:'1F',col:3,row:4,channel:2};
const event={id:'week1',version:1,kind:'alpha-best',start:1000,end:90000},entry={entryId:'team1',eventId:event.id,version:1,members:['alice'],joinedAt:2000,status:'verified'};
const sighting={id:'alpha1',kind:'Alpha',reviewStatus:'accepted',speciesId:25,firstSeenAt:3000,activeUntil:20000,windowVerified:true,location};
const encounter={id:'battle1',sightingId:sighting.id,speciesId:25,member:'alice',startedAt:4000,endedAt:5000,status:'ended',outcome:'caught',location};
const proof={member:'alice',consent:true,source:'reviewed-screenshot',reviewStatus:'accepted',receiptId:'receipt1',reviewerId:'reviewer1',identityVerified:true,originalTrainer:true,origin:'catch',alpha:true,captureKey:'opaque-capture1',sightingId:sighting.id,speciesId:25,encounterId:encounter.id,caughtAt:5000,location,captureLinkVerified:true,ivsVerified:true,ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31}};
test('only independently reviewed exact capture evidence yields a score',()=>{
 assert.deepEqual(A.evaluate(event,entry,sighting,encounter,proof,now),{eligible:true,reasons:[],value:186});
 const row=A.acceptedRow(event,entry,sighting,encounter,proof,[],now);
 assert.equal(row.value,186);assert.equal(row.state,'verified');assert.equal(row.achievedAt,5000);assert.ok(!Object.hasOwn(row,'ivs'));assert.ok(!Object.hasOwn(row,'location'));
 assert.equal(A.evaluate({...event,kind:'alpha-catch'},entry,sighting,encounter,{...proof,ivs:null,ivsVerified:false},now).value,1);
 for(const patch of [{source:'personal-unranked-notes'},{ivsVerified:false},{reviewStatus:'pending'},{reviewerId:'alice'},{originalTrainer:false},{origin:'trade'},{captureLinkVerified:false},{identityVerified:false},{consent:false},{ivs:{...proof.ivs,hp:32}}]){
  assert.equal(A.evaluate(event,entry,sighting,encounter,{...proof,...patch},now).eligible,false);
 }
});
test('location, sighting, encounter and registered time boundaries are mandatory',()=>{
 for(const patch of [{channel:3},{col:4},{revision:'r2'},{floor:'2F'},{areaId:'other'}])assert.equal(A.evaluate(event,entry,sighting,encounter,{...proof,location:{...location,...patch}},now).eligible,false);
 for(const patch of [{windowVerified:false},{activeUntil:null},{activeUntil:5000},{speciesId:26},{id:'different'}])assert.equal(A.evaluate(event,entry,{...sighting,...patch},encounter,proof,now).eligible,false);
 for(const patch of [{outcome:'escaped'},{member:'bob'},{endedAt:5001},{sightingId:'other'}])assert.equal(A.evaluate(event,entry,sighting,{...encounter,...patch},proof,now).eligible,false);
 assert.equal(A.evaluate({...event,end:5000},entry,sighting,encounter,proof,now).eligible,false);
 assert.equal(A.evaluate(event,{...entry,joinedAt:5001},sighting,encounter,proof,now).eligible,false);
 assert.equal(A.evaluate(event,entry,sighting,encounter,{...proof,caughtAt:now+1},now).eligible,false);
});
test('reused proof and second credit for same member and sighting are rejected',()=>{
 const row=A.acceptedRow(event,entry,sighting,encounter,proof,[],now);
 for(const patch of [{},{receiptId:'new'},{receiptId:'new',captureKey:'another'}])assert.throws(()=>A.acceptedRow(event,entry,sighting,encounter,{...proof,...patch},[row],now),/Duplicate/);
 assert.equal(A.evaluate({...event,nature:'Jolly'},entry,sighting,encounter,{...proof,nature:'Jolly'},now).eligible,false);
 assert.equal(A.evaluate({...event,nature:'Jolly'},entry,sighting,encounter,{...proof,nature:'Jolly',natureVerified:true},now).eligible,true);
});

test('cross-channel catches require reviewed shared scope and same actual encounter channel',()=>{
 const other={...location,channel:5},capture={...proof,location:other},battle={...encounter,location:other};
 assert.equal(A.evaluate(event,entry,sighting,battle,capture,now).eligible,false);
 const shared={...sighting,scope:'shared',scopeVerified:true,scopeVersion:'scope-v1'};
 assert.equal(A.evaluate(event,entry,shared,battle,capture,now).eligible,true);
 assert.equal(A.evaluate(event,entry,shared,battle,proof,now).eligible,false);
 assert.equal(A.evaluate(event,entry,{...shared,scopeVerified:false},battle,capture,now).eligible,false);
});

test('earlier reviewed closure and leaderboard deadlines remain strict even for continuing battles',()=>{
 assert.equal(A.evaluate(event,entry,{...sighting,endedAt:5000,endVerified:true},encounter,proof,now).eligible,false);
 assert.equal(A.evaluate(event,entry,{...sighting,endedAt:6000,endVerified:true},encounter,proof,now).eligible,true);
 assert.equal(A.evaluate(event,entry,{...sighting,endedAt:6000},encounter,proof,now).eligible,false);
 assert.equal(A.evaluate(event,entry,{...sighting,activeUntil:5000}, {...encounter,continuityVerified:true}, {...proof,continuityVerified:true},now).eligible,false);
 assert.equal(A.evaluate({...event,end:5000},entry,sighting,encounter,proof,now).eligible,false);
});
