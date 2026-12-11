const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Whitney Brawly Wattson each have five source-listed rematches and stable initial identities',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 for(const [city,region,i,reward] of [['goldenrod-city','Johto',2,null],['dewford-town','Hoenn',1,5678],['mauville-city','Hoenn',2,5787]]){
 const r=routes.find(r=>r.id===region.toLowerCase()+':'+city),id='gym:'+region+':'+i,t=r.trainers.find(t=>t.gymActivityId===id);
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/'+region.toLowerCase()+'-'+city+'.json')));a.equal(A.battleStages(t).length,6);a.equal(t.rematchStages.length,5);
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,reward);a.equal(s.format,'doubles');a.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length>=1&&p.moves.length<=4&&p.ability&&p.heldItem));a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);}
 a.equal(R.opponentReference({id,region},routes,A).target.entry.id,t.id);
 }
 const w=routes.find(r=>r.id==='johto:goldenrod-city').trainers.find(t=>t.gymActivityId==='gym:Johto:2');a.equal(w.rematchStages[1].team[2].moves.join(','),'Transform');a.match(w.rematchStages[0].scaling,/conflicting source snapshots/);
 const b=routes.find(r=>r.id==='hoenn:dewford-town').trainers.find(t=>t.gymActivityId==='gym:Hoenn:1');a.equal(b.rematchStages[3].team[3].ability,'Unburden');
 const x=routes.find(r=>r.id==='hoenn:mauville-city').trainers.find(t=>t.gymActivityId==='gym:Hoenn:2');a.equal(x.rematchStages[4].team[1].heldItem,'Absorb Bulb');
 a.equal(routes.flatMap(r=>r.trainers).filter(t=>t.gymActivityId?.startsWith('gym:Johto:')&&t.rematchStages?.length===5).length,8);
});
