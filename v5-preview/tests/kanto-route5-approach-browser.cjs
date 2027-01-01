'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),F=require('./kanto-route5-approach-fixtures.cjs'),B=require('./kanto-bill-cerulean-fixtures.cjs'),{code,release}=require('./kanto-bill-departure-fixtures.cjs');
const password='synthetic-route5-approach',server=createServer({password});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);let f=F.fixture();
 try{
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
   if(u.pathname==='/route5-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
   if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
   if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
   const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([\d_]+)$/)?.[1];
   if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:{}}}});return r.continue();
  });
  const pin=m=>m.locator('[data-guide-objective-pin]'),path=m=>m.locator('[data-guide-reference-path]'),boundary=m=>m.locator('[data-guide-route5-boundary]');
  const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().routeChecksV5]));
  let routeQuery;
  for(const last of [B.misty,B.rocket]){
   f=F.fixture(last);await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.evaluate(({last,misty,rocket,cityId})=>{
    const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,ref=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates],run=C.newRun({name:'Synthetic Route 5 review',id:'synthetic-route5',mode:'story',at:Date.now()-60000});
    let history=[],t=run.startedAt;
    const record=(id,kind)=>{const row=ref.find(x=>x.id===id),area=V5Routes.find(x=>x.id===row.areaId);for(const target of row.targets)history=A.record(history,run,area,R,C,{objective:JSON.stringify([area.id,...target]),kind,at:++t,confirmed:true,evidence:'Synthetic prior observation',result:'victory',stage:'story',actionCompleted:true});};
    record('kanto-brock-win','trainer-victory');record('bill-ticket','item-collected');record(last===misty?'cerulean-rocket':'kanto-misty-win','trainer-victory');
    V().drafts.challengeV5={run,area:cityId,quickStart:true};V().drafts.storyEvidenceV5=history;V().routeChecksV5={};save();go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
   },{last,misty:B.misty,rocket:B.rocket,cityId:F.cityId});
   const resume=page.getByRole('button',{name:'Continue',exact:true});if(await resume.count())await resume.click();
   const step=page.locator('.guide-step');await step.waitFor();a.match(await step.innerText(),last===B.misty?/Misty/i:/Rocket/i);
   await page.locator('[data-guide-confirm]').click();await page.getByText(/Next: Go to Route 5/).waitFor();
   const frame=page.locator('.guide-map-frame iframe'),q=new URL(await frame.getAttribute('src'),origin).searchParams;
   a.equal(q.get('goal'),F.entryKey);a.equal(q.get('fromGoal'),B.key(last));
   const map=page.frameLocator('.guide-map-frame iframe'),before=await progress();
   if(last===B.misty){await pin(map).waitFor();a.match(await pin(map).getAttribute('aria-label'),/Next room · Cerulean City/);a.equal(await path(map).count(),1);await map.locator('g[role="button"][aria-label="Open Cerulean City"]:has(rect[x="'+(width===390?7:9)+'"][y="18"])').press('Enter');}
   await map.getByText(/Leave Cerulean City south for Route 5/).waitFor({timeout:15000}).catch(async e=>{console.log('CITY BODY',await map.locator('body').innerText());throw e});
   a.equal(await boundary(map).count(),1);a.equal(await path(map).count(),last===B.misty?1:0);a.equal(await progress(),before);
   const x=await boundary(map).getAttribute('cx'),handoff=page.locator('[data-playthrough-open-area="'+F.routeId+'"]');a.equal(await handoff.getAttribute('data-guide-arrival'),F.entryKey);await handoff.click();
   await page.getByText(/Next: Go to Underground Route 5-6/).waitFor();routeQuery=new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
   a.equal(routeQuery.get('goal'),F.exitKey);a.equal(routeQuery.get('arrivalFrom'),'Cerulean City');a.equal(routeQuery.get('arrivalGoal'),F.entryKey);a.equal(routeQuery.get('navigationArrival'),'1');
   await map.getByText(/Enter the Underground Path on Route 5/).waitFor();a.equal(await boundary(map).getAttribute('cx'),x);a.equal(await path(map).count(),1);a.equal(await pin(map).getAttribute('cx'),'31.5');a.equal(await pin(map).getAttribute('cy'),'31.5');
  }
  const open=async(mode)=>{f=F.fixture();if(mode==='blocked'){const g=Buffer.from(f.route5.walkGrid,'base64');for(let x=0;x<48;x++)g[10*48+x]=0;f.route5.walkGrid=g.toString('base64');}
   const q=new URLSearchParams(routeQuery);if(mode==='missing-arrival')q.delete('arrivalGoal');const u=new URL('/unova-local-review.html',origin);u.search=q;
   await page.goto(origin+'/route5-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((el,url)=>el.src=url,u.href);return page.frameLocator('iframe');
  };
  const blocked=await open('blocked');await blocked.getByText(/Enter the Underground Path on Route 5/).waitFor();a.equal(await boundary(blocked).count(),0);a.equal(await path(blocked).count(),0);a.equal(await pin(blocked).count(),1);
  const absent=await open('missing-arrival');await pin(absent).waitFor();a.equal(await boundary(absent).count(),0);a.equal(await path(absent).count(),0);
  a.deepEqual(errors,[]);console.log(width+'px: last Misty or Rocket, Cerulean departure and Route 5 original approach, blocked and missing evidence passed');
 }finally{await ctx.close()}
}}finally{await browser.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
