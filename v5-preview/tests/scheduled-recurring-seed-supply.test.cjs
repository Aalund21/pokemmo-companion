const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-catalog.js'),A=require('../v5-berry-schedule.js');
const H=3600000,M=60000,start=Date.UTC(2026,11,3,12),target={name:'Leppa',hours:20,min:5,max:7,alternatives:[[5,2,3]]};
const input={plots:4,sourcePlots:0,prices:Array(10).fill(10),sales:{Leppa:100},toolCost:5,recovery:[{name:'Leppa',crushed:30,seedPerBerry:[0,0,1,1,0,1,0,0,0,0]}]};
const cfg={week:Array(7).fill('00:00-24:00'),start,horizon:2,duration:10,buffer:0,prepMinutes:15};
const rotation={cycles:4,crushTarget:4};
test('only complete cycles enter cash forecast and carry forward extracted seeds',()=>{
 const r=C.scheduledRecurringSeedSupply(target,[target],input,cfg,{},rotation).rows.find(r=>!r.parts.length);
 assert.equal(r.completed,2);assert.equal(r.requested,4);assert.equal(r.totalCash,160);assert.equal(r.totalRevenue,4000);assert.equal(r.netCash,3840);assert.equal(r.windowNetPerDay,1920);
 assert.equal(r.history[0].cash,140);assert.equal(r.history[1].cash,20);assert.equal(r.endingStock[2],4);assert.equal(r.endingStock[3],4);assert.equal(r.endingStock[5],4);
 assert.ok(r.tasks.every((t,i)=>!i||r.tasks[i-1].at+r.tasks[i-1].minutes*M<=t.at));
 assert.ok(r.tasks.every(t=>t.at+t.minutes*M<=start+48*H));
 assert.ok(r.history.every(x=>x.tasks.at(-1).name.startsWith('Process target harvest')));
 assert.ok(r.history[1].tasks[0].at>=r.history[0].finish);
});
test('reservations and availability apply throughout the recurring window',()=>{
 const blocked=[[start,start+3*H]],q=C.scheduledRecurringSeedSupply(target,[target],input,{...cfg,blocked},{},rotation);
 assert.ok(q.calls<=72);for(const r of q.rows)assert.ok(r.tasks.every(t=>t.at>=start+3*H));
 const empty=C.scheduledRecurringSeedSupply(target,[target],input,{...cfg,week:Array(7).fill('')},{},rotation);
 assert.ok(empty.rows.every(r=>r.completed===0&&r.tasks.length===0&&r.totalCash===0&&r.windowNetPerDay===null));
});
test('partial target cycle contributes neither purchases, stock nor expected revenue',()=>{
 const stock=Array(10).fill(0);stock[2]=4;stock[3]=4;stock[5]=4;
 const q=C.scheduledRecurringSeedSupply(target,[target],input,{...cfg,horizon:1},{},{...rotation,stock});
 const r=q.rows.find(r=>!r.parts.length);assert.equal(r.completed,1);assert.equal(r.totalCash,20);assert.equal(r.totalRevenue,2000);assert.equal(r.endingStock[2],4);assert.equal(stock[2],4);
});
test('post-harvest preparation must fit before horizon and next cycle',()=>{
 const q=C.scheduledRecurringSeedSupply(target,[target],input,{...cfg,horizon:1,prepMinutes:120},{},{...rotation,cycles:2});
 const r=q.rows.find(r=>!r.parts.length);assert.equal(r.completed,0);assert.equal(r.totalCash,0);assert.equal(r.tasks.length,0);
});
