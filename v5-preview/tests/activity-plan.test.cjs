const test=require('node:test'),A=require('../v5-activity-plan.js'),R=require('../v5-rematch.js'),S=require('../v5-berry-schedule.js');
test('activity schedule respects cooldowns, projected wins and reserved time',()=>{
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))},M=60000,H=60*M,start=new Date(2026,10,2,8).getTime();
const ids=['npc:target',...Array.from({length:5},(_,i)=>'npc:'+i)],records=Object.fromEntries(ids.map((id,i)=>[id,{last:start-(i===0?7:14)*H}]));
// Five other prior wins are eligible by five additional later logs, but target has no later wins.
const helpers=Array.from({length:5},(_,i)=>'npc:helper'+i);for(const id of helpers)records[id]={last:start-10*H};
const c=ids.map((id,i)=>({id,name:id,region:'Unova',minutes:10,reward:i?100:1000,cost:0}));
let base={start,hours:3,week:Array(7).fill('08:00-11:00'),candidates:c,records,eligibleIds:[...ids,...helpers],completedRegions:{},blocked:[{start:start+20*M,end:start+40*M}]};
let snapshot=JSON.stringify(records),r=A.plan(base,R,S);eq(r.rows.length,6);eq(r.rows[5].id,'npc:target');eq(r.rows[2].start,start+40*M);eq(JSON.stringify(records),snapshot);eq(r.net,1500);eq(r.minutes,60);
r=A.plan({...base,candidates:[{id:'custom:one',name:'Manual',minutes:15,reward:500,cost:100,manual:true,readyAt:start+H},{id:'gym:Unova:1',name:'Locked',region:'Unova',minutes:5,reward:10000,cost:0}]},R,S);eq(r.rows.length,1);eq(r.rows[0].start,start+H);eq(r.net,400);eq(r.omitted[0].reason,'Regional unlock unconfirmed');
eq(A.plan({...base,week:Array(7).fill('')},R,S).rows.length,0);
eq(A.plan({...base,candidates:[{id:'custom:one',name:'Unconfirmed',minutes:10,reward:100,cost:0,readyAt:start}]},R,S).rows.length,0);
});

function historyTests(A){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let yes=false;try{f()}catch{yes=true}if(!yes)throw Error('Expected rejection')};
 const now=new Date(2026,10,29,12).getTime(),D=86400000,make=(id,activityId,minutes,reward,cost,at=now)=>A.record({id,activityId,at,minutes,reward,cost},now);
 const rows=[make('1','gym:A:1',10,1000,100),make('2','gym:A:1',50,2000,500,now-D),make('3','npc:b',20,300,500),make('4','npc:b',20,2000,0,now-40*D)];
 const original=JSON.stringify(rows);let r=A.historySummary(rows,{now,days:30});eq(r.total.count,3);eq(r.total.net,2200);eq(r.total.minutes,80);eq(r.total.perHour,1650);eq(r.groups[0].activityId,'gym:A:1');eq(r.groups[0].perHour,2400);eq(r.groups[0].estimate,{minutes:30,reward:1500,cost:300});eq(r.groups[1].net,-200);eq(JSON.stringify(rows),original);
 r=A.historySummary(rows,{now,days:90,activityId:'npc:b'});eq(r.total.count,2);eq(r.total.net,1800);
 eq(A.historySummary([],{now}).total.estimate,null);
 eq(A.historySummary([make('a','x',1,1,0),make('b','x',2,2,1)],{now}).groups[0].estimate,{minutes:2,reward:1,cost:1});
 bad(()=>make('1','x',10,1,0,now+1));bad(()=>make('1','x',0,1,0));bad(()=>make('1','x',1,1.5,0));bad(()=>A.historySummary([rows[0],rows[0]],{now}));
}
test('actual earnings history, weighted rates and conservative estimates',()=>historyTests(A));

function repeatTests(A,R,S){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let yes=false;try{f()}catch{yes=true}if(!yes)throw Error('Expected rejection')};
 const M=60000,H=60*M,start=new Date(2026,10,2,8).getTime(),week=Array(7).fill('00:00-24:00'),manual={id:'payday',name:'Pay Day',minutes:10,reward:100,cost:10,manual:true,repeatable:true,readyAt:start,maxRuns:3};
 const base={start,hours:1,week,candidates:[manual],records:{},eligibleIds:[],completedRegions:{},blocked:A.forecastBlocks({visits:[{at:start+10*M,crop:'Berry',kind:'Water'},{at:start-5*M,crop:'Old',kind:'Harvest'},{at:start+H,crop:'Later',kind:'Plant'}],duration:10,start,end:start+H})};
 eq(base.blocked.length,2);let r=A.plan(base,R,S);eq(r.rows.map(x=>x.start),[start+20*M,start+30*M,start+40*M]);eq(r.net,270);eq(r.omitted.length,0);
 r=A.plan({...base,candidates:[{...manual,maxRuns:10}]},R,S);eq(r.rows.length,4);eq(r.omitted[0].scheduled,4);eq(r.omitted[0].requested,10);
 bad(()=>A.plan({...base,candidates:[{...manual,repeatable:false}]},R,S));
 bad(()=>A.plan({...base,candidates:[{...manual,maxRuns:21}]},R,S));
 const ids=Array.from({length:6},(_,i)=>'npc:'+i),records=Object.fromEntries(ids.map((id,i)=>[id,{last:start-20*H+i*M}]));
 const helpers=Array.from({length:5},(_,i)=>'npc:h'+i);for(const id of helpers)records[id]={last:start-10*H};
 const candidates=ids.map(id=>({id,name:id,minutes:5,reward:100,cost:0,maxRuns:2}));
 r=A.plan({start,hours:8,week,candidates,records,eligibleIds:[...ids,...helpers],completedRegions:{}},R,S);eq(r.rows.length,12);
 for(const id of ids){let x=r.rows.filter(z=>z.id===id);eq(x.length,2);if(x[1].start-x[0].end<6*H)throw Error('Repeated before cooldown')}
}
test('repeat runs, cooldown rechecks and forecast reservations',()=>repeatTests(A,R,S));

function incomeTests(A,R,S){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let yes=false;try{f()}catch{yes=true}if(!yes)throw Error('Expected rejection')};
 eq(A.rewardEstimate({reward:1000,cost:100,eligibleReward:600,bonusPercent:50,boostCost:200}),{base:1000,extra:300,reward:1300,cost:300,boostCost:200,net:1000,incremental:100});
 eq(A.rewardEstimate({reward:100,cost:0,eligibleReward:100,bonusPercent:50,boostCost:60}).incremental,-10);
 bad(()=>A.rewardEstimate({reward:100,cost:0,eligibleReward:101}));
 const start=new Date(2026,10,2,8).getTime(),M=60000,end=start+60*M;
 const c={id:'payday',name:'Pay Day',minutes:10,reward:1000,cost:100,eligibleReward:600,bonusPercent:50,boostCost:200,manual:true,readyAt:start};
 const r=A.plan({start,hours:1,week:Array(7).fill('00:00-24:00'),candidates:[c],records:{},eligibleIds:[],completedRegions:{}},R,S);eq(r.net,1000);eq(r.rows[0].bonus,300);eq(r.rows[0].boostCost,200);
 const flow=(at,sales=0,seedCost=0,extractionCost=0)=>({at,sales,seedCost,extractionCost});
 eq(A.combinedIncome(r,[flow(start-1,0,800),flow(start,0,200),flow(end-1,900,0,50),flow(end,300)],start,end),{activity:1000,sales:900,seedCost:200,extractionCost:50,farming:650,total:1650,events:2});
 bad(()=>A.combinedIncome(r,[flow(start,-1)],start,end));
}
test('reward bonus costs and windowed farm cash flow',()=>incomeTests(A,R,S));

function travelTests(A,R,S){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const M=60000,start=new Date(2026,10,2,8).getTime(),week=Array(7).fill('00:00-24:00'),c=(id,region,reward,maxRuns=1)=>({id,name:id,region,minutes:10,reward,cost:0,manual:true,readyAt:start,maxRuns,repeatable:true});
 const travel={origin:'A',sameMinutes:2,crossMinutes:20,sameCost:10,crossCost:50};
 const base={start,hours:1,week,records:{},eligibleIds:[],completedRegions:{},candidates:[c('local','A',100,2),c('far','B',200),c('unknown','',10000)],travel};
 let r=A.plan(base,R,S);eq(r.rows.map(x=>x.id),['local','local','far']);eq(r.travelMinutes,22);eq(r.travelCost,60);eq(r.net,340);eq(r.minutes,52);eq(r.rows[2].activityStart,r.rows[2].start+20*M);eq(r.omitted[0].reason,'Region missing — set activity region');
 r=A.plan({...base,blocked:[{start:start+22*M,end:start+35*M}]},R,S);eq(r.rows.map(x=>x.id),['local','local']);eq(r.net,190);
 r=A.plan({...base,travel:null},R,S);eq(r.rows[0].id,'unknown');eq(r.travelMinutes,0);
 const id='npc:gate',others=Array.from({length:5},(_,i)=>'npc:h'+i),records={[id]:{last:start-6*3600000+10*M},...Object.fromEntries(others.map((x,i)=>[x,{last:start-100*M+i*M}]))};
 r=A.plan({...base,candidates:[{...c(id,'B',500),manual:false}],records,eligibleIds:[id,...others]},R,S);eq(r.rows[0].start,start);eq(r.rows[0].activityStart,start+20*M);
 let bad=false;try{A.travelPolicy({...travel,crossMinutes:-1})}catch{bad=true}eq(bad,true);
}
test('regional transfers, costs, reservations and arrival eligibility',()=>travelTests(A,R,S));

test('forecast reservations preserve per-visit durations with legacy fallback',()=>{const M=60000,start=100*M,visits=[{at:start,crop:'A',kind:'Plant',minutes:30},{at:start+60*M,crop:'A',kind:'Water',minutes:5},{at:start+120*M,crop:'A',kind:'Harvest'}];const b=A.forecastBlocks({visits,duration:20,start,end:start+180*M});if(b.map(x=>(x.end-x.start)/M).join(',')!=='30,5,20')throw Error('Incorrect reservation durations')});

test('income efficiency comparison keeps forecast and activity rates distinct',()=>{const c=[{id:'a',name:'Gym',minutes:20,reward:5000,cost:1000},{id:'b',name:'Pay Day',minutes:60,reward:9000,cost:0}],farm={reason:null,activeMinutes:30,net:10000,netPerActiveHour:20000,cashPerActiveHour:22000};const rows=A.compareEfficiency(c,farm);if(rows.map(x=>x.id).join(',')!=='farm-rotation,a,b'||rows[1].perHour!==12000||rows[0].cashPerHour!==22000||A.compareEfficiency(c,{...farm,reason:'Overlap'}).length!==2)throw Error('Comparison mismatch')});

test('weekly simulation preserves total run limits and rematch cooldowns across days',()=>{const M=60000,H=60*M,start=new Date(2026,10,2,23,50).getTime(),ids=Array.from({length:6},(_,i)=>'npc:'+i),records=Object.fromEntries(ids.map((id,i)=>[id,{last:start-20*H+i*M}])),helpers=Array.from({length:5},(_,i)=>'npc:h'+i);for(const id of helpers)records[id]={last:start-10*H};const original=JSON.stringify(records),candidates=ids.map(id=>({id,name:id,minutes:15,reward:100,cost:0,maxRuns:3})),week=Array(7).fill('00:00-24:00'),r=A.plan({start,hours:48,week,candidates,records,eligibleIds:[...ids,...helpers],completedRegions:{}},R,S);if(r.rows.length!==18||JSON.stringify(records)!==original)throw Error('Weekly runs or isolation incorrect');for(const id of ids){const rows=r.rows.filter(x=>x.id===id);if(rows.some((x,i)=>i&&x.start-rows[i-1].end<6*H))throw Error('Cooldown lost across day')}const days=A.dailySummary(r);if(days.reduce((n,d)=>n+d.minutes,0)!==r.minutes||days.reduce((n,d)=>n+d.net,0)!==r.net||days.reduce((n,d)=>n+d.completed,0)!==18||days[0].minutes!==10||days[0].completed!==0)throw Error('Daily allocation incorrect')});

test('weekly activity plans stop scanning when requested runs are exhausted',()=>{
 const a=require('node:assert/strict'),start=new Date(2026,10,2,8).getTime(),M=60000;
 let reads=0;const counted={...S,active(...args){reads++;return S.active(...args)}};
 const base={start,hours:168,week:Array(7).fill('00:00-24:00'),candidates:[],records:{},eligibleIds:[],completedRegions:{}};
 const empty=A.plan(base,R,counted);
 a.equal(reads,0);a.deepEqual(empty.rows,[]);a.deepEqual(empty.omitted,[]);a.equal(empty.end,start+168*60*M);
 const manual={id:'payday',name:'Pay Day',minutes:10,reward:100,cost:0,manual:true,readyAt:start,maxRuns:2,repeatable:true};
 const scheduled=A.plan({...base,candidates:[manual]},R,counted);
 a.deepEqual(scheduled.rows.map(x=>x.start),[start,start+10*M]);a.equal(scheduled.net,200);a.deepEqual(scheduled.omitted,[]);
 a.equal(reads,22);
 reads=0;
 const delayed=A.plan({...base,candidates:[{...manual,readyAt:start+120*M,maxRuns:1}]},R,counted);
 a.equal(delayed.rows[0].start,start+120*M);a.equal(reads,131);
 const absent=A.plan({...base,hours:1,candidates:[{...manual,manual:false}]},R,S);
 a.equal(absent.rows.length,0);a.equal(absent.omitted[0].requested,2);a.equal(absent.omitted[0].reason,'Manual availability not confirmed');
});

test('activity reservation index preserves exact half-open overlap rules and avoids repeated source scans',()=>{
 const a=require('node:assert/strict'),M=60000,start=new Date(2026,10,2,8).getTime();
 const base={start,hours:2,week:Array(7).fill('00:00-24:00'),candidates:[{id:'payday',name:'Pay Day',minutes:10,reward:100,cost:0,manual:true,repeatable:true,maxRuns:12,readyAt:start}],records:{},eligibleIds:[],completedRegions:{}};
 const reservations=[{start:start+40*M,end:start+50*M},{start:start+10*M,end:start+20*M},{start:start+15*M,end:start+18*M},{start:start+20*M,end:start+30*M},{start:start+60*M+1,end:start+70*M-1}];
 const snapshot=JSON.stringify(reservations),r=A.plan({...base,blocked:reservations},R,S);
 a.deepEqual(r.rows.map(x=>(x.start-start)/M),[0,30,50,70,80,90,100,110]);
 a.equal(JSON.stringify(reservations),snapshot);
 let reads=0;const distant=Array.from({length:100},(_,i)=>({get start(){reads++;return start+(200+i*2)*M},get end(){reads++;return start+(201+i*2)*M}}));
 a.deepEqual(A.plan({...base,blocked:distant},R,S),A.plan(base,R,S));
 a.ok(reads<=600,'reservation field reads should be linear, got '+reads);
});

test('calendar export indexes task identities once and still rejects existing and intra-export collisions',()=>{
 const a=require('node:assert/strict'),M=60000,start=new Date(2026,10,2,8).getTime();
 let reads=0,serial=0;
 const existing=Array.from({length:100},(_,i)=>({get id(){reads++;return 'existing-'+i},done:true,at:start}));
 const rows=Array.from({length:25},(_,i)=>({id:'payday',name:'Pay Day',start:start+i*15*M,end:start+(i*15+10)*M}));
 const result=A.calendarTasks({rows},existing,{now:start,idFactory:()=> 'new-'+(++serial)});
 a.equal(reads,100);a.equal(result.created.length,25);a.equal(result.tasks.length,125);
 a.deepEqual(result.tasks.slice(0,100),existing);
 a.deepEqual(result.skipped,{past:0,duplicate:0,conflict:0});
 a.throws(()=>A.calendarTasks({rows},existing,{now:start,idFactory:()=> 'existing-0'}),/Duplicate task identity/);
 a.throws(()=>A.calendarTasks({rows},[],{now:start,idFactory:()=> 'same'}),/Duplicate task identity/);
 const long={rows:[{id:'long',name:'Long activity',start,end:start+250*M}]};
 let n=0;const chunks=A.calendarTasks(long,[],{now:start,idFactory:()=> 'chunk-'+(++n)});
 a.deepEqual(chunks.created.map(x=>x.minutes),[120,120,10]);
 a.deepEqual(chunks.created.map(x=>x.name),['Planned: Long activity (1/3)','Planned: Long activity (2/3)','Planned: Long activity (3/3)']);
 a.equal(A.calendarTasks(long,chunks.tasks,{now:start,idFactory:()=> 'unused'}).skipped.duplicate,1);
 a.equal(A.calendarTasks(long,[{id:'conflict',at:start+M,minutes:1,done:false}],{now:start,idFactory:()=> 'unused'}).skipped.conflict,1);
 a.equal(A.calendarTasks(long,[],{now:start+1,idFactory:()=> 'unused'}).skipped.past,1);
});

test('historical estimates retain planning policy without reapplying bonuses or separately modeled travel',()=>{
 const assert=require('node:assert/strict'),average={minutes:30,reward:1500,cost:300};
 const old={id:'custom:one',manual:true,maxRuns:3,region:'Unova',priority:true,recurrence:{mode:'rolling',hours:4,confirmed:true},eligibleReward:500,bonusPercent:50,boostCost:100};
 const snapshot=JSON.stringify(old),next=A.historyEstimate(old.id,average,old);
 assert.deepEqual(next,{id:old.id,...average,includesHistoricalTravel:true,manual:true,maxRuns:3,region:'Unova',priority:true,recurrence:old.recurrence});
 assert.equal(A.rewardEstimate(next).net,1200);
 assert.equal(JSON.stringify(old),snapshot);
 assert.deepEqual(A.historyEstimate('new',average),{id:'new',...average,includesHistoricalTravel:true,manual:false,maxRuns:1,region:'',priority:false});
 assert.throws(()=>A.historyEstimate(old.id,average,old,{travelEnabled:true}),/include travel/);
 assert.throws(()=>A.historyEstimate(old.id,{...average,minutes:0},old),/Invalid numeric/);
 assert.throws(()=>A.historyEstimate(old.id,average,{...old,recurrence:{mode:'daily',confirmed:false}}),/Confirm/);
});

 test('historical travel is guarded even if transfer mode is enabled after conversion',()=>{
 const assert=require('node:assert/strict'), start=new Date(2026,11,6,8).getTime();
 const historical=A.historyEstimate('custom:one',{minutes:30,reward:1500,cost:300},{manual:true,region:'Unova'});
 const c={...historical,name:'Manual activity',readyAt:start};
 const base={start,hours:1,week:Array(7).fill('00:00-24:00'),candidates:[c],records:{},eligibleIds:[],completedRegions:{}};
 const travel={origin:'Unova',sameMinutes:5,crossMinutes:20,sameCost:100,crossCost:500};
 assert.equal(A.plan(base,R,S).net,1200);
 assert.throws(()=>A.assertTravelCompatible([c],true),/include travel/);
 assert.throws(()=>A.plan({...base,travel},R,S),/include travel/);
 assert.doesNotThrow(()=>A.assertTravelCompatible([c],false));
 const {includesHistoricalTravel,...adjusted}=c;
 assert.equal(A.plan({...base,candidates:[adjusted],travel},R,S).net,1100);
 });
