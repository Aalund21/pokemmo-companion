const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-catalog.js');
const target={name:'Leppa',hours:20,min:5,max:7,alternatives:[[5,2,3]]},berries=[target,{name:'A',hours:16,min:4,max:4,alternatives:[[0,0]]},{name:'B',hours:20,min:4,max:4,alternatives:[[1,1]]}],input={plots:4,sourcePlots:2,prices:[10,10,100,100,10,100,10,10,10,10],sales:{Leppa:100},toolCost:0,recovery:[{name:'A',crushed:20,seedPerBerry:[2,0,1,0,0,1,0,0,0,0]},{name:'B',crushed:20,seedPerBerry:[0,2,0,1,0,0,0,0,0,0]}]};
test('source seeds paid before harvest, surplus carried to subsequent cycles',()=>{
 const r=C.recurringSeedSupply(target,berries,input,{cycles:3}).rows[0];assert.equal(r.parts.length,2);assert.equal(r.history[0].cash,40);assert.equal(r.history[1].cash,0);assert.equal(r.history[2].cash,0);assert.equal(r.totalCash,40);assert.equal(r.totalRevenue,7200);assert.equal(r.netCash,7160);assert.equal(r.endingStock[0],20);assert.equal(r.endingStock[1],20);assert.equal(r.totalPurchased,4);
});
test('starting stock is consumed without buying and never mutated',()=>{
 const stock=[0,0,4,4,0,4,0,0,0,0],r=C.recurringSeedSupply(target,berries,{...input,sourcePlots:0,recovery:[]},{cycles:2,stock}).rows[0];
 assert.equal(r.history[0].cash,0);assert.equal(r.history[1].cash,1200);assert.equal(r.totalCash,1200);assert.equal(stock[2],4);assert.equal(r.endingStock[2],0);
});
test('target crushing reduces sales and cannot fund the same planting',()=>{
 const recovery=[{name:'Leppa',crushed:30,seedPerBerry:[0,0,1,1,0,1,0,0,0,0]}],r=C.recurringSeedSupply(target,berries,{...input,recovery,sourcePlots:0,toolCost:5},{cycles:2,crushTarget:4}).rows.find(r=>!r.parts.length);
 assert.equal(r.history[0].cash,1220);assert.equal(r.history[1].cash,20);assert.equal(r.history[0].sold,20);assert.equal(r.totalRevenue,4000);assert.equal(r.netCash,2760);
});
test('missing price and recovery stay unknown; inputs are bounded',()=>{
 const q=C.recurringSeedSupply(target,berries,{...input,sourcePlots:0,recovery:[],sales:{}},{cycles:2});assert.equal(q.rows[0].netCash,null);
 assert.throws(()=>C.recurringSeedSupply(target,berries,input,{cycles:13}));
 assert.throws(()=>C.recurringSeedSupply(target,berries,input,{crushTarget:25}));
 assert.throws(()=>C.recurringSeedSupply(target,berries,input,{crushTarget:1}));
});
