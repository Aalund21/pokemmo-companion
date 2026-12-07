const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('Unova Grimsley and Caitlin eight independent rematch reference teams',()=>{
 A.validate(routes);const r=routes.find(r=>r.id==='unova:pokemon-league');a.equal(JSON.stringify(r),JSON.stringify(require('../routes/unova-pokemon-league.json')));
 for(const [name,rev,initial,first,last] of [['Grimsley',67111,'Absol','Crobat','Tyranitar'],['Caitlin',67114,'Sigilyph','Absol','Musharna']]){
 const t=r.trainers.find(t=>t.name==='Elite Four '+name);a.equal(t.team.length,5);a.equal(t.team[0].species,initial);a.equal(t.team[0].level,48);a.equal(t.listedReward,0);a.equal(t.rematchStages.length,8);a.equal(A.battleStages(t).length,9);a.equal(R.kind(t.id),null);
 a.equal(t.rematchStages[0].team[0].species,first);a.equal(t.rematchStages[7].team[0].species,last);
 for(const p of t.team){a.equal(p.moves.length,4);a.ok(p.ability&&p.heldItem);}
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,0);a.match(s.source,new RegExp('oldid='+rev));a.match(s.rotation,/Independent team selection/);for(const p of s.team){a.equal(p.level,100);a.equal(p.moves.length,4);a.ok(p.ability&&p.heldItem);}}
 }
 a.equal(r.trainers.filter(t=>t.name.startsWith('Elite Four ')).reduce((n,t)=>n+t.rematchStages.length,0),32);
});
