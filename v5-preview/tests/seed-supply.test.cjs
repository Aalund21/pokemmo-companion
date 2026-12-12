const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-catalog.js');
const target={name:'Leppa',alternatives:[[5,2,3]]},source={name:'Seed crop',alternatives:[[0,0,0]],min:4,max:6,hours:16};
const params={plots:10,sourcePlots:5,prices:[10,10,100,100,10,100,10,10,10,10],sales:{'Seed crop':30},toolCost:5,recovery:[{name:'Seed crop',crushed:20,seedPerBerry:[0,0,.5,.5,0,.5,0,0,0,0]}]};
test('seed supply charges planting seeds and crushing tools, with source plot-hours',()=>{
 const r=C.seedSupply(target,[source],params);assert.equal(r[0].strategy,'grow-and-crush');assert.equal(r[0].total,220);assert.equal(r[0].sourceHours,64);assert.equal(r.find(x=>x.strategy==='buy-seeds').total,3000);assert.equal(r.find(x=>x.strategy==='buy-and-crush').total,700);
});
test('limited source plots require purchases for shortages and do not credit surplus',()=>{
 const r=C.seedSupply(target,[source],{...params,sourcePlots:1}).find(x=>x.strategy==='grow-and-crush');assert.equal(r.quantity,1);assert.equal(r.deficit[2],8);assert.equal(r.total,2455);
 const s=C.seedSupply(target,[source],params).find(x=>x.strategy==='grow-and-crush'&&x.quantity===5);assert.equal(s.excess[2],2);assert.equal(s.total,275);
});
test('unknown input cost and missing extraction observations are not free seeds',()=>{
 const r=C.seedSupply(target,[source],{...params,recovery:[],prices:Array(10).fill('')});assert.equal(r.length,1);assert.equal(r[0].total,null);
 assert.equal(C.seedSupply(target,[source],{...params,toolCost:''}).length,1);
 assert.equal(C.seedSupply(target,[source],{...params,sourcePlots:0}).some(r=>r.strategy==='grow-and-crush'),false);
});
