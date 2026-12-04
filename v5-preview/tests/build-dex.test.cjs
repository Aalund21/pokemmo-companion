const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const data={species:[{id:1,name:"Shroomish",obtainable:true,moves:[{id:3,type:"level",level:40}],abilities:[{id:1,name:"Effect Spore"}],evolutions:[{id:2,type:"LEVEL",val:23}],locations:[{region_name:"Hoenn",location_name:"Petalburg Woods",type:"grass"}]},{id:2,name:"Breloom",obtainable:true,moves:[{id:3,type:"PREVO"},{id:4,type:"TM??"}],abilities:[{id:2,name:"Poison Heal"}],locations:[]}],moves:[{id:3,name:"Spore",base_pp:15},{id:4,name:"False Swipe",base_pp:40}],items:[]};
 const routes=[{id:"hoenn:petalburg-woods",region:"Hoenn",name:"Petalburg Woods"}],x=api.open(data,routes);
 test("exact exported move methods and PP retained",()=>{const r=x.inspect({species:"Breloom",moves:["Spore","False Swipe"],ability:"Poison Heal"});a.equal(r.moves[0].methods[0].type,"PREVO");a.equal(r.moves[1].methods[0].type,"TM??");a.equal(r.moves[0].pp,15);a.equal(r.ability.status,"listed")});
 test("ancestor encounter joined to canonical area",()=>{const r=x.inspect({species:"Breloom",moves:[]});a.equal(r.ancestors[0].locations[0].areaId,"hoenn:petalburg-woods");a.equal(r.ancestors[0].steps[0].method,"Level 23")});
 test("ability loss and pre-evolution review remain evidence only",()=>{const r=x.inspect({species:"Shroomish",moves:["Spore"],ability:"Effect Spore"});a.equal(r.evolution[0].requiredAbilityListed,false);a.equal(r.routeEligible,false)});
 test("exact substitute requires all moves and requested ability",()=>{a.equal(x.substitutes({moves:["Spore","False Swipe"],ability:"Poison Heal"}).map(r=>r.species).join(","),"Breloom");a.equal(x.substitutes({moves:["False Swipe"],ability:"Effect Spore"}).length,0)});
 test("unresolved moves not assumed compatible",()=>{a.equal(x.inspect({species:"Breloom",moves:["Unknown"]}).moves[0].status,"unresolved-move-id");a.equal(x.substitutes({moves:["Unknown"]}).length,0)});
 test("missing species and duplicate ids fail closed",()=>{a.equal(x.inspect({species:"Other",moves:[]}).status,"species-not-listed");a.throws(()=>api.open({...data,species:[data.species[0],data.species[0]]},routes))});
})(test,assert,require('../v5-build-dex.js'));
