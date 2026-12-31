'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{fixture,generatedFixture}=require('./unova-gate-arrival-fixtures.cjs'),R=require('../v5-guide-arrival-references.js');
const password='synthetic-unova-gate-test',source='unova:accumula-town',dest='unova:route-2',key=JSON.stringify([source,'exits','handoff:'+dest]),target=JSON.stringify([dest,'items','mom-shoes']),storage='mmo-companion-guide-arrival-v1';
async function check(browser,origin,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});page.setDefaultTimeout(16000);
 let catalog=fixture();
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(['/api/unova-map/current/release','/api/unova-map/current/catalog'].includes(u.pathname))return r.fulfill({status:404});
  if(u.pathname==='/api/unova-map/v122/catalog')return r.fulfill({json:catalog});
  if(u.pathname.startsWith('/api/unova-map/v122/image/'))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#709b67"/></svg>'});
  return r.continue();
 });
 const open=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready')};
 const continueRun=async()=>{await page.evaluate(()=>go('Adventure','Playthrough'));const b=page.getByRole('button',{name:'Continue',exact:true});if(await b.count())await b.click();await page.locator('.guide-map-frame iframe').waitFor()};
 const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.storyEvidenceV5||[],V().routeChecksV5||{},V().drafts.challengeV5.run]));
 const frame=()=>page.frameLocator('.guide-map-frame iframe');
 const query=async()=>new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 const checkArrival=async(wantsHint,wantsPin)=>{
  const q=await query();assert.equal(q.get('goal'),target,await page.locator('.guide-next').innerText());assert.equal(q.get('arrivalFrom'),wantsHint?'Accumula Town':null);assert.equal(q.get('arrivalGoal'),wantsHint?key:null);
  try{await frame().locator('[data-guide-room-reference]').waitFor({state:'attached'})}catch(e){console.log('query',q.toString(),'frame url',page.frames().map(f=>f.url()),'body',await frame().locator('body').innerText().catch(()=>''));throw e};assert.equal(await frame().locator('[data-guide-gate-arrival]').count(),wantsPin?1:0);assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);assert.equal(await frame().locator('[data-guide-objective-pin]').count(),0);
  if(wantsPin){assert.match(await frame().locator('[data-guide-gate-arrival]').getAttribute('aria-label'),/not Mom/);await page.locator('[data-guide-map-note][data-map-presentation="gate-arrival"]').waitFor({state:'attached'});}
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log(width,'arrival hint',wantsHint,'gate cue',wantsPin);
 };
 try{
  await open();await page.evaluate(source=>{V().drafts.challengeV5={run:V5Challenge.newRun({id:'unova-gate-reload',name:'Synthetic gate test',at:Date.now()-60000,mode:'story'}),area:source,quickStart:true};save()},source);
  const before=await progress();assert.equal(await page.evaluate(({dest,key})=>window.v5OpenRunArea(dest,{arrival:key}),{dest,key}),true);
  await checkArrival(true,true);assert.equal(await progress(),before);
  const stored=await page.evaluate(storage=>sessionStorage.getItem(storage),storage);assert(stored);assert.equal(JSON.parse(stored).hint.key,key);
  await open();await continueRun();await checkArrival(true,true);assert.equal(await progress(),before);
  if(width===390){
   for(const mutate of [m=>m.oneWay=true,m=>m.conditional=true,m=>m.arrivalKey='stale']){
    catalog=fixture();mutate(R.reviewedGuideGate(catalog,'Accumula Town','Route 2').entry.m);await open();await continueRun();await checkArrival(true,false);
   }
   catalog=fixture();await page.evaluate(({stored,storage})=>{const h=JSON.parse(stored);h.hint.at=Date.now()+360000;sessionStorage.setItem(storage,JSON.stringify(h))},{stored,storage});await open();await continueRun();await checkArrival(false,false);
  }
  catalog=fixture();await page.evaluate(({source,dest,key})=>{window.v5OpenRunArea(source);window.v5OpenRunArea(dest,{arrival:key})},{source,dest,key});await checkArrival(true,true);
  await page.evaluate(({source,dest})=>{window.v5OpenRunArea(source);window.v5OpenRunArea(dest)},{source,dest});await checkArrival(false,false);assert.equal(await progress(),before);
  // All four directed gate passages: actual native map, exact reviewed doors,
  // and synthetic mesh. No line if the path is missing or the gate is stale.
  const mapQuery=async params=>{
   const q=new URLSearchParams(params).toString();await page.locator('.guide-map-frame iframe').evaluate((f,q)=>{f.src='/unova-local-review.html?'+q},q);
   await page.waitForFunction(q=>{const f=document.querySelector('.guide-map-frame iframe');return f?.contentWindow?.location.search==='?'+q&&f.contentDocument?.readyState!=='loading'},q);
  };
  for(const spec of R.unovaGates)for(const reverse of [false,true]){
   catalog=fixture();const [a,b]=reverse?[spec[3],spec[0]]:[spec[0],spec[3]],g=R.reviewedGuideGate(catalog,a[0],b[0]);
   await mapQuery({guide:'1',region:'Unova',area:a[0],nextExit:b[0]});
   await frame().locator('#guideNextMapPin').waitFor({state:'attached'});assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);
   await frame().locator('[data-connection-pin="'+g.first.m.key+'"]').click();
   await frame().locator('#guideReferenceCorridor').waitFor({state:'attached'});
   const pts=(await frame().locator('#guideReferenceCorridor polyline').first().getAttribute('points')).split(' ');
   assert.equal(pts[0],(g.entry.m.x*32)+',3.5');assert.equal(pts.at(-1),(g.second.m.x*32)+',3.5');
   assert.match(await frame().locator('#guideReferenceCorridor').getAttribute('aria-label'),/not verified/);
   await frame().locator('[data-connection-pin="'+g.second.m.key+'"]').click();await frame().locator('[data-connection-pin="'+g.destination.m.key+'"]').waitFor({state:'attached'});assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);console.log(width,'gate corridor',a[0],'to',b[0]);
  }
  catalog=await generatedFixture();
  const pickup={guide:'1',region:'Unova',area:'Route 2',goal:JSON.stringify([dest,'items','west-potion']),arrivalFrom:'Accumula Town',arrivalGoal:key};
  await mapQuery(pickup);await frame().locator('[data-guide-objective-pin]').waitFor({state:'attached'});await frame().locator('#guideReferenceCorridor').waitFor({state:'attached'});
  assert.match(await frame().locator('#guideReferenceCorridor').getAttribute('aria-label'),/not verified/);
  for(const change of ['noMesh','stale','prior','blocked','duplicate']){
   catalog=await generatedFixture();const g=R.reviewedGuideGate(catalog,'Accumula Town','Route 2');
   if(change==='noMesh')delete g.destination.v.referenceWalks;if(change==='stale')g.entry.m.arrivalKey='stale';
   if(change==='blocked')g.destination.v.markers.push({key:'new-actor',type:'actor',x:20.5/32,y:39.5/32});
   if(change==='duplicate')g.destination.v.referenceWalks.push(g.destination.v.referenceWalks[0]);
   await mapQuery({...pickup,...(change==='prior'?{hasPrior:'1'}:{}),testCase:change});await frame().locator('[data-guide-objective-pin]').waitFor({state:'attached'});assert.equal(await frame().locator('#guideReferenceCorridor').count(),0);console.log(width,'pickup path rejected',change);
  }
  assert.deepEqual(errors,[]);console.log(width,'exact Guide arrival, reload, direct jump and four directed synthetic gate corridors passed');
 }finally{await context.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
