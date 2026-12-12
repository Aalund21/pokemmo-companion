const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-playthrough-timing.js');
const now=Date.UTC(2026,11,3,12),start=now-6*3600000;
const run={id:'run-1',name:'Example run',startedAt:start,rules:{mode:'story',trainers:'required',items:'required',catchMode:'off',shinyMode:'off',progression:'strict',avoid:true}};
const input={region:'Kanto',goal:'regional-story',startedAt:start+3600000,finishedAt:now-3600000,evidence:'Confirmed actual regional milestone',confirmed:true};
const sessions=[{loginAt:start,logoutAt:start+2*3600000},{loginAt:start+4*3600000,logoutAt:now}];
test('completion records derive online time excluding offline gaps and preserve run rules',()=>{
 const rows=T.record([],run,input,now,sessions),r=rows[0];
 assert.equal(r.elapsedMs,2*3600000);assert.equal(r.sessionCount,2);assert.equal(r.clock,'login-sessions-v1');assert.equal(r.runStarted,start);assert.equal(r.region,'Kanto');assert.equal(r.status,'self-reported');assert.equal(r.ranked,false);
 assert.equal(r.rules.progression,'strict');assert.equal(T.elapsed(r.elapsedMs),'2h 00m 00s');
 assert.equal(T.elapsed(-1),'Unknown');assert.equal(T.elapsed(90061000),'25h 01m 01s');
 const changed={...run,rules:{...run.rules,mode:'collector',items:'all'}};
 assert.equal(rows[0].rules.mode,'story');
 assert.throws(()=>T.record(rows,changed,input,now,sessions),/already exists/);
});
test('duplicate submission is idempotent and conflicting completion is rejected',()=>{
 const rows=T.record([],run,input,now,sessions);
 assert.equal(T.record(rows,run,input,now,sessions),rows);
 assert.throws(()=>T.record(rows,run,{...input,finishedAt:now},now,sessions),/already exists/);
 assert.equal(T.record(rows,run,{...input,region:'Johto'},now,sessions).length,2);
 assert.equal(T.record(rows,run,{...input,goal:'custom-challenge'},now,sessions).length,2);
 assert.equal(T.record(rows,{...run,id:'run-2'},input,now,sessions).length,2);
 assert.equal(rows.length,1);
});
test('unconfirmed, invalid and out-of-run milestones never create a completion',()=>{
 for(const bad of [{confirmed:false},{region:'Unknown'},{goal:'ranked'},{startedAt:start-1},{finishedAt:start},{finishedAt:now+1},{evidence:''},{startedAt:null}])assert.throws(()=>T.record([],run,{...input,...bad},now,sessions));
 assert.throws(()=>T.record([],null,input,now,sessions));
 assert.throws(()=>T.record(Array(500).fill({key:'other'}),run,input,now,sessions),/limit/);
});

test('confirmed character sessions survive multiple logins without counting gaps',()=>{
 const h=3600000;
 let log=T.login([],{at:start,confirmed:true},now);
 assert.throws(()=>T.login(log,{at:start+h,confirmed:true},now),/existing/);
 assert.throws(()=>T.logout(log,{at:start,confirmed:true},now),/after/);
 log=T.logout(log,{at:start+2*h,confirmed:true},now);
 assert.throws(()=>T.login(log,{at:start+h,confirmed:true},now),/overlaps/);
 log=T.login(log,{at:start+4*h,confirmed:true},now);
 assert.equal(T.sessionTime(log,start,now,now).elapsedMs,2*h);
 assert.equal(T.sessionTime(log,start,now,now).openPending,true);
 assert.throws(()=>T.record([],run,input,now,log),/continuous login/);
 assert.equal(T.record([],run,{...input,confirmOpen:true},now,log)[0].elapsedMs,2*h);
 log=T.logout(log,{at:now,confirmed:true},now);
 assert.equal(T.sessionTime(log,start,now,now).elapsedMs,4*h);
 assert.equal(T.sessionTime([],start,now,now).elapsedMs,0);
 assert.throws(()=>T.record([],run,input,now,[]),/login sessions/);
 assert.throws(()=>T.record([],run,{...input,finishedAt:start+3*h},now,log),/login sessions/);
 assert.throws(()=>T.sessionTime([{loginAt:start,logoutAt:start+2*h},{loginAt:start+h,logoutAt:now}],start,now,now),/overlap/);
});

test('reviewed chat activity never invents session boundaries',()=>{
 const input={at:start,confirmed:true,evidence:'Synthetic reviewed observation'};
 const activity=T.reviewLogObservation([],{...input,kind:'activity'},now);
 assert.equal(activity.status,'activity-only');assert.equal(activity.sessions.length,0);
 assert.throws(()=>T.reviewLogObservation([],{...input,kind:'login'},now),/explicit/);
 const login=T.reviewLogObservation([],{...input,kind:'login',explicitBoundary:true},now);
 assert.equal(login.sessions[0].loginAt,start);
 const chat=T.reviewLogObservation(login.sessions,{...input,kind:'activity',at:start+3600000},now);
 assert.equal(chat.sessions,login.sessions);assert.equal(chat.sessions[0].logoutAt,null);
 const logout=T.reviewLogObservation(chat.sessions,{...input,kind:'logout',explicitBoundary:true,at:start+2*3600000},now);
 assert.equal(logout.sessions[0].logoutAt,start+2*3600000);
 assert.equal(T.sessionTime(logout.sessions,start,now,now).elapsedMs,2*3600000);
});

test('live clock counts only recorded login windows, freezes on logout and resumes without offline time',()=>{
 const h=3600000,first=[{loginAt:start,logoutAt:start+h}],from=start+60000;
 const paused=T.clock(first,from,start+3*h);
 assert.deepEqual(paused,{confirmedMs:h-60000,openAt:null,estimatedMs:h-60000,status:'paused'});
 assert.equal(T.clockValue(paused,now),h-60000);
 const open=T.login(first,{at:start+4*h,confirmed:true},now);
 const snap=T.clock(open,from,start+5*h);
 assert.equal(snap.confirmedMs,h-60000);assert.equal(snap.estimatedMs,2*h-60000);assert.equal(snap.status,'provisional');
 assert.equal(T.clockValue(snap,start+5*h+1000),2*h-59000);
 assert.equal(T.clockValue(snap,start+3*h),h-60000);
 const stopped=T.logout(open,{at:start+5*h,confirmed:true},now);
 assert.equal(T.clockValue(T.clock(stopped,from,now),now+10*h),2*h-60000);
 assert.equal(T.clock([],from,now).estimatedMs,0);
 assert.throws(()=>T.clockValue({confirmedMs:-1,openAt:null},now));
});
test('clock clips a session already open at run start and keeps independent character histories',()=>{
 const h=3600000,open=[{loginAt:start,logoutAt:null}],from=start+2*h;
 const snap=T.clock(open,from,start+3*h);
 assert.equal(snap.openAt,from);assert.equal(snap.confirmedMs,0);assert.equal(snap.estimatedMs,h);
 const other=T.clock([],from,start+3*h);
 assert.equal(other.status,'paused');assert.equal(T.clockValue(other,now),0);
 assert.equal(T.clockValue(snap,start+4*h),2*h);
 assert.equal(open[0].logoutAt,null);
});

test('area and regional splits accumulate only online time and retain exact milestone identity',()=>{
 const h=3600000,routes=[{id:'kanto:route-1',name:'Route 1',region:'Kanto'},{id:'unova:route-1',name:'Route 1',region:'Unova'}];
 const a={kind:'area',targetId:routes[0].id,at:start+h,confirmed:true,evidence:'Actual completed objectives'};
 let rows=T.recordSplit([],run,routes,a,now,sessions);
 assert.equal(rows[0].elapsedMs,h);assert.equal(rows[0].segmentMs,h);
 assert.equal(T.recordSplit(rows,run,routes,a,now,sessions),rows);
 const b={...a,targetId:routes[1].id,at:start+5*h};
 rows=T.recordSplit(rows,run,routes,b,now,sessions);
 assert.equal(rows[1].elapsedMs,3*h);assert.equal(rows[1].segmentMs,2*h);assert.equal(rows[1].region,'Unova');
 rows=T.recordSplit(rows,run,routes,{...b,kind:'region',targetId:'Unova',at:now},now,sessions);
 assert.equal(rows[2].elapsedMs,4*h);assert.equal(rows[2].segmentMs,h);assert.equal(rows[2].ranked,false);
 assert.equal(T.runSplits(rows,{...run,id:'other'}).length,0);
 assert.throws(()=>T.recordSplit(rows,run,routes,{...a,at:start+2*h},now,sessions),/already recorded/);
 assert.throws(()=>T.recordSplit(rows,run,routes,{...a,kind:'region',targetId:'Kanto',at:start+3*h},now,sessions),/previous/);
});
test('split validation rejects offline milestones, unreviewed targets and changed session history',()=>{
 const h=3600000,routes=[{id:'kanto:route-1',region:'Kanto',name:'Route 1'}],a={kind:'area',targetId:routes[0].id,at:start+h,confirmed:true,evidence:'Reviewed'};
 assert.throws(()=>T.recordSplit([],run,routes,{...a,at:start+3*h},now,sessions),/logged-in/);
 assert.throws(()=>T.recordSplit([],run,routes,{...a,targetId:'unknown'},now,sessions),/reviewed area/);
 assert.throws(()=>T.recordSplit([],run,routes,{...a,confirmed:false},now,sessions),/Confirm/);
 const rows=T.recordSplit([],run,routes,a,now,sessions);
 const changed=[{loginAt:start+60000,logoutAt:start+2*h},sessions[1]];
 assert.throws(()=>T.recordSplit(rows,run,routes,{...a,kind:'region',targetId:'Kanto',at:now},now,changed),/Earlier session/);
 const open=[{loginAt:start,logoutAt:null}];
 assert.throws(()=>T.recordSplit([],run,routes,a,now,open),/continuous login/);
 assert.equal(T.recordSplit([],run,routes,{...a,confirmOpen:true},now,open)[0].elapsedMs,h);
});
