'use strict';
// Actual Guide and private embedded viewer with synthetic original metadata.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{fixture,mutate,code,region,area,route,release,exitKey,priorKey}=require('./kanto-bill-departure-fixtures.cjs');
const password='synthetic-kanto-bill-return',server=createServer({password});
function returnFixture(){
 const f=fixture();f.directory.names['3_3']='Cerulean City';f.directory.groups['Cerulean City']=['3_3'];
 f.sections['3_3']={bounds:[0,0,48,40],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(48*40,3).toString('base64'),cells:[{x:0,z:0,w:48,h:40}],markers:[]};
 return f;
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];let f=returnFixture();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));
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
    let h=[],t=run.startedAt;const rows=[ref,...[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates].filter(x=>x.areaId==='kanto:route-24')];
    for(const row of rows){const a=V5Routes.find(x=>x.id===row.areaId);for(const target of row.targets)h=A.record(h,run,a,R,C,{objective:JSON.stringify([a.id,...target]),kind:'trainer-victory',at:++t,confirmed:true,evidence:'Synthetic prior observation',result:'victory',stage:'story',actionCompleted:true});}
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
   // Player explicitly opens Route 24 from the active Ticket handoff.
   const handoff=page.locator('[data-playthrough-open-area="kanto:route-24"]');assert.equal(await handoff.getAttribute('data-guide-arrival'),exitKey);await handoff.click();
   await page.getByText(/Next: Go to Cerulean City/).waitFor();
   const query=new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
   assert.equal(query.get('goal'),JSON.stringify(['kanto:route-24','exits','handoff:kanto:cerulean-city']));assert.equal(query.get('arrivalFrom'),'Route 25');assert.equal(query.get('arrivalGoal'),exitKey);assert.equal(query.get('navigationArrival'),'1');
   const m=page.frameLocator('.guide-map-frame iframe');await m.getByText(/Return south from Route 24 into Cerulean City/).waitFor();
   assert.equal(await m.locator('[data-guide-bill-return-arrival]').count(),1);assert.equal(await m.locator('[data-guide-bill-return-south]').count(),1);assert.equal(await path(m).count(),1);assert.equal(await pin(m).count(),0);
   const opened=async(mode,removeArrival=false)=>{
    f=returnFixture();if(mode==='missing-city')delete f.sections['3_3'].walkGrid;if(mode==='missing-route')delete f.west.walkGrid;
    const q=new URLSearchParams(query);if(removeArrival)q.delete('arrivalGoal');const u=new URL('/unova-local-review.html',origin);u.search=q;
    await page.goto(origin+'/bill-departure-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((e,src)=>e.src=src,u.href);return page.frameLocator('iframe');
   };
   for(const [mode,arrival] of [['missing-city',1],['missing-route',0]]){const bad=await opened(mode);await bad.getByText(/Return south from Route 24 into Cerulean City/).waitFor();assert.equal(await bad.locator('[data-guide-bill-return-arrival]').count(),arrival);assert.equal(await bad.locator('[data-guide-bill-return-south]').count(),0);assert.equal(await path(bad).count(),0);}
   const noArrival=await opened(null,true);await noArrival.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await noArrival.locator('[data-guide-bill-return-arrival], [data-guide-reference-path]').count(),0);
   assert.deepEqual(errors,[]);console.log(width,'PASS actual Ticket → Route 24 selected handoff → south boundary original reference, missing grid/arrival suppression');
  }finally{await ctx.close();}
 }}finally{await browser.close();server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
