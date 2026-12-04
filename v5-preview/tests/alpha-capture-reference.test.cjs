const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-alpha-capture-reference.js');
test('Crobat reference separates Alpha and normal estimates without inferring other species',()=>{
 const q=A.reference(169);assert.equal(q.kind,'wiki-calculated-estimate');assert.equal(q.examples.length,4);
 assert.equal(q.examples[0].alpha,1.31);assert.equal(q.examples[0].normal,11.76);
 assert.equal(q.examples[3].alpha,31.37);assert.equal(q.examples[3].ball,'timer-max');
 assert.equal(A.reference(42),null);assert.equal(A.reference('169'),null);
 q.examples[0].alpha=100;assert.equal(A.reference(169).examples[0].alpha,1.31);
});
