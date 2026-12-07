const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js');
test('Hoenn Glacia and Wallace keep initial rosters and eight independent level-100 references',()=>{
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const r=routes.find(r=>r.id==='hoenn:ever-grande-city');a.equal(JSON.stringify(r),JSON.stringify(require('../routes/hoenn-ever-grande-city.json')));
for(const [name,n,reward,rev] of [['Elite Four Glacia',5,0,67097],['Champion Wallace',6,66000,67099]]){const t=r.trainers.find(t=>t.name===name);a.equal(t.team.length,n);a.equal(t.listedReward,null);a.equal(A.battleStages(t).length,9);a.equal(A.selectBattleStage(t,'initial').team,t.team);for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.match(s.source,new RegExp('oldid='+rev));a.match(s.rotation,/Independent team selection/);a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);for(const p of s.team){a.equal(p.level,100);a.equal(p.moves.length,4);}}}
a.equal(r.trainers.find(t=>t.name==='Elite Four Glacia').rematchStages[3].team[2].ability,null);
for(const name of ['Sidney','Phoebe','Drake'])a.equal(r.trainers.find(t=>t.name==='Elite Four '+name).rematchStages,undefined);
});
