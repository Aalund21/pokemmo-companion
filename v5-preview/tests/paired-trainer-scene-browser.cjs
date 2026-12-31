'use strict';
// Actual authenticated local Guide and canonical card API; synthetic reviewed
// original actor fixtures, no game, no terrain artwork, no progress mutation.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{cases,markers,directory}=require('./paired-trainer-scene-fixtures.cjs');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const release='b'.repeat(64),pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',sprite={src:pixel,w:16,h:16};
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[],requested=[];
 let invalid=null;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-paired-guide-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:90vh;border:0}</style><main><iframe></iframe></main>'});
  if(u.pathname==='/api/map-npc-references'){requested.push([u.searchParams.get('region'),u.searchParams.get('area')]);return r.continue();}
  const code=u.pathname.match(/^\/api\/incremental-map\/v1\/current\/(\w+)$/)?.[1],row=cases.find(c=>c.code===code);
  if(row){let dir=directory(row);if(invalid==='directory')dir={...dir,names:{...dir.names,[cases[0].section]:'Wrong'}};return r.fulfill({json:{schema:1,region:code,release,payload:dir}})}
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const found=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/(\w+)\/sections\/([\d_]+)$/);
  if(found){const [,code,id]=found,c=cases.find(x=>x.code===code&&x.section===id);if(c){
   let ms=markers(c);
   if(invalid==='missing')ms=ms.slice(1);
   if(invalid==='duplicate')ms.push({...ms[0]});
   if(invalid==='source')ms[0]={...ms[0],referenceSource:'https://example.test'};
   const unit=directory(c).unit,{bounds,cells}=require('./regional-room-appearance-fixtures.cjs').sectionFor(ms,unit);
   const sprites=invalid==='noSprite'?{}:{[code]:Object.fromEntries(ms.map(m=>[m.graphics,sprite]))};
   return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds,cells,complete_terrain:true,markers:ms},images:{},sprites}}});
  }}
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 function url(c,extra={}){const u=new URL('/unova-local-review.html',origin);for(const [k,v] of Object.entries({region:c.region,area:c.area,guide:'1',goal:JSON.stringify([c.route,'trainers',c.id]),...extra}))u.searchParams.set(k,v);return u.href;}
 async function guide(c,extra={},room=true){
  await page.goto(origin+'/synthetic-paired-guide-host.html',{waitUntil:'domcontentloaded'});
  await page.locator('iframe').evaluate((f,src)=>f.src=src,url(c,extra));const f=page.frameLocator('iframe');
  if(room)await f.locator('[data-guide-room-reference]').waitFor({timeout:20000});else await f.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({timeout:20000});
  return f;
 }
 async function inspect(f,c,button){
  const before=requested.length;await button.waitFor({timeout:15000});await button.focus();await button.press('Enter');
  const d=f.getByRole('dialog',{name:'NPC card'});
  await d.getByText('One source-listed joint encounter. Both original appearances open this same battle card. Current placement, roster and battle state are unverified.',{exact:true}).waitFor({timeout:15000});
  assert.equal(await d.getByRole('heading',{name:c.name,exact:true}).count(),1,c.id);
  assert.equal(await d.getByRole('heading',{name:'Battle',exact:true}).count(),1,c.id);
  assert.deepEqual(await d.getByText(/^Lv \d+$/).allTextContents(),c.levelSequence.map(x=>'Lv '+x),c.id);
  if(requested.length>before)assert.deepEqual(requested.at(-1),[c.region,c.area],c.id);
  await d.getByRole('button',{name:'Close NPC card'}).click();
 }
 try{
  const before=await profile();
  for(const c of cases){
   const f=await guide(c),buttons=f.getByRole('button',{name:/^Inspect .+ \(original appearance\)$/}),directions=await f.locator('[data-guide-room-reference]').innerText();
   assert.equal(await buttons.count(),2,c.id);
   const temporary=f.locator('[data-guide-temporary-story-npc]');
   assert.equal(await temporary.count(),2,c.id+' both participants on map');
   for(const actor of await temporary.all()){assert.equal(await actor.locator('image').count(),1);assert.match(await actor.getAttribute('aria-label'),/temporary original scene reference; current position unverified/);}
   await inspect(f,c,buttons.nth(0));await inspect(f,c,buttons.nth(1));
   assert.equal(await f.locator('[data-guide-room-reference]').innerText(),directions);
   assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger]').count(),0,c.id);
   console.log(width,c.region,c.name,'both previews PASS');
  }
  const first=cases[0];
  for(const bad of ['missing','duplicate','source']){
   invalid=bad;const f=await guide(first);assert.equal(await f.getByRole('button',{name:/^Inspect .+ \(original appearance\)$/}).count(),0,bad);assert.equal(await f.getByRole('button',{name:'View joint trainer card',exact:true}).count(),0,bad);assert.equal(await f.locator('[data-guide-temporary-story-npc]').count(),0,bad);
  }
  invalid='noSprite';let f=await guide(first);await inspect(f,first,f.getByRole('button',{name:'View joint trainer card',exact:true}));assert.equal(await f.locator('[data-guide-scene-appearance]').count(),0);
  invalid=null;f=await guide(first,{goal:JSON.stringify([first.route,'rooms',first.id])});assert.equal(await f.getByRole('button',{name:/^Inspect .+ \(original appearance\)$/}).count(),2);
  assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-paired-trainer-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{const browser=await pw.chromium.launch({headless:true});try{for(const width of [390,1280]){await verify(browser,origin,password,width);console.log('Chromium',width,'PASS 35 joint trainer Guide cards, both links, missing/duplicate/source/text fallback and unchanged progress')}}finally{await browser.close()}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
