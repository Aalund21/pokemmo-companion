const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Flannery Norman Winona have five source-listed rematches each with stable first-battle identity',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,i,reward] of [['lavaridge-town',3,5896],['petalburg-city',4,6005],['fortree-city',5,6115]]){
 const r=routes.find(r=>r.id==='hoenn:'+city),id='gym:Hoenn:'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/hoenn-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);a.equal(A.selectBattleStage(t,'initial').team,t.team);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length===4&&p.ability&&Object.hasOwn(p,'heldItem')));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region:'Hoenn'},routes,A).target.entry.id,t.id);
 }
 const f=routes.find(r=>r.id==='hoenn:lavaridge-town').trainers.find(t=>t.gymActivityId==='gym:Hoenn:3');a.equal(f.rematchStages[3].team[5].heldItem,null);a.match(f.rematchStages[3].rotation,/not listed/);
 const n=routes.find(r=>r.id==='hoenn:petalburg-city').trainers.find(t=>t.gymActivityId==='gym:Hoenn:4');a.equal(n.rematchStages[4].team[1].ability,'Contrary');
 const w=routes.find(r=>r.id==='hoenn:fortree-city').trainers.find(t=>t.gymActivityId==='gym:Hoenn:5');a.equal(w.rematchStages[4].team[2].heldItem,'Choice Specs');
});
