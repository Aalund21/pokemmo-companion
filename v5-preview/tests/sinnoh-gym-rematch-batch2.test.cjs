const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Byron Candice Volkner rematches preserve fixed-level exception, source stages and timer identity',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['canalave-city',5,9152],['snowpoint-city',6,9256],['sunyshore-city',7,9360]]){
 const r=routes.find(r=>r.id==='sinnoh:'+city),id='gym:Sinnoh:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/sinnoh-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);for(const p of s.team){if(p.species==='Aron'){a.equal(p.level,1);a.equal(p.moves.length,2);a.equal(p.levelRange,undefined);}else{a.equal(p.level,null);a.equal(p.levelRange.max-p.levelRange.min,30);a.equal(p.moves.length,4);}a.ok(p.ability&&p.heldItem);}}
 a.equal(R.opponentReference({id,region:'Sinnoh'},routes,A).target.entry.id,t.id);
 }
 const b=routes.find(r=>r.id==='sinnoh:canalave-city').trainers.find(t=>t.gymActivityId==='gym:Sinnoh:5');
 a.equal(b.rematchStages[3].team[1].heldItem,'Shell Bell');a.equal(b.rematchStages[4].team[1].heldItem,'Custap Berry');
});
