const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js'),R=require('../v5-rematch.js');
test('Striaton keeps one story badge and three rematch timer identities',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const r=routes.find(r=>r.id==='unova:striaton-city'),t=r.trainers.find(t=>t.gymActivityId==='gym:Unova:0');
 a.equal(JSON.stringify(r),JSON.stringify(require('../routes/unova-striaton-city.json')));a.equal(t.teamVariants.length,3);a.equal(t.rematchStages.length,9);a.equal(A.battleStages(t).length,10);
 a.equal(R.kind('gym:Unova:0'),null);
 for(const name of ['cilan','chili','cress']){const id='gym:Unova:striaton-'+name,q=R.opponentReference({id,region:'Unova'},routes,A);a.equal(R.kind(id),'gym');a.equal(q.target.entry.id,t.id);if(name==='cilan')a.equal(q.preferredStage,null);else a.match(q.preferredStage,new RegExp(name,'i'));}
 a.equal(t.rematchStages.filter(s=>s.stage.startsWith('Chili')).length,5);a.equal(t.rematchStages.filter(s=>s.stage.startsWith('Cress')).length,4);a.ok(!t.rematchStages.some(s=>s.stage==='Cress gym rotation team 3'));
 for(const s of t.rematchStages){a.equal(s.team.length,6);a.equal(s.listedReward,8632);for(const p of s.team){a.equal(p.level,null);a.equal(p.levelRange.max-p.levelRange.min,30);}}
 a.equal(t.rematchStages.find(s=>s.stage==='Cress gym rotation team 1').team[2].heldItem,null);
});
