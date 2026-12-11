const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Misty has all five compositions without inventing missing details; Giovanni is story only',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const c=routes.find(r=>r.id==='kanto:cerulean-city'),v=routes.find(r=>r.id==='kanto:viridian-city'),t=c.trainers.find(t=>t.gymActivityId==='gym:Kanto:1'),g=v.trainers.find(t=>t.gymActivityId==='gym:Kanto:7');
 for(const r of [c,v])a.equal(JSON.stringify(r),JSON.stringify(require('../routes/'+r.id.replace(':','-')+'.json')));
 a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);
 a.ok(t.rematchStages.every(s=>s.team.length===6&&s.format==='doubles'));
 a.equal(t.rematchStages[3].team[4].moves.length,3);
 const last=A.selectBattleStage(t,'rematch:Gym rotation team 5');a.equal(last.listedReward,null);a.match(t.rematchStages[4].rotation,/historical details remain separate/);a.deepEqual(Array.from(last.team,p=>p.species),['Politoed','Kingdra','Seaking','Dragonite','Blastoise','Starmie']);a.ok(last.team.slice(1).every(p=>p.level===null&&!p.levelRange&&p.moves.length===0&&p.ability===null&&p.heldItem==null));
 a.equal(R.opponentReference({id:'gym:Kanto:1',region:'Kanto'},routes,A).target.entry.id,t.id);
 a.equal(g.rematchListed,false);a.equal(A.battleStages(g).length,1);a.equal(R.opponentReference({id:'gym:Kanto:7',region:'Kanto'},routes,A).target,null);
 a.equal(routes.filter(r=>r.region==='Kanto').flatMap(r=>r.trainers).filter(t=>t.gymActivityId&&t.rematchStages?.length===5).length,7);
});
