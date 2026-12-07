const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Blaine has five distinct source-listed rematch teams with no inferred exact levels',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const r=routes.find(r=>r.id==='kanto:cinnabar-island'),t=r.trainers.find(t=>t.gymActivityId==='gym:Kanto:6');
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/kanto-cinnabar-island.json')));
 a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);
 a.equal(new Set(t.rematchStages.map(s=>JSON.stringify(s.team))).size,5);
 for(const stage of t.rematchStages){a.equal(stage.team.length,6);a.equal(stage.listedReward,7080);a.equal(stage.format,'doubles');a.ok(stage.team.every(p=>p.level===null&&p.levelRange.min<=p.levelRange.max&&p.moves.length===4&&p.ability&&p.heldItem));const b=A.selectBattleStage(t,'rematch:'+stage.stage);a.equal(b.battleStageReference,stage.source);a.equal(b.battleFormat,'doubles');}
 a.equal(t.team[0].species,'Magcargo');a.equal(t.team[0].level,44);a.equal(t.rematchStages[4].team[2].species,'Heat Rotom');a.equal(R.opponentReference({id:'gym:Kanto:6',region:'Kanto'},routes,A).target.entry.id,t.id);
});
