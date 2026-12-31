'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{generatedFixture}=require('./unova-direct-cave-fixtures.cjs'),R=require('../v5-guide-arrival-references.js');
const password='synthetic-wellspring-direct-test',source='unova:route-3',dest='unova:wellspring-cave',prior=JSON.stringify([source,'items','repel']),detect=JSON.stringify([dest,'items','tm-detect']),rescue=JSON.stringify([dest,'npcs','interaction:unova:wellspring-cave:cheren-rescue-dialogue']),forward=JSON.stringify([source,'exits','handoff:'+dest]),reverse=JSON.stringify([dest,'exits','handoff:'+source]);
async function check(browser,origin,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});page.on('dialog',d=>d.accept());page.setDefaultTimeout(25000);
 let catalog=await generatedFixture(),alterRef=null;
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
 const mapQuery=async params=>{
  const q=new URLSearchParams(params).toString();await page.locator('.guide-map-frame iframe').evaluate((f,q)=>f.src='/unova-local-review.html?'+q,q);
  await page.waitForFunction(q=>{const f=document.querySelector('.guide-map-frame iframe');return f?.contentWindow?.location.search==='?'+q&&f.contentDocument?.readyState!=='loading'},q);
 };
 const walk=async(first,last)=>{
  await frame().locator('#guideReferenceCorridor').waitFor({state:'attached'});
  const points=(await frame().locator('#guideReferenceCorridor polyline').first().getAttribute('points')).split(' ');
  assert.equal(points[0],first);assert.equal(points.at(-1),last);assert.match(await frame().locator('#guideReferenceCorridor').getAttribute('aria-label'),/not verified/);
 };
 const checkRescue=async()=>{
  const q=await query();assert.equal(q.get('goal'),rescue);assert.equal(q.get('arrivalFrom'),'Route 3');assert.equal(q.get('arrivalGoal'),forward);
  await frame().locator('[data-guide-cave-arrival]').waitFor({state:'attached'});
  assert.match(await frame().locator('[data-guide-cave-arrival]').getAttribute('aria-label'),/not Cheren/);
  assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);assert.equal(await frame().locator('[data-guide-objective-pin]').count(),0);
  await page.locator('[data-guide-map-note][data-map-presentation="cave-arrival"]').waitFor({state:'attached'});
 };
 try{
  await open();await page.evaluate(({source,dest,prior,detect})=>{
   const a=V5Routes.find(r=>r.id===source),b=V5Routes.find(r=>r.id===dest),run=V5Challenge.newRun({id:'synthetic-direct',name:'Synthetic cave',at:Date.now()-60000,mode:'completion'});let h=[],at=run.startedAt+100;
   const mark=(r,kind,key,result)=>h=V5StoryEvidence.record(h,run,r,V5RouteTools,V5Challenge,{kind,objective:key,result,stage:'story',actionCompleted:true,at:at++,confirmed:true,evidence:'Synthetic local test only'});
   for(const t of a.trainers)mark(a,'trainer-victory',JSON.stringify([a.id,'trainers',t.id]),'victory');
   for(const i of a.items.filter(i=>JSON.stringify([a.id,'items',i.id])!==prior))mark(a,'item-collected',JSON.stringify([a.id,'items',i.id]));
   V().drafts.challengeV5={run,area:source,quickStart:true};V().drafts.storyEvidenceV5=h;save();
  },{source,dest,prior,detect});
  await continueRun();assert.equal((await query()).get('goal'),prior,await page.locator('.guide-next').innerText());await page.locator('[data-guide-confirm]').click();
  await page.waitForFunction(k=>V().drafts.storyEvidenceV5.some(x=>x.objective===k&&x.kind==='item-collected'),prior);
  let q=await query();assert.equal(q.get('nextExit'),'Wellspring Cave',await page.locator('.guide-next').innerText());assert.equal(q.get('fromGoal'),prior);
  await walk('24.5,14.5','11.5,14.5');const before=await progress();
  const edge=page.locator('[data-playthrough-open-area="'+dest+'"]');await edge.waitFor();assert.equal(await edge.getAttribute('data-guide-arrival'),forward);await edge.click();
  await checkRescue();assert.equal(await progress(),before);console.log(width,'actual Guide forward handoff and cave cue');
  await open();await continueRun();await checkRescue();assert.equal(await progress(),before);console.log(width,'reload retains cave cue');
  // The test run uses explicit synthetic observations for the other cave
  // completion rows. The last exact pickup is confirmed via the real UI.
  await page.evaluate(({dest,detect})=>{
   const d=V().drafts,r=V5Routes.find(x=>x.id===dest),run=d.challengeV5.run;let h=d.storyEvidenceV5,at=Date.now()-500;
   const mark=(kind,key,result)=>h=V5StoryEvidence.record(h,run,r,V5RouteTools,V5Challenge,{kind,objective:key,result,stage:'story',actionCompleted:true,at:at++,confirmed:true,evidence:'Synthetic local test only'});
   const active=(kind,id)=>{const v=V5Challenge.storyGuideTarget(run,r,kind,id);return !v||v.state==='active';};
   for(const t of r.trainers.filter(t=>active('trainers',t.id)))mark('trainer-victory',JSON.stringify([r.id,'trainers',t.id]),'victory');
   for(const i of r.items.filter(i=>JSON.stringify([r.id,'items',i.id])!==detect&&active('items',i.id)))mark('item-collected',JSON.stringify([r.id,'items',i.id]));
   const action=V5Challenge.guideActionOptions(r)[0];mark('story-action',action.key,action.result);
   d.storyEvidenceV5=h;save();
  },{dest,detect});
  await open();await continueRun();q=await query();assert.equal(q.get('goal'),detect,await page.locator('.guide-next').innerText());
  await page.locator('[data-guide-confirm]').click();await page.waitForFunction(k=>V().drafts.storyEvidenceV5.some(x=>x.objective===k&&x.kind==='item-collected'),detect);
  q=await query();assert.equal(q.get('nextExit'),'Route 3',await page.locator('.guide-next').innerText());assert.equal(q.get('fromGoal'),detect);await walk('27.5,8.5','27.5,4.5');
  const reverseButton=page.locator('[data-playthrough-open-area="'+source+'"]');assert.equal(await reverseButton.getAttribute('data-guide-arrival'),reverse);
  const snapshot=await progress();console.log(width,'confirmed cave pickup and reverse departure');
  // Test both arrival item directions and an exact rescue cue separately.
  const item={guide:'1',region:'Unova',area:'Wellspring Cave',goal:detect,arrivalFrom:'Route 3',arrivalGoal:forward};
  await mapQuery(item);await walk('27.5,4.5','27.5,8.5');
  await mapQuery({guide:'1',region:'Unova',area:'Route 3',goal:prior,arrivalFrom:'Wellspring Cave',arrivalGoal:reverse});await walk('11.5,14.5','24.5,14.5');
  for(const failure of ['missingMesh','blocked','duplicate','stalePair','wrongFloor','oneWay','conditional','missingSize','missingCanonical','wrongItem','conditionalPickup','competingPrior']){
   catalog=await generatedFixture();alterRef=null;const g=R.reviewedGuideDirect(catalog,'Route 3','Wellspring Cave'),v=g.destination.v;
   if(failure==='missingMesh')delete v.referenceWalks;
   if(failure==='blocked')v.markers.push({type:'actor',key:'blocker',x:27.5/32,y:6.5/32});
   if(failure==='duplicate')v.referenceWalks.push(v.referenceWalks[0]);
   if(failure==='stalePair')g.first.m.arrivalKey='bad';
   if(failure==='wrongFloor'){const i=v.markers.findIndex(m=>m.key==='324:actor:7'),m=v.markers.splice(i,1)[0];g.destination.area.views.find(w=>w.zone===325).markers.push(m);}
   if(failure==='oneWay')g.first.m.oneWay=true;
   if(failure==='conditional')g.first.m.conditional=true;
   if(failure==='missingSize')delete g.first.m.nativeUnitPortal;
   if(failure==='missingCanonical')alterRef=r=>({...r,guideDirectExits:[]});
   if(failure==='conditionalPickup')v.markers.find(m=>m.key==='324:actor:7').conditional=true;
   const params={...item,case:failure,...(failure==='wrongItem'?{goal:JSON.stringify([dest,'items','ether'])}:{}),...(failure==='competingPrior'?{hasPrior:'1'}:{})};
   await mapQuery(params);
   await frame().locator('[data-connection-pin="324:99"]').waitFor({state:'attached'});
   assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);assert.equal(await progress(),snapshot);console.log(width,'direct arrival rejected',failure);
  }
  // Wrong reciprocal geometry cannot produce an entrance cue or a
  // source direct-exit instruction pin, even if ordinary map connections exist.
  catalog=await generatedFixture();alterRef=r=>({...r,guideDirectExits:[]});
  await mapQuery({...item,goal:rescue,case:'missing-canonical-cue'});await frame().locator('[data-connection-pin="324:99"]').waitFor({state:'attached'});assert.equal(await frame().locator('[data-guide-cave-arrival],#guideReferenceCorridor,[data-guide-objective-pin]').count(),0);
  alterRef=null;
  await mapQuery({guide:'1',region:'Unova',area:'Route 3',nextExit:'Wellspring Cave',case:'no-prior'});await frame().locator('#guideNextMapPin').waitFor({state:'attached'});assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);
  catalog=await generatedFixture();R.reviewedGuideDirect(catalog,'Route 3','Wellspring Cave').first.m.arrivalKey='bad';
  await mapQuery({...item,goal:rescue,case:'invalid-cue'});await frame().locator('[data-connection-pin="324:99"]').waitFor({state:'attached'});assert.equal(await frame().locator('[data-guide-cave-arrival],#guideReferenceCorridor,[data-guide-objective-pin]').count(),0);
  await mapQuery({guide:'1',region:'Unova',area:'Route 3',nextExit:'Wellspring Cave',fromGoal:prior,hasPrior:'1'});await frame().locator('[data-connection-pin="321:99"]').waitFor({state:'attached'});assert.equal(await frame().locator('#guideNextMapPin,#guideReferenceCorridor').count(),0);
  assert.equal(await progress(),snapshot);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log(width,'direct cave Guide and twelve fail-closed variants passed');
 }finally{await context.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
