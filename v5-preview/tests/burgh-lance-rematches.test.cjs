const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Burgh and Kanto Lance retain original battle stage and distinct rematch semantics',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [id,name,count] of [['unova:castelia-city','Gym Leader Burgh',5],['kanto:indigo-plateau','Elite Four Lance',8]]){
 const r=routes.find(r=>r.id===id),t=r.trainers.find(t=>t.name===name),gym=!!t.gymActivityId;
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/'+id.replace(':','-')+'.json')));
 a.equal(A.battleStages(t).length,count+1);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,gym?8840:0);a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);
 for(const p of s.team){a.equal(p.moves.length,4);a.equal(p.level,gym?null:100);if(gym)a.equal(p.levelRange.max-p.levelRange.min,30);}
 if(!gym)a.match(s.rotation,/Independent team selection/);}
 if(gym)a.equal(R.opponentReference({id:t.gymActivityId,region:r.region},routes,A).target.entry.id,t.id);
 else {a.equal(t.rematchStages[5].team[4].ability,null);a.equal(R.kind('e4:Kanto'),null);}
 }
});
