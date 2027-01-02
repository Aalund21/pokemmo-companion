/* Actual embedded native Guide; synthetic grids, no live player data. */
'use strict';
const a=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{fixture,release,code}=require('./sinnoh-gym-approach-fixtures.cjs');
const password='synthetic-sinnoh-gym-approach',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage();let f,invalid=null,activeRelease=release,lastSectionRelease=null;page.setDefaultTimeout(60000);page.setDefaultNavigationTimeout(60000);
  try{
   await page.clock.install();
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
    if(u.pathname==='/gym-approach-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
    if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release:activeRelease,regions:['CPUE','IPKE','BPRE','BPEE']}});
    if(f&&['/api/incremental-map/v1/current/CPUE','/api/incremental-map/v1/regions/CPUE'].includes(u.pathname))return r.fulfill({json:{schema:1,region:code,release:activeRelease,payload:f.directory}});
    const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/(\d+)$/);
    if(f&&m){
     if(!f.sections[m[1]])return r.fulfill({status:404,body:'No synthetic room'});
     if(u.searchParams.get('release')!==activeRelease)return r.fulfill({status:409,body:'stale fixture release'});
     lastSectionRelease=activeRelease;const section=structuredClone(f.sections[m[1]]);
     if(m[1]===f.source&&invalid==='stale')section.markers[0].script=123;
     if(m[1]===f.source&&invalid==='no-lift')section.markers=section.markers.filter(n=>n.key!=='w0');
     if(m[1]==='86'&&invalid==='blocked')section.walkGrid=Buffer.alloc(4096).toString('base64');
     return r.fulfill({json:{schema:1,release:activeRelease,region:code,sectionId:m[1],payload:{region:code,sectionId:m[1],section,images:{},sprites:{}}}});
    }
    return r.continue();
   });
   const open=async(which,mode=null,guide=true)=>{
    f=fixture(which);invalid=mode;activeRelease=release;lastSectionRelease=null;const u=new URL('/unova-local-review.html',origin);
    u.search=new URLSearchParams(guide?{region:'Sinnoh',area:f.area,guide:'1',goal:f.goalKey,fromGoal:f.priorKey,hasPrior:'1',originArea:f.alias}:{region:'Sinnoh',area:f.alias,map:'1'});
    await page.goto(origin+'/gym-approach-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((frame,src)=>frame.src=src,u.href);return page.frameLocator('iframe');
   };
   const pin=m=>m.locator('[data-guide-objective-pin]'),path=m=>m.locator('[data-guide-reference-path]');
   const checkHearthome=async(mode,walk)=>{
    const m=await open('hearthome',mode);
    await m.getByText(/After speaking to Fantina, leave the Contest Hall/).waitFor();
    a.match(await pin(m).getAttribute('aria-label'),/Next room · Hearthome City/);a.equal(await path(m).count(),0);
    await m.getByRole('button',{name:'Open Hearthome City',exact:true}).press('Enter');
    await pin(m).waitFor();a.match(await pin(m).getAttribute('aria-label'),/Next room · Hearthome City · Gym entrance/);a.equal(await path(m).count(),walk?1:0);
    if(mode===null){
     // A new delivery with identical reviewed source geometry should keep the
     // current exact city section and compute its path from the new release.
     const selected=await m.locator('[data-guide-area-ready]').getAttribute('data-guide-area-ready');
     const refreshTo=async(digest,mode,expected)=>{
      activeRelease=digest.repeat(64);invalid=mode;
      const refreshed=page.waitForResponse(r=>r.url().includes('/sections/')&&new URL(r.url()).searchParams.get('release')===activeRelease&&r.status()===200);
      await page.clock.runFor(31000);await refreshed;
      a.equal(lastSectionRelease,activeRelease,'refreshed native section fetched');
      await m.locator('[data-guide-area-ready="'+selected+'"][data-guide-area-release="'+activeRelease+'"]').waitFor();
      a.equal(await path(m).count(),expected,'current Guide walking reference must be recomputed against the new release');
     };
     await refreshTo('b',null,1);
     await refreshTo('c','blocked',0);
     await refreshTo('d',null,1);
     const originalName=f.directory.names[selected];
     f.directory.names[selected]='Unrelated room';activeRelease='e'.repeat(64);
     await page.clock.runFor(31000);
     await m.getByText(/selected map section is no longer available/i).waitFor();
     a.notEqual(lastSectionRelease,activeRelease,'renamed selection never triggers replacement planning');
     a.equal(await m.locator('[data-guide-area-ready="'+selected+'"]').count(),0);
     f.directory.names[selected]=originalName;
     await refreshTo('f',null,1);
    }

    await m.getByRole('button',{name:'Open Hearthome City · Gym entrance',exact:true}).press('Enter');
    await m.getByText(/Hearthome Gym entrance. Solve the gym puzzle/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),0);
    if(mode===null){
     await page.locator('iframe').evaluate(frame=>{frame.style.width='320px';frame.style.height='200px'});
     await page.waitForFunction(()=>document.querySelector('iframe').contentWindow.innerHeight===200);
     const frame=page.frames().find(fr=>fr.url().includes('unova-local-review.html'));
     await frame.waitForFunction(()=>{const el=document.querySelector('[data-guide-area-ready]');return el&&el.getBoundingClientRect().bottom<=innerHeight+2});
     const dimensions=await m.locator('[data-guide-area-ready]').evaluate(el=>({map:el.clientHeight,bottom:el.getBoundingClientRect().bottom,viewport:innerHeight,controls:document.querySelector('[data-guide-map-controls]').getBoundingClientRect().height}));
     a.ok(dimensions.map>=80&&dimensions.bottom<=dimensions.viewport+2,'Resized Guide with special controls must keep the map visible: '+JSON.stringify(dimensions));
     await page.locator('iframe').evaluate(frame=>{frame.style.width='100%';frame.style.height='90vh'});
     await frame.waitForFunction(()=>{const el=document.querySelector('[data-guide-area-ready]');return innerHeight>600&&el.clientHeight>400&&el.getBoundingClientRect().bottom<=innerHeight+2});
     a.equal(await m.getByRole('button',{name:'Gym reference',exact:true}).isVisible(),true);

    }
    await m.getByRole('button',{name:'Gym reference',exact:true}).click();await pin(m).waitFor();a.equal(await path(m).count(),0);
    a.equal(await m.getByRole('button',{name:'Gym reference',exact:true}).isVisible(),false);
   };
   await checkHearthome(null,true);await checkHearthome('blocked',false);
   for(const mode of [null,'no-lift']){
    const m=await open('sunyshore',mode);
    await m.getByText(/After speaking to Volkner, take the elevator downstairs/).waitFor();
    a.equal(await m.locator('[data-guide-manual-elevator]').count(),mode?0:1);a.equal(await path(m).count(),0);
    await m.getByRole('button',{name:'Gym reference',exact:true}).click();await pin(m).waitFor();a.equal(await path(m).count(),0);
   }
   const bad=await open('sunyshore','stale');await pin(bad).waitFor();a.equal(await bad.locator('[data-guide-manual-elevator],[data-guide-previous-room]').count(),0);
   const normal=await open('hearthome',null,false);await normal.locator('svg rect[fill="#354550"]').first().waitFor();a.equal(await normal.locator('[data-guide-reference-path],[data-guide-gym-reference]:not([hidden])').count(),0);
   console.log(width,'PASS Contest Hall to city and gym foyer, blocked walking suppression, Vista dynamic elevator cue / no guessed transfer, stale and normal Map guards');
  }finally{await ctx.close()}
 }}finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
