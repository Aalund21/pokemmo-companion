'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{fixture,mutate,key,code,region,area,release}=require('./kanto-opening-fixtures.cjs');
const password='synthetic-kanto-opening',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(60000);page.setDefaultNavigationTimeout(60000);let f=fixture();
  try{
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
    if(u.pathname==='/kanto-opening-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
    if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
    if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
    const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([\d_]+)$/)?.[1];
    if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:f.sprites}}});
    return r.continue();
   });
   const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5||[],V().routeChecksV5||{}]));
   const pin=map=>map.locator('[data-guide-objective-pin]'),path=map=>map.locator('[data-guide-reference-path]');
   const descend=async(map,expectPath=true)=>{
    await pin(map).waitFor();assert.match(await pin(map).getAttribute('aria-label'),/1F/);assert.equal(await path(map).count(),0);
    assert.match(await map.getByText(/Go downstairs using the marked staircase/).innerText(),/exact starting tile is not measured/);
    await map.getByRole('button',{name:/Next guide stair: .*1F/}).press('Enter');
    await map.getByRole('button',{name:'Next guide exit: Pallet Town',exact:true}).waitFor();
    if(expectPath)await path(map).waitFor();else assert.equal(await path(map).count(),0);
   };
   const leave=async map=>{
    await map.getByRole('button',{name:'Next guide exit: Pallet Town',exact:true}).press('Enter');
    await map.getByText(/Approach the north grass to meet Oak/).waitFor();
    assert.match(await map.getByText(/Approach the north grass to meet Oak/).innerText(),/He escorts you to the laboratory/);
    assert.equal(await pin(map).count(),0);
   };
   await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();
   await page.getByRole('button',{name:'New Game',exact:true}).click();
   await page.locator('#content').getByRole('button',{name:region,exact:true}).click();
   await page.locator('#content').getByRole('heading',{name:'Current area: Pallet Town',exact:true}).waitFor();
   const iframe=page.locator('.guide-map-frame iframe');await iframe.waitFor();
   const q=new URL(await iframe.getAttribute('src'),origin).searchParams;assert.equal(q.get('goal'),key);assert.equal(q.get('storyScene'),'kanto-opening');
   const before=await progress(),map=page.frameLocator('.guide-map-frame iframe');
   await descend(map);await leave(map);await map.locator('[data-guide-opening-trigger]').waitFor();await path(map).waitFor();
   assert.match(await path(map).getAttribute('aria-label'),/north-grass event/);
   await map.locator('[data-guide-opening-appearance]').waitFor();await map.getByRole('img',{name:'Professor Oak · original appearance'}).waitFor();
   assert.equal(await map.getByRole('button',{name:/Inspect Professor Oak \(starter scene\)/}).count(),0);
   assert.equal(await progress(),before,'map traversal must not alter profile or completion');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.getByRole('navigation',{name:'Walkthrough pages'}).getByRole('button',{name:'Mark done',exact:true}).click();
   await page.waitForFunction(()=>!new URL(document.querySelector('.guide-map-frame iframe').src).searchParams.has('storyScene'));
   assert.match(await page.locator('.guide-next').innerText(),/Rival Gary/);
   console.log(width,'actual New Game, stairs, doorway, north-grass path, moving Oak preview, unchanged progress, next step cleared opening');
   const open=async(mode,params={region,area,guide:'1',goal:key,storyScene:'kanto-opening'})=>{
    f=mutate(fixture(),mode);const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams(params);
    await page.goto(origin+'/kanto-opening-host.html');await page.locator('iframe').evaluate((el,src)=>el.src=src,u.href);
    return page.frameLocator('iframe');
   };
   for(const mode of ['stale-stairs','ambiguous-stairs','missing-1f']){
    const bad=await open(mode);await bad.getByText(/Start upstairs in your home/).waitFor();assert.equal(await pin(bad).count(),0);assert.equal(await path(bad).count(),0);
   }
   const badDoor=await open('stale-door');await pin(badDoor).waitFor();await badDoor.getByRole('button',{name:/Next guide stair: .*1F/}).press('Enter');await badDoor.getByText(/exact exit connection is unavailable/).waitFor();assert.equal(await pin(badDoor).count(),0);assert.equal(await path(badDoor).count(),0);
   const noGrid=await open('no-downstairs-grid');await descend(noGrid,false);await leave(noGrid);await noGrid.locator('[data-guide-opening-trigger]').waitFor();
   for(const mode of ['no-outdoor-grid','blocked-walk','blocked-trigger','stale-oak','duplicate-oak']){
    const bad=await open(mode);await descend(bad);await leave(bad);assert.equal(await path(bad).count(),0);
    const triggerExpected=['no-outdoor-grid','blocked-walk'].includes(mode);assert.equal(await bad.locator('[data-guide-opening-trigger]').count(),triggerExpected?1:0);
    if(['stale-oak','duplicate-oak'].includes(mode))assert.equal(await bad.locator('[data-guide-opening-appearance]').count(),0);
   }
   const prior=await open(null,{region,area,guide:'1',goal:key,storyScene:'kanto-opening',hasPrior:'1'});await prior.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await prior.locator('[data-guide-opening-trigger],[data-guide-opening-appearance]').count(),0);assert.equal(await prior.getByText(/Go downstairs using the marked staircase/).count(),0);
   const normal=await open(null,{region,area,map:'1'});await normal.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await normal.locator('[data-guide-opening-trigger],[data-guide-opening-appearance],[data-guide-reference-path]').count(),0);
   assert.deepEqual(errors,[]);console.log(width,'stale/ambiguous/incomplete portals, missing or obstructed grids, stale actor, prior/ordinary Map guards passed');
  }finally{await context.close()}
 }}finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
