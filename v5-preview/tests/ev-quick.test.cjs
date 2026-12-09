'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-ev-quick.js');
test('all five regions align six EV berries with six horde leads and one EXP lead',()=>{
 for(const region of ['Kanto','Johto','Hoenn','Sinnoh','Unova']){
  const rows=A.rows(region);assert.equal(rows.length,7);
  assert.deepEqual(rows.slice(0,6).map(x=>x.berry),['Pomeg','Kelpsy','Qualot','Hondew','Grepa','Tamato']);
  assert.ok(rows.every(x=>x.size===5&&x.area&&x.method&&x.species));
  assert.ok(rows.slice(0,6).every(x=>x.ev===10));
  assert.equal(rows[6].ev,null);assert.equal(rows[6].berry,null);
 }
 assert.match(A.rows('Kanto')[0].method,/Cut/);
 assert.match(A.rows('Unova')[1].method,/winter/);
 assert.throws(()=>A.rows('__proto__'));
});
test('berry counts account for zero floor and overshooting a nonzero target',()=>{
 const r=A.correction([13,252,0,17,0,20],[4,252,0,0,0,10]);
 assert.deepEqual(r.map(x=>x.count),[1,0,0,2,0,1]);
 assert.equal(r[0].after,3);assert.equal(r[0].retrain,1);assert.equal(r[3].after,0);assert.equal(r[5].after,10);
 assert.deepEqual(A.correction([0,0,0,0,0,0],[0,0,0,0,0,0]).map(x=>x.count),[0,0,0,0,0,0]);
 assert.throws(()=>A.correction([253,0,0,0,0,0],[0,0,0,0,0,0]));
 assert.throws(()=>A.correction([252,252,7,0,0,0],[0,0,0,0,0,0]));
 assert.throws(()=>A.correction([1.2,0,0,0,0,0],[0,0,0,0,0,0]));
});
