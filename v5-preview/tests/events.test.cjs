const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-events.js');const now=Date.parse('2026-11-29T22:00:00Z');
test('confirmed individual victory never overwrites a newer timer',()=>{const a=[{id:'npc:test',eligible:true}],input={id:'npc:test',at:now-1000,confirmed:true},r=A.victory({},a,[],input,now);assert.equal(r.records['npc:test'].last,now-1000);assert.equal(A.victory(r.records,a,r.events,input,now).applied,false);assert.throws(()=>A.victory({},a,[],{...input,confirmed:false},now));assert.throws(()=>A.victory({},a,[],{...input,id:'gym:Unova:0'},now));assert.equal(r.events.length,1)});
test('event reports never assume spawn time, channel or duration',()=>{const f={kind:'Alpha',region:'Unova',area:'Route X',label:'Synthetic',observedAt:now-1000,confirmed:true},r=A.report(f,now);assert.equal(r.expiresAt,null);assert.equal(r.channel,null);assert.equal(A.status(r,now),'Expiry unknown');assert.throws(()=>A.report({...f,durationMinutes:75},now));const s=A.addReport([],{...f,spawnAt:now-60000,durationMinutes:75},now);assert.equal(s[0].expiresAt,now+74*60000);assert.equal(A.addReport(s,{...f,spawnAt:now-60000,durationMinutes:75},now).length,1);assert.equal(A.status(A.endReport(s,s[0].id,now)[0],now),'Reported ended')});
test('raid reward and recapture dates are independent and optional',()=>{const f={boss:'Synthetic',area:'Den',region:'Sinnoh',at:now-1000,confirmed:true,rewardHours:168,captureHours:''},r=A.addRaid([],f,now);assert.equal(r[0].captureAt,null);assert.equal(A.raidReminders(r).length,1);assert.throws(()=>A.addRaid(r,f,now));const r2=A.addRaid(r,{...f,at:now,rewardHours:'',captureHours:720},now);assert.equal(A.raidReminders(r2).length,1);assert.equal(A.raidReminders(r2)[0].at,now+720*3600000)});

test('local completion is exact, reversible and independent of event ending',()=>{
 const f={kind:'Swarm',region:'Unova',area:'Route 6',label:'Synthetic',observedAt:now-1000,confirmed:true,spawnAt:now-60000,durationMinutes:10};
 const rows=A.addReport(A.addReport([],f,now),{...f,observedAt:now-2000},now);
 const done=A.completeReport(rows,rows[0].id,now);
 assert.equal(done[0].completedAt,now);assert.equal(done[0].endedAt,null);assert.equal(done[1].completedAt,undefined);
 assert.deepEqual(A.localReportState(done[0],now),{timing:'window',completed:true,history:true});
 assert.equal(A.status(done[0],now),'Within estimated window');
 assert.equal(A.completeReport(done,done[0].id,now)[0].completedAt,null);
 assert.throws(()=>A.completeReport(rows,'unknown',now));
});
