'use strict';
// Exercise the actual Guide and embedded map, not a manually mounted viewer.
// Independent, minimal synthetic original-event fixture (no game assets):
// https://github.com/pret/pokeplatinum/blob/e57ce1b02786345c7f8f21adde44befb5820a96d/res/field/maps/floaroma_meadow/events.json
// This does not verify the current PokeMMO state, traversal or native release.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const area='sinnoh:floaroma-meadow',section='256',region='CPUE',release='a'.repeat(64);
const directory={unit:32,names:{256:'Floaroma Meadow · section 256'},groups:{'Floaroma Meadow':['256']}};
const actors=[
 {key:'o0',type:'object',script:3,graphics:124,x:12,z:47},
 {key:'o1',type:'object',script:4,graphics:124,x:13,z:47},
 {key:'o2',type:'object',script:5,graphics:15,x:12,z:46}
];
const trigger={key:'c0',type:'coordinate',script:2,variable:16617,value:0,x:12,z:48,width:2,length:1};
const pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const sprite={src:pixel,w:16,h:16};
const room=(markers,complete=true)=>({bounds:[0,0,2,2],complete_terrain:complete,cells:[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}],markers});
const steps=[
 ['meadow-grunt-first','Galactic Grunt (first battle)','trigger','trainers','npc:sinnoh:floaroma-meadow:galactic-grunt-a'],
 ['meadow-grunt-second','Galactic Grunt (second battle)','scene','trainers','npc:sinnoh:floaroma-meadow:galactic-grunt-b'],
 ['meadow-works-key','Meadow Honey seller','scene','items','works-key']
];
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}});
 const page=await ctx.newPage(),errors=[];let markers=[...actors,trigger],complete=true;
 page.on('pageerror',e=>errors.push(e.stack));page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/api/incremental-map/v1/current/'+region)return r.fulfill({json:{schema:1,region,release,payload:directory}});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  if(u.pathname==='/api/incremental-map/v1/regions/CPUE/sections/256')return r.fulfill({json:{schema:1,release,region,sectionId:section,payload:{region,sectionId:section,section:room(markers,complete),images:{},sprites:{[region]:{124:sprite,15:sprite}}}}});
  return r.continue();
 });
 async function open(){await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});}
 async function resume(){await page.evaluate(()=>go('Adventure','Playthrough'));const b=page.getByRole('button',{name:'Continue',exact:true});if(await b.count())await b.click();await page.locator('.guide-map-frame iframe').waitFor();}
 const snapshot=()=>page.evaluate(()=>({run:V().drafts.challengeV5.run.id,marks:(V().drafts.storyEvidenceV5||[]).map(x=>x.objective)}));
 async function check(i,status=steps[i][2]){
  const [id,name]=steps[i],parent=page.locator('[data-guide-map-note]'),iframe=page.locator('.guide-map-frame iframe');
  const url=new URL(await iframe.getAttribute('src'),origin);
  assert.equal(url.searchParams.get('region'),'Sinnoh');assert.equal(url.searchParams.get('area'),'Floaroma Meadow');assert.equal(url.searchParams.get('guide'),'1');
  assert.equal(url.searchParams.get('goal'),JSON.stringify([area,'rooms',id]),await page.locator('.guide-next').innerText());
  const frame=page.frameLocator('.guide-map-frame iframe');
  await frame.getByAltText(name+' · original map appearance',{exact:true}).waitFor({timeout:20000});
  // Parent status must reflect what the actual child renderer displayed.
  await parent.evaluate((e,s)=>new Promise((resolve,reject)=>{if(e.dataset.mapPresentation===s)return resolve();let t;const o=new MutationObserver(()=>{if(e.dataset.mapPresentation===s){clearTimeout(t);o.disconnect();resolve()}});o.observe(e,{attributes:true});t=setTimeout(()=>{o.disconnect();reject(Error('expected '+s+' got '+e.dataset.mapPresentation+' '+e.textContent))},10000)}),status);
  const band=frame.locator('[data-guide-scene-trigger]');
  assert.equal(await band.count(),status==='trigger'?1:0);
  if(status==='trigger'){assert.equal(await band.getAttribute('x'),'12.1');assert.equal(await band.getAttribute('y'),'48.1');assert.ok(Math.abs(Number(await band.getAttribute('width'))-1.8)<1e-9);}
  assert.equal(await frame.locator('[data-guide-objective-pin]').count(),0);
  assert.equal(await frame.locator('[data-guide-reference-path]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 try{
  await open();await page.evaluate(area=>{V().drafts.challengeV5={run:V5Challenge.newRun({id:'meadow-story-browser',name:'Synthetic Meadow',at:Date.now()-60000,mode:'story',progression:'flexible'}),area,quickStart:true};save()},area);
  await resume();await check(0);assert.deepEqual((await snapshot()).marks,[]);
  // The exact trigger is required; bad script and duplicate identity fail closed.
  if(width===390){for(const invalid of [{...trigger,variable:16618},[trigger,{...trigger}]]){
   markers=[...actors,...[].concat(invalid)];await open();await resume();await check(0,'scene');}
   markers=[...actors,trigger];await open();await resume();await check(0);}
  for(let i=0;i<3;i++){
   await check(i);const before=await snapshot();assert.equal(before.marks.length,i);
   await page.locator('[data-guide-confirm]').click();
   const key=JSON.stringify([area,steps[i][3],steps[i][4]]);
   await page.waitForFunction(key=>(V().drafts.storyEvidenceV5||[]).some(x=>x.objective===key),key);
   assert.equal((await snapshot()).marks.length,i+1);assert.equal((await snapshot()).marks.at(-1),key);
   if(i<2){const saved=await snapshot();await open();await resume();await check(i+1);assert.deepEqual(await snapshot(),saved);}
  }
  await page.getByRole('button',{name:'Open Floaroma Town',exact:true}).waitFor();assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-meadow-private-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await verify(browser,origin,password,width);console.log(name,width,'PASS: one trigger, two fights, Works Key, persisted Guide state')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
