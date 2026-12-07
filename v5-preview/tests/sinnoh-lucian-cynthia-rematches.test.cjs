const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('Sinnoh Lucian and Cynthia preserve initial rosters and add eight independent reference rotations each',()=>{
 const r=routes.find(r=>r.id==='sinnoh:pokemon-league');A.validate(routes);a.equal(JSON.stringify(r),JSON.stringify(require('../routes/sinnoh-pokemon-league.json')));a.equal(r.trainers.length,6);
 for(const [name,rev,initial,first,last,reward,rematch] of [['Elite Four Lucian',67103,[['Gallade',54],['Bronzong',52],['Alakazam',53],['Mr. Mime',52],['Espeon',53]],'Noctowl','Medicham',0,0],['Champion Cynthia',68749,[['Spiritomb',54],['Roserade',54],['Milotic',54],['Togekiss',55],['Lucario',55],['Garchomp',56]],'Glaceon','Clefable',36960,66000]]){
 const t=r.trainers.find(t=>t.name===name);a.deepEqual(Array.from(t.team,p=>[p.species,p.level]),initial);a.equal(t.listedReward,reward);a.equal(t.rematchListed,true);a.equal(R.kind(t.id),null);a.equal(A.battleStages(t).length,9);
 for(const p of t.team){a.equal(p.moves.length,4);a.ok(p.ability&&p.heldItem);}
 for(const [i,s] of t.rematchStages.entries()){a.equal(s.team.length,6);a.equal(s.listedReward,rematch);a.equal(s.listedBattlePoints,name==='Champion Cynthia'?2000:undefined);a.match(s.source,new RegExp('oldid='+rev));a.match(s.rotation,/Independent team selection/);for(const [j,p] of s.team.entries()){a.equal(p.level,100);a.equal(p.moves.length,name==='Elite Four Lucian'&&i===6&&j===5?3:4);a.ok(p.ability&&p.heldItem);}}
 a.equal(t.rematchStages[0].team[0].species,first);a.equal(t.rematchStages[7].team[0].species,last);
 }
 a.equal(r.trainers.find(t=>t.name==='Champion Cynthia').rematchStages[5].team[0].species,'Rayquaza');
 a.equal(r.trainers.find(t=>t.name==='Rival Barry').teamVariants.length,3);
 const f=r.trainers.find(t=>t.name==='Elite Four Flint');a.equal(f.rematchStages.length,2);a.ok(f.team.every(p=>p.moves.length===4&&p.ability&&p.heldItem));for(const s of f.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,null);a.match(s.stage,/Partial reference/);a.ok(s.team.every(p=>p.level===100));}a.equal(f.rematchStages[1].team[0].moves,undefined);a.equal(f.rematchStages[0].team[0].ability,undefined);
});
