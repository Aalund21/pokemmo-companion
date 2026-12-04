const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,assert,api){
 const base={battles:20,individuals:100,defeated:90,caught:0,seconds:600,cash:1000,cost:200,itemValue:500,evs:180,pickupBattles:2,heldSuccesses:5};
 test("twelve distinct role presets with sources",()=>{assert.equal(api.list().length,12);assert.equal(api.list("catch").length,5);assert.equal(api.list().every(x=>x.source.startsWith("https://")),true)});
 test("preset does not invent move PP",()=>{assert.equal(api.list()[0].pp,undefined);const a=api.list();a[0].moves.push("fake");assert.equal(api.list()[0].moves.length,2)});
 test("battle and individual denominators separate",()=>{const r=api.measure(base);assert.equal(r.battlesPerHour,120);assert.equal(r.individualsPerHour,600);assert.equal(r.pickupPerBattle,.1);assert.equal(r.heldPerInspected,.05)});
 test("EV and net profitability computed from observed inputs",()=>{const r=api.measure(base);assert.equal(r.evPerHour,1080);assert.equal(r.net,1300);assert.equal(r.netPerHour,7800)});
 test("unknown is distinct from measured zero",()=>{const r=api.measure({...base,itemValue:null,evs:null,heldSuccesses:0});assert.equal(r.netPerHour,null);assert.equal(r.evPerHour,null);assert.equal(r.heldPerInspected,0)});
 test("impossible counts rejected",()=>{for(const patch of [{individuals:10},{pickupBattles:21},{heldSuccesses:101},{caught:11},{seconds:0}])assert.throws(()=>api.measure({...base,...patch}))});
 test("costs can exceed observed receipts",()=>{assert.equal(api.measure({...base,cost:2000}).net,-500)});
 test("Breloom target and recovery choices are independent and preserve shared evolution identity",()=>{const rows=api.list("catch").filter(x=>x.pokemon==="Breloom");assert.equal(rows.length,4);for(const r of rows){assert.equal(r.moves.includes("Substitute"),r.ditto);assert.equal(r.ability==="Poison Heal",r.recovery);assert.equal(r.held==="Toxic Orb",r.recovery);assert.equal(r.evolutionPreset,"breloom");assert.equal(r.moves.includes("Spore"),true);}});
})(test,assert,require('../v5-farm-roles.js'));
