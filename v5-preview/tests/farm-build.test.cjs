const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const input={scope:"fictional-character",patch:"fixture",checks:{}};
 test("Breloom includes all core requirements and source-linked acquisition notes",()=>{const r=api.requirements("breloom");a.equal(r.fields.some(x=>x.label==="Spore"),true);a.equal(r.fields.some(x=>x.label==="Toxic Orb"),true);a.equal(r.notes.length,4)});
 test("missing and unknown are different",()=>{const r=api.assess("breloom",{...input,checks:{party:"missing"}});a.equal(r.status,"missing");a.equal(r.missing,1);a.equal(r.unknown,r.fields.length-1)});
 test("manual completion never grants route eligibility",()=>{const checks=Object.fromEntries(api.requirements("breloom").fields.map(f=>[f.id,"confirmed"]));const r=api.assess("breloom",{...input,checks});a.equal(r.status,"manually-ready");a.equal(r.routeEligible,false)});
 test("held item theft requires an empty slot",()=>{a.equal(api.requirements("banette").fields.some(f=>f.id==="empty-slot"),true);a.equal(api.requirements("munchlax").fields.some(f=>f.id==="empty-slot"),true)});
 test("explicit scope and patch required",()=>{a.throws(()=>api.assess("breloom",{...input,scope:""}));a.throws(()=>api.assess("breloom",{...input,patch:""}))});
 test("invalid states and preset IDs rejected",()=>{a.throws(()=>api.assess("breloom",{...input,checks:{party:true}}));a.throws(()=>api.assess("breloom",{...input,checks:{fake:"confirmed"}}));a.throws(()=>api.requirements("fake"))});
 test("utility preset checks team rather than invented species",()=>{a.equal(api.requirements("horde").fields[0].label,"Assemble compatible party")});
})(test,assert,require('../v5-farm-build.js'));
