'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{parse,createReader,config}=require('../beta-discord-feed.cjs');
const now=1800000000000,channel='123456789012345678',webhook='123456789012345679',pair={kind:'swarm',channel,webhook};
const message={channel_id:channel,webhook_id:webhook,id:'123456789012345680',timestamp:new Date(now).toISOString(),embeds:[{title:'Pineco Swarm',description:'**Region:** Johto\n**Location:** Route 36\n**HMs Required:** None required\n**Notes:** Has Double-Edge, Explosion\n**Despawns approximately:** <t:1800001380:R>\n**Shiny Tier:** 2'}]};
test('swarm parser keeps source and absolute expiry, rejects tests and impostors',()=>{
 const r=parse(message,pair,now);a.equal(r.species,'Pineco');a.equal(r.region,'Johto');a.equal(r.area,'Route 36');a.equal(r.expiresAt,now+23*60000);a.equal(r.notes,'Has Double-Edge, Explosion');a.equal(r.hm,'None required');a.equal(r.shinyTier,'2');
 a.equal(parse({...message,webhook_id:'123456789012345681'},pair,now),null);
 a.equal(parse({...message,embeds:[{title:'Alphapedia Test Webhook',description:'Scope: swarm'}]},pair,now),null);
 a.equal(parse({...message,embeds:[{...message.embeds[0],description:message.embeds[0].description.replace('<t:1800001380:R>','in 23 minutes')}]},pair,now).expiresAt,null);
 a.equal(parse(message,{...pair,kind:'pheno'},now),null);
});
test('rotation distinguishes undiscovered fields from known species and does not infer raid rotation',()=>{
 const r=parse({...message,embeds:[{title:'Pokemon Rotations',fields:[{name:'Altering Cave',value:'Gem Type: Ghost'},{name:'Johto Safari',value:'*Undiscovered*'},{name:'Legendary Roamers',value:'Articuno, Raikou'}]}]},{...pair,kind:'rotation'},now);
 a.equal(r.sections.length,3);a.equal(r.sections[1].undiscovered,true);a.equal(r.sections[2].value,'Articuno, Raikou');a.equal(r.expiresAt,null);
});
test('shared cache performs one read, then marks failed refresh stale',async()=>{
 let t=now,calls=0,fail=false;const reader=createReader({token:'synthetic',pairs:[pair]},{now:()=>t,fetcher:async()=>{calls++;return fail?new Response('',{status:429}):new Response(JSON.stringify([message]))}});
 const [x,y]=await Promise.all([reader(),reader()]);a.equal(calls,1);a.equal(x.reports.length,1);a.equal(y.status.swarm.stale,false);t+=120001;fail=true;const z=await reader();a.equal(z.status.swarm.stale,true);a.equal(z.reports.length,1);
});
test('disabled by default and incomplete settings rejected',()=>{a.equal(config({}),null);a.throws(()=>config({BETA_DISCORD_FEED:'1'}))});

test('partial configuration allows a single supported feed and rejects incomplete or duplicate pairs',()=>{
 const base={BETA_DISCORD_FEED:'1',DISCORD_BOT_TOKEN:'synthetic',DISCORD_GUILD_ID:'123456789012345677',DISCORD_SWARM_CHANNEL_ID:channel,DISCORD_SWARM_WEBHOOK_ID:webhook};
 a.deepEqual(config(base).pairs,[pair]);
 a.throws(()=>config({...base,DISCORD_ALPHA_CHANNEL_ID:'123456789012345681'}),/Missing trusted alpha/);
 a.throws(()=>config({...base,DISCORD_ALPHA_CHANNEL_ID:channel,DISCORD_ALPHA_WEBHOOK_ID:'123456789012345681'}),/unique/);
 const pheno={DISCORD_PHENO_CHANNEL_ID:'123456789012345682',DISCORD_PHENO_WEBHOOK_ID:'123456789012345683'};
 a.deepEqual(config({...base,...pheno}).pairs,[pair,{kind:'pheno',channel:pheno.DISCORD_PHENO_CHANNEL_ID,webhook:pheno.DISCORD_PHENO_WEBHOOK_ID}]);
 a.equal(config({...base,...pheno,DISCORD_SWARM_CHANNEL_ID:'',DISCORD_SWARM_WEBHOOK_ID:''}).pairs[0].kind,'pheno');
});
test('reader diagnoses configured phenomena without claiming an active spawn',async()=>{
 let calls=[];
 const reader=createReader({token:'synthetic',pairs:[pair,{kind:'pheno',channel:'123456789012345682',webhook:'123456789012345683'}]},{now:()=>now,fetcher:async url=>{calls.push(url);return new Response(JSON.stringify(url.includes('123456789012345682')?[{...message,channel_id:'123456789012345682',webhook_id:'123456789012345683'}]:[message]))}});
 const r=await reader();
 a.equal(calls.length,2);a.ok(calls[0].includes(channel));
 a.equal(r.reports.length,1);
 a.deepEqual(r.status.swarm,{supported:true,configured:true,last:now,stale:false,code:'reports-received',attemptedAt:now,received:1,accepted:1});
 a.deepEqual(r.status.alpha,{supported:true,configured:false,last:0,stale:true,code:'not-configured',attemptedAt:0,received:null,accepted:null});
 a.deepEqual(r.status.pheno,{supported:false,configured:true,last:now,stale:false,code:'phenomena-format-pending',attemptedAt:now,received:1,accepted:0,trusted:1,embeds:1});
});

test('screenshot-derived Alpha prefix, approach, moves and separate next window',()=>{
 // Synthetic raw embed reconstruction: screenshots establish visible content, not wire format or Unix values.
 const alpha={...pair,kind:'alpha'},description='**Region:** Johto\n**Location:** Ilex Forest (**From Goldenrod**)\n**HMs Required:** None required\n## Information\n**Male Ratio:** 50%\n**Egg Group:** Bug\n**Ability:** Sniper\n**Despawns approximately:** <t:1800002880:R>\n## Moveset\n- Megahorn\n- Cross Poison\n- Sleep Talk\n- Rest - Heals';
 const msg={...message,embeds:[{title:'Alpha Ariados',description,footer:{text:'Shiny Tier: 4 | Next Alpha <t:1800018000:t> - <t:1800035100:t>'}}]};
 const r=parse(msg,alpha,now);
 a.equal(r.species,'Ariados');a.equal(r.area,'Ilex Forest');a.equal(r.approach,'From Goldenrod');a.equal(r.location,'Ilex Forest (From Goldenrod)');
 a.equal(r.maleRatio,50);a.equal(r.eggGroup,'Bug');a.equal(r.ability,'Sniper');a.deepEqual(r.moves,['Megahorn','Cross Poison','Sleep Talk','Rest - Heals']);
 a.equal(r.shinyTier,'4');a.equal(r.expiresAt,now+2880000);a.deepEqual(r.nextAlphaWindow,{from:now+18000000,to:now+35100000});
 a.equal(parse(msg,pair,now),null);
 const rendered={...msg,embeds:[{...msg.embeds[0],description:description.replace('<t:1800002880:R>','in 48 minutes'),footer:{text:'Shiny Tier: 4 | Next Alpha 6:00 AM - 10:45 AM'}}]};
 const unknown=parse(rendered,alpha,now);a.equal(unknown.expiresAt,null);a.equal(unknown.nextAlphaWindow,null);a.equal(unknown.shinyTier,'4');
});
test('Lucario Swarm keeps tier zero, distinguishes an attached illustration from map data',()=>{
 const msg={...message,embeds:[{title:'Lucario Swarm',fields:[{name:'Region',value:'Sinnoh'},{name:'Location',value:'Iron Island'},{name:'HMs Required',value:'None required'},{name:'Information',value:'**Despawns approximately:** <t:1800001080:R>'}],footer:{text:'Shiny Tier: 0'},image:{url:'https://example.invalid/route.png'}}]};
 const r=parse(msg,pair,now);a.equal(r.area,'Iron Island');a.equal(r.shinyTier,'0');a.equal(r.expiresAt,now+1080000);a.equal(r.hasRouteIllustration,true);a.equal(r.image,undefined);a.equal(r.nextAlphaWindow,null);a.deepEqual(r.moves,[]);
 const other=parse({...msg,embeds:[{...msg.embeds[0],fields:msg.embeds[0].fields.map(f=>f.name==='Location'?{...f,value:'Desert Resort (Inner)'}:f)}]},pair,now);a.equal(other.area,'Desert Resort (Inner)');a.equal(other.approach,'');
});
test('malformed embeds are rejected instead of breaking the shared cache',()=>{a.equal(parse({...message,embeds:[null]},pair,now),null)});

test('original Discord message links are opt-in and use only trusted configured IDs',async()=>{
 const guild='123456789012345677',env={BETA_DISCORD_FEED:'1',DISCORD_BOT_TOKEN:'synthetic',DISCORD_GUILD_ID:guild,DISCORD_SWARM_CHANNEL_ID:channel,DISCORD_SWARM_WEBHOOK_ID:webhook};
 const fetcher=async()=>new Response(JSON.stringify([{...message,embeds:[{...message.embeds[0],url:'https://untrusted.invalid/'}]}]));
 const read=async cfg=>createReader(cfg,{now:()=>now,fetcher})();
 a.equal((await read(config(env))).reports[0].messageUrl,undefined);
 a.equal((await read(config({...env,BETA_DISCORD_MESSAGE_LINKS:'1'}))).reports[0].messageUrl,'https://discord.com/channels/'+guild+'/'+channel+'/'+message.id);
});
test('event navigation requires a unique same-region area and source link stays scoped',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),src=fs.readFileSync(path.join(__dirname,'../v5-discord-feed-ui.js'),'utf8');
 const routes=[{id:'johto:ilex-forest',region:'Johto',name:'Ilex Forest'},{id:'sinnoh:iron-island',region:'Sinnoh',name:'Iron Island'}];
 const ctx={areas:()=>routes,L:(url,label)=>({url,label}),V5LatestWorldReports:require('../v5-latest-world-reports.js')};
 const api=vm.runInNewContext(src.slice(src.indexOf('function exactArea('),src.indexOf('function row('))+'\n({exactArea,reportLink})',ctx);
 const report={id:message.id,region:'Johto',area:' ilex   forest ',approach:'From Goldenrod'};
 a.equal(api.exactArea(report).id,'johto:ilex-forest');a.equal(api.exactArea({...report,region:'Sinnoh'}),null);a.equal(api.exactArea({...report,area:'Ilex Forest east'}),null);
 routes.push({...routes[0],id:'duplicate'});a.equal(api.exactArea(report),null);
 a.equal(api.reportLink({...report,messageUrl:'https://evil.invalid/'+message.id}),'');
 a.equal(api.reportLink({...report,messageUrl:'https://discord.com/channels/123456789012345677/'+channel+'/123456789012345681'}),'');
 const url='https://discord.com/channels/123456789012345677/'+channel+'/'+message.id;a.equal(api.reportLink({...report,messageUrl:url}).url,url);
});

test('completion belongs to exact report identity, not next spawn or changed species/location',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),src=fs.readFileSync(path.join(__dirname,'../v5-discord-feed-ui.js'),'utf8');
 const api=vm.runInNewContext(src.slice(src.indexOf('function eventIdentity('),src.indexOf('function row('))+'\n({eventIdentity,completionState,toggleCompletion,reportState,splitReports})');
 const first={id:'123456789012345680',kind:'alpha',species:'Ariados',region:'Johto',area:'Ilex Forest',observedAt:now-1000,expiresAt:now+1000};
 const next={...first,id:'123456789012345681',observedAt:now};
 const records={};
 a.equal(api.toggleCompletion(records,first,now),true);a.equal(api.completionState(records,first),'done');
 a.equal(api.completionState(records,next),'open');a.equal(api.completionState(records,{...first,area:'Route 34'}),'changed');
 a.equal(api.completionState(records,{...first,expiresAt:now+2000}),'done');
 a.equal(api.toggleCompletion(records,{...first,kind:'rotation'},now),false);
 a.equal(api.toggleCompletion(records,first,now),true);a.equal(api.completionState(records,first),'open');
 records[first.id]=true;a.equal(api.completionState(records,first),'legacy');
 a.equal(api.toggleCompletion(records,first,now),true);a.equal(records[first.id].completedAt,now);
 const otherCharacter={};a.equal(api.completionState(otherCharacter,first),'open');
});
test('fresh unfinished encounters rank above unknown or stale and history cannot crowd out new reports',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),src=fs.readFileSync(path.join(__dirname,'../v5-discord-feed-ui.js'),'utf8');
 const api=vm.runInNewContext(src.slice(src.indexOf('function eventIdentity('),src.indexOf('function row('))+'\n({toggleCompletion,reportState,splitReports})');
 const base={kind:'swarm',species:'Lucario',region:'Sinnoh',area:'Iron Island',observedAt:now-5000,expiresAt:now+1000};
 const active={...base,id:'123456789012345680'},done={...base,id:'123456789012345681',observedAt:now-1000},unknown={...base,id:'123456789012345682',observedAt:now-100,expiresAt:null},expired={...base,id:'123456789012345683',expiresAt:now};
 const records={};api.toggleCompletion(records,done,now);
 const q=api.splitReports([unknown,done,expired,active],'swarm',records,true,now);
 a.equal(q.live.map(x=>x.r.id).join(','),[active.id,unknown.id,done.id].join(','));
 a.equal(q.history.map(x=>x.r.id).join(','),expired.id);
 a.equal(api.reportState(done,records,true,now).completion,'done');
 a.equal(api.reportState(done,records,true,now).history,false);
 a.equal(api.reportState(done,records,false,now).history,true);
 a.equal(api.reportState(done,records,true,now+1000).history,true);
 a.equal(api.splitReports([unknown,done,expired,active],'swarm',records,false,now).history.map(x=>x.r.id).sort().join(','),[done.id,expired.id].sort().join(','));
 a.equal(api.toggleCompletion(records,done,now),true);
 a.equal(api.reportState(done,records,true,now).completion,'open');
 a.equal(api.splitReports([unknown,done,expired,active],'swarm',records,true,now).live.map(x=>x.r.id).join(','),[done.id,active.id,unknown.id].join(','));
 a.equal(api.reportState(active,records,false,now).timing,'stale');a.equal(api.reportState(unknown,records,true,now).timing,'unknown');
 a.equal(api.reportState(active,records,true,now+1000).history,true);
 a.equal(api.splitReports([active],'alpha',records,true,now).live.length,0);
});

test('dashboard entry queues at most one enabled visible refresh and honors the cooldown',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),src=fs.readFileSync(path.join(__dirname,'../v5-discord-feed-ui.js'),'utf8');
 const tasks=[];let calls=0,clock=now;const document={hidden:false};
 const ctx={Date:{now:()=>clock},document,queueMicrotask:fn=>tasks.push(fn),refresh:()=>{calls++}};
 const api=vm.runInNewContext('let refreshQueued=false,busy=false,lastAttempt=0,enabled=true,visible=true,snapshot=null;const opt=()=>enabled,relevant=()=>visible;\n'+src.slice(src.indexOf('function queueRefresh('),src.indexOf('function reportGroup('))+'\n({queueRefresh,set:(x)=>{if(x.enabled!==undefined)enabled=x.enabled;if(x.visible!==undefined)visible=x.visible;if(x.busy!==undefined)busy=x.busy;if(x.lastAttempt!==undefined)lastAttempt=x.lastAttempt}})',ctx);
 api.queueRefresh();api.queueRefresh();a.equal(tasks.length,1);tasks.shift()();a.equal(calls,1);
 api.set({lastAttempt:now});api.queueRefresh();a.equal(tasks.length,0);clock+=120000;
 document.hidden=true;api.queueRefresh();a.equal(tasks.length,0);document.hidden=false;
 api.set({enabled:false});api.queueRefresh();a.equal(tasks.length,0);
 api.set({enabled:true,visible:false});api.queueRefresh();a.equal(tasks.length,0);
 api.set({visible:true,busy:true});api.queueRefresh();a.equal(tasks.length,0);
 api.set({busy:false});api.queueRefresh();a.equal(tasks.length,1);
});

test('diagnostics distinguish accepted messages, mismatched webhook, empty channel and permission errors',async()=>{
 for(const [response,code,count] of [[()=>new Response(JSON.stringify([message])),'reports-received',1],[()=>new Response(JSON.stringify([{...message,webhook_id:'123456789012345681'}])),'no-matching-reports',0],[()=>new Response('[]'),'channel-empty',0],[()=>new Response('',{status:401}),'bot-credential-rejected',null],[()=>new Response('',{status:403}),'channel-permission-denied',null],[()=>new Response('',{status:404}),'channel-not-found',null],[()=>new Response('',{status:429}),'rate-limited',null]]){
 const r=await createReader({token:'secret-test',pairs:[pair]},{now:()=>now,fetcher:async()=>response()})();
 a.equal(r.enabled,true);a.equal(r.status.swarm.code,code);a.equal(r.status.swarm.accepted,count);a.equal(JSON.stringify(r).includes('secret-test'),false);a.equal(JSON.stringify(r).includes(webhook),false);
 }
});

test('configuration names every invalid or duplicated variable without leaking input values',()=>{
 const base={BETA_DISCORD_FEED:'1',DISCORD_BOT_TOKEN:' synthetic-token ',DISCORD_GUILD_ID:' 123456789012345677 ',DISCORD_SWARM_CHANNEL_ID:' '+channel+' ',DISCORD_SWARM_WEBHOOK_ID:' '+webhook+' '};
 a.equal(config(base).token,'synthetic-token');a.deepEqual(config(base).pairs,[pair]);
 const invalid={...base,DISCORD_BOT_TOKEN:'Bot SECRET_DO_NOT_LOG',DISCORD_GUILD_ID:'bad-secret-guild',DISCORD_ALPHA_CHANNEL_ID:'bad-secret-channel',DISCORD_ALPHA_WEBHOOK_ID:'bad-secret-webhook'};
 a.throws(()=>config(invalid),e=>e.code==='DISCORD_CONFIGURATION_INVALID'&&['DISCORD_BOT_TOKEN','DISCORD_GUILD_ID','DISCORD_ALPHA_CHANNEL_ID','DISCORD_ALPHA_WEBHOOK_ID'].every(key=>e.message.includes(key))&&!/SECRET_DO_NOT_LOG|bad-secret/.test(e.message));
 a.throws(()=>config({...base,DISCORD_ALPHA_CHANNEL_ID:channel,DISCORD_ALPHA_WEBHOOK_ID:webhook}),e=>e.message.includes('DISCORD_ALPHA_CHANNEL_ID')&&e.message.includes('DISCORD_SWARM_CHANNEL_ID')&&e.message.includes('DISCORD_ALPHA_WEBHOOK_ID')&&e.message.includes('DISCORD_SWARM_WEBHOOK_ID')&&!e.message.includes(channel)&&!e.message.includes(webhook));
});

test('runtime diagnostics emit only changes in sanitized aggregate counts or status',async()=>{
 let t=now,events=[],response=401;const reader=createReader({token:'secret-test',pairs:[pair]},{now:()=>t,interval:10,onStatus:s=>events.push(s),fetcher:async()=>response===200?new Response(JSON.stringify([message])):new Response('',{status:response})});
 await reader();t+=11;await reader();a.equal(events.length,1);a.equal(events[0].code,'bot-credential-rejected');
 response=200;t+=11;await reader();a.deepEqual({...events[1],rejections:undefined,payloadShape:undefined},{kind:'swarm',code:'reports-received',received:1,accepted:1,trusted:1,rejections:undefined,payloadShape:undefined});a.ok(Object.values(events[1].rejections).every(count=>count===0));
 response=403;t+=11;await reader();a.equal(events[2].code,'channel-permission-denied');a.equal(events[2].received,null);
 a.ok(!JSON.stringify(events).includes('secret-test'));a.ok(!JSON.stringify(events).includes(webhook));a.ok(!JSON.stringify(events).includes(channel));a.ok(!JSON.stringify(events).includes('Pineco'));
});

test('exact webhook URLs recover the numeric identifier and discard secret tokens',()=>{
 const base={BETA_DISCORD_FEED:'1',DISCORD_BOT_TOKEN:'test-token',DISCORD_GUILD_ID:'123456789012345677',DISCORD_SWARM_CHANNEL_ID:channel,DISCORD_SWARM_WEBHOOK_ID:'https://discord.com/api/webhooks/'+webhook+'/EXAMPLE_SECRET_SUFFIX_123'};
 const r=config(base);
 a.deepEqual(r.pairs,[pair]);a.equal(r.warnings.length,1);a.ok(r.warnings[0].includes('DISCORD_SWARM_WEBHOOK_ID'));a.ok(!JSON.stringify(r).includes('EXAMPLE_SECRET_SUFFIX_123'));
 for(const invalid of ['https://evil.example/api/webhooks/'+webhook+'/EXAMPLE_SECRET_SUFFIX_123','https://discord.com.evil.example/api/webhooks/'+webhook+'/EXAMPLE_SECRET_SUFFIX_123','https://discord.com/api/webhooks/'+webhook+'/EXAMPLE_SECRET_SUFFIX_123?x=1','EXAMPLE_SECRET_SUFFIX_123']){
  a.throws(()=>config({...base,DISCORD_SWARM_WEBHOOK_ID:invalid}),e=>e.message.includes('DISCORD_SWARM_WEBHOOK_ID')&&!e.message.includes('EXAMPLE_SECRET_SUFFIX_123'));
 }
});

test('aggregate stages classify each rejected synthetic message once, without exposing provider data',async()=>{
 const secret='SYNTHETIC_DO_NOT_LOG',embed=(title,description)=>({...message,embeds:[{title,description,url:'https://example.invalid/'+secret}]});
 const alpha={...pair,kind:'alpha'};
 const rows=[
  {...message,channel_id:'123456789012345681'}, {...message,webhook_id:'123456789012345682'}, {...message,id:secret},
  {...message,embeds:[]}, {...message,embeds:[{},{}]}, {...message,embeds:[null]},
  embed('⚠️ '+secret,''),embed('Alphapedia Test Webhook',secret),{...message,timestamp:secret},
  message,embed('Alpha '+secret,'Location: Secret Area'),embed('Alpha '+secret,'Region: '+secret+'\nLocation: Secret Area'),
  embed('Alpha '+secret,'Region: Johto'),embed('Alpha Ariados','Region: Johto\nLocation: Ilex Forest')
 ];
 let diagnostic;
 const result=await createReader({token:secret,pairs:[alpha]},{now:()=>now,onStatus:event=>{diagnostic=event},fetcher:async()=>new Response(JSON.stringify(rows))})();
 a.deepEqual({...diagnostic,payloadShape:undefined},{payloadShape:undefined,kind:'alpha',code:'reports-received',received:14,accepted:1,trusted:11,rejections:{
  trust:3,noEmbed:1,multipleEmbeds:1,invalidEmbed:1,invalidTitle:1,testMarker:1,invalidTimestamp:1,kindTitle:1,
  rotationSections:0,unsupportedFormat:0,missingRegion:1,unrecognizedRegion:1,missingLocation:1
 }});
 a.equal(result.reports.length,1);
 a.equal(result.status.alpha.rejections,undefined);
 a.equal(result.status.alpha.trusted,undefined);
 const logged=JSON.stringify(diagnostic);
 for(const value of [secret,channel,webhook,message.id,'Johto','Ilex Forest','Pineco','https://'])a.equal(logged.includes(value),false);
});

test('same result code logs a changed aggregate rejection stage but does not repeat unchanged results',async()=>{
 let t=now,rows=[message],events=[];
 const rotation={...pair,kind:'rotation'};
 const reader=createReader({token:'synthetic',pairs:[rotation]},{now:()=>t,interval:10,onStatus:event=>{events.push(event);throw Error('optional logger outage')},fetcher:async()=>new Response(JSON.stringify(rows))});
 await reader();t+=11;await reader();
 a.equal(events.length,1);a.equal(events[0].rejections.kindTitle,1);
 rows=[{...message,embeds:[{title:'Pokemon Rotations'}]}];t+=11;const result=await reader();
 a.equal(events.length,2);a.equal(events[1].code,'no-matching-reports');a.equal(events[1].rejections.rotationSections,1);
 a.equal(result.status.rotation.code,'no-matching-reports');
 const pheno=await createReader({token:'synthetic',pairs:[{...pair,kind:'pheno'}]},{now:()=>t,onStatus:event=>events.push(event),fetcher:async()=>new Response(JSON.stringify([message]))})();
 a.equal(events[2].rejections.unsupportedFormat,1);
 a.equal(pheno.status.pheno.code,'phenomena-format-pending');a.equal(pheno.status.pheno.trusted,1);
});

test('all trusted messages without embeds have a distinct diagnostic status without accepting content',async()=>{
 const rows=[{...message,embeds:[]},{...message,embeds:undefined}];
 const result=await createReader({token:'synthetic',pairs:[pair]},{now:()=>now,fetcher:async()=>new Response(JSON.stringify(rows))})();
 a.equal(result.reports.length,0);
 a.equal(result.status.swarm.code,'trusted-no-embeds');
 a.equal(result.status.swarm.accepted,0);
 a.equal(result.status.swarm.received,2);
 a.equal(result.status.swarm.trusted,undefined);
});

test('trusted payload shape distinguishes text, attachments, components and empty messages without logging values',async()=>{
 const sensitive='synthetic-private-value';
 const rows=[
  {...message,embeds:[],content:sensitive},
  {...message,embeds:[],attachments:[{url:'https://example.invalid/'+sensitive}]},
  {...message,embeds:[],components:[{type:17,components:[{type:10,content:sensitive}]}],flags:32768},
  {...message,embeds:[]},
  message,
  {...message,webhook_id:'123456789012345699',embeds:[],content:sensitive}
 ];
 let event;const result=await createReader({token:sensitive,pairs:[pair]},{now:()=>now,onStatus:v=>event=v,fetcher:async()=>new Response(JSON.stringify(rows))})();
 a.deepEqual(event.payloadShape,{content:1,embeds:1,attachments:1,components:1,componentsV2:1,empty:1});
 a.equal(event.trusted,5);a.equal(result.reports.length,1);a.equal(result.status.swarm.payloadShape,undefined);
 a.ok(!JSON.stringify(event).includes(sensitive));a.ok(!JSON.stringify(event).includes('https://'));a.ok(!JSON.stringify(event).includes(channel));
});

test('Components V2 text displays reuse screenshot-derived swarm and alpha fields',()=>{
 const v2=(title,description)=>({...message,embeds:[],flags:32768,components:[{type:17,components:[{type:10,content:'# **'+title+'**'},{type:9,components:[{type:10,content:description}],accessory:{type:11,description:'Ignored accessory',media:{url:'https://example.invalid/ignored'}}},{type:14},{type:1,components:[{type:2,label:'Location: Wrong area'}]}]}]});
 const s=v2('Pineco Swarm',message.embeds[0].description);
 a.deepEqual(parse(s,pair,now),parse(message,pair,now));
 const alpha=v2('Alpha Ariados','**Region:** Johto\n**Location:** Ilex Forest (**From Goldenrod**)\n**Shiny Tier:** 4\n**Despawns approximately:** <t:1800002880:R>');
 const r=parse(alpha,{...pair,kind:'alpha'},now);a.equal(r.species,'Ariados');a.equal(r.area,'Ilex Forest');a.equal(r.approach,'From Goldenrod');a.equal(r.shinyTier,'4');a.equal(r.expiresAt,now+2880000);
 a.equal(parse(alpha,pair,now),null);a.equal(parse({...s,webhook_id:'123456789012345681'},pair,now),null);
 a.equal(parse({...s,flags:0},pair,now),null);
 a.equal(parse({...s,embeds:message.embeds},pair,now),null);
 a.equal(parse(v2('Pineco Swarm','Region: Johto\nRegion: Kanto\nLocation: Route 36'),pair,now),null);
 a.equal(parse(v2('Pineco Swarm','Region: Johto\nLocation: Route 36\n# Alpha Ariados'),pair,now),null);
 a.equal(parse(v2('Pineco Swarm','Region: Johto\nLocation: Route 36\nTest'),pair,now),null);
});
test('Components V2 rotation uses only recognized named sections and explicit times',()=>{
 const m={...message,embeds:[],flags:32768,components:[{type:17,components:[{type:10,content:'## Pokémon Rotations'},{type:10,content:'### Altering Cave\nGem Type: Ghost'},{type:14},{type:10,content:'### Johto Safari\n*Undiscovered*'},{type:10,content:'Next rotation: <t:1800001380:R>'}]}]};
 const r=parse(m,{...pair,kind:'rotation'},now);a.equal(r.sections.length,2);a.equal(r.sections[0].value,'Gem Type: Ghost');a.equal(r.sections[1].undiscovered,true);a.equal(r.expiresAt,now+1380000);
});
test('unsupported Components V2 layouts fail closed and expose only a fixed status',async()=>{
 const m={...message,embeds:[],flags:32768,components:[{type:17,components:[{type:10,content:'Unknown private content'}]}]};
 const r=await createReader({token:'synthetic',pairs:[pair]},{now:()=>now,fetcher:async()=>new Response(JSON.stringify([m]))})();
 a.equal(r.reports.length,0);a.equal(r.status.swarm.code,'components-format-unrecognized');a.ok(!JSON.stringify(r).includes('Unknown private content'));
 a.equal(parse({...m,components:[{type:10,content:'# Pineco Swarm\nRegion: Johto\nLocation: Route 36'},{type:17,components:Array.from({length:41},()=>({type:14}))}]},pair,now),null);
});

test('empty location fields cannot consume the following line in embeds or Components V2',()=>{
 for(const description of ['Region: Johto\nLocation:\nNotes: Unknown','Region: Johto\nLocation:   \nAbility: Sturdy']){
  const embed={...message,embeds:[{title:'Pineco Swarm',description}]};
  const v2={...message,embeds:[],flags:32768,components:[{type:17,components:[{type:10,content:'# Pineco Swarm'},{type:10,content:description}]}]};
  a.equal(parse(embed,pair,now),null);a.equal(parse(v2,pair,now),null);
 }
});

test('approved component gallery exposes presence only, never media URLs or exact map coordinates',()=>{
 const m={...message,embeds:[],flags:32768,components:[{type:17,components:[
  {type:10,content:'# Lucario Swarm\nRegion: Sinnoh\nLocation: Iron Island'},
  {type:12,items:[{media:{url:'https://example.invalid/private-illustration.png'},description:'not a report field'}]}
 ]}]};
 const r=parse(m,pair,now);
 a.equal(r?.hasReportMedia,true);
 a.equal(r.hasRouteIllustration,false);
 a.ok(!JSON.stringify(r).includes('private-illustration'));
 a.ok(!JSON.stringify(r).includes('not a report field'));
 a.ok(!Object.hasOwn(r,'tile'));
});

test('public Phenomena accepts only the visible four-type layout and leaves expiry unknown',()=>{
 const {parsePublicPhenomena}=require('../beta-discord-feed.cjs');
 const card=(type,area,species,age='120')=>'<article class="pheno-card card-active-pheno"><p class="swarm-card-region">'+type+' Pheno</p><span data-pokemon="'+species+'"></span><span data-location="'+area+'"></span><p class="swarm-card-age" data-timedelta="'+age+'"></p><a href="/pheno-list?location='+encodeURIComponent(area)+'&amp;type='+type+'&amp;map=not-a-map-to-import">Details</a></article>';
 const page=body=>'<article id="pheno-section"><div class="pheno-grid">'+body+'</div></article>';
 const dust=card('Dust','Wellspring Cave','Example Dust'),water=card('Water','Route 1','Example Water','910');
 const rows=parsePublicPhenomena(page(dust+water),now);
 a.deepEqual(rows.map(x=>[x.phenomenonType,x.species,x.region,x.area,x.observedAt,x.expiresAt,x.publicReport]),[
  ['Dust','Example Dust','Unova','Wellspring Cave',now-120000,null,true],['Water','Example Water','Unova','Route 1',now-910000,null,true]]);
 a.equal(Object.hasOwn(rows[0],'messageUrl'),false);
 a.doesNotMatch(JSON.stringify(rows),/not-a-map-to-import|card-active-pheno/);
 const publicMap=dust.replace('not-a-map-to-import','Wu1Lc1l');
 a.equal(parsePublicPhenomena(page(publicMap),now)[0].phenoMapId,'Wu1Lc1l');
 a.equal(parsePublicPhenomena(page(publicMap.replace('Wu1Lc1l','Wu1Lc1l&amp;map=Zz0Zz0Z')),now)[0].phenoMapId,undefined);
 a.equal(parsePublicPhenomena(page(publicMap.replace('Wu1Lc1l','https%3A%2F%2Fexample.invalid%2Fa.png')),now)[0].phenoMapId,undefined);
 a.equal(parsePublicPhenomena(page(dust+dust),now),null);
 a.equal(parsePublicPhenomena(page(dust.replace('type=Dust','type=Grass')),now),null);
 a.equal(parsePublicPhenomena(page(dust.replace('Wellspring%20Cave','Route%209')),now),null);
 a.equal(parsePublicPhenomena(page(dust.replace('data-timedelta="120"','data-timedelta="Soon"')),now),null);
 a.equal(parsePublicPhenomena(page(dust),now-700000,now),null);
 a.deepEqual(parsePublicPhenomena(page(''),now),[]);
});

test('public Phenomena is checked separately, credential-free, cached and fails stale',async()=>{
 const homepage='https://alpha.pokemmotools.org/',calls=[];let time=now,success=true;
 const card='<article id="pheno-section"><div class="pheno-grid"><article class="pheno-card"><p class="swarm-card-region">Grass Pheno</p><span data-pokemon="Example Species"></span><span data-location="Route 1"></span><p data-timedelta="30"></p><a href="/pheno-list?location=Route+1&amp;type=Grass">Details</a></article></div></article>';
 const reader=createReader({token:'synthetic',pairs:[pair,{...pair,kind:'pheno'}],publicPhenomena:true},{
  now:()=>time,interval:120000,fetcher:async(url,options)=>{
   calls.push(url);
   if(url!==homepage){a.equal(options.headers.Authorization,'Bot synthetic');return new Response('[]')}
   a.equal(Object.keys(options.headers).some(x=>x.toLowerCase()==='authorization'),false);
   a.equal(options.redirect,'error');
   return new Response(success?card:'<html>New format</html>',{headers:{'Content-Type':'text/html','Date':new Date(time).toUTCString()}});
  }});
 const first=await reader();
 a.deepEqual(first.reports.map(x=>x.phenomenonType),['Grass']);
 a.deepEqual(first.reports.map(x=>x.expiresAt),[null]);
 a.equal(first.status.pheno.code,'public-reports-received');
 a.equal(first.status.pheno.supported,true);
 await reader();a.equal(calls.length,2,'one public page plus one configured Discord read for both consumers');
 success=false;time+=121000;
 const stale=await reader();
 a.equal(stale.status.pheno.code,'public-feed-unavailable');
 a.equal(stale.status.pheno.stale,true);
 a.equal(stale.reports[0].id,first.reports[0].id);
});

test('provider Retry-After gates independent refreshes and retains last known reports',async()=>{
 const homepage='https://alpha.pokemmotools.org/',second={kind:'alpha',channel:'123456789012345681',webhook:'123456789012345682'};
 let time=now,discord=0,publicReads=0,mode='ok';
 const html='<article id="pheno-section"><div class="pheno-grid"></div></article>';
 const reader=createReader({token:'synthetic',pairs:[pair,second],publicPhenomena:true},{now:()=>time,fetcher:async url=>{
  if(url===homepage){publicReads++;return mode==='public-limit'?new Response('',{status:503,headers:{'Retry-After':'600'}}):new Response(html,{headers:{'Content-Type':'text/html'}})}
  discord++;return mode==='discord-limit'?new Response('',{status:429,headers:{'Retry-After':'600'}}):new Response(JSON.stringify(url.includes(pair.channel)?[message]:[]));
 }});
 let r=await reader();a.equal(discord,2);a.equal(publicReads,1);a.equal(r.reports.length,1);
 mode='discord-limit';time+=120001;r=await reader();a.equal(discord,3);a.equal(publicReads,2);a.equal(r.status.swarm.stale,true);a.equal(r.reports.length,1);
 mode='ok';for(let i=0;i<4;i++){time+=120001;r=await reader();a.equal(discord,3)}
 a.equal(publicReads,6);time+=120001;r=await reader();a.equal(discord,5);a.equal(publicReads,7);a.equal(r.status.swarm.stale,false);
 mode='public-limit';time+=120001;r=await reader();a.equal(discord,7);a.equal(publicReads,8);a.equal(r.status.pheno.stale,true);
 mode='ok';time+=120001;r=await reader();a.equal(discord,9);a.equal(publicReads,8);
 time+=480001;r=await reader();a.equal(discord,11);a.equal(publicReads,9);a.equal(r.status.pheno.stale,false);
});
test('Retry-After accepts HTTP dates and fractional seconds, defaults to cadence for malformed values',async()=>{
 for(const [header,delay] of [[new Date(now+600000).toUTCString(),600000],['240.5',240500],['invalid',120000],['0',120000],['9999999999999999999999999999',120000]]){
  let time=now,calls=0;const reader=createReader({token:'synthetic',pairs:[pair]},{now:()=>time,fetcher:async()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':header}})}});
  await reader();a.equal(calls,1);time=now+delay-1;await reader();a.equal(calls,1,header);time=now+delay+120000;await reader();a.equal(calls,2,header);
 }
});


test('trusted embed field labels accept optional bold and trailing colon without changing trust or blank-field rules',()=>{
 for(const kind of ['alpha','swarm'])for(const format of ['plain','colon','bold','boldColon']){
  const fmt=x=>({plain:x,colon:x+':',bold:'**'+x+'**',boldColon:'**'+x+':**'})[format];
  const e={title:kind==='alpha'?'Alpha Pineco':'Pineco Swarm',fields:[{name:fmt('Region'),value:'Johto'},{name:fmt('Location'),value:'Route 36'},{name:fmt('Shiny Tier'),value:'2'}]};
  const r=parse({...message,embeds:[e]},{...pair,kind},now);
  a.equal(r?.region,'Johto');a.equal(r?.area,'Route 36');a.equal(r?.shinyTier,'2');
  a.equal(parse({...message,webhook_id:'123456789012345681',embeds:[e]},{...pair,kind},now),null);
  a.equal(parse({...message,embeds:[e,e]},{...pair,kind},now),null);
  for(const index of [0,1]){
   const fields=e.fields.map((f,i)=>i===index?{...f,value:''}:f);
   a.equal(parse({...message,embeds:[{...e,fields}]},{...pair,kind},now),null);
  }
 }
 const rot=parse({...message,embeds:[{title:'Pokemon Rotations',fields:[{name:'**Altering Cave:**',value:'Gem Type: Ghost'},{name:'Johto Safari:',value:'Undiscovered'}]}]},{...pair,kind:'rotation'},now);
 a.equal(rot?.sections.length,2);a.equal(rot?.sections[0].value,'Gem Type: Ghost');a.equal(rot?.sections[1].undiscovered,true);
});

test('encounter approach cards omit contextual-only and source-only landmarks across all five-region records',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),src=fs.readFileSync(path.join(__dirname,'../v5-discord-feed-ui.js'),'utf8');
 const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const R=require('../v5-latest-world-reports.js');
 const api=vm.runInNewContext(src.slice(src.indexOf('function encounterAccess('),src.indexOf('function ageLabel('))+'\n({encounterAccess})',{esc:s=>String(s),L:(_url,label)=>label,V5LatestWorldReports:R,areas:()=>routes});
 const affected=routes.filter(r=>r.connections?.some(c=>c.referenceOnly===true));
 const refs=affected.flatMap(r=>r.connections.filter(c=>c.referenceOnly===true));
 a.equal(refs.length,16);
 for(const area of affected){
  const real=area.connections.filter(c=>c.referenceOnly!==true).slice(0,12);
  const html=api.encounterAccess({hm:'Surf'},area);
  a.match(html,/Reported HMs: Surf/);
  if(!real.length)a.doesNotMatch(html,/Area approaches/);
  else a.match(html,new RegExp('Area approaches \\('+real.length+'\\)'));
  for(const c of area.connections.filter(c=>c.referenceOnly===true))a.ok(!html.includes('<small>'+c.name+(c.direction?' · '+c.direction:'')),area.name+' '+c.name);
  a.equal((html.match(/data-discord-connection-map/g)||[]).length,real.filter(c=>R.connectionMapUrl(area.region,c,routes)).length,'only exact real neighboring areas link');
 }
 const html=api.encounterAccess({hm:'Surf'},{connections:[{name:'Bad reference',referenceOnly:true,requires:['Fake gate']},{name:'Real approach',requires:['Surf']}]});
 a.doesNotMatch(html,/Bad reference|Fake gate/);a.match(html,/Real approach · Surf/);
});
