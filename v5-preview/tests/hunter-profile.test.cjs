const test=require('node:test'),a=require('node:assert/strict'),J=require('../v5-hunt-journal.js');
test('hunter profile aggregates retained hunts without equating outcomes, time and target counts',()=>{
 let j=J.start(J.initial(),{species:'Pikachu',area:'Kanto, Forest',method:'horde5'},1);
 j=J.startClock(j,1000);j=J.log(j,{quantity:2,outcome:'caught',targetCount:3},2000);j=J.log(j,{quantity:1,outcome:'fled'},2500);j=J.finish(j,'completed',4000);
 j=J.start(j,{species:' pikachu ',area:'Kanto, Forest',method:'egg'},5000);j=J.log(j,{quantity:4,outcome:'hatched'},6000);
 const before=JSON.stringify(j),s=J.profileSummary(j,7000);
 a.equal(s.hunts,2);a.equal(s.active,1);a.equal(s.finished,1);a.equal(s.battles,3);a.equal(s.encounters,19);a.equal(s.targets,6);a.equal(s.known,2);a.equal(s.unknown,5);a.equal(s.caught,1);a.equal(s.fled,1);a.equal(s.hatched,1);a.equal(s.measuredMs,3000);a.equal(s.timedHunts,1);a.equal(s.bySpecies.length,1);a.equal(s.byMethod.length,2);a.equal(JSON.stringify(j),before);
 j=J.finish(j,'archived',8000);j=J.resume(j,1);a.equal(J.profileSummary(j,9000).hunts,2);j=J.remove(j,0);a.equal(J.profileSummary(j,9000).hunts,1);
});
test('empty or other character journal has no inferred history',()=>{const storage={getItem:()=>null};const s=J.profileSummary(J.load(storage,'Other'),0);a.equal(s.hunts,0);a.equal(s.measuredMs,0);a.equal(s.timedHunts,0);a.deepEqual(s.byMethod,[]);a.deepEqual(s.bySpecies,[]);});
