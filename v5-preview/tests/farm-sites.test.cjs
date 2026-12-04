const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-catalog.js');
const M=60000,H=60*M,start=Date.UTC(2026,11,3,12),target={name:'Leppa',hours:20,min:5,max:7,alternatives:[[5,2,3]]};
const berries=[target,{name:'A',hours:16,min:4,max:4,alternatives:[[0,0]]},{name:'B',hours:20,min:4,max:4,alternatives:[[1,1]]}];
const input={plots:4,sourcePlots:2,prices:[10,10,100,100,10,100,10,10,10,10],sales:{Leppa:100},toolCost:0,recovery:[{name:'A',crushed:20,seedPerBerry:[0,0,1,0,0,1,0,0,0,0]},{name:'B',crushed:20,seedPerBerry:[0,0,0,1,0,0,0,0,0,0]}]};
const sites={source:{region:'Unova',location:'Synthetic source site',capacity:2,travel:20,confirmed:true},target:{region:'Unova',location:'Synthetic target site',capacity:4,travel:10,confirmed:true}};
const cfg={week:Array(7).fill('00:00-24:00'),start,horizon:3,duration:10,buffer:0,prepMinutes:15,sites};
test('confirmed sites constrain source and target plot capacity separately',()=>{
 assert.equal(C.farmSites(input,cfg).target.capacity,4);assert.equal(C.farmSites(input,{}),null);
 assert.throws(()=>C.farmSites({...input,plots:5},cfg),/capacity/);
 assert.throws(()=>C.farmSites({...input,sourcePlots:3},cfg),/capacity/);
 assert.throws(()=>C.farmSites(input,{sites:{...sites,source:{...sites.source,confirmed:false}}}),/Confirm/);
 assert.throws(()=>C.farmSites(input,{sites:{...sites,target:{...sites.target,travel:-1}}}),/travel/);
 assert.equal(C.farmSites({...input,sourcePlots:0},{sites:{target:sites.target}}).source,null);
});
test('same site can be reused sequentially but conflicting capacity estimates are rejected',()=>{
 const shared={...sites.target,capacity:4};
 assert.equal(C.farmSites(input,{sites:{source:shared,target:shared}}).source.capacity,4);
 assert.throws(()=>C.farmSites(input,{sites:{source:{...shared,capacity:2},target:shared}}),/consistent/);
});
test('travel is included in full visit reservations and visible per crop',()=>{
 const q=C.scheduledSeedSupply(target,berries,input,{...cfg,blocked:[[start,start+H]]}),r=q.rows.find(r=>r.parts.length===2);
 assert.ok(r?.scheduled);assert.ok(r.tasks.every(t=>t.at>=start+H));
 for(const t of r.tasks.filter(t=>t.name.includes('source plots'))){assert.equal(t.minutes,30);assert.equal(t.site.location,sites.source.location);}
 for(const t of r.tasks.filter(t=>t.name.includes('target plots'))){assert.equal(t.minutes,20);assert.equal(t.site.location,sites.target.location);}
 assert.ok(r.tasks.every((t,i)=>!i||r.tasks[i-1].at+r.tasks[i-1].minutes*M<=t.at));
 assert.ok(r.finish<=start+72*H);
});
test('long travel can make an otherwise feasible calendar unsuitable',()=>{
 const direct={...input,sourcePlots:0,recovery:[]},week=Array(7).fill('00:00-24:00');
 assert.throws(()=>C.scheduledSeedSupply(target,berries,direct,{...cfg,week,sites:{target:{...sites.target,travel:115}}}),/120-minute/);
});
