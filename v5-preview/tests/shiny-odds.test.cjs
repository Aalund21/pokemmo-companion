const test=require('node:test'),assert=require('node:assert/strict'),O=require('../v5-shiny-odds.js');
const base={method:'single',boost:'none',variant:'any',battles:1000,targets:5};
test('official base and rounded personal boost references; no unknown method or event estimate',()=>{
 for(const [boost,n] of [['none',30000],['donator',27000],['charm',27000],['both',24000]]){
  assert.deepEqual(O.rate({...base,boost}),{status:'modeled',denominator:n,approximate:boost!=='none'});
 }
 assert.equal(O.rate({...base,boost:'other'}).status,'unknown-boost');
 assert.equal(O.rate({...base,method:'other'}).status,'unknown-method');
});
test('Secret Shiny roll follows eligible natural encounters and never silently uses Sweet Scent',()=>{
 assert.equal(O.rate({...base,variant:'secret'}).denominator,480000);
 assert.equal(O.rate({...base,variant:'secret',boost:'donator'}).denominator,432000);
 assert.equal(O.rate({...base,variant:'secret',boost:'both'}).denominator,384000);
 assert.equal(O.rate({...base,variant:'secret',method:'natural'}).denominator,480000);
 assert.equal(O.rate({...base,variant:'secret',method:'sweet'}).status,'ineligible-method');
 assert.equal(O.rate({...base,variant:'secret',method:'other'}).status,'unknown-method');
});
test('count real target checks, not battles or group size; milestones are rounded up',()=>{
 assert.equal(O.estimate(base).checks,1000);
 const r=O.estimate({...base,method:'sweet',targets:5,seconds:30});
 assert.equal(r.checks,5000);
 assert.ok(Math.abs(r.battleChance-(1-(1-1/30000)**5))<1e-13);
 assert.ok(Math.abs(r.chance-.1535206)<.00001);
 assert.equal(r.milestones[0].battles,4159);
 assert.ok(r.milestones[0].hours>34);
 assert.equal(O.estimate({...base,battles:0}).chance,0);
 assert.throws(()=>O.estimate({...base,method:'natural',targets:6}));
 assert.throws(()=>O.estimate({...base,battles:''}));
});
