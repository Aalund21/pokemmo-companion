'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{generatedFixture}=require('./unova-nacrene-gym-fixtures.cjs');
const password='synthetic-nacrene-gym',source='unova:nacrene-city',prior=JSON.stringify([source,'trainers','npc:unova:nacrene-city:n']),leader=JSON.stringify([source,'trainers','npc:unova:nacrene-city:gym-leader-lenora']);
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
  await page.waitForFunction(q=>{const f=document.querySelector('.guide-map-frame iframe');try{return f?.contentWindow?.location.search==='?'+q&&f.contentDocument?.readyState!=='loading'}catch{return false}},q);
 };
 const pin=stage=>frame().locator('[data-guide-gym-door="'+stage+'"]');
 const noPath=async()=>assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);
 const queryRef={guide:'1',region:'Unova',area:'Nacrene City',goal:leader,fromGoal:prior,hasPrior:'1'};
 try{
  await open();await page.evaluate(({source,prior})=>{
   const r=V5Routes.find(x=>x.id===source),run=V5Challenge.newRun({id:'synthetic-nacrene',name:'Synthetic Nacrene',at:Date.now()-60000,mode:'story'});let h=[],at=run.startedAt+100;
   V().drafts.challengeV5={run,area:source,quickStart:true};V().drafts.storyEvidenceV5=h;save();
  },{source,prior});
  await continueRun();assert.equal((await query()).get('goal'),prior,await page.locator('.guide-next').innerText());
  await frame().locator('[data-guide-story-landmark]').waitFor({state:'attached'});
  await page.locator('[data-guide-confirm]').click();
  await page.waitForFunction(k=>V().drafts.storyEvidenceV5.some(x=>x.objective===k&&x.kind==='trainer-victory'),prior);
  const q=await query();assert.equal(q.get('goal'),leader,await page.locator('.guide-next').innerText());assert.equal(q.get('fromGoal'),prior);
  assert.match(await page.locator('.guide-step').innerText(),/lower-left → middle-left → upper-left → lower-right → middle-right/);
  await pin('museum').waitFor({state:'attached'});await noPath();await page.locator('[data-guide-map-note][data-map-presentation="gym-door"]').waitFor({state:'attached'});
  const snapshot=await progress();await open();await continueRun();await pin('museum').waitFor({state:'attached'});assert.equal(await progress(),snapshot);
  await frame().locator('[data-connection-pin="16:11"]').click();await pin('library').waitFor({state:'attached'});await noPath();
  await frame().locator('[data-connection-pin="17:99"]').click();await pin('stairs').waitFor({state:'attached'});assert.match(await pin('stairs').getAttribute('aria-label'),/only after the bookshelf puzzle/);await noPath();
  await frame().locator('[data-connection-pin="18:1"]').click();await frame().locator('[data-guide-objective-pin]').waitFor({state:'attached'});
  await frame().locator('#guideReferenceCorridor polyline').first().waitFor({state:'attached'});
  assert.equal(await frame().locator('#guideReferenceCorridor polyline').first().getAttribute('points'),'5.5,5.5 5.5,6.5 5.5,7.5 5.5,8.5 5.5,9.5');
  assert.equal(await progress(),snapshot);console.log(width,'actual N mark, source-listed bookshelf order, next museum door, north library door, basement stair and reference approach; no auto progress');
  // Stale or blocked original basement mesh never produces a dashed line.
  for(const failure of ['missingMesh','blockedMesh','staleMesh']){
   catalog=await generatedFixture();const v=catalog.areas[0].views.find(v=>v.zone===19);
   if(failure==='missingMesh')delete v.referenceWalks;
   if(failure==='blockedMesh')v.markers.push({type:'actor',key:'blocker',x:5.5/32,y:7.5/32});
   if(failure==='staleMesh'){const w=v.referenceWalks.find(w=>[w.from,w.to].includes('19:0'));w.points[2]=[6.5,7.5];}
   await mapQuery({...queryRef,case:failure});await pin('museum').waitFor({state:'attached'});
   await frame().locator('[data-connection-pin="16:11"]').click();await pin('library').waitFor({state:'attached'});
   await frame().locator('[data-connection-pin="17:99"]').click();await pin('stairs').waitFor({state:'attached'});
   await frame().locator('[data-connection-pin="18:1"]').click();await frame().locator('[data-guide-objective-pin]').waitFor({state:'attached'});
   await noPath();assert.equal(await progress(),snapshot);console.log(width,'basement path rejected',failure);
  }
  // Invalid original doors/role/unknown prior must never display the museum
  // cue or a walking line; the exact existing leader pin may still show.
  for(const failure of ['staleDoor','wrongFootprint','duplicate','conditional','wrongActor','unrelatedPrior','duplicateQuery','canonicalMissing']){
   catalog=await generatedFixture();alterRef=null;
   const a=catalog.areas[0],out=a.views.find(v=>v.zone===16),m=a.views.find(v=>v.zone===17),l=a.views.find(v=>v.zone===19);
   if(failure==='staleDoor')out.markers.find(x=>x.key==='16:11').arrivalKey='bad';
   if(failure==='wrongFootprint')m.markers.find(x=>x.key==='17:0').footprint=[1,1];
   if(failure==='duplicate')out.markers.push({...out.markers.find(x=>x.key==='16:11')});
   if(failure==='conditional')out.markers.find(x=>x.key==='16:11').conditional=true;
   if(failure==='wrongActor')l.markers.find(x=>x.key==='19:actor:0').script=99;
   if(failure==='canonicalMissing')alterRef=r=>({...r,trainers:r.trainers.filter(t=>t.id!=='npc:unova:nacrene-city:n')});
   const args={...queryRef,case:failure,...(failure==='unrelatedPrior'?{fromGoal:JSON.stringify([source,'items','ultra'])}:{})};
   if(failure==='duplicateQuery'){
    const u=new URLSearchParams(args);u.append('fromGoal',prior);await mapQuery(u);
   }else await mapQuery(args);
   await frame().getByText(/rendered pixels/).waitFor({state:'attached'});
   assert.equal(await frame().locator('[data-guide-gym-door]').count(),0);await noPath();assert.equal(await progress(),snapshot);console.log(width,'museum cue rejected',failure);
  }
  // A missing/changed north doorway does not disable the reviewed museum
  // reference. No line or next-door marker is fabricated inside.
  alterRef=null;catalog=await generatedFixture(d=>delete d.nativeWarps.records['17:99']);
  await mapQuery({...queryRef,case:'missing-library'});await pin('museum').waitFor({state:'attached'});
  await frame().locator('[data-connection-pin="16:11"]').click();await frame().getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await frame().locator('[data-guide-gym-door]').count(),0);await noPath();
  catalog=await generatedFixture(d=>d.nativeWarps.records['18:1'].conditional=true);
  await mapQuery({...queryRef,case:'conditional-stairs'});await pin('museum').waitFor({state:'attached'});
  await frame().locator('[data-connection-pin="16:11"]').click();await pin('library').waitFor({state:'attached'});await frame().locator('[data-connection-pin="17:99"]').click();
  await frame().getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await frame().locator('[data-guide-gym-door]').count(),0);await noPath();
  catalog=await generatedFixture();
  await mapQuery({map:'1',region:'Unova',area:'Nacrene City',case:'normal-map'});await frame().getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await frame().locator('[data-guide-gym-door]').count(),0);
  assert.equal(await progress(),snapshot);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log(width,'eight rejected museum cues, missing library, conditional stairs and ordinary Map passed');
 }finally{await context.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
