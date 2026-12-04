const test=require('node:test'),assert=require('node:assert/strict'),R=require('../v5-report-review.js');
const dev={authenticated:true,reviewer:true},alice={authenticated:true,subject:'a'},bob={authenticated:true,subject:'b'};
const state={groups:[{id:'report-1',status:'pending-review',githubIssue:null,reporters:['a'],builds:['0.316']},{id:'report-2',status:'pending-review',githubIssue:null,reporters:['b'],builds:['0.316']}]};
const step=(book,status,extra={})=>R.review(state,book,'report-1',{status,note:'Reviewed evidence',...extra},dev,100);
test('review transitions require a corrective PR, test result and release build',()=>{
 let b=R.init();assert.throws(()=>step(b,'released'));
 b=step(b,'investigating');b=step(b,'confirmed');assert.throws(()=>step(b,'fix-proposed'));
 b=step(b,'fix-proposed',{pr:42});assert.throws(()=>step(b,'verified'));
 b=step(b,'verified',{testsPassed:true});assert.throws(()=>step(b,'released',{build:'latest'}));
 b=step(b,'released',{build:'0.317'});assert.equal(R.playerStatus(state,b,'report-1',alice).build,'0.317');
 assert.equal(b.reviews['report-1'].history.length,5);
});
test('queue is reviewer-only and player status cannot leak other accounts or review notes',()=>{
 let b=step(step(R.init(),'investigating'),'confirmed');
 assert.throws(()=>R.queue(state,b,alice));assert.throws(()=>R.playerStatus(state,b,'report-1',bob));
 assert.deepEqual(R.playerStatus(state,b,'report-1',alice),{groupId:'report-1',status:'confirmed',issue:null});
 assert.equal(R.queue(state,b,dev)[0].id,'report-1');
});
test('publication reserves one marker; ambiguous requests cannot be retried blindly',()=>{
 const input={approved:true,title:'Timer issue',summary:'Reviewed reproduction'};
 assert.throws(()=>R.reserve(state,R.init(),'report-1',input,dev));
 let b=step(step(R.init(),'investigating'),'confirmed');
 b=R.reserve(state,b,'report-1',input,dev);assert.throws(()=>R.reserve(state,b,'report-1',input,dev));
 const marker=b.outbox['report-1'].marker;
 assert.match(b.outbox['report-1'].body,/v5-report-group:report-1/);
 b=R.begin(b,'report-1',dev);assert.throws(()=>R.begin(b,'report-1',dev));
 b=R.uncertain(b,'report-1',dev);assert.throws(()=>R.begin(b,'report-1',dev));
 assert.throws(()=>R.reconcile(state,b,'report-1',{issue:9,marker:'wrong',verified:true},dev));
 const next=R.reconcile(state,b,'report-1',{issue:9,marker,verified:true},dev);
 assert.equal(next.state.groups[0].githubIssue,9);assert.equal(next.book.outbox['report-1'].phase,'linked');
 assert.throws(()=>R.reconcile(next.state,next.book,'report-1',{issue:10,marker,verified:true},dev));
});
test('merged report status follows canonical group without exposing another group',()=>{
 const merged={groups:[{id:'report-1',status:'merged',mergedInto:'report-2',reporters:[]},{id:'report-2',status:'linked',githubIssue:12,reporters:['a','b'],builds:['0.316']}]};
 assert.deepEqual(R.playerStatus(merged,R.init(),'report-1',alice),{groupId:'report-2',status:'received',issue:12});
 assert.throws(()=>R.playerStatus(merged,R.init(),'report-1',{authenticated:true,subject:'c'}));
});

test('duplicate merges cannot discard an active review or outstanding publication',()=>{
 const s={...state,receipts:[],groups:state.groups.map(g=>({...g,scope:'same',fingerprints:[],reports:[]}))};
 let b=R.review(s,R.init(),'report-2',{status:'investigating',note:'Review'},dev,100);
 assert.throws(()=>R.mergeGroups(s,b,'report-1','report-2',dev),/review history/);
 b=step(step(R.init(),'investigating'),'confirmed');
 b=R.reserve(s,b,'report-1',{approved:true,title:'Timer',summary:'Review'},dev);
 assert.throws(()=>R.mergeGroups(s,b,'report-1','report-2',dev),/publication/);
 assert.throws(()=>R.mergeGroups(s,b,'report-2','report-1',dev),/publication/);
 const merged=R.mergeGroups(s,R.init(),'report-1','report-2',dev);
 assert.equal(merged.state.groups[1].status,'merged');
 assert.deepEqual(merged.state.groups[0].reporters,['a','b']);
});

test('post-release reports are flagged without treating old builds as regressions',()=>{
 const T=require('../v5-report-triage.js'),at=Date.UTC(2026,11,3,12),actor={...alice,botVerified:true};
 const report={id:'r1',at,build:'0.316',target:{module:'Adventure',page:'Playthrough',kind:'timer',path:[1]},component:'Clock',category:'Timer or progression',description:'Timer continues after logout'};
 const submit=(s,patch,when)=>T.submit(s,{format:'pokemmo-v5-context-feedback-v1',report:{...report,...patch}},actor,when).state;
 let s=submit(T.blank(),{},at),b=R.init();
 for(const [status,extra] of [['investigating',{}],['confirmed',{}],['fix-proposed',{pr:42}],['verified',{testsPassed:true}],['released',{build:'0.317'}]])b=R.review(s,b,'report-1',{status,note:'Reviewed',...extra},dev,at+10);
 s=submit(s,{id:'r2'},at+20);
 assert.equal(R.queue(s,b,dev)[0].status,'released');
 s=submit(s,{id:'r3',build:'0.317'},at+30);
 const q=R.queue(s,b,dev);
 assert.equal(q[0].status,'recurrence-review');assert.deepEqual(q[0].possibleRecurrenceOf,['report-1']);
 assert.equal(s.groups.length,2);
 const merged=R.mergeGroups(s,b,'report-1','report-2',dev);
 assert.equal(merged.state.groups[0].reporters.length,1);
 assert.equal(merged.state.groups[0].reports.length,2);
 assert.equal(R.playerStatus(merged.state,b,'report-1',alice).status,'recurrence-review');
 b=R.review(merged.state,b,'report-1',{status:'investigating',note:'Reopened after release'},dev,at+40);
 assert.equal(b.reviews['report-1'].history.find(x=>x.status==='released').pr,42);
 assert.equal(b.reviews['report-1'].history.find(x=>x.status==='released').build,'0.317');
 assert.equal(R.queue(merged.state,b,dev)[0].status,'investigating');
});
test('same-build recurrence is detected on a new report from a previously counted player',()=>{
 const T=require('../v5-report-triage.js'),at=Date.UTC(2026,11,3,12),actor={...alice,botVerified:true};
 const report={id:'r1',at,build:'0.317',target:{module:'Adventure',page:'Playthrough',kind:'timer',path:[1]},component:'Clock',category:'Timer or progression',description:'Wrong time'};
 const envelope={format:'pokemmo-v5-context-feedback-v1',report};
 let s=T.submit(T.blank(),envelope,actor,at).state,b=R.init();
 for(const [status,extra] of [['investigating',{}],['confirmed',{}],['fix-proposed',{pr:42}],['verified',{testsPassed:true}],['released',{build:'0.317'}]])b=R.review(s,b,'report-1',{status,note:'Reviewed',...extra},dev,at+10);
 assert.equal(R.queue(s,b,dev)[0].status,'released');
 const replay=T.submit(s,envelope,actor,at+20);assert.equal(replay.status,'replayed');assert.equal(R.queue(replay.state,b,dev)[0].status,'released');
 s=T.submit(s,{...envelope,report:{...report,id:'r2'}},actor,at+30).state;
 assert.equal(s.groups[0].reporters.length,1);assert.equal(s.groups[0].reports.length,1);
 assert.equal(R.playerStatus(s,b,'report-1',alice).status,'recurrence-review');
});
