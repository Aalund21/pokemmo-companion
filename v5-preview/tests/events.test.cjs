const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-events.js');const now=Date.parse('2026-11-29T22:00:00Z');
test('confirmed individual victory never overwrites a newer timer',()=>{const a=[{id:'npc:test',eligible:true}],input={id:'npc:test',at:now-1000,confirmed:true},r=A.victory({},a,[],input,now);assert.equal(r.records['npc:test'].last,now-1000);assert.equal(A.victory(r.records,a,r.events,input,now).applied,false);assert.throws(()=>A.victory({},a,[],{...input,confirmed:false},now));assert.throws(()=>A.victory({},a,[],{...input,id:'gym:Unova:0'},now));assert.equal(r.events.length,1)});
test('event reports never assume spawn time, channel or duration',()=>{const f={kind:'Alpha',region:'Unova',area:'Route X',label:'Synthetic',observedAt:now-1000,confirmed:true},r=A.report(f,now);assert.equal(r.expiresAt,null);assert.equal(r.channel,null);assert.equal(A.status(r,now),'Expiry unknown');assert.throws(()=>A.report({...f,durationMinutes:75},now));const s=A.addReport([],{...f,spawnAt:now-60000,durationMinutes:75},now);assert.equal(s[0].expiresAt,now+74*60000);assert.equal(A.addReport(s,{...f,spawnAt:now-60000,durationMinutes:75},now).length,1);assert.equal(A.status(A.endReport(s,s[0].id,now)[0],now),'Reported ended')});
test('raid reward and recapture dates are independent and optional',()=>{const f={boss:'Synthetic',area:'Den',region:'Sinnoh',at:now-1000,confirmed:true,rewardHours:168,captureHours:''},r=A.addRaid([],f,now);assert.equal(r[0].captureAt,null);assert.equal(A.raidReminders(r).length,1);assert.throws(()=>A.addRaid(r,f,now));const r2=A.addRaid(r,{...f,at:now,rewardHours:'',captureHours:720},now);assert.equal(A.raidReminders(r2).length,1);assert.equal(A.raidReminders(r2)[0].at,now+720*3600000)});

test('local sighting completion is reversible and does not change event timing or other reports',()=>{
 const f={kind:'Alpha',region:'Unova',area:'Route X',label:'Synthetic',observedAt:now-1000,confirmed:true};
 const rows=A.addReport(A.addReport([],f,now),{...f,label:'Other'},now);
 const id=rows[0].id,done=A.completeReport(rows,id,now);
 assert.equal(done[0].completedAt,now);assert.equal(done[0].endedAt,null);assert.equal(done[0].expiresAt,null);assert.equal(A.status(done[0],now),'Expiry unknown');assert.equal(done[1],rows[1]);assert.equal(rows[0].completedAt,undefined);
 assert.equal(A.completeReport(done,id,now)[0].completedAt,null);assert.throws(()=>A.completeReport(rows,'missing',now));assert.throws(()=>A.completeReport(rows,id,now-2000));assert.throws(()=>A.completeReport(A.addReport([],{...f,kind:'Safari'},now),JSON.stringify(['Safari',f.region,f.area,f.label,null,f.observedAt]),now));
 const ended=A.endReport(done,id,now);assert.equal(ended[0].completedAt,now);assert.equal(A.status(ended[0],now),'Reported ended');
});

test('explicit same spawn and known channel refresh existing ID and preserve personal completion',()=>{
 const f={kind:'Alpha',region:'Unova',area:'Route X',label:'Synthetic',observedAt:now-60000,spawnAt:now-120000,channel:2,durationMinutes:75,confirmed:true};
 const initial=A.addReport([],f,now),id=initial[0].id,done=A.completeReport(initial,id,now-30000),snapshot=JSON.stringify(done);
 const refreshed=A.addReport(done,{...f,observedAt:now},now);
 assert.equal(refreshed.length,1);assert.equal(refreshed[0].id,id);assert.equal(refreshed[0].firstObservedAt,f.observedAt);assert.equal(refreshed[0].observedAt,now);assert.equal(refreshed[0].completedAt,now-30000);assert.equal(refreshed[0].expiresAt,done[0].expiresAt);assert.equal(JSON.stringify(done),snapshot);
 assert.equal(A.addReport(refreshed,f,now),refreshed);
 assert.throws(()=>A.addReport(done,{...f,observedAt:now,durationMinutes:76},now),/Conflicting timing/);
 assert.throws(()=>A.addReport(A.endReport(done,id,now-1000),{...f,observedAt:now},now),/already ended/);
 assert.throws(()=>A.addReport([...done,{...done[0],id:'duplicate'}],{...f,observedAt:now},now),/Multiple matching/);
});
test('unknown spawn or channel, different channel or distinct spawn never silently merge',()=>{
 const f={kind:'Swarm',region:'Unova',area:'Route X',label:'Synthetic',observedAt:now-60000,spawnAt:now-120000,channel:2,durationMinutes:75,confirmed:true};
 for(const patch of [{channel:null},{spawnAt:null,durationMinutes:null}]){
  const input={...f,...patch},rows=A.addReport([],input,now);assert.equal(A.addReport(rows,{...input,observedAt:now},now).length,2);
 }
 const rows=A.addReport([],f,now);
 assert.equal(A.addReport(rows,{...f,channel:3,observedAt:now},now).length,2);
 assert.equal(A.addReport(rows,{...f,spawnAt:now-30000,observedAt:now},now).length,2);
});

test('atlas report keeps direct expiry distinct from spawn and duration',()=>{const f={kind:'Alpha',region:'Unova',area:'Route X',label:'Synthetic',observedAt:now-1000,explicitExpiryAt:now+60000,confirmed:true},q=A.addAtlasReport([],f,'fixture',now);assert.equal(q.rows[0].id,q.id);assert.equal(q.rows[0].expiresAt,now+60000);assert.equal(q.rows[0].spawnAt,null);assert.equal(q.rows[0].durationMinutes,null);assert.equal(q.rows[0].expirySource,'directly-entered');assert.throws(()=>A.addAtlasReport(q.rows,f,'fixture',now));assert.throws(()=>A.addAtlasReport([],{...f,explicitExpiryAt:now-2000},'bad',now));assert.throws(()=>A.addAtlasReport([],{...f,spawnAt:now-2000},'bad',now));});

test('directly entered expiry is labelled reported, not estimated',()=>{const f={kind:'Alpha',region:'Unova',area:'Route X',label:'Synthetic',observedAt:now-1000,explicitExpiryAt:now+1000,confirmed:true},r=A.addAtlasReport([],f,'status-fixture',now).rows[0];assert.equal(A.status(r,now),'Within reported window');assert.equal(A.status(r,now+1000),'Past reported expiry');});
