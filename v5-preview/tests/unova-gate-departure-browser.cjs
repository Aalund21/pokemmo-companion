'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{generatedFixture}=require('./unova-gate-arrival-fixtures.cjs'),R=require('../v5-guide-arrival-references.js');
const password='synthetic-unova-departure-test',source='unova:route-3',destination='unova:nacrene-city',prior=JSON.stringify([source,'items','awakening']);
async function check(browser,origin,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});page.on('dialog',d=>d.accept());page.setDefaultTimeout(25000);
 let catalog=await generatedFixture(true),alterRef=null;
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(['/api/unova-map/current/release','/api/unova-map/current/catalog'].includes(u.pathname))return r.fulfill({status:404});
  if(u.pathname==='/api/unova-map/v122/catalog')return r.fulfill({json:catalog});
  if(u.pathname.startsWith('/api/unova-map/v122/image/'))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#709b67"/></svg>'});
  if(alterRef&&u.pathname==='/api/unova-map/v122/npc-references'){const response=await r.fetch();return r.fulfill({response,json:alterRef(await response.json())});}
  return r.continue();
 });
 const open=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready')};
 const continueRun=async()=>{await page.evaluate(()=>go('Adventure','Playthrough'));const b=page.getByRole('button',{name:'Continue',exact:true});if(await b.count())await b.click();await page.locator('.guide-map-frame iframe').waitFor()};
 const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.storyEvidenceV5||[],V().routeChecksV5||{},V().drafts.challengeV5.run]));
 const frame=()=>page.frameLocator('.guide-map-frame iframe');
 const query=async()=>new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 const checkDeparture=async(wantsPrior,wantsPath)=>{
  const q=await query();
  assert.equal(q.get('nextExit'),'Nacrene City',await page.locator('.guide-next').innerText());assert.equal(q.get('goal'),null);assert.equal(q.get('fromGoal'),wantsPrior?prior:null);assert.equal(q.get('hasPrior'),wantsPrior?'1':null);
  await frame().locator('#guideNextMapPin').waitFor({state:'attached'});
  if(wantsPath){await frame().locator('#guideReferenceCorridor').waitFor({state:'attached'});const points=(await frame().locator('#guideReferenceCorridor polyline').first().getAttribute('points')).split(' ');assert.equal(points[0],'20.5,54.5');assert.equal(points.at(-1),'7.5,54.5');assert.match(await frame().locator('#guideReferenceCorridor').getAttribute('aria-label'),/not verified/);await page.locator('[data-guide-map-note][data-map-presentation="walk"]').waitFor({state:'attached'});}
  else assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log(width,'source hint',wantsPrior,'source walk',wantsPath);
 };
 try{
  await open();
  await page.evaluate(({source,prior})=>{
   const route=V5Routes.find(r=>r.id===source),well=V5Routes.find(r=>r.id==='unova:wellspring-cave'),run=V5Challenge.newRun({id:'synthetic-departure',name:'Synthetic run',at:Date.now()-60000,mode:'completion'});let h=[],at=run.startedAt+100;
   const mark=(r,kind,key,result)=>h=V5StoryEvidence.record(h,run,r,V5RouteTools,V5Challenge,{kind,objective:key,result,stage:'story',actionCompleted:true,at:at++,confirmed:true,evidence:'Synthetic local test only'});
   for(const t of route.trainers)mark(route,'trainer-victory',JSON.stringify([route.id,'trainers',t.id]),'victory');
   for(const i of route.items.filter(i=>JSON.stringify([route.id,'items',i.id])!==prior))mark(route,'item-collected',JSON.stringify([route.id,'items',i.id]));
   const w=V5Challenge.guideActionOptions(well)[0];mark(well,'story-action',w.key,w.result);
   V().drafts.challengeV5={run,area:source,quickStart:true};V().drafts.storyEvidenceV5=h;save();
  },{source,prior});
  await continueRun();assert.equal((await query()).get('goal'),prior,await page.locator('.guide-next').innerText());
  await page.locator('[data-guide-confirm]').click();await page.waitForFunction(k=>V().drafts.storyEvidenceV5.some(x=>x.objective===k&&x.kind==='item-collected'),prior);
  await checkDeparture(true,true);const before=await progress();
  await open();await continueRun();await checkDeparture(true,true);assert.equal(await progress(),before);
  // View the exact gate interior after the departure, then back: the source
  // pickup reference must not leak to the gate or destination.
  await frame().locator('[data-connection-pin="321:0"]').click();await frame().locator('#guideReferenceCorridor').waitFor({state:'attached'});const points=(await frame().locator('#guideReferenceCorridor polyline').first().getAttribute('points')).split(' ');assert.equal(points[0],'15.5,3.5');assert.equal(points.at(-1),'1.5,3.5');
  await frame().locator('[data-connection-pin="27:1"]').click();await frame().locator('[data-connection-pin="16:10"]').waitFor({state:'attached'});assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);assert.equal(await progress(),before);
  const reloadMap=async extra=>{
   const original=await query();for(const [k,v] of Object.entries(extra))v===null?original.delete(k):original.set(k,v);
   const q=original.toString();await page.locator('.guide-map-frame iframe').evaluate((f,q)=>f.src='/unova-local-review.html?'+q,q);
   await page.waitForFunction(q=>{const f=document.querySelector('.guide-map-frame iframe');return f?.contentWindow?.location.search==='?'+q&&f.contentDocument?.readyState!=='loading'},q);
  };
  for(const failure of ['missingMesh','blocked','duplicate','staleDoor','missingReference','otherFloor','wrongScript','conditionalPickup','otherKey','noPrior']){
   catalog=await generatedFixture(true);alterRef=null;
   const g=R.reviewedGuideGate(catalog,'Route 3','Nacrene City'),v=g.first.v;
   if(failure==='missingMesh')delete v.referenceWalks;
   if(failure==='blocked')v.markers.push({type:'actor',key:'blocker',x:12.5/32,y:54.5/32});
   if(failure==='duplicate')v.referenceWalks.push(v.referenceWalks[0]);
   if(failure==='staleDoor')g.destination.m.arrivalKey='bad';
   if(failure==='missingReference')alterRef=r=>({...r,guideGateExits:[]});
   if(failure==='otherFloor'){const i=v.markers.findIndex(m=>m.key==='321:actor:31'),m=v.markers.splice(i,1)[0];g.first.area.views.push({kind:'native',label:'Other floor',zone:322,w:v.w,h:v.h,cells:v.cells,markers:[m]});}
   if(failure==='wrongScript')v.markers.find(m=>m.key==='321:actor:31').script=999;
   if(failure==='conditionalPickup')v.markers.find(m=>m.key==='321:actor:31').conditional=true;
   await reloadMap({case:failure,fromGoal:failure==='otherKey'?JSON.stringify([source,'items','full-heal']):failure==='noPrior'?null:prior,hasPrior:'1'});
   // The invalid reciprocal chain correctly has no exit marker either.
   if(failure==='staleDoor')await frame().locator('[data-connection-pin="321:0"]').waitFor({state:'attached'});
   else await frame().locator('#guideNextMapPin').waitFor({state:'attached'});
   assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);assert.equal(await progress(),before);console.log(width,'departure rejected',failure);
  }
  catalog=await generatedFixture(true);alterRef=null;
  await page.evaluate(()=>{const d=V().drafts,route=V5Routes.find(r=>r.id==='unova:nacrene-city');d.storyEvidenceV5=V5StoryEvidence.record(d.storyEvidenceV5,d.challengeV5.run,route,V5RouteTools,V5Challenge,{kind:'item-collected',objective:JSON.stringify([route.id,'items','revive']),confirmed:true,actionCompleted:true,evidence:'Synthetic later observation only',at:Date.now()});save()});
  await open();await continueRun();await checkDeparture(false,false);
  assert.deepEqual(errors,[]);console.log(width,'confirmed pickup, departure, gate corridor and safe fallbacks passed');
 }finally{await context.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
