const test=require('node:test'),assert=require('node:assert/strict');
(function tests(test,assert,fossil,bounds){
 test("all nine fossils searchable by species, item and origin",()=>{assert.equal(fossil.search().length,9);assert.equal(fossil.search("Kabuto")[0].item,"Dome Fossil");assert.equal(fossil.search("Unova").length,2)});
 test("Johto acquisition is distinct from revival availability",()=>{assert.equal(fossil.acquisition("Helix Fossil").some(r=>r.region==="Johto"),true);const r=fossil.revival([{region:"Johto",name:"Ruins of Alph",id:"j"}],["j"]);assert.equal(r.find(x=>x.region==="Johto").eligible,false)});
 test("service requires exact area and user access confirmation",()=>{const routes=[{region:"Kanto",name:"Cinnabar Island",id:"k"}];assert.equal(fossil.revival(routes).find(r=>r.region==="Kanto").eligible,false);assert.equal(fossil.revival(routes,["k"]).find(r=>r.region==="Kanto").eligible,true)});
 test("acquisition leads never imply numeric rates",()=>{assert.equal(fossil.acquisition("Cover Fossil").length,2);assert.equal(fossil.acquisition("Cover Fossil").every(r=>r.probability===null),true)});
 const sample={id:"a",region:"Kanto",area:"A",rockId:"one",patch:"fixture",conditions:"same",brokenAt:0,lastAbsentAt:290,firstReadyAt:310};
 const input={graph:{nodes:[{id:"a"}],edges:[]},timings:[],unlocked:[],start:"a",sites:[{id:"one",node:"a",attempts:1,secondsPerAttempt:10,supplyCost:0,healUnits:0,readyAfter:0,cooldown:null,probability:.1,itemsPerSuccess:1}],cycles:2,healing:{mode:"none",capacity:1,initial:1},unitPrice:100,saleFeeRate:0};
 test("respawn observation produces interval but never exact cooldown",()=>{const b=bounds.fromSamples([sample]);assert.equal(b.lowerExclusive,290);assert.equal(b.upperInclusive,310);assert.equal(bounds.fromSamples([]),null)});
 test("same order uses both conditional bounds",()=>{const b=bounds.fromSamples([sample]);const r=bounds.compare({...input,sites:[{...input.sites[0],cooldownBounds:b}]});assert.equal(r.result.best.totalSeconds,330);assert.equal(r.optimisticSameOrder.totalSeconds,310);assert.equal(r.mode,"conditional-bounds")});
 test("interval cannot apply to aggregate visits or override exact cooldown",()=>{const b=bounds.fromSamples([sample]);for(const patch of [{attempts:2},{cooldown:300}])assert.throws(()=>bounds.compare({...input,sites:[{...input.sites[0],...patch,cooldownBounds:b}]}));});
 test("unknown repeat cooldown remains unresolved",()=>{assert.equal(bounds.compare(input).result.best,null)});
})(test,assert,require('../v5-fossils.js'),require('../v5-rock-route-bounds.js'));
