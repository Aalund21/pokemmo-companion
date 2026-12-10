const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),T=require('../v5-team-tools.js');
test('Kanto league retains all five initial opponents and starter-specific Champion rematch references',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const r=routes.find(r=>r.id==='kanto:indigo-plateau');a.equal(JSON.stringify(r),JSON.stringify(require('../routes/kanto-indigo-plateau.json')));a.equal(r.trainers.length,5);
 for(const t of r.trainers.slice(0,4)){a.equal(t.team.length,5);a.equal(A.battleStages(t).length,9);for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,0);a.ok(s.team.every(p=>p.level===100));}}
 const g=r.trainers.find(t=>t.name==='Champion Gary');a.equal(g.teamVariants.length,3);a.equal(g.listedReward,34800);a.equal(A.battleStages(g).length,5);
 for(const s of g.rematchStages){const b=A.selectBattleStage(g,'rematch:'+s.stage);a.equal(b.listedReward,66000);a.equal(b.teamVariants.length,3);a.ok(b.team.every(p=>p.species===null));for(const v of b.teamVariants){a.equal(v.team.length,6);a.ok(v.team.every(p=>p.level===100&&p.moves.length===4));a.equal(JSON.stringify(v.species),JSON.stringify(v.team.map(p=>p.species)));}}
 a.equal(g.rematchStages[0].teamVariants[0].team[4].ability,null);a.equal(g.rematchStages[1].teamVariants[1].team[1].ability,null);a.equal(g.rematchStages[3].teamVariants[0].team[5].species,'Blastoise');
 a.equal(A.selectBattleStage(g,'initial').teamVariants,g.teamVariants);
});
