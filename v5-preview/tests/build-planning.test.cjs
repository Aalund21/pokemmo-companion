const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const r={from:"Meowth",to:"Persian",patchReviewed:true,requirements:[{kind:"ability",name:"Pickup",outcome:"retained",reviewed:true}]};
 const c={lines:[{label:"TM",state:"needed",currency:"pokeyen",quantity:2,unitCost:5000},{label:"Orb",state:"needed",currency:"bp",quantity:1,unitCost:6400},{label:"Pokemon",state:"owned",currency:"pokeyen",quantity:1,unitCost:null}],baselineNetPerHour:10000,upgradedNetPerHour:15000,preparationHours:1,comparable:true};
 test("known ability loss overrides custom claim",()=>a.equal(api.evolution(r).status,"must-cancel"));
 test("generic explicit move loss blocks",()=>a.equal(api.evolution({...r,from:"A",to:"B",requirements:[{kind:"move",name:"Move",outcome:"lost"}]}).status,"must-cancel"));
 test("pre-evolution move must be actually learned",()=>{const x={from:"Shroomish",to:"Breloom",patchReviewed:true,requirements:[{kind:"move",name:"Spore",outcome:"learn-before",reviewed:true}]};a.equal(api.evolution(x).status,"must-cancel");a.equal(api.evolution({...x,requirements:[{...x.requirements[0],learned:true}]}).status,"manually-cleared")});
 test("unknown and unreviewed cannot clear",()=>a.equal(api.evolution({...r,from:"A",to:"B",requirements:[{kind:"ability",name:"A",outcome:"unknown",reviewed:true}]}).status,"hold-for-review"));
 test("cash and BP separate; owned not charged",()=>{const x=api.costs(c);a.equal(x.remainingCash,10000);a.equal(x.remainingBP,6400);a.equal(x.cashPaybackHours,2);a.equal(x.totalPaybackHours,4);a.equal(x.bpExcludedFromPayback,true)});
 test("unknown price blocks full cost and payback",()=>{const x=api.costs({...c,lines:[{...c.lines[0],unitCost:null}]});a.equal(x.remainingCash,null);a.equal(x.cashPaybackHours,null)});
 test("unmatched baseline or nonpositive improvement no payback",()=>{a.equal(api.costs({...c,comparable:false}).cashPaybackHours,null);a.equal(api.costs({...c,upgradedNetPerHour:9000}).cashPaybackHours,null)});
 test("no implicit free unknown ownership",()=>{a.equal(api.costs({...c,lines:[{...c.lines[0],state:"unknown",unitCost:0}]}).remainingCash,null)});
})(test,assert,require('../v5-build-planning.js'));
