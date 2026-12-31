'use strict';
// Actual Guide and private embedded viewer with synthetic original metadata.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{fixture,mutate,code,region,area,route,release,exitKey,priorKey}=require('./kanto-bill-departure-fixtures.cjs');
const password='synthetic-kanto-bill-departure',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];let f=fixture();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
    if(u.pathname==='/bill-departure-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
    if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
    if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
    const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([\d_]+)$/)?.[1];
    if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:{}}}});
    return r.continue();
   });
   const pin=m=>m.locator('[data-guide-objective-pin]'),path=m=>m.locator('[data-guide-reference-path]');
   async function leave(m,walk=true,doorX=7){
    await m.getByText(/With the S.S. Ticket, leave Bill’s cottage/).waitFor();
    assert.match(await pin(m).getAttribute('aria-label'),/Next room · Route 25/);assert.doesNotMatch(await pin(m).getAttribute('aria-label'),/Route 24/);
    assert.equal(await path(m).count(),0);assert.equal(await m.locator('[data-guide-scene-appearance]').count(),0);
    await m.locator('g[role="button"][aria-label="Open Route 25"]:has(rect[x="'+doorX+'"][y="9"])').press('Enter');
    await m.getByText(/Return west along Route 25 to Route 24/).waitFor();
    assert.equal(await path(m).count(),walk?1:0);assert.equal(await m.locator('[data-guide-bill-west-approach]').count(),walk?1:0);assert.equal(await pin(m).count(),0);
   }
   // Exercise the real Guide handoff URL after one tap records the ticket.
   await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.evaluate(route=>{
    const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,ref=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates].find(x=>x.id==='kanto-brock-win'),r=V5Routes.find(x=>x.id===ref.areaId),run=C.newRun({name:'Synthetic Bill review',id:'synthetic-bill',mode:'story',at:Date.now()-60000});
    let h=[],t=run.startedAt;for(const target of ref.targets)h=A.record(h,run,r,R,C,{objective:JSON.stringify([r.id,...target]),kind:'trainer-victory',at:++t,confirmed:true,evidence:'Synthetic prior observation',result:'victory',stage:'story',actionCompleted:true});
    V().drafts.challengeV5={run,area:route,quickStart:true};V().drafts.storyEvidenceV5=h;V().routeChecksV5={};save();go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
   },route);
   const resume=page.getByRole('button',{name:'Continue',exact:true});if(await resume.count())await resume.click();
   const step=page.locator('.guide-step');await step.waitFor();
   assert.match(await step.innerText(),/S.S. Ticket/);
   await page.locator('[data-guide-confirm]').click();
   await page.getByText(/Next: Go to Route 24/).waitFor();
   const frame=page.locator('.guide-map-frame iframe'),q=new URL(await frame.getAttribute('src'),origin).searchParams;
   assert.equal(q.get('goal'),exitKey);assert.equal(q.get('fromGoal'),priorKey);assert.equal(q.get('hasPrior'),'1');
   const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().routeChecksV5])),before=await progress();await leave(page.frameLocator('.guide-map-frame iframe'));assert.equal(await progress(),before);
   const params={region,area,guide:'1',goal:exitKey,fromGoal:priorKey,hasPrior:'1'};
   const open=async(mode,query=params)=>{f=mutate(fixture(),mode);const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams(query);await page.goto(origin+'/bill-departure-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((e,src)=>e.src=src,u.href);return page.frameLocator('iframe')};
   for(const mode of ['stale-door','stale-bill','missing-third-tile','wrong-outdoor-label']){const bad=await open(mode);await bad.getByText(/Last completed Bill scene retained/).waitFor();assert.equal(await pin(bad).count(),0);assert.equal(await path(bad).count(),0);}
   for(const mode of ['no-west-grid','blocked-outdoor','different-elevation'])await leave(await open(mode),false);
   await leave(await open('one-crossing'),true,6);await leave(await open(null),true,8);
   const normal=await open(null,{region,area,map:'1'});await normal.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await normal.locator('[data-guide-bill-west-approach],[data-guide-reference-path]').count(),0);
   assert.deepEqual(errors,[]);console.log(width,'PASS actual Ticket mark, cottage exit, original compatible west approach, blocked/missing proof, normal Map and profile guards');
  }finally{await ctx.close();}
 }}finally{await browser.close();server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
