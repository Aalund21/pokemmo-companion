const assert=require('node:assert/strict'), test=require('node:test'),A=require('../v5-farm-care.js');
const start=1000000, batch={id:'a',patchKey:'["Unova","Mistralton City","Northwest"]',start,done:0,name:'Leppa',observation:null};
test('one active berry per exact regional patch identity, independent of previous crops',()=>{
 const other={...batch,id:'b',patchKey:'["Hoenn","Mistralton City","Northwest"]'};
 assert.equal(A.patchBatch([{...batch,done:start+1},other],batch.patchKey),null);
 assert.equal(A.patchBatch([other,batch],batch.patchKey),batch);
});
test('droplet observations distinguish dry, low, full, flooded, mixed and stale',()=>{
 assert.match(A.inspectDrops(batch,start),/Check the drops/);
 for(const [level,label] of [['0',/Water growing/],['1',/Water growing/],['2',/Leave it/],['3',/Leave it/],['4',/Leave it/],['5',/Full/],['flooded',/Do not water/],['mixed',/separately/]]){
  const next=A.recordDrops(batch,level,start);
  assert.match(A.inspectDrops(next,start),label);
  assert.match(A.inspectDrops(next,start+900000),/Recheck the drops before/);
  assert.equal(next.observation,null);assert.equal(next.observations,undefined);
 }
 assert.equal(batch.dropReading,undefined);
});
test('rejects closed, unknown, or backdated readings',()=>{
 assert.throws(()=>A.recordDrops({...batch,done:start},'1',start));
 assert.throws(()=>A.recordDrops(batch,'6',start));
 assert.throws(()=>A.recordDrops(batch,'0',start-1));
 const b=A.recordDrops(batch,'5',start+3);
 assert.throws(()=>A.recordDrops(b,'1',start+2));
});
test('harvest stores only the patch total, never assumes per-plot outcomes',()=>{
 const h=A.harvestPatch(batch,'65',start+1);
 assert.equal(h.actual,65);assert.equal(h.outcome,'harvested');assert.equal(h.harvestEvidence,undefined);
 assert.equal(A.patchBatch([h],batch.patchKey),null);
 assert.throws(()=>A.harvestPatch(batch,'',start+1));
});

test('last berry follows planting time, exact patch, and empty history',()=>{
 const rows=[{...batch,name:'Oran',start:start+5,done:start+7},{...batch,done:start+10},{...batch,name:'Cheri',start:start+12,patchKey:'elsewhere'}];
 assert.equal(A.lastPatchBerry(rows,batch.patchKey),'Oran');
 assert.equal(A.lastPatchBerry(rows,'elsewhere'),'Cheri');
 assert.equal(A.lastPatchBerry(rows,'unknown'),'');
 assert.equal(A.lastPatchBerry([{...batch,patchKey:undefined}],undefined),'');
});
