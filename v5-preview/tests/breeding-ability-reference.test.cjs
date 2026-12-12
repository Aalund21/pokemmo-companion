const test=require('node:test'),assert=require('node:assert/strict'),B=require('../v5-breeding-ability-reference.js');
const species=(id,name,egg_groups,gender_ratio=127,evolutions=[],abilities=[])=>({id,name,egg_groups,gender_ratio,evolutions,abilities,obtainable:true});
test('explicit ability classifications only, duplicate conflicting slots remain unresolved',()=>{
 const p=species(1,'Target',['field'],127,[],[{name:'A',is_hidden:false},{name:'B',is_hidden:true},{name:'C'},{name:'D',is_hidden:true},{name:'D',is_hidden:false}]);
 assert.deepEqual(B.abilities(p).map(x=>x.kind),['ordinary','hidden','slot-unresolved','slot-unresolved']);
 assert.equal(B.goal(p,'B').requiresHAReview,true);assert.equal(B.goal(p,'A').requiresHAReview,false);assert.equal(B.goal(p,'Not listed'),null);
});
test('candidate families, shared egg groups and Ditto are distinct, with incompatible genders excluded',()=>{
 const p=species(1,'Target',['field'],254,[{id:2}]),e=species(2,'Evolution',['field']),donor=species(3,'Donor',['field'],0),female=species(4,'Female',['field'],254),ditto=species(5,'Ditto',['ditto'],255),blocked=species(6,'Baby',['cannot breed']),other=species(7,'Other',['water'],0);
 const q=B.reference(p,[p,e,donor,female,ditto,blocked,other]);
 assert.deepEqual(q.family,[1,2]);assert.deepEqual(q.candidates.map(x=>[x.id,x.kind]),[[2,'same-line'],[5,'ditto'],[3,'shared-egg-group']]);assert.equal(q.certified,false);
});
test('nonbreedable, unknown and duplicate references fail closed',()=>{
 const p=species(1,'Baby',['cannot breed']),d=species(2,'Ditto',['ditto'],255);
 assert.equal(B.reference(p,[p,d]).status,'special-case');assert.equal(B.reference(p,[p,d]).candidates.length,0);
 assert.equal(B.reference(null,[]).status,'missing-reference');
 const x=species(3,'Unknown',['field'],null);assert.equal(B.reference(x,[x]).status,'unresolved');assert.equal(B.reference(x,[x]).candidates.length,0);
 const y=species(4,'Duplicate',['field']);assert.equal(B.reference(y,[y,{...y}]).status,'unresolved');
});
test('genderless same-line reference never implies a different genderless family is compatible',()=>{
 const p=species(1,'Target',['genderless'],255,[{id:2}]),e=species(2,'Evolution',['genderless'],255),x=species(3,'Other',['genderless'],255),d=species(4,'Ditto',['ditto'],255);
 assert.deepEqual(B.reference(p,[p,e,x,d]).candidates.map(y=>y.id),[2,1,4]);
});
