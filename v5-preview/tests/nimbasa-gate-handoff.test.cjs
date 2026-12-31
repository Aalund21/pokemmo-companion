'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-challenge.js'),a=require('../routes/unova-route-4.json'),b=require('../routes/unova-nimbasa-city.json');
const prior=JSON.stringify([a.id,'trainers','npc:unova:route-4:rival-cheren']),target={handoff:b,advisoryHandoff:true};
test('north gate after Route 4 Cheren is an advisory original-map reference, not access or completed travel',()=>{
 assert.deepEqual(C.guideNimbasaGateDeparture(a,target,prior),{area:'Route 4',goal:prior,exit:'Nimbasa City'});
 assert.equal(C.guideMapStepKey(a,target),null);
 for(const key of [null,JSON.stringify([a.id,'items','ultra']),JSON.stringify([a.id,'trainers','wrong'])])assert.equal(C.guideNimbasaGateDeparture(a,target,key),null);
 for(const t of [{...target,advisoryHandoff:false},{...target,travelHandoff:true},{...target,done:true},{...target,handoff:{...b,id:'unova:route-5'}},{...target,handoff:{...b,connections:[...b.connections,{name:a.name,direction:'south',requires:null}]}}])assert.equal(C.guideNimbasaGateDeparture(a,t,prior),null);
 assert.equal(C.guideNimbasaGateDeparture({...a,trainers:[...a.trainers,a.trainers.find(t=>t.id==='npc:unova:route-4:rival-cheren')]},target,prior),null);
});
test('only requested north gate arrival after latest actual Cheren victory retains the physical entrance alias',()=>{
 const run={id:'r',startedAt:1},key=JSON.stringify([a.id,'exits','handoff:'+b.id]),hint=C.guideMapNavigationHint(run,a,b,key,3),mark={runId:run.id,areaId:a.id,objective:prior,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Observed',at:2};
 assert.deepEqual(hint,{runId:'r',source:a.id,area:b.id,key,at:3,navigationOnly:true,nimbasaGate:true});
 assert.deepEqual(C.guideMapArrivalReference(run,b,[a,b],[mark],hint,4),{fromArea:'Nimbasa Gate',key,navigationOnly:true});
 for(const history of [[],[{...mark,objective:'wrong'}],[{...mark,kind:'item-collected'}],[{...mark,source:'unreviewed'}],[mark,{...mark,at:2}],[mark,{...mark,at:4,objective:'other'}],[{...mark,runId:'other'}]])assert.equal(C.guideMapArrivalReference(run,b,[a,b],history,hint,4),null);
 assert.equal(C.guideMapArrivalReference(run,b,[a,b],[mark],{...hint,nimbasaGate:false},4),null);
 assert.equal(C.guideMapArrivalReference(run,b,[a,b],[mark],null,4),null);
 assert.equal(C.guideMapArrivalHint(run,a,b,key,3),null);
});
test('Elesa Gym victory keeps an advisory reference to the northwest gate, with scoped Route 5 arrival history',()=>{
 const city=b,route=require('../routes/unova-route-5.json'),badge=JSON.stringify([city.id,'guide-action','nimbasa-bolt-badge']),target={handoff:route,advisoryHandoff:true};
 assert.deepEqual(C.guideNimbasaWestDeparture(city,target,badge),{area:'Nimbasa City',goal:JSON.stringify([city.id,'trainers','npc:unova:nimbasa-city:gym-leader-elesa']),exit:'Route 5'});
 assert.equal(C.guideMapStepKey(city,target),null);
 const run={id:'r',startedAt:1},key=JSON.stringify([city.id,'exits','handoff:'+route.id]),hint=C.guideMapNavigationHint(run,city,route,key,3),mark={runId:run.id,areaId:city.id,objective:badge,kind:'story-action',source:'manual-reviewed-observation',evidence:'Observed',at:2};
 assert.deepEqual(hint,{runId:'r',source:city.id,area:route.id,key,at:3,navigationOnly:true,nimbasaWest:true});
 assert.deepEqual(C.guideMapArrivalReference(run,route,[city,route],[mark],hint,4),{fromArea:'Nimbasa Gate',key,navigationOnly:true});
 for(const rows of [[],[{...mark,objective:'wrong'}],[{...mark,kind:'trainer-victory'}],[{...mark,source:'unreviewed'}],[mark,{...mark,at:2}],[mark,{...mark,at:4,objective:'other'}]])assert.equal(C.guideMapArrivalReference(run,route,[city,route],rows,hint,4),null);
 assert.equal(C.guideMapArrivalHint(run,city,route,key,3),null);
 assert.equal(C.guideNimbasaWestDeparture(city,target,JSON.stringify([city.id,'items','bike'])),null);
});
