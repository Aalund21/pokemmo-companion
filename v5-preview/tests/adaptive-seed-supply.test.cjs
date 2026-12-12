const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-catalog.js');
const H=3600000,M=60000,start=Date.UTC(2026,11,3,12),target={name:'Leppa',hours:20,min:5,max:7,alternatives:[[5,2,3]]};
const berries=[target,{name:'A',hours:16,min:4,max:4,alternatives:[[0,0]]}],input={plots:4,sourcePlots:1,prices:[10,10,100,100,10,100,10,10,10,10],sales:{Leppa:100},toolCost:0,recovery:[{name:'A',crushed:20,seedPerBerry:[2,0,2,2,0,2,0,0,0,0]}]};
const cfg={week:Array(7).fill('00:00-24:00'),start,horizon:2,duration:10,buffer:0,prepMinutes:15};
test('cash-first reallocates after a surplus harvest, time-first can purchase instead',()=>{
 const q=C.adaptiveSeedSupply(target,berries,input,{cycles:3}),a=q.rows[0],b=q.rows[1];
 assert.equal(a.policy,'cash-first');assert.equal(a.completed,3);assert.equal(a.history[0].parts.length,1);assert.equal(a.history[1].parts.length,0);assert.equal(a.history[2].parts.length,1);
 assert.equal(a.totalCash,20);assert.equal(b.totalCash,3600);assert.ok(b.elapsedHours<a.elapsedHours);assert.equal(a.endingStock[2],4);
});
test('starting seed stock avoids immediate purchases without mutating real stock',()=>{
 const stock=[0,0,4,4,0,4,0,0,0,0],q=C.adaptiveSeedSupply(target,berries,input,{cycles:1,stock});
 assert.equal(q.rows[0].history[0].parts.length,0);assert.equal(q.rows[0].totalCash,0);assert.equal(stock[2],4);
});
test('calendar forecasts count only completed cycles and respect reservations',()=>{
 const q=C.adaptiveSeedSupply(target,berries,input,{cycles:4},{...cfg,blocked:[[start,start+H]]});
 assert.ok(q.calls<=60);assert.ok(q.rows.every(r=>r.completed<4));
 for(const r of q.rows){assert.ok(r.tasks.every(t=>t.at>=start+H&&t.at+t.minutes*M<=start+48*H));assert.ok(r.tasks.every((t,i)=>!i||r.tasks[i-1].at+r.tasks[i-1].minutes*M<=t.at));assert.equal(r.totalCash,r.history.reduce((n,x)=>n+x.cash,0));assert.equal(r.totalRevenue,r.history.reduce((n,x)=>n+x.revenue,0));}
 assert.ok(q.rows.some(r=>r.completed>0));
});
test('unknown costs and unavailable calendars do not create fictitious completed cycles',()=>{
 const empty=C.adaptiveSeedSupply(target,berries,{...input,recovery:[],prices:Array(10).fill('')},{cycles:3});
 assert.ok(empty.rows.every(r=>r.completed===0&&r.totalCash===0));
 const q=C.adaptiveSeedSupply(target,berries,input,{cycles:3},{...cfg,week:Array(7).fill('')});assert.ok(q.rows.every(r=>r.completed===0&&r.tasks.length===0&&r.windowNetPerDay===null));
});
