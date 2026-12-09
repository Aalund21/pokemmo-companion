const test=require('node:test');const C=require('../v5-catalog.js');
const assert=require("node:assert/strict");
function tests(C){const ok=x=>{if(!x)throw Error('Assertion failed')},eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b));let berries=[{name:'Cheap',hours:16,min:3,max:6,alternatives:[[0,0,0]]},{name:'Rare',hours:67,min:10,max:13,alternatives:[[5,6,7]]},{name:'Unknown',hours:42,min:7,max:9,alternatives:[[0,1,2]]},{name:'Other',hours:44,min:7,max:10,alternatives:[[5,6,7]]},{name:'Mid',hours:20,min:5,max:7,alternatives:[[0,1,2]]}];let settings={week:Array(7).fill('00:00-24:00'),start:new Date(2026,10,29,0,0).getTime(),horizon:1,duration:10,buffer:30};let prices=[10,10,10,10,10,20,20,20,20,20];let result=C.compare(berries,settings,prices,{Cheap:0,Rare:100},0);ok(result.length===5);ok(result.every(x=>x.best));ok(result.find(x=>x.name==='Cheap').profit===-30);ok(result.find(x=>x.name==='Unknown').profit===null);ok(result.find(x=>x.name==='Rare').scheduleDaily>0);ok(C.compare(berries,{...settings,week:Array(7).fill('')},prices,{},0).every(x=>x.best===null));ok(C.estimate(berries[0],Array(10).fill(''),100).profit===null);ok(C.estimate(berries[0],Array(10).fill(0),0).profit===0);let p=C.page(Array.from({length:3007},(_,i)=>i),999,50);eq([p.total,p.pages,p.index,p.rows.at(-1)],[3007,61,60,3006]);eq(C.page([],2).rows,[]);ok(C.strategies({hours:99}).length===0);return 11}
test('all growth groups, zero and missing quotes, pagination and schedule coverage',()=>tests(C));

test('berry audit preserves unknown items, verifies recipes, and flags contradictory reference timings',()=>{const assert=require('node:assert/strict'),b=[{name:'Belue',hours:42,min:7,max:9,degrees:[1,0,0,0,4],alternatives:[[0,9,9]]},{name:'Broken',hours:16,min:3,max:6,degrees:[3,0,0,0,0],alternatives:[[1,1,1]]}],r=C.berryAudit(b,[{id:1,name:'Belue Berry'},{id:2,name:'Other Berry'}]);assert.equal(r.counts.invalid,1);assert.equal(r.counts.matched,1);assert.equal(r.counts.missing,1);assert.equal(r.counts.conflicts,0);assert.equal(r.rows[0].verification.growth,42);assert.equal(r.rows[0].verification.wiltHours,8);assert.equal(C.berryAudit([{...b[0],hours:20}]).counts.conflicts,1);assert.equal(r.extras[0].id,2);assert.equal(C.berryAudit(b).itemsImported,false)});

test('one-batch berry budget uses priced recipes and separates fees, costs and yield range',()=>{
 const b={min:5,max:7,seeds:[0,1,1],alternatives:[[0,1,1],[2,2,3]]};
 const x=C.planBudget(b,{plots:2,prices:[10,10,100,100],sale:100,fee:10,extra:20});
 assert.deepEqual(x.quantity,{low:10,expected:12,high:14});
 assert.deepEqual(x.recipe,[0,1,1]);
 assert.equal(x.seedCost,60);assert.equal(x.fees,120);assert.equal(x.expenses,200);
 assert.equal(x.profit,1000);assert.deepEqual(x.range,[820,1180]);assert.deepEqual(x.missing,[]);
});
test('berry budget never interprets missing values as free; explicit zero remains available',()=>{
 const b={min:3,max:5,seeds:[0,0,1],alternatives:[[0,0,1]]};
 const p=C.planBudget(b,{plots:2,prices:[5,''],sale:0,fee:''});
 assert.equal(p.seedCost,null);assert.equal(p.expenses,null);assert.equal(p.profit,null);
 assert.deepEqual(p.missing,['seed prices','sale fee']);
 const free=C.planBudget(b,{plots:2,prices:[0,0],sale:0,fee:0});
 assert.equal(free.profit,0);assert.equal(free.expenses,0);
 const partial=C.planBudget(b,{plots:2,prices:[5,8],sale:'',fee:0});
 assert.equal(partial.expenses,36);assert.equal(partial.revenue,null);assert.equal(partial.profit,null);
 assert.equal(C.planBudget(b,{plots:2.4,prices:[5,8],sale:12,fee:0}).quantity,null);
});
