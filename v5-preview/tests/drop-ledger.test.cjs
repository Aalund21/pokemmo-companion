const test=require('node:test'),assert=require('node:assert/strict');
const lib=require('../v5-drop-ledger.js');
(function tests(test,assert,lib){
 const sample={id:"s1",date:"2026-12-03",item:"Super Repel",region:"Unova",area:"Route 4",method:"trainerPickup",unit:"battle",species:"",encounter:"single",boost:"none",patch:"example",conditions:"known eligible",attempts:20,successes:2};
 const sight={id:"u1",date:"2026-12-03",item:"Super Repel",region:"Unova",area:"Route 4",species:"",circumstance:"Reward seen after battle; source uncertain"};
 test("unclassified sighting never becomes a drop-rate sample",()=>{const l=lib.createLedger();l.addSighting(sight);assert.equal(l.summarize().length,0);assert.equal(l.query().length,1);l.addSample(sample);assert.equal(l.summarize()[0].attempts,20)});
 test("confirmed samples grouped by exact context",()=>{const l=lib.createLedger();l.addSample(sample);l.addSample({...sample,id:"s2",attempts:30,successes:3});l.addSample({...sample,id:"s3",boost:"different"});assert.equal(l.summarize().length,2);assert.equal(l.summarize()[0].attempts,50);assert.equal(l.summarize()[0].probability,.1)});
 test("search and edits do not leak mutable records",()=>{const l=lib.createLedger();l.addSighting(sight);const r=l.query({item:"repel",region:"unova"});assert.equal(r.length,1);r[0].item="other";assert.equal(l.query()[0].item,"Super Repel");assert.equal(l.query({area:"Route 5"}).length,0)});
 test("duplicate IDs idempotent and conflicting kinds rejected",()=>{const l=lib.createLedger();assert.equal(l.addSample(sample),true);assert.equal(l.addSample(sample),false);assert.throws(()=>l.addSighting({...sight,id:"s1"}));assert.throws(()=>l.addSample({...sample,successes:3}))});
 test("separate sessions never share observations",()=>{const a=lib.createLedger(),b=lib.createLedger();a.addSample(sample);assert.equal(b.query().length,0);assert.equal(a.remove("s1"),true);a.addSighting(sight);a.clear();assert.equal(a.query().length,0)});
 test("invalid sightings and samples rejected",()=>{const l=lib.createLedger();assert.throws(()=>l.addSighting({...sight,date:"2026-02-30"}));assert.throws(()=>l.addSample({...sample,attempts:0}));assert.equal(l.query().length,0)});
})(test,assert,lib);
