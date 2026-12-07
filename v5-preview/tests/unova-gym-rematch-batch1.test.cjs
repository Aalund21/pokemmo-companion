const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Lenora and Elesa rematch references preserve first battles, source ranges and withheld uncertain slots',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['nacrene-city',1,8736],['nimbasa-city',3,8944]]){
 const r=routes.find(r=>r.id==='unova:'+city),id='gym:Unova:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/unova-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);for(const p of s.team){a.equal(p.level,null);a.equal(p.levelRange.max-p.levelRange.min,30);a.ok(p.moves.length>=3&&p.moves.length<=4);a.ok(p.ability);}}
 a.equal(R.opponentReference({id,region:'Unova'},routes,A).target.entry.id,t.id);
 }
 const l=routes.find(r=>r.id==='unova:nacrene-city').trainers.find(t=>t.gymActivityId==='gym:Unova:1');
 a.equal(l.rematchStages[0].team[4].heldItem,null);
 const e=routes.find(r=>r.id==='unova:nimbasa-city').trainers.find(t=>t.gymActivityId==='gym:Unova:3');
 a.ok(e.rematchStages[0].team[0].moves.includes('Bug Buzz'));a.equal(e.rematchStages.flatMap(s=>s.team).filter(p=>p.species!=='Galvantula'&&p.moves.includes('Bug Buzz')).length,0);
 a.equal(e.rematchStages.flatMap(s=>s.team).filter(p=>p.moves.length===3).length,9);
});
