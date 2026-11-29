const test=require('node:test');const A=require('../v5-berry-schedule.js');
function tests(A){
 const H=3600000,MIN=60000,start=new Date(2026,10,29,0,0).getTime(),all=Array(7).fill('00:00-24:00'),base={week:all,start,horizon:1,duration:10,buffer:30,...A.presets.leppa};
 const eq=(x,y)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error('Expected '+JSON.stringify(y)+' got '+JSON.stringify(x))},ok=x=>{if(!x)throw Error('Expected true')},bad=f=>{let b=false;try{f()}catch{b=true}ok(b)};
 let a=A.plan(base);ok(a.feasible>0);for(const p of a.choices){eq(p.mature-p.plant,20*H);eq(p.harvest,p.mature);ok(p.water[0]-p.plant>=8*H);ok(p.water[0]-p.plant<=12*H-40*MIN);ok(p.marginMinutes>=30)}
 eq(A.plan({...base,week:Array(7).fill('')}).feasible,0);
 let w=Array(7).fill('');w[0]='22:00-02:00';let p=A.availability(w);ok(A.active(new Date(2026,10,30,1,59).getTime(),p));ok(!A.active(new Date(2026,10,30,2,0).getTime(),p));
 bad(()=>A.availability(Array(7).fill('25:00-26:00')));bad(()=>A.windows('10-12,11-14',20));
 let day=Array(7).fill('06:00-07:00,17:00-22:00');let r=A.plan({...base,week:day,horizon:3,...A.presets.leppaDelayed});ok(r.feasible>0);for(const s of r.choices){eq(s.water.length,2);ok(s.water[1]-s.water[0]+10*MIN<=11.5*H);ok(s.harvest+10*MIN<=s.deadline-30*MIN);for(const t of [s.plant,...s.water,s.harvest])for(let i=0;i<10;i++)ok(A.active(t+i*MIN,A.availability(day)))}
 let tiny=A.plan({...base,week:Array(7).fill('18:00-18:05'),duration:10});eq(tiny.feasible,0);
 let late=A.plan({...base,week:Array(7).fill('06:00-06:30,14:00-14:30'),growth:16,water:'8-9',initial:true,maxGap:12,wilt:1});eq(late.feasible,0);ok(late.counts.harvestFailed>0);
 let long=A.plan({...base,...A.presets.long});ok(long.feasible>0);eq(long.choices[0].water.length,3);
 let ranked=A.compare({...base,week:day});eq(ranked.length,5);ok(ranked.some(x=>x.best));ok(ranked.every((x,i)=>i===0||!x.best||ranked[i-1].best));let none=A.compare({...base,week:Array(7).fill('')});ok(none.every(x=>x.feasible===0&&x.best===null));
 return 11;
}
test('availability, watering deadlines, overnight, harvest and duration',()=>tests(A));

function reservedTests(S){
 const ok=x=>{if(!x)throw Error('Expected true')},M=60000,H=60*M,start=new Date(2026,10,2,8).getTime(),base={week:Array(7).fill('08:00-18:00'),start,horizon:1,duration:10,buffer:0,growth:4,water:'1-2',initial:true,maxGap:12,wilt:3,order:'completion'};
 const blocked=[[start,start+15*M],[start+H,start+2*H],[start+4*H,start+5*H]];
 let r=S.plan({...base,blocked});ok(r.choices.length>0);for(const b of r.choices)for(const t of [b.plant,...b.water,b.harvest])ok(blocked.every(([a,z])=>t>=z||t+10*M<=a));
 let same=S.plan({...base,blocked:[[start-10*M,start]]});ok(same.choices[0].plant===start);
 let bad=false;try{S.plan({...base,blocked:[[start,start]]})}catch{bad=true}ok(bad);
}
test('reserved slots exclude full visit intervals',()=>reservedTests(A));

test('long care visits cannot overlap planting and harvest even for short modeled growth',()=>{const M=60000,start=new Date(2026,10,29,0).getTime(),r=A.plan({week:Array(7).fill('00:00-24:00'),start,horizon:1,duration:120,buffer:0,growth:1,water:'',initial:true,maxGap:12,wilt:4});if(!r.choices.length||r.choices.some(x=>x.harvest<x.plant+120*M))throw Error('Overlapping visit');});

test('distinct visit lengths fit short watering slots and reserve full harvest time',()=>{const M=60000,start=new Date(2026,10,2,8).getTime(),base={week:Array(7).fill('08:00-08:30,09:00-09:05,12:00-12:20'),start,horizon:1,duration:30,buffer:0,growth:4,water:'1-2',initial:true,maxGap:12,wilt:1};if(A.plan(base).feasible!==0)throw Error('Uniform duration should not fit');const r=A.plan({...base,durations:{plant:30,water:5,harvest:20}});const p=r.choices[0];if(!p||p.plant!==start||p.water[0]!==start+60*M||p.harvest!==start+240*M||p.activeMinutes!==55)throw Error('Variable durations failed');if(A.plan({...base,durations:{plant:30,water:5,harvest:21}}).feasible!==0)throw Error('Harvest exceeds slot');});

test('saved farming tasks reserve actual visit durations and release completed tasks',()=>{
 const assert=require('node:assert/strict'),M=60000,start=1000000,choice={plant:start,water:[start+60*M],harvest:start+120*M,initial:true,durations:{plant:30,water:5,harvest:20}},visits=A.visitTasks(choice,'Leppa');
 assert.deepEqual(visits.map(x=>x.minutes),[30,5,20]);assert.equal(A.conflicts(visits,[{start:start+29*M,end:start+31*M}]),true);assert.equal(A.conflicts(visits,[{start:start+30*M,end:start+31*M}]),false);
 const tasks=visits.map((x,i)=>({...x,id:String(i),cat:'Farming',done:i===1}));
 tasks.push({id:'old',name:'Old farm',cat:'Farming',at:start+200*M},{id:'personal',cat:'Personal',at:start+50*M});
 const blocks=A.reservedTasks(tasks,{start,end:start+300*M});assert.deepEqual(blocks.map(b=>[b.id,(b.end-b.start)/M]),[['0',30],['2',20],['old',15]]);
 assert.equal(A.reservedTasks(tasks,{start:start+29*M,end:start+31*M}).length,1);
 assert.notEqual(A.planSignature(choice,'Leppa'),A.planSignature({...choice,water:[start+61*M]},'Leppa'));
 assert.throws(()=>A.visitTasks({...choice,water:[start+M]},'Leppa'),/overlapping/);
 assert.equal(A.taskMinutes({minutes:0},20),20);
});
