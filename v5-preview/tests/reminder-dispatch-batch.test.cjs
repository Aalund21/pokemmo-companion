'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{openSync}=require('../sync-sqlite.cjs');
test('batched claim excludes acknowledged reminders only for the correct account and device',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'companion-claim-batch-'));fs.chmodSync(dir,0o700);
 let now=Date.now(),s;
 try{
  s=openSync(path.join(dir,'db.sqlite'),{clock:()=>now});
  const pc=s.provision('PC'),phone=s.addDevice(pc.token,'Phone'),other=s.provision('Other');
  const rows=Array.from({length:200},(_,i)=>({key:i.toString(16).padStart(64,'0'),category:'Watering',dueAt:now,expiresAt:now+7200000}));
  s.replaceReminders(pc.token,0,rows,true);s.replaceReminders(other.token,0,rows,true);
  for(const row of rows.slice(0,100))s.acknowledgeReminder(pc.token,1,row.key,true);
  s.setReminderDispatch(pc.token,true,true);
  const jobs=s.claimReminderDispatch(100);
  assert.deepEqual(jobs.map(x=>x.key),rows.slice(100).map(x=>x.key));
  assert.ok(jobs.every(x=>x.deviceId===pc.deviceId&&x.attempt===1&&s.recheckReminderDispatch(x)));
  assert.deepEqual(s.claimReminderDispatch(100),[]);
  s.finishReminderDispatch(jobs[0],'transient');
  now+=60000;
  const retried=s.claimReminderDispatch(100);
  // Other leases also expire at this instant; retry is still scoped to the PC.
  assert.ok(retried.some(x=>x.key===jobs[0].key&&x.attempt===2));
  s.setReminderDispatch(pc.token,false,true);
  s.setReminderDispatch(phone.token,true,true);
  const phoneJobs=s.claimReminderDispatch(100);
  assert.deepEqual(phoneJobs.map(x=>x.key),rows.slice(0,100).map(x=>x.key));
  assert.ok(phoneJobs.every(x=>x.deviceId===phone.deviceId));
  s.acknowledgeReminder(phone.token,1,phoneJobs[0].key,true);
  assert.equal(s.recheckReminderDispatch(phoneJobs[0]),false);
  s.replaceReminders(pc.token,1,[],true);
  assert.equal(s.recheckReminderDispatch(phoneJobs[1]),false);
  s.setReminderDispatch(other.token,true,true);
  const otherJobs=s.claimReminderDispatch(100);
  assert.deepEqual(otherJobs.map(x=>x.key),rows.slice(0,100).map(x=>x.key));
  assert.ok(otherJobs.every(x=>x.deviceId===other.deviceId&&x.attempt===1));
 }finally{s?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
