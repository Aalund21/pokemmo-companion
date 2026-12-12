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

test('gym-dependent rewards distinguish prerequisite evidence from actual collection',()=>{
 const pet='hoenn:petalburg-city',dew='hoenn:dewford-town',mau='hoenn:mauville-city',flower='hoenn:route-104';
 const petalburg=route(pet,['wally-surf','norman-facade']),dewford=route(dew,['sludge-bomb']),mauville=route(mau,['basement','shock-wave']),flowers=route(flower,['white-herb']);
 const facade=record(pet,'items','norman-facade'),shock=record(mau,'items','shock-wave');
 for(const r of [petalburg,dewford]){assert.equal(A.status([],run,r,now)[0].state,'prerequisite-pending');assert.equal(A.status([facade],run,r,now)[0].state,'eligible-for-review')}
 for(const r of [mauville,flowers]){assert.equal(A.status([],run,r,now)[0].state,'prerequisite-pending');assert.equal(A.status([shock],run,r,now)[0].state,'eligible-for-review')}
 assert.equal(E.routingContext([facade],run,petalburg,now).checks[key(pet,'items','wally-surf')],undefined);
 const surf=record(pet,'items','wally-surf',3000);
 assert.equal(A.status([surf,facade],run,petalburg,now)[0].state,'done');
 assert.equal(A.status([surf,{...facade,at:4000}],run,petalburg,now)[0].state,'order-review');
 assert.equal(A.status([surf],run,petalburg,now)[0].state,'done');
});

test('direct reviewed milestones unlock rewards without requiring unrelated item collection',()=>{
 const pet=route('hoenn:petalburg-city',['wally-surf','norman-facade']),elm=route('johto:new-bark-town',['elm-master-ball','elm-ticket']);
 const form={factId:'hoenn-norman-defeated',at:2000,confirmed:true,evidence:'Reviewed actual gym victory'};
 const next=A.reviewFact(run,form,now);
 assert.equal(A.reviewFact(next,form,now),next);
 assert.throws(()=>A.reviewFact(next,{...form,at:3000},now));
 for(const patch of [{factId:'unknown'},{confirmed:false},{at:999},{at:now+1}])assert.throws(()=>A.reviewFact(run,{...form,...patch},now));
 assert.equal(A.status([],next,pet,now)[0].state,'eligible-for-review');
 assert.equal(A.status([],{...next,id:'other'},pet,now)[0].state,'prerequisite-pending');
 assert.deepEqual(A.status([],run,elm,now).map(x=>x.state),['prerequisite-pending','prerequisite-pending']);
 const badges=A.reviewFact(next,{...form,factId:'johto-eight-badges'},now);
 assert.deepEqual(A.status([],badges,elm,now).map(x=>x.state),['eligible-for-review','prerequisite-pending']);
 const hall=A.reviewFact(badges,{...form,factId:'johto-hall-of-fame',at:3000},now);
 assert.deepEqual(A.status([],hall,elm,now).map(x=>x.state),['eligible-for-review','eligible-for-review']);
 assert.deepEqual(E.routingContext([],hall,elm,now).checks,{});
 assert.equal(A.status([record(elm.id,'items','elm-ticket',2500)],hall,elm,now)[1].state,'order-review');
});
