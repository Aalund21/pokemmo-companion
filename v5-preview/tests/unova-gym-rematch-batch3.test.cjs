const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Clay and Iris rematch references preserve story conditions and gym identities',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['driftveil-city',4,9048],['opelucid-city',7,9360]]){
 const r=routes.find(r=>r.id==='unova:'+city),id='gym:Unova:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/unova-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);for(const p of s.team){a.equal(p.level,null);a.equal(p.levelRange.max-p.levelRange.min,30);a.equal(p.moves.length,4);a.ok(p.ability&&p.heldItem);}}
 a.equal(R.opponentReference({id,region:'Unova'},routes,A).target.entry.id,t.id);
 if(i===7){a.deepEqual(Array.from(t.conditionalStoryRosters,v=>v.id),['iris','drayden']);a.equal(t.team.length,0);a.ok(t.rematchStages.every(s=>s.stage.startsWith('Iris ')));a.match(t.note,/Iris only/);}
 }
});
