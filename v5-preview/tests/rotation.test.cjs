const test=require('node:test');const api=require('../v5-rotation.js');
function tests(api){const vec=(a=0,b=0)=>[a,b,0,0,0,0,0,0,0,0];const crop=(x={})=>({name:'Synthetic',plots:1,hours:10,recipe:vec(2),berryYield:4,extract:1,seedYield:vec(2),berryPrice:100,start:0,...x});let base={stock:vec(2),prices:vec(10),horizonHours:20,tool:5,fee:0,plotCapacity:2,crops:[crop()]};let r=api.simulate(base);if(!r.noPurchases||r.stockEnd[0]!==2||r.cash!==590||r.completed!==2)throw Error('Sustainable example failed');let z=api.simulate({...base,stock:vec(0)});if(z.purchased[0]!==2||z.firstShortage!==0||z.cash!==570)throw Error('Initial shortage not detected');let mixed=api.simulate({...base,crops:[crop({name:'Seed',seedYield:vec(0,2)}),crop({name:'Sale',recipe:vec(0,2),start:10,extract:0,seedYield:vec()})]});if(mixed.purchased[1]!==0||mixed.purchased[0]!==2||mixed.completed!==3)throw Error('Harvest ordering failed');let fail=false;try{api.simulate({...base,plotCapacity:1,crops:[crop(),crop()]})}catch{fail=true}if(!fail)throw Error('Capacity check failed');let no=api.simulate({...base,horizonHours:5});if(no.completed||no.cash||no.stockEnd[0]!==2)throw Error('Incomplete cycle charged');return 5}
test('multi-crop timing, cash, capacity and seed conservation',()=>tests(api));

function availabilityTests(A,S){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let threw=false;try{f()}catch{threw=true}if(!threw)throw Error('Expected rejection')};
 const v=(n=0)=>[n,0,0,0,0,0,0,0,0,0],start=new Date(2026,10,2,8,0).getTime(),H=3600000;
 const crop={name:'Test',plots:1,hours:4,start:0,recipe:v(2),berryYield:4,extract:1,seedYield:v(2),berryPrice:100,care:{water:'',initial:true,maxGap:12,wilt:4}};
 const base={stock:v(2),prices:v(10),horizonHours:24,tool:5,fee:0,plotCapacity:2,crops:[crop],availability:{week:Array(7).fill('08:00-14:00'),startAt:start,duration:10,buffer:0}};
 let r=A.simulate(base,S);eq(r.completed,1);eq(r.stockEnd[0],2);eq(r.cash,295);eq(r.schedule.visits.map(x=>x.kind),['Plant','Harvest']);eq(r.schedule.visits[0].at,start);eq(r.schedule.visits[1].at,start+4*H);eq(r.schedule.overlap,0);
 let no=A.simulate({...base,availability:{...base.availability,week:Array(7).fill('')}},S);eq(no.completed,0);eq(no.schedule.unplanned.length,1);eq(no.cash,0);
 r=A.simulate({...base,crops:[crop,{...crop,name:'Other'}],stock:v(4)},S);eq(r.completed,2);eq(r.schedule.overlap,2);
 bad(()=>A.simulate({...base,plotCapacity:1,crops:[crop,crop]},S));
 bad(()=>A.simulate({...base,crops:[{...crop,care:undefined}]},S));
 bad(()=>A.simulate({...base,availability:{...base.availability,startAt:NaN}},S));
 r=A.simulate({...base,horizonHours:48},S);eq(r.completed,2);eq(r.schedule.visits[2].at,new Date(2026,10,3,8,0).getTime());
}
test('availability-adjusted rotations and independent visit conflicts',()=>availabilityTests(api,require('../v5-berry-schedule.js')));

function conflictTests(A,S){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const ok=x=>{if(!x)throw Error('Expected true')};
 const v=(n=0)=>[n,0,0,0,0,0,0,0,0,0],start=new Date(2026,10,2,8).getTime(),M=60000;
 const crop={name:'A',plots:1,hours:4,start:0,recipe:v(2),berryYield:4,extract:1,seedYield:v(2),berryPrice:100,care:{water:'1-2',initial:true,maxGap:12,wilt:4}};
 const base={stock:v(4),prices:v(10),horizonHours:24,tool:5,fee:0,plotCapacity:2,crops:[crop,{...crop,name:'B'}],availability:{week:Array(7).fill('08:00-14:00'),startAt:start,duration:10,buffer:0,resolveConflicts:true}};
 let r=A.simulate(base,S);eq(r.completed,2);eq(r.schedule.overlap,0);eq(r.schedule.exclusive,true);eq(r.cash,590);eq(r.stockEnd[0],4);
 for(let i=1;i<r.schedule.visits.length;i++)ok(r.schedule.visits[i].at-r.schedule.visits[i-1].at>=10*M);
 let solo=A.simulate({...base,crops:[crop]},S);
 eq(r.schedule.visits.filter(x=>x.crop==='A').map(x=>x.at),solo.schedule.visits.map(x=>x.at));
 let tight={...base,availability:{...base.availability,week:Array(7).fill('08:00-08:10,09:00-09:10,12:00-12:10')}};
 let limited=A.simulate(tight,S);eq(limited.completed,1);eq(limited.schedule.overlap,0);eq(limited.rows.map(x=>x.cycles),[1,0]);ok(limited.schedule.unplanned.some(x=>x.crop==='B'));
 let reverse=A.simulate({...tight,crops:[base.crops[1],base.crops[0]]},S);eq(reverse.rows.map(x=>x.cycles),[1,0]);eq(reverse.rows[0].name,'B');
 let independent=A.simulate({...base,availability:{...base.availability,resolveConflicts:false}},S);eq(independent.schedule.overlap,3);
}
test('exclusive farm visits and crop priority',()=>conflictTests(api,require('../v5-berry-schedule.js')));

function allocationTests(A,S){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const ok=x=>{if(!x)throw Error('Expected true')};
 const v=(a=0,b=0)=>[a,b,0,0,0,0,0,0,0,0],c={name:'Cash',plots:2,hours:10,start:0,recipe:v(2),berryYield:4,extract:0,seedYield:v(0),berryPrice:100},seed={...c,name:'Seed',recipe:v(0,2),extract:4,seedYield:v(2),berryPrice:0};
 const base={crops:[c,seed],stock:v(0,4),prices:v(100,0),horizonHours:20,plotCapacity:4,fee:0,tool:0};
 let r=A.compareAllocations(base);ok(r.generated>=7);ok(r.rows[0].cash>=0);ok(r.rows.every(x=>x.peak<=4));ok(r.rows.some(x=>x.crops.length===2));eq(base.crops[0].plots,2);
 let none=A.compareAllocations({...base,crops:[{...c,berryPrice:0}],stock:v(),prices:v(100)});eq(none.rows[0].crops.length,0);
 let restricted=A.compareAllocations(base,null,{avoidPurchases:true});ok(restricted.rows.every(x=>x.purchases===0));
 let scaled=r.rows.find(x=>x.crops.length===1&&x.crops[0].name==='Seed'&&x.crops[0].plots===4);if(scaled)eq(scaled.crops[0].extract,8);
 let start=new Date(2026,10,2,8).getTime(),care={water:'',initial:true,maxGap:12,wilt:4};
 let timed=A.compareAllocations({...base,crops:[{...c,hours:4,care},{...seed,hours:4,care}],horizonHours:24,availability:{week:Array(7).fill('08:00-14:00'),startAt:start,duration:10,buffer:0,resolveConflicts:true}},S);
 ok(timed.availability);ok(timed.rows.every(x=>x.overlap===0));ok(timed.rows.some(x=>x.completed>0));
}
test('bounded plot allocation comparisons and availability shortlist',()=>allocationTests(api,require('../v5-berry-schedule.js')));

test('cash flows reconcile with chronological rotation totals',()=>{const S=require('../v5-berry-schedule.js'),start=new Date(2026,10,2,8).getTime(),v=(n=0)=>[n,0,0,0,0,0,0,0,0,0],r=api.simulate({crops:[{name:'A',plots:1,hours:4,recipe:v(2),berryYield:4,extract:1,seedYield:v(2),berryPrice:100,care:{water:'',initial:true,maxGap:12,wilt:4}}],stock:v(),prices:v(10),horizonHours:24,tool:5,fee:0,plotCapacity:1,availability:{week:Array(7).fill('08:00-14:00'),startAt:start,duration:10,buffer:0}},S);if(r.cashFlows.length!==2||r.cashFlows[0].at!==start||r.cashFlows[1].at!==start+250*60000||r.cashFlows.reduce((a,x)=>a+x.sales-x.seedCost-x.extractionCost,0)!==r.cash||r.cash!==275)throw Error('Cash reconciliation failed')});

test('rotation uses action-specific durations for cash completion and exclusive reservations',()=>{const S=require('../v5-berry-schedule.js'),M=60000,start=new Date(2026,10,2,8).getTime(),v=(n=0)=>[n,0,0,0,0,0,0,0,0,0],crop={name:'A',plots:1,hours:4,recipe:v(2),berryYield:4,extract:1,seedYield:v(2),berryPrice:100,care:{water:'1-2',initial:true,maxGap:12,wilt:1}},r=api.simulate({crops:[crop],stock:v(2),prices:v(10),horizonHours:24,plotCapacity:1,availability:{week:Array(7).fill('08:00-08:30,09:00-09:05,12:00-12:20'),startAt:start,duration:30,durations:{plant:30,water:5,harvest:20},buffer:0,resolveConflicts:true}},S);if(r.completed!==1||r.schedule.activeMinutes!==55||r.schedule.visits.map(x=>x.minutes).join(',')!=='30,5,20'||r.cashFlows[1].at!==start+260*M||r.schedule.overlap!==0)throw Error('Variable duration rotation failed')});

test('farm efficiency distinguishes cash, seed value, elapsed time and actual planned work',()=>{const result={cash:10000,netSeedValue:-2000,completed:2,schedule:{activeMinutes:40,overlap:0}};let e=api.efficiency(result,24,20,1000);if(e.cash!==9000||e.net!==7000||e.activeMinutes!==60||e.cashPerActiveHour!==9000||e.netPerActiveHour!==7000||e.netPerElapsedHour!==7000/24)throw Error('Efficiency mismatch');if(api.efficiency({...result,schedule:{activeMinutes:40,overlap:1}},24).netPerActiveHour!==null||api.efficiency({...result,schedule:null},24).cashPerActiveHour!==null||api.efficiency({...result,completed:0},24).netPerActiveHour!==null)throw Error('Invalid rate accepted')});

test('full rotation external seed requirements include chronological recycling and exclude stock twice',()=>{const v=(a=0,b=0)=>[a,b,0,0,0,0,0,0,0,0],c={name:'A',plots:1,hours:10,recipe:v(2),berryYield:4,extract:1,seedYield:v(1),berryPrice:100,start:0},base={crops:[c],stock:v(2),prices:v(10),horizonHours:30,plotCapacity:2};const x=api.simulate(base),z=api.simulate({...base,stock:v()});if(x.externalRequired[0]!==4||x.purchased[0]!==2||z.purchased[0]!==4||z.externalRequired[0]!==4)throw Error('External requirement incorrect');const y=api.simulate({...base,crops:[{...c,seedYield:v(0,2)},{...c,name:'B',recipe:v(0,2),seedYield:v(),start:10}],horizonHours:20});if(y.externalRequired[1]!==0||y.externalRequired[0]!==4)throw Error('Chronological recycled seeds incorrect');});

test('existing calendar reservations apply to all forecast crops regardless of exclusive mode',()=>{
 const S=require('../v5-berry-schedule.js'),assert=require('node:assert/strict'),M=60000,start=new Date(2026,10,2,8).getTime(),v=(n=0)=>[n,0,0,0,0,0,0,0,0,0],crop={name:'A',plots:1,hours:4,start:0,recipe:v(2),berryYield:4,extract:1,seedYield:v(2),berryPrice:100,care:{water:'1-2',initial:true,maxGap:12,wilt:4}},base={crops:[crop],stock:v(2),prices:v(10),horizonHours:24,plotCapacity:2,startAt:new Date(start).toISOString()},saved={week:Array(7).fill('08:00-14:00'),duration:10,buffer:0},events=[{cat:'Tasks',at:start,minutes:30},{cat:'Watering',at:start+60*M},{cat:'Battles',at:start+30*M,minutes:120},{cat:'Tasks',at:start-60*M,minutes:30}];
 const a=api.calendarAvailability(base,saved,events,S);
 assert.deepEqual(a.blocked,[[start,start+30*M],[start+60*M,start+75*M]]);
 for(const resolveConflicts of [true,false]){
 const r=api.simulate({...base,availability:{...a,resolveConflicts}},S);
 assert.equal(r.completed,1);assert.equal(r.schedule.calendarReservations,2);
 assert.equal(r.schedule.visits[0].at,start+30*M);
 assert.ok(r.schedule.visits.every(v=>a.blocked.every(([lo,hi])=>v.at>=hi||v.at+v.minutes*M<=lo)));
 }
 const restricted=api.simulate({...base,availability:{...a,week:Array(7).fill('08:00-08:30,09:00-09:10,12:00-12:10')}},S);
 assert.equal(restricted.completed,0);assert.equal(restricted.cash,0);
 assert.throws(()=>api.simulate({...base,availability:{...a,blocked:[[start,start]]}},S),/calendar reservations/);
 const ranked=api.compareAllocations({...base,availability:a},S);assert.ok(ranked.rows.some(x=>x.completed>0));
});

test('allocation scores match detailed ledgers without changing long-run cash history',()=>{
 const a=require('node:assert/strict'),v=(n=0)=>[n,0,0,0,0,0,0,0,0,0];
 const crop={name:'Fast crop',plots:2,hours:1,recipe:v(2),berryYield:4,extract:1,seedYield:v(2),berryPrice:100};
 const input={crops:[crop,{...crop,name:'Slow crop',hours:4,berryPrice:220}],stock:v(6),prices:v(25),horizonHours:70,plotCapacity:4,fee:5,tool:18};
 for(const {crops,cash,netSeedValue,score,completed,purchases,peak} of api.compareAllocations(input,null,{objective:'stock'}).rows){
  if(!crops.length)continue;
  const detail=api.simulate({...input,crops});
  a.deepEqual({cash,netSeedValue,score,completed,purchases,peak},{cash:detail.cash,netSeedValue:detail.netSeedValue,score:detail.cash+detail.netSeedValue,completed:detail.completed,purchases:detail.purchased.reduce((x,y)=>x+y,0),peak:detail.peak});
 }
 const detail=api.simulate({...input,crops:[crop]});
 a.equal(detail.history.length,100);a.equal(detail.historyTruncated,true);a.equal(detail.cashFlows.length,140);
 a.equal(detail.cashFlows.reduce((sum,row)=>sum+row.sales-row.seedCost-row.extractionCost,0),detail.cash);
});
