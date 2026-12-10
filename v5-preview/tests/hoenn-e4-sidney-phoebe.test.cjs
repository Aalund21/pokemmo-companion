const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('Hoenn Sidney and Phoebe preserve original rosters and add eight independent rematch references each',()=>{
 A.validate(routes);const r=routes.find(r=>r.id==='hoenn:ever-grande-city');a.equal(JSON.stringify(r),JSON.stringify(require('../routes/hoenn-ever-grande-city.json')));
 for(const [name,rev] of [['Sidney',67094],['Phoebe',70037]]){const t=r.trainers.find(t=>t.name==='Elite Four '+name);a.equal(t.team.length,5);a.equal(t.listedReward,null);a.equal(A.battleStages(t).length,9);a.equal(A.selectBattleStage(t,'initial').team,t.team);for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,0);a.match(s.source,new RegExp('oldid='+rev));a.match(s.rotation,/Independent team selection/);a.equal(A.selectBattleStage(t,'rematch:'+s.stage).battleStageReference,s.source);for(const p of s.team){a.equal(p.level,100);a.equal(p.moves.length,4);}}}
 a.equal(r.trainers[0].rematchStages[0].team[0].species,'Aggron');a.equal(r.trainers[1].rematchStages[7].team[0].species,'Alomomola');
});
test('regional league opponents never register or count as six-hour trainers',()=>{
 const all=routes.flatMap(r=>r.trainers.filter(t=>/^(Elite Four|Champion) /.test(t.name)&&['indigo-plateau','pokemon-league','ever-grande-city'].some(s=>r.id.endsWith(':'+s))).map(t=>[r,t]));a.equal(all.length,25);
 const activities=all.map(([r,t])=>({id:t.id,region:r.region,eligible:true}));
 for(const [r,t] of all){a.equal(R.leagueOpponent(t.id),true);a.equal(R.kind(t.id),null);a.throws(()=>R.registration(r,{...t,rematchListed:true},[]));}
 a.equal(R.eligibleOpponentIds(activities,{}).length,0);
 a.equal(R.kind('npc:unova:undella-town:champion-cynthia'),'trainer');a.equal(R.kind('npc:kanto:route-3:trainer'),'trainer');a.equal(R.kind('gym:Hoenn:1'),'gym');
});
