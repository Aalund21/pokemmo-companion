const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-rotations-observed.js'),now=Date.parse('2026-11-29T22:00:00Z');
test('two observed Great Marsh slots retain same species independently and never infer reset',()=>{const f={site:'great-marsh',area:'Area 1',label:'Synthetic',slot:'1',at:now-1000,confirmed:true};let rows=A.add([],f,now);rows=A.add(rows,{...f,slot:'2'},now);assert.equal(A.latest(rows).length,2);assert.equal(A.reminders(rows,now).length,0);assert.equal(A.add(rows,f,now).length,2);assert.throws(()=>A.observation({...f,site:'johto-safari'},now));rows=A.add(rows,{...f,at:now,resetAt:now+3600000},now);assert.equal(A.latest(rows).length,2);assert.equal(A.reminders(rows,now).length,1)});
test('relative bonus is not absolute chance; missing base stays unknown',()=>{assert.equal(A.chance({base:'',bonus:30,encounters:100}),null);const r=A.chance({base:.01,bonus:30,encounters:1000});assert.ok(Math.abs(r.perEncounter-.00013)<1e-12);assert.ok(Math.abs(r.atLeastOne-(1-Math.pow(1-.00013,1000)))<1e-12);assert.equal(A.chance({base:0,bonus:30,encounters:1}).mean,null);assert.equal(A.chance({base:100,bonus:30,encounters:1}).atLeastOne,1)});

test('exact Altering Cave sites match independent canonical regions and do not coalesce',()=>{
 const defs=[['kanto-altering-cave','kanto-altering-cave'],['hoenn-altering-cave','hoenn-altering-cave-hoenn']];
 let rows=[];
 for(const [site,file] of defs){
  const def=A.siteInfo(site),route=require('../routes/'+file+'.json');
  assert.equal(def.region,route.region);assert.equal(def.routeId,route.id);
  rows=A.add(rows,{site,area:'Inner cave',label:'Synthetic type',at:now,confirmed:true},now);
 }
 assert.equal(A.latest(rows).length,2);
 assert.equal(A.reminders(rows,now).length,0);
});

test('legacy Altering Cave history stays unassigned and cannot schedule or accept new rows',()=>{
 const legacy={site:'altering-cave',area:'Inner cave',label:'Synthetic',slot:'unknown',at:now-1000,resetAt:now+120000,confirmed:true};
 assert.equal(A.siteInfo(legacy.site).region,null);
 assert.equal(A.siteInfo(legacy.site).historicalOnly,true);
 assert.equal(A.latest([legacy])[0],legacy);
 assert.match(A.status(legacy,now),/Region not recorded/);
 assert.deepEqual(A.reminders([legacy],now),[]);
 assert.throws(()=>A.observation(legacy,now),/Confirm the observation/);
 assert.equal(A.sites.some(s=>s.id===legacy.site),false);
});

test('regional reminders keep exact site identity and malformed rows do not create reminders',()=>{
 const input={area:'Inner cave',label:'Synthetic',at:now,resetAt:now+5000,confirmed:true};
 const k=A.observation({...input,site:'kanto-altering-cave'},now);
 const h=A.observation({...input,site:'hoenn-altering-cave'},now);
 const result=A.reminders([k,h,{...h,site:'unrecognized'}],now);
 assert.equal(new Set(result.map(r=>r.id)).size,2);
 assert.match(result[0].name,/Kanto/);assert.match(result[1].name,/Hoenn/);
});

test('official reference keeps floor identity and does not assert optional wild eligibility',()=>{
 assert.deepEqual(A.patchReference.skyPillarFloors,['2F','4F']);
 assert.match(A.patchReference.source,/199536-changelog-shiny-wars-2026/);
 assert.equal(A.patchReference.resetAt,undefined);
 assert.equal(A.patchReference.species,undefined);
});
