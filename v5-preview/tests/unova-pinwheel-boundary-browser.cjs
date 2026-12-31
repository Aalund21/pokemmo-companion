'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{generatedFixture}=require('./unova-pinwheel-boundary-fixtures.cjs'),R=require('../v5-guide-arrival-references.js');
const password='synthetic-pinwheel-boundary-test',source='unova:nacrene-city',dest='unova:pinwheel-forest',prior=JSON.stringify([source,'items','ultra']),detect=JSON.stringify([dest,'items','super1']),rescue=JSON.stringify([dest,'npcs','interaction:unova:wellspring-cave:cheren-rescue-dialogue']),forward=JSON.stringify([source,'exits','handoff:'+dest]),reverse=JSON.stringify([dest,'exits','handoff:'+source]);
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
 const walk=async(first,last)=>{
  await frame().locator('#guideReferenceCorridor').waitFor({state:'attached'});
  const points=(await frame().locator('#guideReferenceCorridor polyline').first().getAttribute('points')).split(' ');
  assert.equal(points[0],first);assert.equal(points.at(-1),last);assert.match(await frame().locator('#guideReferenceCorridor').getAttribute('aria-label'),/not verified/);
 };
 try{
  await open();await page.evaluate(({source,prior})=>{
   const a=V5Routes.find(r=>r.id===source),run=V5Challenge.newRun({id:'synthetic-boundary',name:'Synthetic boundary',at:Date.now()-60000,mode:'completion'});let h=[],at=run.startedAt+100;
   const mark=(r,kind,key,result)=>h=V5StoryEvidence.record(h,run,r,V5RouteTools,V5Challenge,{kind,objective:key,result,stage:'story',actionCompleted:true,at:at++,confirmed:true,evidence:'Synthetic local test only'});
   for(const t of a.trainers)mark(a,'trainer-victory',JSON.stringify([a.id,'trainers',t.id]),'victory');
   const groups=new Set();for(const i of a.items.filter(i=>JSON.stringify([a.id,'items',i.id])!==prior&&!i.repeat&&!i.identityUnknown&&!i.stageUnresolved&&!i.reportedUnavailable&&(!V5Challenge.storyGuideTarget(run,a,'items',i.id)||V5Challenge.storyGuideTarget(run,a,'items',i.id).state==='active'))){if(i.choiceGroup&&groups.has(i.choiceGroup))continue;if(i.choiceGroup)groups.add(i.choiceGroup);mark(a,'item-collected',JSON.stringify([a.id,'items',i.id]));}
   const gym=V5Challenge.guideActionOptions(a).find(x=>x.key.includes('nacrene-basic-badge'));mark(a,'story-action',gym.key,gym.result);
   V().drafts.challengeV5={run,area:source,quickStart:true};V().drafts.storyEvidenceV5=h;save();
  },{source,prior});
  await continueRun();
  assert.equal((await query()).get('goal'),prior,await page.locator('.guide-next').innerText());
  await page.locator('[data-guide-confirm]').click();await page.waitForFunction(k=>V().drafts.storyEvidenceV5.some(x=>x.objective===k&&x.kind==='item-collected'),prior);
  let q=await query();assert.equal(q.get('nextExit'),'Pinwheel Forest',await page.locator('.guide-next').innerText());assert.equal(q.get('fromGoal'),prior);
  await walk('23.5,8.5','0.5,6.5');
  await frame().locator('[data-guide-boundary]').waitFor({state:'attached'});assert.equal(await frame().locator('[data-connection-pin^="guide-boundary"]').count(),0);
  const before=await progress();
  await open();await continueRun();await walk('23.5,8.5','0.5,6.5');assert.equal(await progress(),before);
  const edge=page.locator('[data-playthrough-open-area="'+dest+'"]');await edge.waitFor();assert.equal(await edge.getAttribute('data-guide-arrival'),forward);await edge.click();
  assert.equal(await progress(),before);console.log(width,'actual Guide forward handoff');
  // Test the two scoped manual pickup arrival references and reverse departure
  // in the actual authenticated Guide iframe, with no further progress changes.
  const item={guide:'1',region:'Unova',area:'Pinwheel Forest',goal:detect,arrivalFrom:'Nacrene City',arrivalGoal:forward};
  await mapQuery(item);await walk('31.5,6.5','28.5,6.5');
  await mapQuery({guide:'1',region:'Unova',area:'Nacrene City',goal:prior,arrivalFrom:'Pinwheel Forest',arrivalGoal:reverse});await walk('0.5,6.5','23.5,8.5');
  await mapQuery({guide:'1',region:'Unova',area:'Pinwheel Forest',nextExit:'Nacrene City',fromGoal:detect,hasPrior:'1'});await walk('28.5,6.5','31.5,6.5');
  const boundaryQuery={guide:'1',region:'Unova',area:'Nacrene City',nextExit:'Pinwheel Forest'};
  await mapQuery(boundaryQuery);await frame().locator('[data-guide-boundary]').waitFor({state:'attached'});
  assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);
  await page.locator('[data-guide-map-note][data-map-presentation="boundary"]').waitFor({state:'attached'});
  for(const failure of ['missingMesh','blocked','duplicate','stalePair','wrongFloor','missingCanonical','competingPrior','conditionalPickup']){
   catalog=await generatedFixture();alterRef=null;const g=R.reviewedGuideDirect(catalog,'Nacrene City','Pinwheel Forest'),v=g.destination.v;
   if(failure==='missingMesh')delete v.referenceWalks;
   if(failure==='blocked')v.markers.push({type:'actor',key:'blocker',x:30.5/32,y:6.5/32});
   if(failure==='duplicate')v.referenceWalks.push(v.referenceWalks[0]);
   if(failure==='stalePair')g.first.m.arrivalKey='bad';
   if(failure==='wrongFloor'){const i=v.markers.findIndex(m=>m.key==='154:interactable:1'),m=v.markers.splice(i,1)[0];g.destination.area.views.find(w=>w.zone===155).markers.push(m);}
   if(failure==='missingCanonical')alterRef=r=>({...r,guideDirectExits:[]});
   if(failure==='conditionalPickup')v.markers.find(m=>m.key==='154:interactable:1').conditional=true;
   await mapQuery({...item,case:failure,...(failure==='competingPrior'?{hasPrior:'1'}:{})});
   await frame().getByText(/rendered pixels/).waitFor({state:'attached'});
   assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);assert.equal(await progress(),before);console.log(width,'boundary arrival rejected',failure);
  }
  catalog=await generatedFixture(d=>d.candidateNavigation.seams=[]);alterRef=null;
  await mapQuery({...boundaryQuery,case:'missing-seam'});await frame().getByText(/rendered pixels/).waitFor({state:'attached'});
  assert.equal(await frame().locator('[data-guide-boundary],#guideReferenceCorridor').count(),0);
  // The actual inner forest encounter reference must not turn into an outer
  // entrance walking line even when the exact outer boundary is available.
  catalog=await generatedFixture();
  const inner=await page.evaluate(()=>{const r=V5Routes.find(r=>r.id==='unova:pinwheel-forest');return JSON.stringify([r.id,'trainers',r.trainers.find(t=>t.id.endsWith(':grunt1')).id]);});
  await mapQuery({...item,goal:inner,case:'inner-story'});await frame().getByText(/rendered pixels/).waitFor({state:'attached'});
  assert.equal(await frame().locator('#guideReferenceCorridor,[data-guide-boundary]').count(),0);
  await frame().locator('[data-guide-room-reference]').waitFor({state:'attached'});
  await mapQuery({map:'1',region:'Unova',area:'Nacrene City',case:'normal-map'});await frame().getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await frame().locator('[data-guide-boundary],[data-connection-pin^="guide-boundary"]').count(),0);
  assert.equal(await progress(),before);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log(width,'boundary references, no fabricated inner scene, eight fail-closed variants passed');
 }finally{await context.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
