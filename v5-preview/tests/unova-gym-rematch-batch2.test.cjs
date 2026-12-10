const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Skyla and Brycen rematch references retain stages, source and activity identities',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['mistralton-city',5,9152],['icirrus-city',6,9256]]){
 const r=routes.find(r=>r.id==='unova:'+city),id='gym:Unova:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/unova-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);for(const p of s.team){a.equal(p.level,null);a.equal(p.levelRange.max-p.levelRange.min,30);a.ok(p.moves.length>=3&&p.moves.length<=4);a.ok(p.ability&&p.heldItem);}}
 a.equal(R.opponentReference({id,region:'Unova'},routes,A).target.entry.id,t.id);
 }
 const s=routes.find(r=>r.id==='unova:mistralton-city').trainers.find(t=>t.gymActivityId==='gym:Unova:5');
 a.match(s.note,/differs/);a.equal(s.rematchStages[2].team[1].moves.length,3);a.ok(s.rematchStages[2].team[3].moves.includes('Bug Buzz'));
});
