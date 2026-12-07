const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Roark Gardenia Fantina rematch references preserve initial teams, source ranges and uncertain abilities',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['oreburgh-city',0,8632],['eterna-city',1,8736],['hearthome-city',2,8840]]){
 const r=routes.find(r=>r.id==='sinnoh:'+city),id='gym:Sinnoh:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/sinnoh-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length===4&&Object.hasOwn(p,'ability')&&p.heldItem));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region:'Sinnoh'},routes,A).target.entry.id,t.id);
 }
 const f=routes.find(r=>r.id==='sinnoh:hearthome-city').trainers.find(t=>t.gymActivityId==='gym:Sinnoh:2');a.equal(f.rematchStages[0].team[2].ability,null);a.equal(f.rematchStages[0].team[3].ability,null);a.match(f.rematchStages[0].rotation,/require in-game verification/);a.equal(f.rematchStages[0].team[4].ability,'Wonder Guard');
});
