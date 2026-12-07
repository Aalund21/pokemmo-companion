const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Falkner and Bugsy five distinct source-listed rematch teams each',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['violet-city',0,6720],['azalea-town',1,6240]]){
 const r=routes.find(r=>r.id==='johto:'+city),id='gym:Johto:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/johto-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);a.equal(new Set(t.rematchStages.map(s=>JSON.stringify(s.team))).size,5);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length>=1&&p.moves.length<=4&&p.ability&&p.heldItem));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region:'Johto'},routes,A).target.entry.id,t.id);
 }
 const f=routes.find(r=>r.id==='johto:violet-city').trainers.find(t=>t.gymActivityId==='gym:Johto:0');a.ok(f.rematchStages.flatMap(s=>s.team).every(p=>p.heldItem==='Choice Scarf'));
 const b=routes.find(r=>r.id==='johto:azalea-town').trainers.find(t=>t.gymActivityId==='gym:Johto:1');a.equal(b.rematchStages[3].team[4].species,'Unown');a.equal(b.rematchStages[3].team[4].moves.join(','),'Hidden Power');
});
