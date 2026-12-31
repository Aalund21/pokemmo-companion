'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-challenge.js'),a=require('../routes/unova-castelia-city.json'),b=require('../routes/unova-route-4.json');
const prior=JSON.stringify([a.id,'trainers','npc:unova:castelia-city:rival-bianca']),target={handoff:b,advisoryHandoff:true};
test('Castelia advisory departure keeps the actual Bianca gate, without granting travel',()=>{
 assert.deepEqual(C.guideCasteliaGateDeparture(a,target,prior),{area:'Castelia Gate',goal:prior,exit:'Route 4'});
 assert.equal(C.guideMapStepKey(a,target),null,'advisory handoff is not an ordinary exit');
 for(const p of [null,JSON.stringify([a.id,'items','fly']),JSON.stringify([a.id,'trainers','npc:unova:castelia-city:gym-leader-burgh'])])assert.equal(C.guideCasteliaGateDeparture(a,target,p),null);
 for(const t of [{...target,advisoryHandoff:false},{...target,travelHandoff:true},{...target,done:true},{...target,handoff:{...b,id:'unova:route-5'}},{...target,handoff:{...b,connections:[...b.connections,{name:a.name,direction:'south',requires:null}]}}])assert.equal(C.guideCasteliaGateDeparture(a,t,prior),null);
 const changed={...a,connections:a.connections.map(e=>e.name===b.name?{...e,requires:[]}:e)};assert.equal(C.guideCasteliaGateDeparture(changed,target,prior),null);
});
test('only explicit advisory navigation following the latest observed Bianca victory carries an entrance alias',()=>{
 const run={id:'current',startedAt:1},key=JSON.stringify([a.id,'exits','handoff:'+b.id]),hint=C.guideMapNavigationHint(run,a,b,key,3);
 assert.deepEqual(hint,{runId:run.id,source:a.id,area:b.id,key,at:3,navigationOnly:true,casteliaGate:true});
 const mark={runId:run.id,areaId:a.id,objective:prior,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Observed',at:2};
 assert.deepEqual(C.guideMapArrivalReference(run,b,[a,b],[mark],hint,4),{fromArea:'Castelia Gate',key,navigationOnly:true});
 for(const rows of [[],[{...mark,objective:'wrong'}],[{...mark,kind:'item-collected'}],[{...mark,source:'unreviewed'}],[mark,{...mark,at:2}],[mark,{...mark,at:4,objective:'other'}],[{...mark,runId:'other'}]])assert.equal(C.guideMapArrivalReference(run,b,[a,b],rows,hint,4),null);
 assert.equal(C.guideMapArrivalReference(run,b,[a,b],[mark],{...hint,casteliaGate:false},4),null);
 assert.equal(C.guideMapArrivalReference(run,b,[a,b],[mark],null,4),null);
 assert.equal(C.guideMapArrivalHint(run,a,b,key,3),null,'not an unconditional route');
});
