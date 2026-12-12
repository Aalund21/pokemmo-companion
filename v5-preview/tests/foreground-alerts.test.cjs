'use strict';
const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-foreground-alerts.js');
const now=100000000,report={id:'123456789012345678',kind:'alpha',title:'Alpha',species:'Synthetic',region:'Unova',area:'Route 1',observedAt:now-1,expiresAt:now+600000};
test('only current known community windows, never completed or stale reports, become alert inputs',()=>{
 const rows=[report,{...report,id:'stale',kind:'swarm'},{...report,id:'done'},{...report,id:'future',observedAt:now+1},{...report,id:'expired',expiresAt:now},{...report,id:'unknown',expiresAt:null},{...report,id:'rotation',kind:'rotation'}];
 const opts={now,enabled:true,fresh:k=>k!=='swarm',completion:r=>r.id==='done'?'done':'open'};
 a.deepEqual(A.eligibleReports(rows,opts),[report]);a.deepEqual(A.eligibleReports(rows,{...opts,enabled:false}),[]);
 a.equal(A.eligibleReports([report],{...opts,completion:()=> 'changed'}).length,1);
 a.equal(A.eligibleReports([report],{...opts,now:report.expiresAt}).length,0);
});
test('actual schedule shape, category and lead filters, known report expiry, corrected identity and personal dismissal',()=>{
 const rows=[{id:'s',name:'Farm',cat:'Watering',at:now+60000},{id:'later',name:'Later',cat:'Watering',at:now+3600000},{id:'other',name:'Other',cat:'Tasks',at:now},{id:'dup',name:'World',cat:'World reports',at:now}];
 const opts={now,categories:['Watering','World reports'],lead:10};
 const out=A.candidates(rows,[report,report],opts);
 a.deepEqual(out.map(x=>x.title),['Alpha','Farm']);
 a.equal(A.candidates(rows,[report],{...opts,world:false}).length,1);
 a.equal(A.candidates(rows,[],{...opts,lead:0}).length,0);
 const d=A.dismiss({},out[0],now);
 a.deepEqual(A.active(out,d,now).map(x=>x.title),['Farm']);
 a.equal(A.active(out,{},now).length,2);
 a.equal(A.active(out,d,report.expiresAt).length,1);
 a.equal(A.active(out,{[out[0].key]:now},now).length,2);
 const changed=A.candidates([], [{...report,area:'Route 2'}],opts);
 a.notEqual(changed[0].key,out[0].key);a.equal(A.active(changed,d,now).length,1);
 a.equal(Object.keys(A.dismiss(Object.fromEntries(Array.from({length:510},(_,i)=>['old'+i,now+1000])),out[0],now)).length,500);
});
test('loader and current source adapters are read-only and use the shared foreground ticker',()=>{
 const fs=require('node:fs'),p=require('node:path'),read=f=>fs.readFileSync(p.join(__dirname,'..',f),'utf8');
 const index=read('index.html'),feed=read('v5-discord-feed-ui.js'),ui=read('v5-foreground-alerts.js');
 a.ok(index.indexOf('src="v5-discord-feed-ui.js"')<index.indexOf('src="v5-foreground-alerts.js"'));
 const adapter=feed.slice(feed.indexOf('window.v5ForegroundWorldReports='),feed.indexOf('window.v5CalendarCommunityReportLink='));
 a.match(adapter,/snapshot\?\.reports/);a.match(adapter,/enabled:opt\(\),fresh,completion/);a.doesNotMatch(adapter,/queueRefresh\(|fetch\(/);
 a.match(ui,/V5VisibleTicker\.add\(15000,refresh\)/);a.doesNotMatch(ui,/setInterval\(|fetch\(|Notification\.requestPermission/);
 a.match(ui,/owner!==V\(\)/);a.match(ui,/rows\(now\)\.find/);
});
