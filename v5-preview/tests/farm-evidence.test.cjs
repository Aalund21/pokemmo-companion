const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-farm-care.js');
const H=3600000,start=1000000000,b={name:'Leppa',plots:12,start,growth:20,wilt:8,done:0},now=start+30*H;
const obs=(at,action='watered',inspected=12)=>({at,action,inspected,moisture:'moist',checkHours:6});
test('actual watering history persists, partial coverage breaks full batch gap chain',()=>{
 let q=A.observation(b,obs(start+H),now);
 q=A.observation(q,obs(start+7*H),now);
 q=A.observation(q,obs(start+8*H,'checked'),now);
 q=A.observation(q,obs(start+10*H,'watered',5),now);
 q=A.observation(q,obs(start+15*H),now);
 const r=A.evidenceSummary([q],[])[0];assert.equal(r.observations,5);assert.equal(r.waterings,4);assert.equal(r.waterGapSamples,1);assert.equal(r.minObservedWaterGapHours,6);assert.equal(r.maxObservedWaterGapHours,6);
 assert.equal(b.observations,undefined);assert.throws(()=>A.observation(q,obs(start+H),now));assert.throws(()=>A.observation(q,obs(start+16*H,'checked',13),now));
});
test('fully accounted losses included in per-planted yield, partial and legacy batches excluded',()=>{
 const q=A.harvest(b,{at:start+21*H,actual:55,harvestedPlots:11,lostPlots:1,coverage:'complete'},now);
 const partial=A.harvest(b,{at:start+21*H,actual:20,harvestedPlots:4,lostPlots:'',coverage:'partial'},now);
 const r=A.evidenceSummary([q,partial,{...b,done:now,actual:1000}],[])[0];
 assert.equal(r.completeHarvests,1);assert.equal(r.partialHarvests,1);assert.equal(r.planted,12);assert.equal(r.lostKnown,1);assert.equal(r.yieldPerPlanted,55/12);
 assert.throws(()=>A.harvest(b,{at:start+21*H,actual:55,harvestedPlots:12,lostPlots:1,coverage:'complete'},now));
 assert.throws(()=>A.harvest(q,{at:now,actual:0,harvestedPlots:0,lostPlots:12,coverage:'complete'},now));
});
test('seed recovery is weighted by berries crushed and duplicates are ignored',()=>{
 const s=A.seedSample({id:'a',name:'Leppa',at:now,crushed:10,seeds:[4,0,0,0,0,3,0,0,0,0]},now);
 const t=A.seedSample({id:'b',name:'Leppa',at:now,crushed:20,seeds:[8,0,0,0,0,4,0,0,0,0]},now);
 const r=A.evidenceSummary([],[s,t,s])[0];assert.equal(r.seedSamples,2);assert.equal(r.crushed,30);assert.equal(r.seedPerBerry[0],12/30);assert.equal(r.seedPerBerry[5],7/30);assert.equal(r.yieldPerPlanted,null);
 assert.throws(()=>A.seedSample({...s,seeds:[0]},now));assert.throws(()=>A.seedSample({...s,crushed:0},now));
});
