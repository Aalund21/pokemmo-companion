const test=require('node:test');
const assert=require('node:assert/strict');
const api=require('../v5-drop-evidence.js');
(function suite(test,assert,api){
  const row={id:"manual-1",date:"2026-12-03",item:"Magnet",region:"Hoenn",area:"Route 110",method:"pickup",unit:"battle",encounter:"single",boost:"none",patch:"2026-11-19",conditions:"lead alive",attempts:100,successes:5};
  test("missing samples are unknown, not a zero rate",()=>{assert.equal(api.estimate([]).probability,null);assert.equal(api.forecast(null,100).chanceAtLeastOne,null)});
  test("observed counts retain denominator and interval",()=>{const r=api.estimate([row]);assert.equal(r.probability,.05);assert.equal(r.unit,"battle");assert.ok(r.interval95[0]<.05&&r.interval95[1]>.05)});
  test("zero successes still have an upper bound",()=>{const r=api.estimate([{...row,successes:0}]);assert.equal(r.interval95[0],0);assert.ok(r.interval95[1]>0)});
  test("all successes still have a lower bound",()=>{const r=api.estimate([{...row,successes:100}]);assert.equal(r.interval95[1],1);assert.ok(r.interval95[0]<1)});
  test("different denominator, patch, boosts, areas and encounter conditions cannot pool",()=>{for(const changed of [{patch:"older"},{boost:"charm"},{area:"Route 111"},{encounter:"horde"},{conditions:"other"},{method:"held",unit:"pokemon",species:"Magnemite"}])assert.throws(()=>api.estimate([row,{...row,...changed,id:"2"}]))});
  test("same context pools counts and exact duplicate is idempotent",()=>{const r=api.estimate([row,row,{...row,id:"2",attempts:50,successes:10}]);assert.equal(r.attempts,150);assert.equal(r.successes,15);assert.equal(r.samples,2)});
  test("same identity with different counts fails",()=>assert.throws(()=>api.estimate([row,{...row,successes:6}])));
  test("invalid counts, impossible date, missing context, and invalid denominator fail",()=>{for(const changed of [{successes:101},{attempts:0},{successes:1.1},{date:"2026-02-30"},{boost:""},{method:"held",unit:"battle"},{unit:"pokemon",method:"held",species:""}])assert.throws(()=>api.normalize({...row,...changed}))});
  test("forecast assumes independent attempts and handles endpoints",()=>{assert.ok(Math.abs(api.forecast(.1,10).chanceAtLeastOne-(1-.9**10))<1e-12);assert.equal(api.forecast(1,0).chanceAtLeastOne,0);assert.equal(api.forecast(1,5).chanceAtLeastOne,1);assert.equal(api.forecast(.5,10).expectedSuccessfulAttempts,5);assert.throws(()=>api.forecast(2,4))});
  test("source leads are searchable and do not invent percentages",()=>{const r=api.searchLeads({item:"metal coat",region:"sinnoh"});assert.equal(r.length,1);assert.equal(r[0].probability,null);assert.ok(r[0].source.startsWith("https://"));r[0].item="bad";assert.equal(api.searchLeads({region:"sinnoh",item:"Metal Coat"})[0].item,"Metal Coat")});
})(test,assert,api);
