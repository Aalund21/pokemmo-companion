const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js'),T=require('../v5-team-tools.js'),O=require('../v5-story-opponents.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('Alder is a separate post-story reference, not an initial Unova battle',()=>{
 const r=routes.find(r=>r.id==='unova:pokemon-league');a.equal(JSON.stringify(r),JSON.stringify(require('../routes/unova-pokemon-league.json')));A.validate(routes);
 const t=r.trainers.find(t=>t.name==='Champion Alder');a.equal(t.postStoryOnly,true);a.equal(t.team.length,0);a.equal(t.listedReward,null);a.equal(t.rematchStages.length,7);a.equal(A.battleStages(t)[0].stage,'Not fought in initial story');
 const first=T.leagueStages(routes,'Unova');a.equal(first.stages.length,4);a.ok(!first.stages.some(s=>s.name.includes('Alder')));a.equal(first.followup.length,2);
 a.equal(R.kind(t.id),null);a.throws(()=>R.registration(r,t,[]));a.throws(()=>O.scope(r,t,A.selectBattleStage(t,'initial'),'','test-version'),/initial storyline/);
 a.equal(A.trainerRosterGaps([r]).rows.filter(x=>x.trainerId===t.id&&x.stage==='initial').length,0);
 for(const [i,s] of t.rematchStages.entries()){a.equal(s.team.length,6);a.equal(s.listedReward,66000);a.equal(s.listedBattlePoints,2000);a.equal(s.source,'https://pokemmo.shoutwiki.com/wiki/Alder');const chosen=A.selectBattleStage(t,'rematch:'+s.stage);a.equal(chosen.battleListedBattlePoints,2000);for(const [j,p] of s.team.entries()){a.equal(p.level,100);a.equal(p.moves.length,i===1&&j===4?3:4);a.ok(p.ability&&p.heldItem);}}
 a.equal(t.rematchStages[0].team[0].species,'Druddigon');a.equal(t.rematchStages[6].team[0].species,'Braviary');a.ok(!t.rematchStages.some(s=>s.stage.endsWith(' 8')));
 const ui=fs.readFileSync(require.resolve('../v5-route-library-ui.js'),'utf8');a.match(ui,/Source-listed post-story battle stage/);a.match(ui,/BP listed/);
});
