const test=require('node:test'),assert=require('node:assert/strict');
(function tests(test,assert,api){
 const base={id:"1",region:"Kanto",area:"Kindle Road",rockId:"manual-1",patch:"fixture",conditions:"same character, no zone reset",brokenAt:1000,lastAbsentAt:1290,firstReadyAt:1310};
 test("unknown cooldown is never replaced by a guide estimate",()=>{assert.equal(api.list([]).every(x=>x.cooldownSeconds===null),true);assert.equal(api.summarize([]).interval,null)});
 test("respawn interval is open lower and closed upper",()=>{const r=api.sample(base);assert.equal(r.lowerExclusive,290);assert.equal(r.upperInclusive,310)});
 test("same rock independent visits narrow fixed cooldown hypothesis",()=>{const r=api.summarize([base,{...base,id:"2",brokenAt:2000,lastAbsentAt:2299,firstReadyAt:2301}]);assert.equal(r.interval.lowerExclusive,299);assert.equal(r.interval.upperInclusive,301);assert.equal(r.cooldownSeconds,null)});
 test("inconsistent intervals are not averaged",()=>{const r=api.summarize([base,{...base,id:"2",brokenAt:2000,lastAbsentAt:2400,firstReadyAt:2410}]);assert.equal(r.status,"inconsistent");assert.equal(r.interval,null)});
 test("overlapping episodes or different rock identity rejected",()=>{assert.throws(()=>api.summarize([base,{...base,id:"2",brokenAt:1200,lastAbsentAt:1490,firstReadyAt:1510}]));assert.throws(()=>api.summarize([base,{...base,id:"2",rockId:"different"}]))});
 test("direct and encounter-held denominators remain distinct",()=>{const r=api.counts({rocks:100,encounters:20,heldSuccesses:5,directSuccesses:3});assert.equal(r.encounterPerRock,.2);assert.equal(r.heldPerEncounter,.25);assert.equal(r.heldPerRock,.05);assert.equal(r.directPerRock,.03)});
 test("no encounter means unknown conditional rate, not zero",()=>{assert.equal(api.counts({rocks:10,encounters:0,heldSuccesses:0,directSuccesses:0}).heldPerEncounter,null);assert.throws(()=>api.counts({rocks:10,encounters:5,heldSuccesses:6,directSuccesses:0}))});
 test("canonical areas require exact region and area match",()=>{const r=api.list([{region:"Kanto",name:"Mt. Ember"}],"Kanto");assert.equal(r.filter(x=>x.canonical).length,1)});
})(test,assert,require('../v5-rock-evidence.js'));
