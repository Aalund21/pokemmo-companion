const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-raid-reference.js');
test('raid reference has distinct locations and does not assume eligibility',()=>{assert.equal(A.rows.length,6);assert.equal(new Set(A.rows.map(r=>r.id)).size,6);const r=A.rows.find(r=>r.id==='cobalion');assert.equal(A.readiness(r,{}).access,'Mt. Silver not confirmed');assert.equal(A.readiness(r,{mtSilver:true}).access,'Access unverified');assert.equal(A.readiness(r,{mtSilver:true,cobalion:{access:true}}).reward,'Unknown current reward interval');});
test('officially documented Stark Mountain, Fullmoon and Anville gates do not infer access or reward timing',()=>{
 for(const id of ['heatran','cresselia','meloetta']){
  const r=A.rows.find(x=>x.id===id);
  assert.equal(r.mtSilver,true);
  assert.match(r.extra,/^https:\/\/forums\.pokemmo\.com\//);
  assert.match(r.notes,/group of four, with no matchmaking/);
  assert.equal(A.readiness(r,{[id]:{access:true}}).access,'Mt. Silver not confirmed');
  assert.equal(A.readiness(r,{mtSilver:true}).access,'Access unverified');
  assert.equal(A.readiness(r,{mtSilver:true}).reward,'Unknown current reward interval');
 }
 assert.match(A.rows.find(x=>x.id==='cresselia').notes,/boat from Canalave City/);
});
