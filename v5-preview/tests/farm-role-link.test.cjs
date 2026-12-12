const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const q={region:"Unova",areaId:"unova:route-13",target:"Flame Orb",method:"held",patch:"fixture",conditions:"same",unit:"money"},m={battles:10,individuals:10,defeated:10,caught:0,seconds:100,cash:0,cost:50,itemValue:100,evs:null,pickupBattles:null,heldSuccesses:1};
 const r=(id,delta={},changes={})=>({id,label:id,context:{...q,...delta},measurements:{...m,...changes}});
 test("held-item lead offers only relevant roles",()=>{const x=api.suggest({method:"held",species:"Heatmor"});a.equal(x.candidates.length,2);a.equal(x.routeEligible,false);a.equal(x.candidates.every(r=>r.role==="held"),true)});
 test("pickup includes money and Pickup roles",()=>{a.equal(api.suggest({method:"pickup"}).candidates.some(r=>r.id==="meowth"),true)});
 test("direct rock drops do not imply Thief or Pickup",()=>{a.equal(api.suggest({method:"rockDirect"}).candidates.length,0);a.equal(api.suggest({method:"Exchange"}).status,"no-specific-build")});
 test("only matching context ranks together",()=>{const x=api.compare([r("a"),r("b",{patch:"older"}),r("c",{target:"other"}),r("d",{conditions:"different"}),r("e",{areaId:"unova:route-4"})],q);a.equal(x.length,1);a.equal(x[0].id,"a")});
 test("unknown profit last, negative profit still observed",()=>{const x=api.compare([r("unknown",{},{itemValue:null}),r("negative",{},{cost:200}),r("positive")],q);a.equal(x.map(y=>y.id).join(","),"positive,negative,unknown")});
 test("different units cannot be pooled",()=>{a.equal(api.compare([r("a",{unit:"pokemon"})],q).length,0)});
 test("duplicate sessions rejected",()=>{a.throws(()=>api.compare([r("a"),r("a")],q))});
})(test,assert,require('../v5-farm-role-link.js'));
