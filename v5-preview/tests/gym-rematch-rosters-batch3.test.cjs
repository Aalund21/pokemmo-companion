const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Erika, Koga and Sabrina rematch reference teams preserve actual move counts and source uncertainty',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,idx,reward] of [['celadon-city',3,8944],['fuchsia-city',4,7440],['saffron-city',5,6600]]){
 const r=routes.find(r=>r.id==='kanto:'+city),id='gym:Kanto:'+idx,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/kanto-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);a.equal(new Set(t.rematchStages.map(s=>s.stage)).size,5);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.min<=p.levelRange.max&&p.moves.length>=1&&p.moves.length<=4&&p.ability&&p.heldItem));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region:'Kanto'},routes,A).target.entry.id,t.id);
 }
 const k=routes.find(r=>r.id==='kanto:fuchsia-city').trainers.find(t=>t.gymActivityId==='gym:Kanto:4');a.equal(k.rematchStages[4].team[2].species,'Ditto');a.equal(k.rematchStages[4].team[2].moves.join(','),'Transform');
 const s=routes.find(r=>r.id==='kanto:saffron-city').trainers.find(t=>t.gymActivityId==='gym:Kanto:5');a.equal(s.rematchStages[4].team[2].moves.length,2);a.equal(s.rematchStages[0].team[0].levelRange.max,88);a.match(s.rematchStages[0].rotation,/not verified rotation order/);
});
