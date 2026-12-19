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

test('last actual harvest uses exact patch and completion time, not latest planting',()=>{
 const h={...batch,plots:12,done:start+100,outcome:'harvested',actual:65};
 const later={...h,name:'Oran',start:start+20,done:start+120,actual:0};
 const rows=[later,h,{...h,done:start+200,patchKey:'elsewhere'},{...h,done:start+300,outcome:'cleared'},{...h,start:start+400,done:0}];
 assert.deepEqual(A.lastPatchHarvest(rows,batch.patchKey),{name:'Oran',total:0,plots:12,at:start+120,perPlanted:0});
 assert.equal(A.lastPatchHarvest([h],batch.patchKey).perPlanted,65/12);
});
test('last actual harvest ignores malformed totals, missing plot counts and invalid chronology',()=>{
 const h={...batch,plots:12,done:start+100,outcome:'harvested',actual:65};
 assert.equal(A.lastPatchHarvest([{...h,actual:''},{...h,actual:-1},{...h,plots:0},{...h,done:start-1},{...h,actual:1.5}],batch.patchKey),null);
 assert.equal(A.lastPatchHarvest([h],'different'),null);
 assert.equal(A.lastPatchHarvest([h],''),null);
 assert.equal(A.lastPatchHarvest(null,batch.patchKey),null);
});

test('area history groups rows once and preserves the exact patch lookup rules',()=>{
 const h={...batch,name:'Oran',plots:12,done:start+100,outcome:'harvested',actual:65};
 const rows=[h,{...h,name:'Cheri',done:start+100,actual:0,start:start+1},
  {...batch,patchKey:'other',name:'Pecha'},{...batch,name:'Leppa',growth:2},
  {...batch,name:'Sitrus',start,done:start+110,outcome:'cleared'},
  {...batch,name:'Persim',start:start+1,growth:4},
  {...h,patchKey:'outside',done:start+900}];
 const keys=[batch.patchKey,'other','missing','other'],beds=keys.map(key=>({key,plots:[{}]}));
 let iterations=0;
 const counted={*[Symbol.iterator](){iterations++;yield* rows}};
 const reader=A.patchHistoryReader(keys,counted),now=start+7200000;
 for(const key of keys){
  assert.equal(reader.batch(key),A.patchBatch(rows,key));
  assert.equal(reader.lastBerry(key),A.lastPatchBerry(rows,key));
  assert.deepEqual(reader.lastHarvest(key),A.lastPatchHarvest(rows,key));
 }
 assert.equal(reader.batch('outside'),null);
 assert.equal(reader.lastHarvest('outside'),null);
 assert.equal(reader.batch(batch.patchKey).name,'Leppa','first active row wins');
 assert.equal(reader.lastBerry(batch.patchKey),'Persim','later row wins when planting time ties');
 assert.equal(reader.lastHarvest(batch.patchKey).total,0,'valid zero yield wins the harvest tie');
 assert.deepEqual(reader.summary(beds,now),A.patchAreaSummary(beds,rows,now));
 assert.deepEqual(reader.attention(now),A.patchAttention(keys,rows,now));
 assert.equal(iterations,1);
 const refreshed=A.patchHistoryReader(keys,[{...batch,name:'Rawst'}]);
 assert.equal(refreshed.batch(batch.patchKey).name,'Rawst');
 assert.equal(reader.batch(batch.patchKey).name,'Leppa');
});

test('area summary counts registered patches once, separates untracked from maturity checks',()=>{
 const beds=[{key:batch.patchKey,plots:Array(12).fill({})},{key:'other',plots:Array(2).fill({})},{key:batch.patchKey,plots:[{}]}];
 const growing={...batch,growth:2};
 assert.deepEqual(A.patchAreaSummary(beds,[growing,{...growing,patchKey:'outside'}],start+3600000),{patches:2,plots:14,active:1,empty:1,maturityChecks:0});
 assert.equal(A.patchAreaSummary(beds,[growing],start+7200000).maturityChecks,1);
 assert.equal(A.patchAreaSummary(beds,[{...growing,done:start+1}],start+7200000).empty,2);
 assert.equal(A.patchAreaSummary(beds,[{...growing,growth:null}],start+7200000).maturityChecks,0);
});

test('patch advice expires and estimated maturity takes priority without changing the reading',()=>{
 const growing={...batch,growth:2};
 const low=A.recordDrops(growing,'1',start+1000);
 assert.match(A.patchAdvice(low,start+1000),/Water growing/);
 assert.match(A.patchAdvice(low,start+901000),/Recheck the drops/);
 assert.match(A.patchAdvice(low,start+7200000),/Check maturity in game/);
 assert.equal(low.dropReading.level,'1');
 assert.equal(A.patchAdvice({...low,done:start+2000},start+3000),'');
 assert.match(A.patchAdvice({...low,growth:null},start+7200000),/Recheck the drops/);
});

test('area attention counts exclusive care states without inferring live moisture',()=>{
 const b={...batch,growth:2},at=start+1000;
 const rows=['1','5','mixed','flooded','2'].map((level,i)=>({...A.recordDrops(b,level,at),patchKey:String(i)}));
 rows.push({...b,patchKey:'missing'},{...b,patchKey:'mature',growth:1,start:start-3600000+500},{...b,patchKey:'closed',done:at});
 // Use a positive start for the estimated maturity fixture.
 rows[6].start=start;rows[6].growth=1;
 const now=start+3600000;
 // Keep other readings fresh and their growth periods incomplete.
 for(let i=0;i<5;i++)rows[i].dropReading.at=now-1000;
 const keys=['0','1','2','3','4','missing','mature','closed','0'];
 assert.deepEqual(A.patchAttention(keys,rows,now),{maturity:1,check:1,mixed:1,flooded:1,low:1,leave:2,untracked:1});
 assert.equal(A.patchAttention(keys,rows,now+900000).check,6);
 assert.equal(A.patchCareState({...b,dropReading:{level:'1',at:now+1}},now),'check');
 assert.equal(A.patchCareState({...rows[0],growth:1},now),'maturity');
});

test('named loadouts save exact patch choices within one area and skip active or stale patches',()=>{
 const A=require('../v5-farm-care.js');
 const area={region:'Unova',location:'Mistralton City'},other={region:'Hoenn',location:'Route 104'};
 const bed=(key,scope=area)=>({key,plots:[scope]});
 const beds=[bed('a'),bed('b'),bed('c'),bed('d',other)],allowed=['Leppa','Oran','Pecha'];
 const choice=(key,berry)=>({key,berry});
 const first=A.savePatchLoadout([],area,' Leppa  run ',[choice('a','Leppa'),choice('b','Oran'),choice('c','Pecha'),choice('d','Oran'),choice('a','Pecha')],beds,allowed);
 assert.deepEqual(first,[{...area,name:'Leppa run',crops:[choice('a','Leppa'),choice('b','Oran'),choice('c','Pecha')]}]);
 assert.throws(()=>A.savePatchLoadout(first,area,'leppa run',[choice('a','Oran')],beds,allowed),/already exists/);
 const replaced=A.savePatchLoadout(first,area,'Leppa run',[choice('b','Oran')],beds,allowed,{overwrite:true});
 assert.equal(first[0].crops.length,3,'saving does not mutate prior loadouts');
 assert.deepEqual(replaced[0].crops,[choice('b','Oran')]);
 const both=A.savePatchLoadout(first,other,'Leppa run',[choice('d','Oran')],beds,allowed);
 assert.equal(A.patchLoadoutsFor(both,area).length,1); assert.equal(A.patchLoadoutsFor(both,other).length,1);
 assert.throws(()=>A.savePatchLoadout(first,area,'Bad choices',[choice('d','Oran'),choice('a','Invented')],beds,allowed),/at least one/);
 const active={patchKey:'a',done:0,name:'Oran',dropReading:{level:'4',at:123}};
 const result=A.resolvePatchLoadout(first[0],area,beds.filter(b=>b.key!=='c'),[active],allowed);
 assert.deepEqual(result,{choices:[choice('b','Oran')],active:1,missing:1});
 assert.equal(active.dropReading.level,'4');assert.equal(active.name,'Oran');
 assert.deepEqual(A.resolvePatchLoadout(first[0],other,beds,[],allowed).choices,[]);
});
