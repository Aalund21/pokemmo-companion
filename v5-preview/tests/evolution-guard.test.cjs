const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const base={preset:"breloom",currentSpecies:"Shroomish",nextSpecies:"Breloom",reviewed:true,requiredMovesRetained:true,requiredAbilityAvailable:true};
 test("Spore must actually be learned before evolution",()=>{a.equal(api.assess({...base,moveLearned:false}).status,"must-cancel");a.equal(api.assess({...base,moveLearned:true}).status,"manually-cleared")});
 test("unknown learned state also blocks evolution",()=>{a.equal(api.assess(base).status,"must-cancel")});
 test("all three Pickup builds block ability-losing evolution",()=>{for(const r of api.list().filter(r=>r.kind==="retain-ability"))a.equal(api.assess({...base,preset:r.preset,currentSpecies:r.from,nextSpecies:r.to,moveLearned:true}).status,"must-cancel")});
 test("confirmed Spore does not waive ability verification",()=>{a.equal(api.assess({...base,moveLearned:true,requiredAbilityAvailable:false}).status,"hold-for-review")});
 test("unlisted evolution never assumed safe",()=>{a.equal(api.assess({preset:"banette",currentSpecies:"Shuppet",nextSpecies:"Banette"}).status,"hold-for-review")});
 test("manual evidence required for unlisted evolution",()=>{a.equal(api.assess({...base,preset:"banette",currentSpecies:"Shuppet",nextSpecies:"Banette"}).status,"manually-cleared")});
 test("data immutable and all rules source linked",()=>{const r=api.list();a.equal(r.length,4);r[0].move="Other";a.equal(api.list()[0].move,"Spore");a.equal(api.list().every(x=>x.source.startsWith("https://")),true)});
})(test,assert,require('../v5-evolution-guard.js'));
