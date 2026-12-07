const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('Sinnoh Aaron and Bertha retain storyline species and levels and add eight independent reference rotations each',()=>{
 const r=routes.find(r=>r.id==='sinnoh:pokemon-league');A.validate(routes);a.equal(JSON.stringify(r),JSON.stringify(require('../routes/sinnoh-pokemon-league.json')));a.equal(r.trainers.length,6);
 for(const [name,rev,initial,first,last] of [['Aaron',67100,[['Vespiquen',53],['Heracross',53],['Scizor',52],['Drapion',54],['Yanmega',52]],'Steelix','Dustox'],['Bertha',67101,[['Hippowdon',53],['Golem',52],['Gliscor',53],['Rhyperior',54],['Whiscash',52]],'Tangrowth','Amoonguss']]){
 const t=r.trainers.find(t=>t.name==='Elite Four '+name);a.deepEqual(Array.from(t.team,p=>[p.species,p.level]),initial);a.equal(t.listedReward,0);a.equal(t.rematchListed,true);a.equal(R.kind(t.id),null);a.equal(A.battleStages(t).length,9);
 for(const p of t.team){a.equal(p.moves.length,4);a.ok(p.ability&&p.heldItem);}
 for(const [i,s] of t.rematchStages.entries()){a.equal(s.team.length,6);a.equal(s.listedReward,0);a.match(s.source,new RegExp('oldid='+rev));a.match(s.rotation,/Independent team selection/);for(const [j,p] of s.team.entries()){a.equal(p.level,100);a.equal(p.moves.length,4);a.ok(p.heldItem);if(name==='Bertha'&&i===1&&j===1){a.equal(p.species,'Emboar');a.equal(p.ability,null);}else a.ok(p.ability);}}
 a.equal(t.rematchStages[0].team[0].species,first);a.equal(t.rematchStages[7].team[0].species,last);
 }
 a.equal(r.trainers.find(t=>t.name==='Rival Barry').teamVariants.length,3);
});
