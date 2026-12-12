'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{openSync}=require('../sync-sqlite.cjs');
test('existing local database gains account rate and receipt expiry indexes on reopen',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-index-')),file=path.join(dir,'db.sqlite');let s,db;
 try{
  s=openSync(file);s.close();s=null;
  db=new DatabaseSync(file);db.exec('DROP INDEX community_actions_account_time; DROP INDEX reminder_receipts_expiry;');db.close();db=null;
  s=openSync(file);s.close();s=null;
  db=new DatabaseSync(file);
  const names=db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(r=>r.name);
  assert.ok(names.includes('community_actions_account_time'));assert.ok(names.includes('reminder_receipts_expiry'));
  const plan=(sql,...args)=>db.prepare('EXPLAIN QUERY PLAN '+sql).all(...args).map(r=>r.detail).join(' ');
  assert.match(plan('SELECT count(*) AS n FROM community_actions WHERE account_id=?','synthetic'),/community_actions_account_time/);
  assert.match(plan('DELETE FROM reminder_receipts WHERE expires_at<=?',1234),/reminder_receipts_expiry/);
 }finally{db?.close();s?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
test('concern submission excludes suspended reporters, expired events and hidden events',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-flag-filter-'));let s,t=Date.now();
 try{
  s=openSync(path.join(dir,'db.sqlite'),{clock:()=>t});
  const a=s.provision('A'),b=s.provision('B'),c=s.provision('C');
  const r={format:'pokemmo-callout-v1',kind:'Alpha',region:'Unova',area:'Synthetic area',label:'Synthetic species',channel:1,observedAt:t-1000,spawnAt:t-2000,durationMinutes:60,expiresAt:t-2000+3600000};
  s.publishCallout(a.token,r,true);const id=s.communityFeed(c.token)[0].eventId;
  s.moderate({action:'suspend',target:a.accountId,reason:'Synthetic review',minutes:5,confirmed:true});
  assert.throws(()=>s.flagCallout(c.token,id,'Incorrect location',true),{code:'NOT_FOUND'});
  s.publishCallout(b.token,r,true);
  assert.equal(s.flagCallout(c.token,id,'Incorrect location',true).duplicate,false);
  assert.equal(s.flagCallout(c.token,id,'Incorrect location',true).duplicate,true);
  s.moderate({action:'hide',target:id,reason:'Synthetic review',minutes:2,confirmed:true});
  assert.throws(()=>s.flagCallout(c.token,id,'Incorrect identity',true),{code:'NOT_FOUND'});
  t+=120001;assert.equal(s.flagCallout(c.token,id,'Incorrect identity',true).duplicate,false);
  t+=31*60000;assert.throws(()=>s.flagCallout(c.token,id,'Incorrect location',true),{code:'NOT_FOUND'});
 }finally{s?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
