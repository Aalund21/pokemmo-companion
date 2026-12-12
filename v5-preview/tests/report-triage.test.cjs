const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-report-triage.js');
const now=Date.UTC(2026,11,3,12),H=3600000,alice={subject:'a',authenticated:true,botVerified:true},bob={...alice,subject:'b'},reviewer={authenticated:true,reviewer:true};
const base={id:'r1',build:'0.316',at:now,target:{module:'Adventure',page:'Playthrough',kind:'timer',path:[1,2]},component:'Playthrough timer',category:'Timer or progression',description:'Timer continues after logout'};
const envelope=(patch={})=>({format:'pokemmo-v5-context-feedback-v1',report:{...base,...patch}});
test('matching reports group and one account cannot inflate the distinct reporter count',()=>{
 const a=T.submit(T.blank(),envelope(),alice,now),b=T.submit(a.state,envelope({id:'r2',description:' TIMER continues   after logout '}),bob,now+1);
 assert.equal(a.groupId,b.groupId);assert.equal(b.status,'grouped');assert.equal(b.state.groups.length,1);assert.equal(b.state.groups[0].reporters.length,2);
 const c=T.submit(b.state,envelope({id:'r3'}),alice,now+2);assert.equal(c.status,'already-counted');assert.equal(c.state.groups[0].reports.length,2);
 assert.equal(T.submit(c.state,envelope({id:'r3'}),alice,now+3).status,'replayed');
 assert.throws(()=>T.submit(c.state,envelope({id:'r3',description:'Different'}),alice,now+3),/Conflicting/);
 assert.equal(a.state.groups[0].reporters.length,1);
});
test('different symptoms, paths and builds remain separate until reviewed',()=>{
 const a=T.submit(T.blank(),envelope(),alice,now),b=T.submit(a.state,envelope({id:'r2',description:'Timer stops while online'}),bob,now+1),c=T.submit(b.state,envelope({id:'r3',build:'0.317'}),alice,now+2);
 assert.equal(c.state.groups.length,3);assert.equal(T.similar(c.state,a.groupId).length,2);
 assert.throws(()=>T.merge(c.state,a.groupId,c.groupId,alice),/Developer/);
 const merged=T.merge(c.state,a.groupId,c.groupId,reviewer);
 assert.equal(merged.groups[0].reporters.length,1);assert.equal(merged.groups[0].builds.length,2);
 assert.equal(merged.groups[2].status,'merged');
 assert.equal(T.submit(merged,envelope({id:'r3',build:'0.317'}),alice,now+3).groupId,a.groupId);
});
test('unverified accounts and automated submissions cannot enter the queue',()=>{
 for(const actor of [null,{...alice,authenticated:false},{...alice,botVerified:false},{...alice,subject:'bad name'}])assert.throws(()=>T.submit(T.blank(),envelope(),actor,now),/Verified/);
 let s=T.blank();for(let i=0;i<5;i++)s=T.submit(s,envelope({id:'r'+i}),alice,now+i).state;
 assert.throws(()=>T.submit(s,envelope({id:'r6'}),alice,now+6),/rate limit/);
 assert.equal(T.submit(s,envelope({id:'r6'}),bob,now+6).status,'grouped');
 assert.equal(T.submit(s,envelope({id:'r6'}),alice,now+H+6).status,'already-counted');
});
test('reviewed GitHub draft excludes raw reports, reporter identifiers and private metadata',()=>{
 const a=T.submit(T.blank(),envelope({description:'private chat text',account:'private account'}),alice,now);
 const input={title:'Timer continues after logout',summary:'Reproduce with a reviewed synthetic session.',approved:true};
 assert.throws(()=>T.issueDraft(a.state,a.groupId,input,alice),/Developer/);
 assert.throws(()=>T.issueDraft(a.state,a.groupId,{...input,approved:false},reviewer),/Approve/);
 const draft=T.issueDraft(a.state,a.groupId,input,reviewer);
 assert.equal(draft.title,'[Bug] Timer continues after logout');assert.match(draft.body,/Distinct verified submitters: 1/);assert.doesNotMatch(JSON.stringify(draft),/private|subject|reporters/);
 const linked=T.linkIssue(a.state,a.groupId,42,reviewer);
 assert.deepEqual(T.issueDraft(linked,a.groupId,input,reviewer),{existingIssue:42});
 assert.throws(()=>T.linkIssue(linked,a.groupId,43,reviewer),/conflict/);
});

test('the shared timer groups the same symptom across screens without combining different symptoms',()=>{
 const a=T.submit(T.blank(),envelope(),alice,now),target={module:'Dashboard',page:'Overview',kind:'timer',path:[2]};
 const b=T.submit(a.state,envelope({id:'r2',target,component:'Clock'}),bob,now+1);
 assert.equal(b.groupId,a.groupId);assert.equal(b.state.groups[0].reporters.length,2);
 const c=T.submit(b.state,envelope({id:'r3',target,description:'Timer starts late'}),bob,now+2);
 assert.notEqual(c.groupId,a.groupId);assert.equal(T.similar(c.state,a.groupId)[0].id,c.groupId);
});

test('known features group across layout changes and suggest cross-build matches without collapsing distinct symptoms',()=>{
 const target={module:'Workshop',page:'Farming',kind:'control',path:[1,2],feature:'berry-schedule'};
 const a=T.submit(T.blank(),envelope({target,component:'Berry schedule',description:'Wrong watering time'}),alice,now);
 const b=T.submit(a.state,envelope({id:'r2',target:{...target,path:[4,9]},component:'Schedule',description:'Wrong watering time'}),bob,now+1);
 assert.equal(a.groupId,b.groupId);
 const c=T.submit(b.state,envelope({id:'r3',target,build:'0.317',description:'Wrong watering time'}),bob,now+2);
 assert.notEqual(c.groupId,a.groupId);assert.equal(T.similar(c.state,a.groupId)[0].id,c.groupId);
 const d=T.submit(c.state,envelope({id:'r4',target:{...target,feature:'berry-comparison'},description:'Wrong watering time'}),alice,now+3);
 assert.notEqual(d.groupId,a.groupId);
});
