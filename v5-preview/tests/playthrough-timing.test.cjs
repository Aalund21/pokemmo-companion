const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-playthrough-timing.js');
const now=Date.UTC(2026,11,3,12),start=now-6*3600000;
const run={id:'run-1',name:'Example run',startedAt:start,rules:{mode:'story',trainers:'required',items:'required',catchMode:'off',shinyMode:'off',progression:'strict',avoid:true}};
const input={region:'Kanto',goal:'regional-story',startedAt:start+3600000,finishedAt:now-3600000,evidence:'Confirmed actual regional milestone',confirmed:true};
test('completion records derive regional elapsed wall time and preserve run rules',()=>{
 const rows=T.record([],run,input,now),r=rows[0];
 assert.equal(r.elapsedMs,4*3600000);assert.equal(r.runStarted,start);assert.equal(r.region,'Kanto');assert.equal(r.status,'self-reported');assert.equal(r.ranked,false);
 assert.equal(r.rules.progression,'strict');assert.equal(T.elapsed(r.elapsedMs),'4h 00m 00s');
 assert.equal(T.elapsed(-1),'Unknown');assert.equal(T.elapsed(90061000),'25h 01m 01s');
 const changed={...run,rules:{...run.rules,mode:'collector',items:'all'}};
 assert.equal(rows[0].rules.mode,'story');
 assert.throws(()=>T.record(rows,changed,input,now),/already exists/);
});
test('duplicate submission is idempotent and conflicting completion is rejected',()=>{
 const rows=T.record([],run,input,now);
 assert.equal(T.record(rows,run,input,now),rows);
 assert.throws(()=>T.record(rows,run,{...input,finishedAt:now},now),/already exists/);
 assert.equal(T.record(rows,run,{...input,region:'Johto'},now).length,2);
 assert.equal(T.record(rows,run,{...input,goal:'custom-challenge'},now).length,2);
 assert.equal(T.record(rows,{...run,id:'run-2'},input,now).length,2);
 assert.equal(rows.length,1);
});
test('unconfirmed, invalid and out-of-run milestones never create a completion',()=>{
 for(const bad of [{confirmed:false},{region:'Unknown'},{goal:'ranked'},{startedAt:start-1},{finishedAt:start},{finishedAt:now+1},{evidence:''},{startedAt:null}])assert.throws(()=>T.record([],run,{...input,...bad},now));
 assert.throws(()=>T.record([],null,input,now));
 assert.throws(()=>T.record(Array(500).fill({key:'other'}),run,input,now),/limit/);
});
