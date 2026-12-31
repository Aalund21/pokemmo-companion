'use strict';
// Real private-beta UI with synthetic pinned original-map sections. No saves or
// private game data are read. Test the same explicit handoff across reloads.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const {createServer}=require('../beta-server.cjs'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
const refs=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
const source='sinnoh:route-203',dest='sinnoh:oreburgh-gate',key=JSON.stringify([source,'exits','handoff:'+dest]),target=JSON.stringify([dest,'items','rock-smash']);
const storage='mmo-companion-guide-arrival-v1',region='CPUE',release='a'.repeat(64),from='344',to='258';
const route=refs('Route 203','Sinnoh'),goal=Q.guideObjectiveDescriptor(refs('Oreburgh Gate','Sinnoh'),target),arrival=Q.guideObjectiveDescriptor(route,key);
assert(goal&&arrival);
const raw=R.regionalActorRecords.find(r=>r.code===region&&r.section===to&&r.key==='o10');
const marker=R.regionalMarkerAnnotation(region,to,{...raw,movement:15,nativeRecordedFacing:'south'});
const directory={unit:32,names:{[from]:'Route 203',[to]:'Oreburgh Gate · 1F'},groups:{'Route 203':[from],'Oreburgh Gate':[to]}};
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
function room(bounds,markers){const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h,image:'terrain'}],markers}}
const sections={[from]:room([6,23,8,24],[arrival.goal]),[to]:room([0,0,1,1],[arrival.reciprocal,marker])};
async function test(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
 page.on('pageerror',err=>{errors.push(err.stack);console.error('PAGE ERROR',err.stack)});page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/api/incremental-map/v1/current/'+region)return r.fulfill({json:{schema:1,region,release,payload:directory}});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','BPRE','BPEE','IPKE']}});
  const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/([0-9]+)$/)?.[1];
  if(id&&sections[id])return r.fulfill({json:{schema:1,region,release,sectionId:id,payload:{region,sectionId:id,section:sections[id],images:{terrain:image},sprites:{}}}});
  return r.continue();
 });
 const open=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});};
 const query=async()=>new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.storyEvidenceV5||[],V().routeChecksV5||{},V().drafts.challengeV5.run]));
 const continueRun=async()=>{await page.evaluate(()=>go('Adventure','Playthrough'));const b=page.getByRole('button',{name:'Continue',exact:true});if(await b.count())await b.click();await page.locator('.guide-map-frame iframe').waitFor();};
 const checkRoute=async(expected)=>{
  const q=await query();assert.equal(q.get('goal'),target,await page.locator('.guide-next').innerText());
  assert.equal(q.get('arrivalFrom'),expected?'Route 203':null);assert.equal(q.get('arrivalGoal'),expected?key:null);
  const frame=page.frameLocator('.guide-map-frame iframe');await frame.locator('[data-guide-objective-pin]').waitFor({timeout:15000});
  if(expected)await frame.locator('[data-guide-reference-path]').waitFor({timeout:15000});
  else assert.equal(await frame.locator('[data-guide-reference-path]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 };
 try{
  console.log(width,'opening exact handoff');await open();await page.evaluate(source=>{V().drafts.challengeV5={run:V5Challenge.newRun({id:'arrival-reload',name:'Synthetic reload',at:Date.now()-60000,mode:'story'}),area:source,quickStart:true};save()},source);
  const before=await progress();
  assert.equal(await page.evaluate(({dest,key})=>window.v5OpenRunArea(dest,{arrival:key}),{dest,key}),true);
  await checkRoute(true);assert.equal(await progress(),before);
  const stored=await page.evaluate(storage=>sessionStorage.getItem(storage),storage);assert.ok(stored);assert.equal(JSON.parse(stored).hint.key,key);
  // The hint is not exported with the profile or used as completion evidence.
  assert.equal(await page.evaluate(storage=>JSON.stringify(state).includes(storage),storage),false);
  await open();await continueRun();await checkRoute(true);assert.equal(await progress(),before);console.log(width,'reload retained path');
  // A successful mark clears the hint; undo must not resurrect the entrance.
  await page.locator('[data-guide-confirm]').click();await page.waitForFunction(storage=>sessionStorage.getItem(storage)===null,storage);
  const undo=page.locator('[data-guide-page]').first();
  // Legacy private guide controls used to share the same data-guide-page
  // attribute. Without an import they threw; with one they remounted the map.
  await page.evaluate(hasImport=>{window.testArrivalFrame=document.querySelector('.guide-map-frame iframe');if(hasImport){privateGuide={regions:Object.fromEntries(regions.map(r=>[r,[{title:'Synthetic first',steps:[]},{title:'Synthetic second',steps:[]}]]))};guideSection=0;}},width===390);
  if(await undo.isEnabled())await undo.click();
  assert.equal(await page.evaluate(()=>window.testArrivalFrame===document.querySelector('.guide-map-frame iframe')),true,'browsing a Guide page keeps the current map camera mounted');
  if(width===390)assert.equal(await page.evaluate(()=>guideSection),0,'legacy walkthrough did not move');
  const undoMark=page.locator('[data-guide-undo]');await undoMark.waitFor();await undoMark.click();
  await checkRoute(false);console.log(width,'mark and undo cleared path');
  // Starting a new arrival in the same tab is valid, but direct non-handoff
  // navigation clears it. Going back does not recreate it.
  await page.evaluate(({source,dest,key})=>{window.v5OpenRunArea(source);window.v5OpenRunArea(dest,{arrival:key});},{source,dest,key});await checkRoute(true);
  await page.evaluate(({source,dest})=>{window.v5OpenRunArea(source);window.v5OpenRunArea(dest);},{source,dest});await checkRoute(false);
  assert.equal(await page.evaluate(storage=>sessionStorage.getItem(storage),storage),null);
  // Challenge run or profile mismatch (including a cloned run id) cannot borrow a route.
  for(const mutate of width===390?['profile','startedAt','runId','area','key','future']:[]){
   await page.evaluate(({stored,storage,mutate})=>{const h=JSON.parse(stored);if(mutate==='profile')h.profile='different trainer';if(mutate==='startedAt')h.startedAt--;if(mutate==='runId')h.hint.runId='different run';if(mutate==='area')h.hint.area='sinnoh:route-201';if(mutate==='key')h.hint.key='incorrect';if(mutate==='future')h.hint.at=Date.now()+360000;sessionStorage.setItem(storage,JSON.stringify(h));},{stored,storage,mutate});
   await open();await continueRun();await checkRoute(false);console.log(width,'rejected',mutate);
  }
  // Invalid session data must not prevent Guide opening.
  if(width===390){await page.evaluate(storage=>sessionStorage.setItem(storage,'{malformed'),storage);await open();await continueRun();await checkRoute(false);}
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
}
(async()=>{const password='synthetic-private-test-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await test(browser,origin,password,width);console.log(name,width,'arrival reference restored after reload; mark/undo, direct navigation, bad scope and malformed data fail closed')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
