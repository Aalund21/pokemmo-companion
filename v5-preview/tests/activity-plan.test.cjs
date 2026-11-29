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
