/* Synthetic timer data only; Wiki layout, no game or Internet access. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),engine=process.env.V5_RAID_WIKI_ENGINE==='webkit'?webkit:chromium,now=Date.parse('2026-12-08T17:00:00Z');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await engine.launch();
 try{for(const width of [320,390,1280]){
  const p=await b.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
  const errors=[];p.on('pageerror',x=>errors.push(x.message));p.setDefaultTimeout(8000);
  await p.clock.setFixedTime(new Date(now));await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());await p.goto(origin);
  await p.waitForFunction(()=>v5ReadState.status==='ready');
  await p.evaluate(()=>{
   V().activity['raid41:Cresselia']={last:Date.now()-2000};
   V().drafts.eventHubV5={reports:[],victories:[],raids:[]};
   for(const boss of ['Heatran','Synthetic raid'])V().drafts.eventHubV5.raids=V5Events.addRaid(V().drafts.eventHubV5.raids,{boss,region:'Sinnoh',area:'Synthetic den',at:Date.now()-60000,rewardHours:24,captureHours:48,confirmed:true},Date.now());
   go('Dashboard','Raids');
  });
  const go=(m,s)=>p.evaluate(([m,s])=>window.go(m,s),[m,s]),ctx=p.locator('#content'),nav=p.locator('#vsub'),raid=ctx.locator('[data-activity-group="raids"]'),dialog=p.locator('#overview-timer-popup');
  a.equal(await p.evaluate(()=>currentModule+'|'+sub),'Dashboard|Overview');
  a.equal(await nav.locator('[data-vsub-search]').count(),0);
  a.equal(await nav.locator('[data-value="Dashboard|Raids"]').count(),0);
  a.equal(await nav.locator('[data-value="Dashboard|Activity plan"]').count(),1);
  a.equal(await ctx.getByText('Raid operations',{exact:true}).count(),0);
  a.equal(await raid.getByRole('button',{name:'Raid guide in Wiki',exact:true}).count(),1);
  a.equal(await raid.locator('[data-timer-open]').count(),5);
  const snapshot=await p.evaluate(()=>JSON.stringify([V().activity,V().drafts.eventHubV5]));
  await raid.getByRole('button',{name:/Heatran · Reward/}).click();
  await dialog.getByRole('button',{name:'Raid guide in Wiki'}).click();
  a.equal(await p.evaluate(()=>currentModule+'|'+sub),'Adventure|Raid reference');
  a.equal(await ctx.locator('[data-raid-guide="heatran"]').evaluate(x=>x.open),true);
  a.match(await ctx.locator('[data-raid-guide="heatran"]').innerText(),/Stark Mountain/);
  a.equal(await ctx.locator('[data-vact="done"]').count(),0);
  a.equal(await ctx.locator('[data-raid-guide="heatran"] [data-vact="raidTask41"]').count(),1);
  a.equal(await nav.locator('[data-value="Adventure|Raid reference"]').getAttribute('aria-current'),'page');
  await ctx.getByRole('button',{name:'Raid timers',exact:true}).click();
  a.equal(await raid.evaluate(x=>x.open),true);
  await raid.getByRole('button',{name:/Cresselia raid/}).click();
  await dialog.getByRole('button',{name:'Raid guide in Wiki'}).click();
  a.match(await ctx.locator('[data-raid-guide="cresselia"]').innerText(),/Fullmoon Island/);
  a.doesNotMatch(await ctx.locator('[data-raid-guide="cresselia"]').innerText(),/Anville Town/);
  await go('Dashboard','Raids');
  await raid.getByRole('button',{name:/Synthetic raid · Reward/}).click();
  a.equal(await dialog.locator('[data-raid-wiki]').count(),0);
  await dialog.getByRole('button',{name:'Raid guide in Wiki'}).click();
  a.equal(await p.evaluate(()=>currentModule+'|'+sub),'Adventure|Raid reference');
  await go('World','Raid reference');a.equal(await p.evaluate(()=>currentModule+'|'+sub),'Adventure|Raid reference');
  await go('World','Sightings');a.equal(await nav.locator('[data-value="World|Raid reference"]').count(),0);
  a.equal(await p.evaluate(()=>JSON.stringify([V().activity,V().drafts.eventHubV5])),snapshot);
  a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));a.deepEqual(errors,[]);
  await p.close();console.log('Raid Wiki and timer navigation passed at '+width+'px');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
