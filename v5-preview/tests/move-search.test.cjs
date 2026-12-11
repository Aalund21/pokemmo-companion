const {test}=require('node:test');
const assert=require('node:assert/strict');
const {index}=require('../v5-reference.js');
const {resolve,matches}=require('../v5-move-search.js');
const catalog=[
 {id:1,name:'Test Move One'}, {id:2,name:'Test Move Two'}, {id:3,name:'Twin Move'},
 {id:4,name:'Twin Move'}, {id:5,name:'Test Five'}, {id:6,name:'Test Six'}
];
const records=[
 {id:10,name:'Test Primary',forms:[{id:11}],moves:[
  {id:1,type:'level',level:27},{id:1,type:'level',level:8},{id:1,type:'level',level:8},
  {id:1,type:'TUTOR'},{id:1,type:'TM??'},{id:2,type:'EGG & ITEM'},{id:2,type:'PREVO'},{id:2,type:'future-code'},
  {id:3,type:'SPECIAL'},{id:4,type:'EVOLVE'},{id:6,type:'level'}
 ]},
 {id:11,name:'Test Form',moves:[{id:5,type:'EGG'}]},
 {id:12,name:'Test Different',moves:[{id:1,type:'TM'},{id:5,type:'EGG'},{id:99,type:'TUTOR'}]}
];
const ref=index(records,[],catalog);
test('one to four exact local move IDs; duplicates are ignored and ambiguous names need IDs',()=>{
 assert.deepEqual(resolve(ref,[' test   move one ','#2','Test Move One','Twin Move #4']),{ids:[1,2,4],error:''});
 assert.deepEqual(resolve(ref,['Test Move One','Test Move Two','3','4']).ids,[1,2,3,4]);
 assert.match(resolve(ref,['Twin Move']).error,/multiple moves/);
 assert.match(resolve(ref,['Test Move Six']).error,/not in the loaded move catalog/);
 assert.match(resolve(ref,['Arbitrary Text #1']).error,/not in the loaded move catalog/);
 assert.match(resolve(ref,['99']).error,/not in the loaded move catalog/);
 assert.match(resolve(ref,['1','2','3','4','5']).error,/up to four/);
});
test('all requested moves come from the same species or form ID; no inheritance or name inference',()=>{
 assert.deepEqual(matches(ref,[1,2,3,4]).map(x=>x.species.id),[10]);
 assert.deepEqual(matches(ref,[1,5]).map(x=>x.species.id),[12]);
 assert.deepEqual(matches(ref,[5]).map(x=>x.species.id),[12,11]);
 assert.deepEqual(matches(ref,[2,5]),[]);
 assert.deepEqual(matches(ref,[99]),[]);
});
test('each selected move returns only its own listed learn methods and exact known levels',()=>{
 const [{moves}]=matches(ref,[1,2,3,4]);
 assert.deepEqual(moves.map(x=>[x.move.id,x.methods]),[
  [1,['Level 8','Level 27','Tutor','TM (exact machine not identified)']],
  [2,['Egg move and item','Earlier evolution (listed)','Method not identified (FUTURE-CODE)']],
  [3,['Special method (details not listed)']],[4,['On evolution']]
 ]);
 assert.deepEqual(matches(ref,[6])[0].moves[0].methods,['Level-up (level not listed)']);
});
