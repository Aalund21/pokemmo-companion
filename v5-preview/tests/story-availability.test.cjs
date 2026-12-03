const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-story-availability.js'),E=require('../v5-story-evidence.js');
const now=100000,run={id:'run',startedAt:1000},rust='hoenn:rustboro-city',tunnel='hoenn:rusturf-tunnel',cave='hoenn:granite-cave',road='sinnoh:route-210';
const route=(id,items)=>({id,region:id.split(':')[0],name:id,items:items.map(id=>({id,name:id})),trainers:[]});
const routes=[route(rust,['devon-ball','devon-exp','stone-letter','cutter-cut']),route(tunnel,['goods']),route(cave,['steel-wing']),route(road,['charm'])];
const key=(a,k,id)=>JSON.stringify([a,k,id]);
const record=(area,kind,id,at=2000)=>({runId:run.id,areaId:area,kind:kind==='story'?'story-action':'item-collected',objective:key(area,kind,id),at});
test('cross-area story reward prerequisites only unlock with current run evidence',()=>{
 const goods=record(tunnel,'items','goods'),letter=record(rust,'items','stone-letter'),wing=record(cave,'items','steel-wing');
 assert.equal(A.blocked([],run,routes[0],now).length,2);
 assert.deepEqual(A.blocked([goods],run,routes[0],now).map(x=>x.key),[key(rust,'items','devon-exp')]);
 assert.equal(A.blocked([letter],run,routes[2],now).length,0);
 assert.equal(A.blocked([goods,letter,wing],run,routes[0],now).length,0);
 for(const patch of [{runId:'other'},{at:999},{at:now+1},{areaId:rust},{kind:'story-action'}])assert.equal(A.blocked([{...goods,...patch}],run,routes[0],now).length,2);
 assert.equal(E.routingContext([goods],run,routes[0],now).blockedObjectives.length,1);
 assert.equal(E.routingContext([goods],run,routes[0],now).checks[key(rust,'items','devon-ball')],undefined);
});
test('return opportunities require earlier area evidence and an uncollected eligible reward',()=>{
 const visit=record(rust,'items','cutter-cut'),goods=record(tunnel,'items','goods'),reward=record(rust,'items','devon-ball');
 assert.equal(A.returns([goods],run,routes,tunnel,now).length,0);
 assert.deepEqual(A.returns([visit,goods],run,routes,tunnel,now).map(x=>x.key),[reward.objective]);
 assert.equal(A.returns([visit,goods],run,routes,rust,now).length,0);
 assert.equal(A.returns([visit,goods,reward],run,routes,tunnel,now).length,0);
 assert.equal(A.returns([visit,goods],{...run,id:'new'},routes,tunnel,now).length,0);
});
test('same-area story action unlocks charm eligibility; unknown reference stays unresolved',()=>{
 const psyduck=record(road,'story','route-210-psyduck');
 assert.equal(A.status([],run,routes[3],now)[0].state,'prerequisite-pending');
 assert.equal(A.status([psyduck],run,routes[3],now)[0].state,'eligible-for-review');
 assert.equal(A.status([psyduck],run,{...routes[3],items:[]},now)[0].state,'reference-review');
});
