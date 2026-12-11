const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Jasmine Pryce Clair five rematch stages each with initial conditions retained',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['olivine-city',5,7440],['mahogany-town',6,9256],['blackthorn-city',7,7200]]){
 const r=routes.find(r=>r.id==='johto:'+city),id='gym:Johto:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/johto-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length===4&&p.ability&&p.heldItem));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region:'Johto'},routes,A).target.entry.id,t.id);
 }
 const j=routes.find(r=>r.id==='johto:olivine-city').trainers.find(t=>t.gymActivityId==='gym:Johto:5');a.equal(A.conditionalStoryRosters(j).length,2);a.equal(A.selectBattleStage(j,'rematch:Gym rotation team 1').team[0].species,'Steelix');
 const p=routes.find(r=>r.id==='johto:mahogany-town').trainers.find(t=>t.gymActivityId==='gym:Johto:6');a.equal(p.rematchStages[4].team[0].ability,'Snow Cloak');
 const c=routes.find(r=>r.id==='johto:blackthorn-city').trainers.find(t=>t.gymActivityId==='gym:Johto:7');a.equal(c.rematchStages[4].team[5].levelRange.max,90);
});
