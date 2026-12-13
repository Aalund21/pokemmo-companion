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

test('Safari historical candidates retain replaced slots and exact site and area scope',()=>{
 const f={site:'great-marsh',area:'Great Marsh (Area 1)',label:'Synthetic A',slot:'1',at:now-3000,confirmed:true};let rows=A.add([],f,now);rows=A.add(rows,{...f,slot:'2'},now);rows=A.add(rows,{...f,area:' great marsh (area 1) ',label:'synthetic a',at:now-2000},now);rows=A.add(rows,{...f,label:'Synthetic B',at:now-1000},now);rows=A.add(rows,{...f,area:'Great Marsh (Area 2)',label:'Other'},now);rows=A.add(rows,{...f,area:'Area 1',label:'Shorthand'},now);rows=A.add(rows,{...f,site:'johto-safari',slot:'unknown',label:'Johto only'},now);
 rows.push({...rows[0],label:' SYNTHETIC A '},{...rows[0],site:'altering-cave'},{...rows[0],at:NaN});const before=JSON.stringify(rows),history=A.safariHistory(rows),area=history.find(x=>x.site==='great-marsh'&&x.area.toLowerCase()==='great marsh (area 1)');assert.equal(history.length,4);assert.equal(area.candidates.length,2);assert.equal(area.candidates[0].label,'Synthetic B');const a=area.candidates[1];assert.equal(a.reports,3);assert.equal(a.observedTimes,2);assert.equal(a.firstAt,now-3000);assert.equal(a.lastAt,now-2000);assert.deepEqual(a.slots,['1','2']);assert.equal(a.probability,undefined);assert.equal(a.active,undefined);assert.equal(JSON.stringify(rows),before);assert.match(A.safariMechanics['great-marsh'].description,/20%/);assert.equal(A.reminders(rows.filter(r=>Number.isFinite(r.at)),now).length,0);
});

test('exact Safari latest reports discard replaced and unrelated slots without hiding equal-time conflicts',()=>{
 const f={site:'great-marsh',area:'Great Marsh (Area 1)',label:'Old',slot:'1',at:now-3000,confirmed:true};let rows=A.add([],f,now);rows=A.add(rows,{...f,slot:'2'},now);rows=A.add(rows,{...f,label:'New',at:now-1000},now);rows=A.add(rows,{...f,area:' great marsh (area 1) ',label:'Conflict',at:now-1000},now);rows=A.add(rows,{...f,slot:'unknown',label:'Unassigned',at:now},now);rows=A.add(rows,{...f,area:'Area 1',label:'Shorthand',at:now},now);rows=A.add(rows,{...f,area:'Great Marsh (Area 2)',label:'Other area',at:now},now);const before=JSON.stringify(rows),q=A.safariAreaObservations('great-marsh',f.area,rows);assert.equal(q.length,4);assert.deepEqual(q.map(x=>x.label),['Unassigned','Conflict','New','Old']);assert.equal(q.filter(x=>x.conflictingLabels).length,2);assert.equal(q.find(x=>x.label==='Old').slot,'2');assert.equal(A.safariAreaObservations('altering-cave',f.area,rows).length,0);assert.equal(JSON.stringify(rows),before);
});

test('newer known slot supersedes every older tied conflict and its reset reminder',()=>{const f={site:'great-marsh',area:'Area 1',slot:'1',at:now-1000,resetAt:now+60000,confirmed:true};const a=A.observation({...f,label:'Old A'},now),b=A.observation({...f,label:'Old B'},now),c=A.observation({...f,label:'New',at:now,resetAt:now+120000},now),d=A.observation({...f,label:'Other slot',slot:'2'},now);assert.deepEqual(A.latest([a,b]).map(x=>x.label),['Old A','Old B']);for(const rows of [[a,b,c,d],[c,b,a,d],[b,a,d,c]]){assert.deepEqual(A.latest(rows).map(x=>x.label),['New','Other slot']);assert.equal(A.reminders(rows,now).length,2);assert.ok(A.reminders(rows,now).every(x=>!x.name.includes('Old')))}});
test('same-time repeated labels are unique and unrelated unknown slots stay separate',()=>{const f={site:'great-marsh',area:'Area 1',slot:'1',at:now,confirmed:true};const a=A.observation({...f,label:'A'},now),b=A.observation({...f,label:'B'},now),u=A.observation({...f,label:'C',slot:'unknown'},now);assert.deepEqual(A.latest([a,b,a,b,u]).map(x=>x.label),['A','B','C'])});

test('rotation area spelling normalization prevents outdated duplicate reminders without aliasing areas',()=>{const f={site:'great-marsh',area:'Great Marsh (Area 1)',slot:'1',at:now-1000,resetAt:now+60000,confirmed:true};const a=A.observation({...f,label:'Old'},now),b=A.observation({...f,area:' great  marsh (area 1) ',label:'New',at:now,resetAt:now+120000},now),c=A.observation({...f,area:'Area 1',label:'Other'},now);assert.deepEqual(A.latest([a,b,c]).map(r=>r.label),['New','Other']);assert.equal(A.reminders([a,b,c],now).length,2);assert.deepEqual(A.latest([b,{...b,label:' new '}]).map(r=>r.label),['New'])});
test('malformed stored timestamps cannot displace a valid rotation reminder',()=>{const f={site:'great-marsh',area:'Area 1',slot:'1',at:now-1000,resetAt:now+60000,confirmed:true};const a=A.observation({...f,label:'Valid'},now),b={...a,at:now+1000,label:'Future'},c={...a,at:now-.5,label:'Fractional'},d={...a,slot:'2',at:now,resetAt:now,label:'Impossible reset'};const q=A.reminders([null,a,b,c,d],now);assert.equal(q.length,1);assert.ok(q[0].name.includes('Valid'));});
