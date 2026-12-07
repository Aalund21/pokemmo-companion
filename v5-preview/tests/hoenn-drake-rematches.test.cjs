const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('Hoenn Drake adds eight independent rotations and retains the initial story roster',()=>{
 const r=routes.find(r=>r.id==='hoenn:ever-grande-city');A.validate(routes);a.equal(JSON.stringify(r),JSON.stringify(require('../routes/hoenn-ever-grande-city.json')));const t=r.trainers.find(t=>t.name==='Elite Four Drake');
 a.deepEqual(Array.from(t.team,p=>[p.species,p.level]),[['Flygon',50],['Salamence',52],['Flygon',51],['Kingdra',51],['Altaria',50]]);
 a.equal(t.listedReward,null);a.equal(t.rematchListed,true);a.equal(R.kind(t.id),null);a.equal(A.battleStages(t).length,9);a.equal(r.trainers.reduce((n,x)=>n+x.rematchStages.length,0),40);
 for(const p of t.team){a.equal(p.moves.length,4);a.ok(p.ability&&p.heldItem);}
 for(const [i,s] of t.rematchStages.entries()){a.equal(s.team.length,6);a.equal(s.listedReward,0);a.match(s.source,/oldid=67098/);a.match(s.rotation,/Independent team selection/);for(const [j,p] of s.team.entries()){a.equal(p.level,100);a.equal(p.moves.length,4);a.ok(p.heldItem);if((i===2&&j===2)||(i===3&&j===1)){a.equal(p.species,'Empoleon');a.equal(p.ability,null);}else a.ok(p.ability);}}
 a.equal(t.rematchStages[0].team[0].species,'Aggron');a.equal(t.rematchStages[7].team[0].species,'Altaria');
});
