'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),F=require('./kanto-route5-approach-fixtures.cjs'),{code,release}=require('./kanto-bill-departure-fixtures.cjs');
const password='synthetic-tunnel-partial',server=createServer({password});
function fixture(blocked=false){
 const f=F.fixture(),room=(w,h)=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers:[]});
 Object.assign(f.directory.names,{'1_31':'Underground Path · North–south tunnel','1_32':'Underground Path · South entrance','3_24':'Route 6','3_5':'Vermilion City'});
 f.directory.groups['Underground Path']=['1_30','1_31','1_32'];f.directory.groups['Route 6']=['3_24'];f.directory.groups['Vermilion City']=['3_5'];
 Object.assign(f.sections,{'1_31':room(12,64),'1_32':room(15,10),'3_24':room(24,40),'3_5':room(48,40)});
 const portal=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 for(const [from,to,l,r] of [['1_30','1_31',['w3',7,4],['w0',4,3]],['1_31','1_32',['w1',3,60],['w3',7,4]],['1_32','3_24',['w1',6,8],['w0',19,13]]]){
  f.sections[from].markers.push(portal(...l,to,r.slice(1)));f.sections[to].markers.push(portal(...r,from,l.slice(1)));
 }
 if(blocked)delete f.sections['1_31'].walkGrid;
 return f;
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch();
try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);let f=fixture(true);
 try{
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
   if(u.pathname==='/tunnel-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
   if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
   if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
   const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([\d_]+)$/)?.[1];
   if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:{}}}});return r.continue();
  });
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(route=>{
   const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,ref=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates],run=C.newRun({name:'Synthetic tunnel review',id:'synthetic-tunnel',mode:'story',at:Date.now()-60000});let history=[],t=run.startedAt;
   const record=(id,kind)=>{const row=ref.find(x=>x.id===id),area=V5Routes.find(x=>x.id===row.areaId);for(const target of row.targets)history=A.record(history,run,area,R,C,{objective:JSON.stringify([area.id,...target]),kind,at:++t,confirmed:true,evidence:'Synthetic prior observation',result:'victory',stage:'story',actionCompleted:true});};
   record('kanto-brock-win','trainer-victory');record('bill-ticket','item-collected');record('kanto-misty-win','trainer-victory');record('cerulean-rocket','trainer-victory');
   V().drafts.challengeV5={run,area:route,quickStart:true};V().drafts.storyEvidenceV5=history;V().routeChecksV5={};save();go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
  },F.routeId);
  const resume=page.getByRole('button',{name:'Continue',exact:true});if(await resume.count())await resume.click();
  await page.getByText(/Next: Go to Underground Route 5-6/).waitFor();
  await page.locator('[data-playthrough-open-area="'+F.tunnelId+'"]').click();
  await page.getByText(/Next: Go to Route 6/).waitFor();
  const frame=page.locator('.guide-map-frame iframe'),q=new URL(await frame.getAttribute('src'),origin).searchParams;
  const m=page.frameLocator('.guide-map-frame iframe'),path=x=>x.locator('[data-guide-reference-path]'),pin=x=>x.locator('[data-guide-objective-pin]');
  const through=async(m,blocked)=>{
   await m.getByText(/Passage 1 of 3/).waitFor();a.equal(await path(m).count(),1);await m.getByRole('button',{name:'Next guide stair: Underground Path · North–south tunnel',exact:true}).click();
   if(blocked)await m.getByText(/Exact walking path on this floor is unavailable/).waitFor();else await m.getByText(/Passage 2 of 3/).waitFor();
   a.equal(await path(m).count(),blocked?0:1);a.equal(await pin(m).count(),1);
   await m.getByRole('button',{name:'Next guide stair: Underground Path · South entrance',exact:true}).click();await m.getByText(/Passage 3 of 3/).waitFor();a.equal(await path(m).count(),1);
   await m.getByRole('button',{name:'Next guide exit: Route 6',exact:true}).click();await m.getByRole('heading',{name:'Route 6 · 3_24'}).waitFor();a.equal(await path(m).count(),0);
  };
  const before=await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().routeChecksV5]));await through(m,true);a.equal(await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().routeChecksV5])),before);
  // No silent route jump: the actual selected Route 6 handoff carries the
  // exact south tunnel exit, then shows the compatible boundary approach.
  const route6=page.locator('[data-playthrough-open-area="kanto:route-6"]');await route6.click();await page.getByText(/Next: Go to Vermilion City/).waitFor();
  const route6Query=new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
  a.equal(route6Query.get('arrivalFrom'),'Underground Route 5-6');a.equal(route6Query.get('arrivalGoal'),JSON.stringify(['kanto:underground-route-5-6','exits','handoff:kanto:route-6']));
  await m.getByText(/Head south through Route 6 to Vermilion City/).waitFor();
  a.equal(await m.locator('[data-guide-route6-arrival]').count(),1);a.equal(await m.locator('[data-guide-route6-south]').count(),1);a.equal(await path(m).count(),1);
  f=fixture(false);delete f.sections['3_5'].walkGrid;const missing=new URL('/unova-local-review.html',origin);missing.search=route6Query;
  await page.goto(origin+'/tunnel-host.html');await page.locator('iframe').evaluate((el,url)=>el.src=url,missing.href);
  const bad=page.frameLocator('iframe');await bad.getByText(/Head south through Route 6 to Vermilion City/).waitFor();a.equal(await bad.locator('[data-guide-route6-arrival]').count(),1);a.equal(await path(bad).count(),0);

  f=fixture(false);const u=new URL('/unova-local-review.html',origin);u.search=q;await page.goto(origin+'/tunnel-host.html');await page.locator('iframe').evaluate((el,url)=>el.src=url,u.href);await through(page.frameLocator('iframe'),false);
  a.deepEqual(errors,[]);console.log(width+'px: real Guide Route 5 → tunnel → Route 6 → Vermilion approach, partial floor and missing border proof passed');
 }finally{await ctx.close()}
}}finally{await browser.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
