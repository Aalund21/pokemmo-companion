const test=require('node:test');const A=require('../v5-berry-schedule.js'),api=require('../v5-farm-care.js');
function tests(A,api){const H=3600000,now=new Date(2026,10,29,6,0).getTime(),week=Array(7).fill('00:00-24:00'),settings={week,duration:10,buffer:30,horizon:1},b={start:now-H,growth:20,wilt:8};const ok=x=>{if(!x)throw Error('Assertion failed')};ok(api.inspect(b,settings,now).state==='Moisture unverified');let fresh={...b,observation:{at:now,checkHours:5}};ok(api.inspect(fresh,settings,now).state==='Growing — check planned');ok(api.inspect(fresh,{...settings,week:Array(7).fill('')},now).state==='Watering at risk');ok(api.inspect(fresh,settings,now+6*H).state==='Check overdue');ok(api.inspect(fresh,settings,now+19*H).state==='Harvest due');ok(api.inspect(fresh,settings,now+27*H).state==='Past estimated harvest limit');ok(api.inspect({...fresh,done:now},settings,now).state==='Closed');ok(api.nextVisit(week,now,now+30*60000,10,30)===null);let cs=[{name:'A',strategy:'leppa',plots:10,low:4,expected:6,price:100,seedCost:100,fee:0,other:0},{name:'B',strategy:'short',plots:10,low:3,expected:5,price:100,seedCost:1000,fee:0,other:0}];let r=api.rank(cs,settings,now);ok(r[0].name==='A'&&r[0].expectedNet===5000&&r[0].lowNet===3000&&r[1].expectedNet===-5000);ok(api.rank(cs,{...settings,week:Array(7).fill('')},now).every(x=>x.best===null&&x.perDay===null));return 10}
test('observed crop deadlines, availability and one-batch profit',()=>tests(A,api));

test('watering and harvest use action-specific availability and rank completion duration',()=>{
 const assert=require('node:assert/strict'),H=3600000,M=60000,now=new Date(2026,10,29,8).getTime(),settings={week:Array(7).fill('08:00-08:10'),duration:10,durations:{plant:10,water:5,harvest:20},buffer:0,horizon:1};
 const batch={start:now-H,growth:20,wilt:8,observation:{at:now,checkHours:1}};
 assert.equal(api.inspect(batch,settings,now).next,now);
 const mature={...batch,start:now-20*H};assert.equal(api.inspect(mature,settings,now).state,'Harvest at risk');
 const cfg={...settings,week:Array(7).fill('00:00-24:00')},candidate={name:'A',strategy:'leppa',plots:10,low:4,expected:6,price:100,seedCost:100,fee:0,other:0},r=api.rank([candidate],cfg,now)[0];assert.equal(r.elapsedHours,(r.best.harvest+20*M-now)/H);
});

test('profit comparison respects reservations and chooses earliest completion without shared mutable plan data',()=>{
 const assert=require('node:assert/strict'),H=3600000,now=new Date(2026,10,29,8).getTime();
 const settings={week:Array(7).fill('00:00-24:00'),duration:10,buffer:30,horizon:1,blocked:[[now,now+24*H]]};
 const candidate={name:'A',strategy:'leppa',plots:12,low:4,expected:6,price:100,seedCost:100,fee:0,other:0};
 const r=api.rank([candidate,{...candidate,name:'B'}],settings,now);
 assert.ok(r.every(x=>x.best&&x.best.plant>=now+24*H));
 const expected=A.plan({...settings,...A.presets.leppa,start:now,limit:1,order:'completion'}).choices[0];
 assert.deepEqual(r[0].best,expected);
 assert.deepEqual(r[1].best,expected);
 assert.notEqual(r[0].best,r[1].best);
 assert.notEqual(r[0].best.water,r[1].best.water);
 assert.notEqual(r[0].best.durations,r[1].best.durations);
 assert.ok(api.rank([candidate],{...settings,blocked:[[now,now+25*H]]},now)[0].best===null);
});
