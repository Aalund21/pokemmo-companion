const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),T=require('../v5-team-tools.js');
test('Hoenn league trainer cards reuse existing first-battle rosters without changing saved league stage IDs',()=>{
 const canonical=require('../routes/hoenn-ever-grande-city.json'),routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const area=routes.find(r=>r.id===canonical.id),old=T.leagueStages([],'Hoenn'),now=T.leagueStages(routes,'Hoenn');
 assert.equal(JSON.stringify(area),JSON.stringify(canonical));A.validate(routes);assert.equal(area.trainers.length,5);
 assert.deepEqual(now.stages.map(s=>s.id),old.stages.map(s=>s.id));
 for(let i=0;i<5;i++){const s=now.stages[i];assert.equal(s.area,canonical.id);assert.equal(s.trainer,area.trainers[i]);assert.equal(JSON.stringify(s.trainer.team.map(p=>[p.species,p.level])),JSON.stringify(old.stages[i].trainer.team.map(p=>[p.species,p.level])));assert.equal(s.trainer.source,old.stages[i].trainer.source);assert.equal(s.trainer.listedReward,null);assert.equal(s.trainer.rematchListed,true);assert.equal(A.selectBattleStage(s.trainer,'initial').team,s.trainer.team);}
 assert.equal(now.stages.reduce((n,s)=>n+s.trainer.team.length,0),26);
});
