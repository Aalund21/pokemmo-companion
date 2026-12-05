const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-catalog.js');
const target={name:'Leppa',hours:20,min:5,max:7,alternatives:[[5,2,3]]};
const berries=[{name:'A',hours:16,min:4,max:4,alternatives:[[0,0]]},{name:'B',hours:20,min:4,max:4,alternatives:[[1,1]]}];
const input={plots:4,sourcePlots:2,prices:[10,10,100,100,10,100,10,10,10,10],sales:{Leppa:100},toolCost:0,recovery:[{name:'A',crushed:20,seedPerBerry:[0,0,1,0,0,1,0,0,0,0]},{name:'B',crushed:20,seedPerBerry:[0,0,0,1,0,0,0,0,0,0]}]};
test('complementary crops share capacity and deficits are charged once',()=>{
 const q=C.mixedSeedSupply(target,berries,input),r=q.rows[0];
 assert.equal(r.parts.length,2);assert.equal(r.total,40);assert.equal(r.buy,0);assert.equal(r.plots,2);assert.equal(r.sourceHours,36);assert.equal(r.leadHours,20);assert.equal(r.elapsedHours,40);
 assert.equal(r.net,2360);assert.equal(r.netPerDay,1416);
 assert.equal(q.rows.every(x=>x.plots<=2),true);
});
test('one plot cap prevents concurrent two-crop plan',()=>{
 const q=C.mixedSeedSupply(target,berries,{...input,sourcePlots:1});
 assert.equal(q.rows.every(x=>x.plots<=1),true);assert.equal(q.rows[0].total,420);
});
test('missing target sale quote leaves net unknown and never credits surplus',()=>{
 const q=C.mixedSeedSupply(target,berries,{...input,sales:{},sourcePlots:3});
 assert.equal(q.rows[0].net,null);assert.equal(q.rows[0].netPerDay,null);
 assert.equal(q.rows.every(r=>r.total===null||r.total===r.sourceCost+r.buy),true);
});
test('bounded large-cap search is identified, and no observation means direct seeds only',()=>{
 assert.equal(C.mixedSeedSupply(target,berries,{...input,sourcePlots:20}).truncated,true);
 const r=C.mixedSeedSupply(target,berries,{...input,recovery:[]});assert.equal(r.rows.length,1);assert.equal(r.rows[0].total,1200);
});
