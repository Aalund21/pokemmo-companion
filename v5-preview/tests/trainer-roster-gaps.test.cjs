const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
test('stage-specific roster review records missing species and missing starter variants without counting placeholder teams twice',()=>{
 const r=[{id:'kanto:test',name:'Test',region:'Kanto',source:{url:'https://example.com'},trainers:[{id:'a',name:'A',team:[],rematchStages:[{stage:'Later',listedReward:null,source:'https://example.com/later',team:[{species:'Pikachu',level:50},{species:null,level:51}]}]},{id:'b',name:'B',team:[{species:null,level:5}],teamVariants:[{starter:'Bulbasaur',species:['Charmander']},{starter:'Charmander',team:[{species:null,level:5}]}]},{id:'c',name:'C',team:[{species:'Pidgey',level:5}],stageUnresolved:true},{id:'d',name:'D',postStoryOnly:true,team:[]}]}];
 const before=JSON.stringify(r),q=A.trainerRosterGaps(r);
 assert.deepEqual(q.counts,{initial:4,rematch:1,missingSpecies:2,unresolvedSections:3,missingVariant:1});
 assert.equal(q.rows[0].knownTeamSize,null);assert.deepEqual(q.rows[1].missingSlots,[{slot:2,level:51}]);assert.equal(q.rows[1].source,'https://example.com/later');assert.equal(q.rows[3].starter,'Squirtle');assert.equal(JSON.stringify(r),before);
});
test('complete roster sections do not generate review rows; partner gaps remain separate',()=>{
 const r=[{id:'kanto:test',name:'Test',region:'Kanto',trainers:[{id:'a',name:'A',team:[{species:'Pikachu',level:10}],partnerTeam:[{species:null,level:10}]}]}];
 const q=A.trainerRosterGaps(r);assert.equal(q.rows.length,1);assert.equal(q.rows[0].kind,'partner');assert.deepEqual(q.rows[0].missingSlots,[{slot:1,level:10}]);
});
