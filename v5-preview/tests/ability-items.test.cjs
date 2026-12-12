const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-ability-items.js');
test('starter patch mapping distinguishes base, evolved and source-excluded families',()=>{
 assert.equal(A.patchReference(1).type,'Grass');assert.equal(A.patchReference(7).type,'Water');assert.equal(A.patchReference(155).type,'Fire');
 assert.equal(A.patchReference(6).status,'evolved-stage-review');assert.equal(A.patchReference(257).status,'source-excluded');assert.equal(A.patchReference(25),null);
});
test('Pill cannot unlock HA, Pearl requires verified donor and exact manual costs',()=>{
 const input={goal:'hidden',access:'locked',pillPrice:35000,pearlPrice:100000,pearlCount:3,donorCost:20000,activation:'needed',donorConfirmed:true};
 const q=A.compare(25,input);assert.equal(q.rows.find(r=>r.id==='pill').status,'blocked');assert.equal(q.comparable[0].cost,355000);
 assert.equal(A.compare(25,{...input,donorConfirmed:false}).comparable.length,0);
 assert.equal(A.compare(25,{...input,pearlCount:''}).comparable.length,0);
 assert.equal(A.compare(25,{...input,activation:''}).comparable.length,0);
});
test('ordinary and unlocked abilities use Pill or zero-cost existing match; no extra donor',()=>{
 const q=A.compare(25,{goal:'hidden',access:'unlocked',active:'matches',pillPrice:35000});
 assert.equal(q.comparable[0].id,'keep');assert.equal(q.comparable[0].cost,0);assert.equal(q.rows.some(r=>r.id==='pearl'),false);
 assert.equal(A.compare(25,{goal:'ordinary',access:'unknown',pillPrice:35000}).comparable[0].cost,35000);
});
test('compare only priced candidate routes; invalid quotes are not zero',()=>{
 const q=A.compare(1,{goal:'hidden',access:'locked',patchPrice:100000,activation:'not-needed',breedCost:50000,breedReviewed:true});
 assert.equal(q.comparable.map(r=>r.id).join(','),'breed,patch');
 assert.equal(A.compare(1,{goal:'hidden',access:'locked',patchPrice:-1,activation:'not-needed'}).comparable.length,0);
 assert.equal(A.compare(1,{goal:'hidden',access:'unknown',patchPrice:0,activation:'not-needed'}).comparable.length,0);
});
