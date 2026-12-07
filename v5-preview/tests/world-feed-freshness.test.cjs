const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../v5-discord-feed-ui.js'),'utf8');
const start=source.indexOf('const diagnosticLabels='),end=source.indexOf('function fresh(kind)',start);
const label=new Function('timeText',source.slice(start,end)+';return statusLabel;')(()=> 'example time');
test('cached feed status expires even if no reports were accepted',()=>{
 const now=1000000,s={code:'no-matching-reports',last:now-240000,received:11,accepted:0,configured:true};
 assert.match(label(s,'alpha',{now}),/^Messages received/);
 assert.match(label(s,'alpha',{now:now+1}),/^Stale · check source · Last result:/);
 assert.match(label({...s,stale:true},'alpha',{now}),/^Stale/);
 assert.match(label(s,'alpha',{now,error:'network error'}),/^Stale/);
 assert.match(label({...s,code:'reports-received'},'alpha',{now:now+1}),/^Stale/);
});
test('preserve meaningful provider errors and distinguish trusted but unsupported phenomena',()=>{
 assert.match(label({code:'channel-permission-denied',stale:true},'alpha'),/^Bot cannot read channel/);
 assert.equal(label({code:'not-configured',stale:true},'alpha'),'Channel/webhook pair not configured');
 const p={code:'phenomena-format-pending',configured:true,trusted:20,last:1000};
 assert.match(label(p,'pheno',{now:1001}),/20 matching webhook messages/);
 assert.match(label(p,'pheno',{now:241001}),/^Stale.*20 matching webhook messages/);
 assert.equal(label(undefined,'alpha',{enabled:false}),'Automatic refresh paused');
});

test('missing embed status gives actionable advice and expires normally',()=>{
 const s={code:'trusted-no-embeds',last:1000,received:11,accepted:0,configured:true};
 assert.match(label(s,'alpha',{now:1001}),/Message Content Intent/);
 assert.match(label(s,'alpha',{now:241001}),/^Stale.*Message Content Intent/);
});
