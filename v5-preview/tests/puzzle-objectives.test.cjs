const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-puzzle-objectives.js');
const ship=require('../routes/hoenn-abandoned-ship.json'),silph=require('../routes/kanto-silph-co.json'),ice=require('../routes/johto-ice-path.json'),tower=require('../routes/hoenn-mirage-tower.json'),ruins=require('../routes/sinnoh-solaceon-ruins.json');
test('ship key targets only show checkpoints through selected key rather than all rooms',()=>{
 const early=P.plan(ship,'item:b1f-locked-rooms-room-1-key-2'),scanner=P.plan(ship,'item:b1f-locked-rooms-scanner-6');
 assert.equal(early.steps.length,3);assert.equal(scanner.steps.length,7);assert.equal(early.steps.some(x=>x.includes('Scanner')),false);assert.equal(scanner.routable,false);
 assert.equal(P.plan(ship,'item:captain-s-office-storage-key-1').status,'target-location-only');
});
test('exact item and trainer identities keep unrelated objectives separate',()=>{
 assert.equal(P.plan(silph,'item:5f-card-key').steps.length,1);
 assert.equal(P.plan(silph,'trainer:npc:kanto:silph-co:11f-boss-giovanni').steps.length,1);
 assert.equal(P.plan(ice,'item:waterfall').steps.length,2);
 assert.equal(P.plan(ice,'item:iron').status,'target-location-only');
 assert.equal(P.plan(ruins,'item:hm-defog').steps.length,7);
 assert.equal(P.plan(ruins,'item:fire-stone').steps.length,0);
});
test('choices remain alternative and connections do not become verified exits',()=>{
 const q=P.plan(tower,'item:4f-root-fossil');assert.equal(q.target.choiceGroup,'summit-fossil');
 assert.equal(P.render(tower,q.target.id).includes('Alternative reward'),true);
 assert.equal(P.plan(tower,'connection:0').routable,false);
 assert.equal(P.plan(ship,'item:unknown'),null);
 assert.equal(P.choices({...ship,items:[ship.items[0],ship.items[0]]}).some(x=>x.id==='item:'+ship.items[0].id),false);
});
