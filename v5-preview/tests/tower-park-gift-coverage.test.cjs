const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
const [tower,park,city]=["unova:celestial-tower","johto:national-park","johto:goldenrod-city"].map(id=>require('../routes/'+id.replace(':','-')+'.json'));
test('New reference leads retain uncertainty and do not assert unknown identities',()=>{A.validate([tower,park,city]);assert.equal(tower.trainers.length,5);assert.ok(tower.trainers.every(t=>t.listedReward===null&&t.team.length===0));assert.equal(A.acquisition([tower],'Super Potion').length,0);assert.equal(park.items.length,6);assert.equal(park.trainers.length,0);assert.ok(city.items.some(i=>i.id==='bill-eevee'&&i.requirementsUnknown));});

test('Historical Celestial Tower trainers have unknown rematch eligibility',()=>{assert.ok(tower.trainers.every(t=>t.rematchListed===null&&t.stageUnresolved&&t.team.length===0));});
