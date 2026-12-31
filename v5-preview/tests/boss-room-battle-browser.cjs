/* Existing reviewed metadata, synthetic terrain and sprites; real authenticated Guide and NPC API. */
'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),pw=require('playwright'),{release,image}=require('./regional-room-appearance-fixtures.cjs'),fixture=require('./boss-room-battle-fixture.cjs');
async function check(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[],api=[];let current,mode='normal';
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-anonymous-room-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:90vh;border:0}</style><main></main>'});
  if(u.pathname==='/api/map-npc-references'||u.pathname==='/api/unova-map/v122/npc-references'){api.push([u.searchParams.get('region')||'Unova',u.searchParams.get('area')]);return r.continue();}
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  if(current&&u.pathname==='/api/incremental-map/v1/current/'+current.code){
   let directory=current.directory;
   
   return r.fulfill({json:{schema:1,release,region:current.code,payload:directory}});
  }
  const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([A-Za-z0-9_]+)$/);
  if(current&&m&&m[1]===current.code){
   const id=m[2];let s=id===current.id?current.s:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0,image:'terrain'}],markers:[]};
   if(mode==='partialTerrain')s={...s,complete_terrain:false};
   if(mode==='staleActor')s={...s,markers:s.markers.map((m,i)=>i===0?{...m,flag:0}:m)};
   if(mode==='duplicateActor')s={...s,markers:[...s.markers,s.markers[0]]};
   const sprites=id===current.id?current.sprites:{};
   return r.fulfill({json:{schema:1,release,region:current.code,sectionId:id,payload:{region:current.code,sectionId:id,section:s,images:{terrain:image},sprites:{[current.code]:sprites}}}});
  }
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 async function open(raw){
  const url=new URL('/unova-local-review.html',origin);Object.entries({region:current.region,area:current.r.name,goal:raw,guide:'1'}).forEach(([k,v])=>url.searchParams.set(k,v));
  await page.evaluate(url=>{const f=document.createElement('iframe');f.src=url;document.querySelector('main').replaceChildren(f)},url.href);
  const f=page.frameLocator('iframe');
  await f.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({timeout:20000});return f;
 }

 try {
  const before=await profile();await page.goto(origin+'/synthetic-anonymous-room-host.html');
  current=fixture;const f=await open(current.key);
  await f.getByAltText('Kimono Girl · original map appearance').waitFor();
  const button=f.locator('[data-guide-room-battle-card]');
  if(process.env.BASELINE){assert.equal(await button.count(),0);console.log('baseline: no compact button');return;}
  await button.waitFor();await button.click();
  const d=f.getByRole('dialog',{name:'NPC card'});
  await d.getByRole('heading',{name:'Ho-Oh boss encounter',exact:true}).waitFor();
  await d.getByRole('heading',{name:'First Phase',exact:true}).waitFor();
  assert.equal(await d.getByRole('heading',{name:'Second Phase',exact:true}).count(),1);
  assert.match(await d.innerText(),/Sacred Fire☆/);assert.match(await d.innerText(),/Rebirth/);assert.match(await d.innerText(),/Raikou/);assert.match(await d.innerText(),/Entei/);
  assert.equal(await d.locator('img').isVisible(),false);assert.deepEqual(api.at(-1),['Johto','Bell Tower']);
  await d.getByRole('button',{name:'Close NPC card'}).click();
  const marker=f.getByRole('button',{name:'Inspect Ho-Oh boss encounter',exact:true});
  await marker.waitFor();await marker.click();await d.getByRole('heading',{name:'Second Phase',exact:true}).waitFor();assert.match(await d.innerText(),/Sacred Fire☆/);await d.getByRole('button',{name:'Close NPC card'}).click();
  assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger]').count(),0);
  await f.getByLabel('Browse sections in this area').selectOption('other');await button.waitFor({state:'hidden'});
  await f.getByLabel('Browse sections in this area').selectOption(current.id);await button.waitFor();
  for(const bad of ['partialTerrain','staleActor','duplicateActor']){mode=bad;const g=await open(current.key);await g.locator('h2').filter({hasText:new RegExp(current.id)}).waitFor({state:'attached',timeout:20000});assert.equal(await g.locator('[data-guide-room-battle-card]').count(),0,bad);console.log(width,bad,'rejected');}
  mode='normal';assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 } finally {await context.close();}
}
(async()=>{const password='synthetic-anonymous-room-test-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{const browser=await pw.chromium.launch({headless:true});try{for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280]){await check(browser,origin,password,width);console.log('Chromium',width,'PASS distinct boss phases and room scope with unchanged profile')}}finally{await browser.close()}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
