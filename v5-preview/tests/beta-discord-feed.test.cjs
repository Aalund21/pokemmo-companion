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
 a.deepEqual(config({...base,...pheno}).pairs,[pair]);
 a.throws(()=>config({...base,...pheno,DISCORD_SWARM_CHANNEL_ID:'',DISCORD_SWARM_WEBHOOK_ID:''}),/at least one supported/);
});
test('reader never polls unsupported phenomena and distinguishes absent scopes from failures',async()=>{
 let calls=[];
 const reader=createReader({token:'synthetic',pairs:[pair,{kind:'pheno',channel:'123456789012345682',webhook:'123456789012345683'}]},{now:()=>now,fetcher:async url=>{calls.push(url);return new Response(JSON.stringify([message]))}});
 const r=await reader();
 a.equal(calls.length,1);a.ok(calls[0].includes(channel));
 a.equal(r.reports.length,1);
 a.deepEqual(r.status.swarm,{supported:true,configured:true,last:now,stale:false});
 a.deepEqual(r.status.alpha,{supported:true,configured:false,last:0,stale:true});
 a.deepEqual(r.status.pheno,{supported:false,configured:false,last:0,stale:true});
});
