const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-catalog.js'),A=require('../v5-berry-schedule.js');
const M=60000,H=60*M,start=new Date(2026,11,3,8).getTime(),target={name:'Leppa',hours:20,min:5,max:7,alternatives:[[5,2,3]]};
const berries=[target,{name:'A',hours:16,min:4,max:4,alternatives:[[0,0]]},{name:'B',hours:20,min:4,max:4,alternatives:[[1,1]]}];
const input={plots:4,sourcePlots:2,prices:[10,10,100,100,10,100,10,10,10,10],sales:{Leppa:100},toolCost:0,recovery:[{name:'A',crushed:20,seedPerBerry:[0,0,1,0,0,1,0,0,0,0]},{name:'B',crushed:20,seedPerBerry:[0,0,0,1,0,0,0,0,0,0]}]};
const cfg={week:Array(7).fill('00:00-24:00'),start,horizon:3,duration:10,buffer:0,prepMinutes:15,blocked:[[start,start+H]]};
test('mixed source schedule respects reservations, capacity and dependency order',()=>{
 const q=C.scheduledSeedSupply(target,berries,input,cfg),r=q.rows.find(r=>r.parts.length===2);
 assert.ok(r?.scheduled);assert.ok(q.calls<=45);
 const t=r.tasks,source=t.filter(x=>x.name.includes('source plots')),prep=t.find(x=>x.name.startsWith('Prepare target')),first=t.find(x=>x.name.includes('target plots'));
 assert.ok(source.length>=6);assert.ok(t[0].at>=start+H);assert.ok(source.every(x=>x.at+x.minutes*M<=prep.at));assert.ok(first.at>=prep.at+prep.minutes*M);
 assert.ok(t.every((x,i)=>!i||t[i-1].at+t[i-1].minutes*M<=x.at));assert.ok(r.finish<=q.horizonEnd);
 assert.equal(r.scheduledNetPerDay,r.net*24/((r.finish-start)/H));
});
test('empty availability and insufficient horizon are not reported as feasible',()=>{
 assert.ok(C.scheduledSeedSupply(target,berries,input,{...cfg,week:Array(7).fill('')}).rows.every(r=>!r.scheduled&&r.scheduledNetPerDay===null));
 const q=C.scheduledSeedSupply(target,berries,input,{...cfg,horizon:1});assert.ok(q.rows.filter(r=>r.parts.some(p=>p.strategy==='grow-and-crush')).every(r=>!r.scheduled));
});
test('direct seed route remains available when cheaper source options are ranked first',()=>{
 const q=C.scheduledSeedSupply(target,berries,input,cfg),r=q.rows.find(r=>r.parts.length===0);
 assert.ok(r?.scheduled);assert.equal(r.tasks[0].name,'Prepare target seeds');assert.ok(r.tasks.every(x=>!x.name.includes('source plots')));
});
test('custom timing invalidates impossible crop schedules',()=>{
 const q=C.scheduledSeedSupply(target,berries,{...input,sourcePlots:0},{...cfg,week:Array(7).fill('08:00-08:30')},{Leppa:{water:'8-9',initial:true,maxGap:12,wilt:8}});
 assert.ok(q.rows.every(r=>!r.scheduled));
 assert.throws(()=>C.scheduledSeedSupply(target,berries,input,{...cfg,prepMinutes:0}));
});
