const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
const ids=['hoenn:route-114','kanto:route-9','hoenn:route-118','sinnoh:route-211','hoenn:route-127','hoenn:verdanturf-town','johto:cianwood-city','kanto:route-5','sinnoh:lost-tower','hoenn:fortree-city','sinnoh:route-209','sinnoh:iron-island'];
const rows=ids.map(id=>require('../routes/'+id.replace(':','-')+'.json')),by=new Map(rows.map(r=>[r.id,r]));
test('Expanded references have stable IDs, valid item links, and unverified source positions',()=>{
 A.validate(rows);
 assert.equal(rows.length,12);
 for(const r of rows){
  assert.equal(r.map.coordinates,null);
  assert.ok(r.additionalSources.length);
  for(const n of r.npcs||[])for(const id of n.itemIds||[])assert.ok(r.items.some(i=>i.id===id),r.id+' '+id);
  for(const i of r.items.filter(x=>x.note?.includes('walkthrough; current availability')||x.note?.includes('Secondary PokeMMO community reference'))){
   assert.equal(i.requirementsUnknown,true);assert.equal(i.quantity,null);assert.ok(i.source.startsWith('https://'));
  }
 }
});
test('New pickups appear in exact-name acquisition index; conditional routes stay conditional',()=>{
 assert.ok(A.acquisition(rows,'TM - Dig').some(x=>x.route.id==='hoenn:route-114'));
 assert.ok(A.acquisition(rows,'Good Rod').some(x=>x.route.id==='hoenn:route-118'));
 assert.ok(A.acquisition(rows,'Good Rod').some(x=>x.route.id==='sinnoh:route-209'));
 assert.deepEqual(by.get('hoenn:route-114').items.find(i=>i.id==='rare-candy').requires,['Surf','Waterfall']);
 assert.deepEqual(by.get('sinnoh:route-211').items.find(i=>i.id==='stored-power').requires,['Rock Climb']);
 assert.equal(by.get('sinnoh:iron-island').items.length,24);
 assert.equal(by.get('sinnoh:iron-island').items.filter(i=>i.name==='Star Piece').length,5);
 assert.equal(by.get('johto:cianwood-city').trainers.find(t=>t.name==='Eusine').listedReward,null);
 assert.equal(by.get('kanto:route-5').items.length,0);
 assert.ok(by.get('kanto:route-5').npcs.some(n=>n.kind==='Service'));
 assert.ok(by.get('hoenn:verdanturf-town').connections.some(c=>c.name==='Route 117'));
 assert.ok(by.get('hoenn:verdanturf-town').connections.some(c=>c.name==='Rusturf Tunnel'));
});
