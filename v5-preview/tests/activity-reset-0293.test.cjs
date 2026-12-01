const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-activity-plan.js'),R=require('../v5-rematch.js'),S=require('../v5-berry-schedule.js');
const H=3600000,M=60000,start=Date.UTC(2026,11,6,23,0);
const rule=mode=>({mode,confirmed:true,hours:6});
const candidate=(recurrence,extra={})=>({id:'raid:manual',name:'Reviewed raid',minutes:15,reward:100,cost:0,manual:true,readyAt:start,maxRuns:3,recurrence,...extra});
const base={start,hours:48,week:Array(7).fill('00:00-24:00'),records:{},eligibleIds:[],completedRegions:{}};
test('daily, weekly and monthly reset boundaries are UTC and strictly after completion',()=>{
 assert.equal(A.resetAfter(A.recurrence(rule('daily')),start),Date.UTC(2026,11,7));
 assert.equal(A.resetAfter(A.recurrence(rule('weekly')),start),Date.UTC(2026,11,7));
 assert.equal(A.resetAfter(A.recurrence(rule('weekly')),Date.UTC(2026,11,7)),Date.UTC(2026,11,14));
 assert.equal(A.resetAfter(A.recurrence(rule('monthly')),Date.UTC(2026,11,31,23)),Date.UTC(2027,0,1));
 assert.throws(()=>A.recurrence({mode:'daily',confirmed:false}));assert.throws(()=>A.recurrence({mode:'rolling',confirmed:true,hours:0}));
});
test('recurring manual activities recheck rolling and fixed resets after each hypothetical completion',()=>{
 const r=A.plan({...base,candidates:[candidate(rule('rolling'))]},R,S);
 assert.deepEqual(r.rows.map(x=>x.start),[start,start+6*H+15*M,start+12*H+30*M]);
 const d=A.plan({...base,candidates:[candidate(rule('daily'))]},R,S);
 assert.deepEqual(d.rows.map(x=>x.start),[start,Date.UTC(2026,11,7),Date.UTC(2026,11,8)]);
 const w=A.plan({...base,candidates:[candidate(rule('weekly'))]},R,S);assert.equal(w.rows.length,2);assert.equal(w.omitted[0].reason,'Next modeled reset outside planning window');
 assert.equal(A.plan({...base,candidates:[candidate(rule('rolling'),{manual:false})]},R,S).rows.length,0);
 assert.throws(()=>A.plan({...base,candidates:[candidate(rule('daily'),{id:'npc:test'})]},R,S),/recorded rules/);
 assert.deepEqual(base.records,{});
});
test('fixed-window completion crossing midnight does not permit an immediate duplicate run',()=>{
 const t=Date.UTC(2026,11,6,23,55),r=A.plan({...base,start:t,candidates:[candidate(rule('daily'),{readyAt:t,maxRuns:2})]},R,S);
 assert.deepEqual(r.rows.map(x=>x.start),[t,Date.UTC(2026,11,8)]);
});
test('calendar conversion splits long appointments, preserves completion state and skips duplicates and conflicts',()=>{
 const make=(id,s,e)=>({id,name:id,start:s,end:e}),rows=[make('past',start-60*M,start-30*M),make('long',start,start+150*M),make('busy',start+180*M,start+210*M),make('free',start+240*M,start+270*M)];
 const tasks=[{id:'existing',name:'Other',at:start+180*M,minutes:20,done:false}],original=JSON.stringify(tasks);let n=0,idFactory=()=>String(++n);
 const x=A.calendarTasks({rows},tasks,{now:start,idFactory});
 assert.deepEqual(x.created.map(t=>t.minutes),[120,30,30]);assert.deepEqual(x.skipped,{past:1,duplicate:0,conflict:1});assert.ok(x.created.every(t=>t.done===false));assert.equal(JSON.stringify(tasks),original);
 const y=A.calendarTasks({rows},x.tasks.map(t=>t.id==='1'?{...t,done:true}:t),{now:start,idFactory});assert.equal(y.created.length,0);assert.equal(y.skipped.duplicate,2);
});

test('explicit priority objectives can cost money but still require confirmed eligibility',()=>{
 const common={minutes:15,manual:true,readyAt:start,maxRuns:1},candidates=[{...common,id:'income',name:'Income',reward:1000,cost:0},{...common,id:'raid',name:'Raid',reward:0,cost:50,priority:true},{...common,id:'locked',name:'Unconfirmed',reward:0,cost:0,priority:true,manual:false},{...common,id:'ordinary',name:'Not profitable',reward:0,cost:0}];
 const r=A.plan({...base,hours:1,candidates},R,S);assert.deepEqual(r.rows.map(x=>x.id),['raid','income']);assert.equal(r.net,950);assert.equal(r.rows[0].priority,true);assert.equal(r.omitted.find(x=>x.id==='ordinary').reason,'Nonpositive estimated net');
});
