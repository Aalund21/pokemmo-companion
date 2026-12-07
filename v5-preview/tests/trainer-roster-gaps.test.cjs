const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
test('stage review includes unknown team size and rematch slots without counting known species',()=>{
 const r=[{id:'kanto:test',name:'Test',region:'Kanto',source:{url:'https://example.com'},trainers:[{id:'a',name:'A',team:[],rematchStages:[{stage:'Postgame',listedReward:null,team:[{species:'Pikachu',level:50},{species:null,level:51}]}]},{id:'b',name:'B',team:[{species:'Pidgey',level:5}],stageUnresolved:true},{id:'c',name:'C',team:[{species:'Rattata'}]}]}];
 const before=JSON.stringify(r),q=A.trainerRosterGaps(r);assert.deepEqual(q.counts,{initial:2,rematch:1,variant:0,empty:1,missingSpecies:1,unassigned:1,missingVariant:0});assert.equal(q.rows[0].knownTeamSize,null);assert.deepEqual(q.rows[1].missingSlots,[{slot:2,level:51}]);assert.equal(q.rows[2].unassigned,true);assert.equal(JSON.stringify(r),before);
});
test('starter variants do not double count generic placeholder slots or borrow historical leads',()=>{
 const lead={species:['Pikachu'],source:'https://example.com',verification:'Historical only',stage:'historical-unspecified',ordered:false};
 const r=[{id:'kanto:test',name:'Test',region:'Kanto',trainers:[{id:'r',name:'Rival',team:[{species:null}],historicalRosterReference:lead,teamVariants:[{starter:'Bulbasaur',species:['Charmander']},{starter:'Charmander',team:[{species:null,level:5}]}]}]}];
 const q=A.trainerRosterGaps(r);assert.equal(q.counts.initial,0);assert.equal(q.counts.variant,2);assert.equal(q.counts.missingSpecies,1);assert.equal(q.counts.missingVariant,1);assert.equal(q.rows[1].starter,'Squirtle');assert.deepEqual(q.rows[0].historicalLead,lead);assert.equal(q.rows[0].missingSlots[0].slot,1);
});
