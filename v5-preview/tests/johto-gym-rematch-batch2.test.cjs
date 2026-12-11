const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Morty and Chuck have five source-listed rematch stages while preserving conditional story teams',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['ecruteak-city',3,6840],['cianwood-city',4,7200]]){
 const r=routes.find(r=>r.id==='johto:'+city),id='gym:Johto:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/johto-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length===4&&p.ability&&p.heldItem));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region:'Johto'},routes,A).target.entry.id,t.id);
 }
 const c=routes.find(r=>r.id==='johto:cianwood-city').trainers.find(t=>t.gymActivityId==='gym:Johto:4');a.equal(A.conditionalStoryRosters(c).length,2);a.equal(A.selectBattleStage(c,'rematch:Gym rotation team 1').team[0].species,'Poliwrath');a.ok(c.rematchStages.flatMap(s=>s.team).every(p=>p.heldItem==='Assault Gear'));
 const ui=fs.readFileSync(require.resolve('../v5-route-library-ui.js'),'utf8');a.ok(ui.includes("stage==='initial'&&(t.postStoryOnly||A.conditionalStoryRosters(t).length)"));a.ok(ui.includes("stages.map(x=>[x.id,x.stage])"));
});
