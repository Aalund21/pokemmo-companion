const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const p={object_id:"fixture",species_name:"Breloom",level:41,location:"party",moves:[{move_name:"Spore"},{move_name:"False Swipe"}],ability_name:"Poison Heal",held_item_name:"Toxic Orb",iv:[31,31,20,0,20,31],ev:[0,252,0,0,0,252]};
 const input={species:"Breloom",moves:["Spore","False Swipe"],ability:"Poison Heal",heldItem:"Toxic Orb",ivMin:[null,31,null,null,null,null],evMin:[null,252,null,null,null,252],levelMin:40};
 test("existing exact build matches snapshot only",()=>{const r=api.compare({records:[p]},input)[0];a.equal(r.status,"snapshot-match");a.equal(r.routeEligible,false)});
 test("missing move ability and held item separately",()=>{const r=api.compare({records:[p]},{...input,moves:["Substitute"],ability:"Other",heldItem:"Other"})[0];a.equal(r.missing,3)});
 test("EV and IV targets independent",()=>{const r=api.compare({records:[p]},{...input,ivMin:[null,null,31,null,null,null],evMin:[252,null,null,null,null,null]})[0];a.equal(r.missing,2)});
 test("unknown data not treated as missing or ready",()=>{const r=api.compare({records:[{...p,moves:null,iv:null}]},input)[0];a.equal(r.status,"review");a.equal(r.unknown,3)});
 test("account PC excluded by default and never ready automatically",()=>{const s={records:[{...p,location:"accountPC"}]};a.equal(api.compare(s,input).length,0);a.equal(api.compare(s,{...input,includeAccountPC:true})[0].status,"account-storage-review")});
 test("other species not inferred to be substitutes",()=>a.equal(api.compare({records:[p]},{...input,species:"Smeargle"}).length,0));
 test("duplicate identity rejected",()=>a.throws(()=>api.compare({records:[p,p]},input)));
 test("empty slot needs explicit evidence",()=>{a.equal(api.compare({records:[p]},{species:"Breloom",moves:[],emptySlot:true})[0].missing,1);a.equal(api.compare({records:[{...p,held_item_name:null,held_item_id:0}]},{species:"Breloom",moves:[],emptySlot:true})[0].status,"snapshot-match")});
})(test,assert,require('../v5-owned-build.js'));
