'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{openSync}=require('../sync-sqlite.cjs');
function fixture(fn){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-feed-batch-'));let now=Date.now(),s;try{s=openSync(path.join(dir,'db.sqlite'),{clock:()=>now});fn(s,()=>now,n=>{now+=n})}finally{s?.close();fs.rmSync(dir,{recursive:true,force:true})}}
function report(t,i=0){return {format:'pokemmo-callout-v1',kind:'Alpha',region:'Unova',area:'Synthetic area',label:'Synthetic species '+i,channel:1,observedAt:t-i-1000,spawnAt:t-i-2000,durationMinutes:60,expiresAt:t-i-2000+3600000}}
test('batched feed preserves account-specific ownership, flags, moderation, and expiry disagreement',()=>fixture((s,clock,advance)=>{
 const a=s.provision('A'),b=s.provision('B'),c=s.provision('C'),d=s.provision('D'),now=clock(),r=report(now);
 const first=s.publishCallout(a.token,r,true),second=s.publishCallout(b.token,{...r,durationMinutes:40,expiresAt:r.spawnAt+2400000},true);
 const id=s.communityFeed(c.token)[0].eventId;
 s.flagCallout(a.token,id,'Incorrect location',true);
 s.flagCallout(c.token,id,'Incorrect location',true);
 s.flagCallout(d.token,id,'No longer present',true);
 let rows=s.communityFeed(a.token);
 assert.equal(rows[0].ownReportId,first.id);assert.equal(rows[0].reportCount,2);assert.equal(rows[0].expiryDisagreement,true);assert.equal(rows[0].expiresAt,null);
 assert.deepEqual(rows[0].flags,[{reason:'Incorrect location',count:2},{reason:'No longer present',count:1}]);
 assert.equal(s.communityFeed(b.token)[0].ownReportId,second.id);assert.equal(s.communityFeed(c.token)[0].ownReportId,null);
 assert.ok(!JSON.stringify(s.communityFeed(c.token)).includes(a.accountId));assert.ok(!JSON.stringify(s.communityFeed(c.token)).includes(first.id));
 s.moderate({action:'suspend',target:a.accountId,reason:'Synthetic review',minutes:5,confirmed:true});
 rows=s.communityFeed(a.token);assert.equal(rows[0].ownReportId,null);assert.equal(rows[0].reportCount,1);assert.equal(rows[0].expiryDisagreement,false);
 assert.deepEqual(rows[0].flags,[{reason:'Incorrect location',count:1},{reason:'No longer present',count:1}]);
 s.moderate({action:'hide',target:id,reason:'Synthetic review',minutes:2,confirmed:true});
 assert.deepEqual(s.communityFeed(c.token),[]);
 advance(120001);assert.equal(s.communityFeed(c.token).length,1);
 advance(180000);assert.equal(s.communityFeed(c.token)[0].reportCount,2);
 advance(31*60000);assert.deepEqual(s.communityFeed(c.token),[]);
}));
test('batched feed returns newest 200 unique events with correctly scoped flags',()=>fixture((s,clock)=>{
 const viewer=s.provision('Viewer'),now=clock(),owners=Array.from({length:5},(_,i)=>s.provision('Synthetic '+i));
 for(let i=0;i<250;i++)s.publishCallout(owners[Math.floor(i/50)].token,report(now,i),true);
 const rows=s.communityFeed(viewer.token);
 assert.equal(rows.length,200);assert.equal(rows[0].label,'Synthetic species 0');assert.equal(rows[199].label,'Synthetic species 199');
 assert.ok(rows.every(r=>r.ownReportId===null&&r.flags.length===0&&r.reportCount===1));
 s.flagCallout(viewer.token,rows[0].eventId,'Incorrect identity',true);
 s.flagCallout(viewer.token,rows[199].eventId,'Other inaccuracy',true);
 const updated=s.communityFeed(viewer.token);
 assert.deepEqual(updated[0].flags,[{reason:'Incorrect identity',count:1}]);
 assert.deepEqual(updated[199].flags,[{reason:'Other inaccuracy',count:1}]);
 assert.deepEqual(updated[1].flags,[]);
 assert.equal(s.communityFeed(owners[0].token).filter(r=>r.ownReportId!==null).length,50);
}));
