const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js'),r=require('../routes/unova-route-9.json');
test('Route 9 historical leads retain uncertainty and exact area identity',()=>{
 A.validate([r]);
 assert.equal(r.id,'unova:route-9');
 assert.equal(r.items.length,4);
 assert.equal(r.trainers.length,5);
 assert.equal(r.npcs.length,2);
 assert.equal(r.map.coordinates,null);
 assert.ok(r.items.every(x=>x.requirementsUnknown===true&&x.quantity===null));
 assert.ok(r.trainers.every(x=>x.listedReward===null&&x.team.length===0&&x.stageUnresolved===true&&x.rematchListed===null&&x.teamStatus.includes('unverified')));
 assert.equal(new Set(r.items.map(i=>i.id)).size,4);
 assert.ok(r.items.find(i=>i.id==='lemonade').location.includes('hidden status'));
 assert.equal(r.additionalSources.length,3);
 assert.equal(A.acquisition([r],'TM - Fling').length,1);
 assert.equal(A.acquisition([r],'TM - False Swipe').length,0);
 assert.equal(r.npcs.find(x=>x.id.endsWith('fling-gift')).itemIds[0],'fling');
 assert.ok(r.navigationNotes.some(x=>x.includes('exact unlock flag')));
 assert.ok(r.coverage.trainers.includes('unverified'));
});
