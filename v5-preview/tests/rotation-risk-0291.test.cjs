const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-rotation.js'),S=require('../v5-berry-schedule.js');
const vec=(a=0,b=0)=>[a,b,0,0,0,0,0,0,0,0];
const base=()=>({crops:[{name:'Example',plots:1,hours:10,start:0,recipe:vec(2),berryYield:4,extract:1,seedYield:vec(2),berryPrice:100}],stock:vec(),prices:vec(10),horizonHours:20,tool:5,fee:0,plotCapacity:1});
test('minimum starting cash includes expenses before same-hour sale and reserve',()=>{
 const r=A.simulate(base()),f=A.cashFunding(r,{startingCash:20,reserve:10,horizonHours:20});
 assert.equal(f.requiredStartingCash,35);assert.equal(f.fundingGap,15);assert.equal(f.minimumBalance,-5);assert.equal(f.firstShortfall.hour,0);assert.equal(f.endingCash,20+r.cash);assert.equal(f.feasible,false);
 const enough=A.cashFunding(r,{startingCash:35,reserve:10,horizonHours:20});assert.equal(enough.feasible,true);assert.equal(enough.minimumBalance,10);
});
test('delayed sales leave pending proceeds outside the horizon without changing accrual profit',()=>{
 const r=A.simulate(base()),f=A.cashFunding(r,{startingCash:20,saleDelayHours:12,horizonHours:20});
 assert.equal(f.pendingSales,600);assert.equal(f.receivedSales,0);assert.equal(f.endingCash,-10);assert.equal(f.requiredStartingCash,30);assert.equal(f.endingCash+f.pendingSales,20+r.cash);
});
test('stress scenarios rerun chronological seed purchases and never extract more than modeled harvest',()=>{
 const b=base(),before=JSON.stringify(b),q=A.stressRotation(b,null,{yieldReduction:100,seedReduction:100,priceReduction:20,seedPriceIncrease:50,startingCash:100});
 assert.equal(q.rows.length,4);assert.equal(q.rows[0].cash,A.simulate(b).cash);assert.equal(q.rows[3].purchased[0],4);assert.equal(q.rows[3].cash,-60);assert.equal(q.rows[3].externalRequired[0],4);assert.equal(JSON.stringify(b),before);
});
test('extra cash costs paid once and initial reserve shortfall reported before later sales',()=>{
 const r=A.simulate(base()),f=A.cashFunding(r,{startingCash:5,reserve:10,extraCost:12,horizonHours:20});
 assert.equal(f.firstShortfall.kind,'Reserve');assert.equal(f.requiredStartingCash,47);assert.equal(f.endingCash,5+r.cash-12);assert.throws(()=>A.cashFunding(r,{startingCash:-1,horizonHours:20}));
});
test('completed appointments no longer reserve farm rotation visit time',()=>{
 const start=new Date(2026,10,2,8).getTime(),rotation={startAt:new Date(start).toISOString(),horizonHours:20},events=[{cat:'Tasks',at:start,minutes:30,done:true},{cat:'Watering',at:start+3600000,minutes:10},{cat:'Battles',at:start+7200000,minutes:20}];
 const x=A.calendarAvailability(rotation,{week:Array(7).fill('08:00-14:00')},events,S);assert.deepEqual(x.blocked,[[start+3600000,start+4200000]]);
});
