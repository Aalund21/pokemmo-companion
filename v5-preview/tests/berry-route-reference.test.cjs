'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {unovaBerryOptions,berryForestChecklist}=require('../berry-route-reference.cjs');
const city='unova:mistralton-city',black='unova:black-city',route='unova:route-14',shrine='unova:abundant-shrine';
const base={regionId:'unova',originId:black,enabledSites:[city,shrine],confirmedFieldMoves:['Surf','Waterfall','Fly'],confirmedFlyDestinations:[]};
test('Mistralton-only run offers local directions, without estimated time or count',()=>{
 const [option,...rest]=unovaBerryOptions({...base,originId:city,enabledSites:[city]});
 assert.equal(option.siteId,city);assert.equal(option.method,'walk');assert.match(option.steps[0],/southwest/);
 assert.equal(option.minutes,null);assert.equal(option.plotCount,null);assert.deepEqual(rest,[]);
});
test('first Shrine visit requires Surf and Waterfall without assuming Fly',()=>{
 for(const move of ['Surf','Waterfall'])assert.deepEqual(unovaBerryOptions({...base,confirmedFieldMoves:[move,'Fly']}),[]);
 const [option,...rest]=unovaBerryOptions(base);
 assert.equal(option.method,'ground');assert.deepEqual(option.requires,['Surf','Waterfall']);
 assert.match(option.steps[0],/Black City north/);assert.deepEqual(rest,[]);
});
test('starting on Route 14 does not send the player back to Black City',()=>{
 const [option]=unovaBerryOptions({...base,originId:route});
 assert.equal(option.steps.length,1);
 assert.match(option.steps[0],/Surf and Waterfall/);
});
test('return Fly is offered alongside ground only after exact destination confirmation',()=>{
 assert.deepEqual(unovaBerryOptions({...base,confirmedFlyDestinations:[shrine]}).map(x=>x.method),['ground','fly']);
 assert.deepEqual(unovaBerryOptions({...base,confirmedFlyDestinations:[shrine],confirmedFieldMoves:['Fly']}).map(x=>x.method),['fly']);
 assert.deepEqual(unovaBerryOptions({...base,confirmedFlyDestinations:[shrine],confirmedFieldMoves:['Surf','Waterfall']}).map(x=>x.method),['ground']);
 assert.deepEqual(unovaBerryOptions({...base,confirmedFlyDestinations:['unova2:abundant-shrine']}).map(x=>x.method),['ground']);
});
test('unavailable sites, unknown origins and a different region do not inherit routes',()=>{
 assert.deepEqual(unovaBerryOptions({...base,enabledSites:[city]}),[]);
 assert.deepEqual(unovaBerryOptions({...base,originId:'Unova'}),[]);
 assert.deepEqual(unovaBerryOptions({...base,regionId:'unova2',confirmedFlyDestinations:[shrine]}),[]);
});
test('Berry Forest has thirteen existing marked-grass IDs and a separate quest reward',()=>{
 const f=berryForestChecklist();
 assert.equal(f.kind,'manual-collect');assert.equal(f.points.length,13);assert.equal(new Set(f.points.map(x=>x.id)).size,13);
 assert.ok(!f.points.some(x=>x.id==='iapapa-berry'));assert.equal(f.questReward.id,'iapapa-berry');assert.equal(f.questReward.name,'Iapapa Berry');assert.match(f.questReward.location,/Lostelle after rescuing her from Hypno/);
 const source=require('../routes/kanto-berry-forest.json');assert.equal(source.items.find(x=>x.id==='iapapa-berry').kind,'gift');
 assert.equal(f.repeatability,'unknown');assert.equal(f.resetMinutes,null);
});
