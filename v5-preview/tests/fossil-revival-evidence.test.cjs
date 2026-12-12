const test=require("node:test"),assert=require("node:assert/strict");
const F=require("../v5-fossil-revival-evidence.js");
const routes=["kanto-cinnabar-island","hoenn-rustboro-city","sinnoh-oreburgh-city",
 "unova-nacrene-city","johto-ruins-of-alph"].map(id=>require("../routes/"+id+".json"));

test("every listed station uses its exact canonical area and accepts all nine fossils in principle",()=>{
 const fossils=["Helix Fossil","Dome Fossil","Old Amber","Root Fossil","Claw Fossil",
  "Skull Fossil","Armor Fossil","Plume Fossil","Cover Fossil"];
 assert.equal(F.stations.length,4);
 for(const station of F.stations)for(const fossil of fossils){
  const x=F.check(fossil,station.routeId,routes);
  assert.equal(x.compatible,true);
  assert.equal(x.status,"compatible-check-access");
  for(const field of ["fee","level","waitSeconds"])assert.equal(x[field],null);
  assert.equal(x.accessConfirmed,false);
 }
});

test("acquisition in Johto never proves a local revival station",()=>{
 const r=F.check("Old Amber","johto:ruins-of-alph",routes);
 assert.equal(r.status,"station-not-confirmed");
 assert.equal(r.station,null);
 assert.equal(r.compatible,null);
});

test("fake or stale area records and duplicates never resolve a station",()=>{
 const id="unova:nacrene-city",route=routes.find(x=>x.id===id);
 for(const rs of [[],null,[{...route,name:"Nacrene Annex"}],
  [{...route,region:"Johto"}],[route,route], [{...route,id:"synthetic"}]]){
  assert.equal(F.check("Claw Fossil",id,rs).compatible,null);
 }
 assert.equal(F.check("unknown fossil",id,routes).status,"unknown-fossil");
});

test("official cross-region and PC overflow rules are explicit and do not predict restored count",()=>{
 assert.equal(F.rule.crossRegion,true);
 assert.equal(F.rule.pcOverflow,true);
 assert.match(F.rule.source,/183739-changelog-halloween-2024/);
 assert.equal(F.rule.batchLimit,undefined);
});
