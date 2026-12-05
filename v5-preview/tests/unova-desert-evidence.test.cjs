const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const routes=new Function(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+';return V5Routes')();
require('../v5-reviewed-route-evidence.js').apply(routes);
test('desert battle evidence is distinct from community roster and reward',()=>{
 const r=routes.find(x=>x.id==='unova:desert-resort'),doctor=r.trainers.find(t=>t.id.endsWith(':doctor-jerry')),battle=r.gameplayEvidence.battleGroups[0].battles[0];
 assert.deepEqual(battle.team.map(x=>[x.species,x.level]),[['Audino',29],['Solosis',29]]);assert.equal(battle.reward,1856);assert.equal(doctor.listedReward,1288);assert.deepEqual(doctor.team.map(x=>x.level),[23,21]);assert.equal(r.gameplayEvidence.transitions.length,0);
});
test('sampled desert and Route 4 evidence makes no exact route or encounter claim',()=>{
 for(const id of ['unova:route-4','unova:desert-resort']){
 const r=routes.find(x=>x.id===id),g=r.gameplayEvidence;assert.ok(g.coordinateStatus.includes('Uncalibrated'));assert.equal(g.transitions.length,0);
 assert.ok(g.observations.every(o=>o.start>=0&&o.end>=o.start&&o.end<=(o.clip==='U4-A'?570.2:460.666667)));assert.ok(g.observations.some(o=>/not assigned to a fixed encounter table|encounter pool unresolved/.test(o.note)));
 }
});
