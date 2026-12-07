const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Tate and Liza and Juan have five source-listed rematches per joint gym identity',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['mossdeep-city',6,6224],['sootopolis-city',7,9360]]){
 const r=routes.find(r=>r.id==='hoenn:'+city),id='gym:Hoenn:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/hoenn-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length===4&&p.ability&&p.heldItem));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region:'Hoenn'},routes,A).target.entry.id,t.id);
 }
 const twins=routes.find(r=>r.id==='hoenn:mossdeep-city').trainers.filter(t=>t.gymActivityId==='gym:Hoenn:6');a.equal(twins.length,1);a.equal(twins[0].rematchStages[0].team[3].ability,'Zen Mode');
 const j=routes.find(r=>r.id==='hoenn:sootopolis-city').trainers.find(t=>t.gymActivityId==='gym:Hoenn:7');a.equal(j.rematchStages[0].team.filter(p=>p.ability==='Water Absorb').length,5);
});
