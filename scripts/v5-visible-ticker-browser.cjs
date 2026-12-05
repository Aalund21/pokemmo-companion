/* Local synthetic browser regression: pass the optimized hosted bundle directory. */
'use strict';
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const password='synthetic-foreground-ticker';
(async()=>{
 const {createServer}=require(path.join(path.resolve(process.argv[2]),'beta-server.cjs')),server=createServer({password});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port,b=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const c=await b.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,httpCredentials:{username:'beta',password}});
  try{
   const p=await c.newPage(),errors=[];p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push(e.message));
   let fetches=0;
   await c.route('**/*',r=>{
    if(r.request().url()===url+'/api/discord-world-feed'){
     fetches++;
     return r.fulfill({contentType:'application/json',body:JSON.stringify({enabled:true,reports:[],status:{alpha:{configured:true,last:Date.parse('2026-12-05T19:00Z'),stale:false}}})});
    }
    return r.request().url().startsWith(url+'/')?r.continue():r.abort();
   });
   await p.clock.install({time:new Date('2026-12-05T19:00:00Z')});
   await p.goto(url);await p.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
   await p.evaluate(()=>{
    window.testRenders=0;window.testWake=0;window.testHidden=false;
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.testHidden});
    V5VisibleTicker.add(1000,()=>window.testWake++);
    const old=renderers.Timers;
    renderers.Timers=()=>old()+'<span data-test-expired data-countdown="1000">old</span><input data-test-focus aria-label="Synthetic editable">';
    const before=rerender;rerender=()=>{window.testRenders++;return before()};
    V().ui.discordFeedEnabledV5=false;
    V().ui.foregroundAlertsV5={enabled:true,lead:0,world:false,categories:['Personal'],dismissed:{}};
    V().drafts.eggReminderV5={enabled:true,lead:0,dismissed:[]};
    V().drafts.eggHatchesV5=[{id:'synthetic-egg',name:'Synthetic hatch',start:Date.now()-57000,minutes:1}];
    V().activity.daily={override:Date.now()+3000};
    addTask('Synthetic due reminder','Personal',Date.now()+3000);
    go('Dashboard','Timers');
    window.testRenders=0;
   });
   const value=key=>p.evaluate(k=>window[k],key);
   const input=p.locator('[data-test-focus]');await input.fill('unsaved text');
   await p.clock.runFor(4200);
   a.equal(await value('testRenders'),0);a.equal(await input.inputValue(),'unsaved text');
   await p.getByRole('complementary',{name:'Egg hatch reminders'}).getByText('Synthetic hatch',{exact:true}).waitFor();
   await input.blur();await p.clock.runFor(2000);
   a.equal(await value('testRenders'),1);
   await p.clock.runFor(30000);
   a.equal(await value('testRenders'),1,'old expired markup must not keep repainting');
   await p.locator('[data-foreground-alert-inbox]').getByText('Synthetic due reminder',{exact:true}).waitFor();
   await p.evaluate(()=>{
    V().ui.discordFeedEnabledV5=true;
    V().ui.foregroundAlertsV5.world=true;
    addTask('Hidden then due','Personal',Date.now()+5000);
    window.testHidden=true;document.dispatchEvent(new Event('visibilitychange'));
   });
   const ticks=await value('testWake'),network=fetches;
   await p.clock.runFor(130000);
   a.equal(await value('testWake'),ticks);a.equal(fetches,network);
   a.equal(await p.locator('[data-foreground-alert-inbox]').getByText('Hidden then due',{exact:true}).count(),0);
   await p.evaluate(()=>{window.testHidden=false;document.dispatchEvent(new Event('visibilitychange'))});
   await p.locator('[data-foreground-alert-inbox]').getByText('Hidden then due',{exact:true}).waitFor();
   a.equal(await value('testWake'),ticks+1);
   await p.waitForFunction(()=>document.visibilityState==='visible');
   for(let i=0;i<20&&fetches===network;i++)await new Promise(r=>setTimeout(r,30));
   a.equal(fetches,network+1,'restore performs one eligible request, not one per missed interval');
   const saved=await p.evaluate(()=>({tasks:V().tasks.filter(t=>t.name.startsWith('Synthetic')||t.name.startsWith('Hidden')).map(t=>t.done),hatch:V().drafts.eggHatchesV5[0]?.hatchedAt,daily:V().activity.daily.override}));
   a.deepEqual(saved.tasks,[false,false]);a.equal(saved.hatch,undefined);a.ok(saved.daily);
   a.deepEqual(errors,[]);console.log(width,'expiry once, focused input, hatch reminder, hidden idle and document restore passed');
  }finally{await c.close()}
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
