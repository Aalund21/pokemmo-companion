'use strict';
// Full Guide -> authenticated reference endpoint -> embedded native viewer.
// Synthetic source metadata independent of Guide descriptors; no real profile.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{cases,fixture}=require('./sinnoh-shared-scene-trigger-fixtures.cjs'),scenario=require('./sinnoh-guide-scenario.json');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const release='a'.repeat(64),region='CPUE',pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const sprite={src:pixel,w:16,h:16};
const fixtureRows=cases.map(x=>({...x,...fixture(x)}));
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];
 let invalid=null;
 page.on('pageerror',e=>errors.push(e.stack));page.on('dialog',d=>d.accept());
 const directory={unit:32,names:{3:'Jubilife City',220:'Spear Pillar · section 220'},groups:{'Jubilife City':['3'],'Spear Pillar':['220']}};
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/api/incremental-map/v1/current/CPUE')return r.fulfill({json:{schema:1,region,release,payload:directory}});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const section=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/(3|220)$/)?.[1];
  if(section){
   let markers=fixtureRows.filter(f=>f.section===section).flatMap(f=>[...f.actors,f.trigger]);
   if(invalid==='script')markers=markers.map(m=>m.type==='coordinate'?{...m,script:99}:m);
   if(invalid==='missingActor')markers=markers.filter(m=>m.key!=='o18');
   const bounds=section==='3'?[5,23,6,24]:[0,0,2,2],cells=section==='3'?[{x:5,z:23}]:[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}];
   const payload={region,sectionId:section,section:{bounds,cells,complete_terrain:true,markers},images:{},sprites:{[region]:{124:sprite,125:sprite,121:sprite,123:sprite}}};
   return r.fulfill({json:{schema:1,release,region,sectionId:section,payload}});
  }
  return r.continue();
 });
 const open=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});};
 const resume=async()=>{await page.evaluate(()=>go('Adventure','Playthrough'));const b=page.getByRole('button',{name:'Continue',exact:true});if(await b.count())await b.click();await page.locator('.guide-map-frame iframe').waitFor();};
 const snapshot=()=>page.evaluate(()=>({run:V().drafts.challengeV5.run.id,marks:(V().drafts.storyEvidenceV5||[]).map(x=>x.objective)}));
 async function seed(area,objective){
  await open();
  await page.evaluate(({area,objective,scenario})=>{
   const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools;
   const refs=new Map([...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates].map(x=>[x.id,x]));
   let run=C.newRun({id:'synthetic-'+area,name:'Synthetic Sinnoh scene',mode:'story',progression:'flexible',at:Date.now()-600000}),h=[],t=run.startedAt;
   for(const e of scenario){
    if(e.id===objective)break;
    if(e.action==='handoff')continue;
    const route=V5Routes.find(r=>r.id==='sinnoh:'+e.area);
    if(e.action==='visit'){run=C.recordStoryGuideVisit(run,route,{stage:e.id,at:++t,confirmed:true,evidence:'Synthetic prior visit'});continue;}
    const ref=refs.get(e.id),target=ref.targets[e.index],key=target?JSON.stringify([route.id,...target]):JSON.stringify([route.id,'guide-action',e.id]);
    h=A.record(h,run,route,R,C,{objective:key,at:++t,confirmed:true,evidence:'Synthetic prior observation',kind:target?target[0]==='trainers'?'trainer-victory':'item-collected':'story-action',result:target?.[0]==='trainers'?'victory':C.guideActionTarget(route,key)?.result??null,stage:target?.[0]==='trainers'?'story':null,actionCompleted:true});
   }
   V().drafts.storyEvidenceV5=h;V().drafts.challengeV5={run,area,quickStart:true};save();
  },{area,objective,scenario});await resume();
 }
 async function check(c,expected,priorSame=false){
  const iframe=page.locator('.guide-map-frame iframe'),parent=page.locator('[data-guide-map-note]');
  const q=new URL(await iframe.getAttribute('src'),origin).searchParams;
  assert.equal(q.get('area'),c.area);assert.equal(q.get('region'),'Sinnoh');assert.equal(q.get('guide'),'1');
  assert.equal(q.get('goal').includes(c.room)||c.room==='jubilife-galactic-scene'&&q.get('goal').includes('grunt-'),true,await page.locator('.guide-next').innerText());
  const frame=page.frameLocator('.guide-map-frame iframe'),band=frame.locator('[data-guide-scene-trigger]');
  await frame.locator('[data-guide-scene-appearance]').first().waitFor({timeout:20000});
  await parent.evaluate((e,s)=>new Promise((resolve,reject)=>{if(e.dataset.mapPresentation===s)return resolve();const o=new MutationObserver(()=>{if(e.dataset.mapPresentation===s){clearTimeout(t);o.disconnect();resolve()}});o.observe(e,{attributes:true});const t=setTimeout(()=>{o.disconnect();reject(Error('expected '+s+' got '+e.dataset.mapPresentation+' '+e.textContent))},10000)}),expected);
  assert.equal(await band.count(),expected==='trigger'?1:0);
  if(expected==='trigger'){
   const [_k,_s,_v,_val,x,z,w,h]=c.coords,offset=c.section==='3'?[160,736]:[0,0];
   assert.equal(Number(await band.getAttribute('x')),x-offset[0]+.1);assert.equal(Number(await band.getAttribute('y')),z-offset[1]+.1);
   assert.ok(Math.abs(Number(await band.getAttribute('width'))-(w-.2))<1e-9);assert.ok(Math.abs(Number(await band.getAttribute('height'))-(h-.2))<1e-9);
  }
  if(priorSame)await frame.getByText(/Continue the same recorded encounter; no second approach tile/).waitFor();
  assert.equal(await frame.locator('[data-guide-objective-pin]').count(),0);assert.equal(await frame.locator('[data-guide-reference-path]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 async function mark(key){const before=await snapshot();await page.locator('[data-guide-confirm]').click();await page.waitForFunction(key=>(V().drafts.storyEvidenceV5||[]).some(x=>x.objective===key),key);const after=await snapshot();assert.equal(after.marks.length,before.marks.length+1);assert.equal(after.marks.at(-1),key);return after;}
 try{
  for(const [c,objective] of [[cases[0],'jubilife-galactic'],[cases[1],'spear-grunts']]){
   await seed(c.route,objective);await check(c,'trigger');
   if(width===390&&c.section==='3'){
    for(const bad of ['script','missingActor']){invalid=bad;await open();await resume();await check(c,'scene');}
    invalid=null;await open();await resume();await check(c,'trigger');
   }
   let saved=await mark(JSON.stringify([c.route,...c.keys[0]]));
   await check(c,'scene',true);
   await open();await resume();await check(c,'scene',true);assert.deepEqual(await snapshot(),saved);
   saved=await mark(JSON.stringify([c.route,...c.keys[1]]));
   if(c.section==='220'){
    const next=cases[2];await check(next,'trigger');await open();await resume();await check(next,'trigger');assert.deepEqual(await snapshot(),saved);
    await mark(JSON.stringify([next.route,...next.keys[0]]));await page.getByRole('button',{name:'Open Distortion World',exact:true}).waitFor();
   }else await page.getByRole('button',{name:'Open Route 204',exact:true}).waitFor();
  }
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-shared-scene-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await verify(browser,origin,password,width);console.log(name,width,'PASS Jubilife/Spear Pillar paired scenes and commander trigger')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
