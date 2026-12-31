'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{cases,fixture,release}=require('./sinnoh-temporary-dialogues-fixtures.cjs');
const password='synthetic-sinnoh-story-group',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage();let c,f,invalid=null;page.setDefaultTimeout(90000);page.setDefaultNavigationTimeout(90000);
 try{
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/sinnoh-dialogue-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','BPEE']}});
  if(c&&u.pathname==='/api/incremental-map/v1/current/'+(c.code||'CPUE'))return r.fulfill({json:{schema:1,region:c.code||'CPUE',release,payload:f.directory}});
  const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/(CPUE|BPEE)\/sections\/([\d_]+)$/);
  if(c&&m?.[1]===(c.code||'CPUE')&&m?.[2]===c.section){
   const section=structuredClone(f.section);
   if(invalid==='stale')section.markers[c.staleIndex??1].graphics=999;
   if(invalid==='ambiguous')section.markers.push({...section.markers[c.staleIndex??1]});
   return r.fulfill({json:{schema:1,release,region:c.code||'CPUE',sectionId:c.section,payload:{region:c.code||'CPUE',sectionId:c.section,section,images:{},sprites:f.sprites}}});
  }
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:90000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 const before=await profile();
 const guide=async(embedded=true)=>{const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams({region:c.region||'Sinnoh',area:embedded?c.area:c.group,...(embedded?{guide:'1',goal:JSON.stringify([c.route,'npcs',c.id])}:{map:'1'})});
 await page.goto(origin+'/sinnoh-dialogue-host.html');await page.locator('iframe').evaluate((frame,src)=>frame.src=src,u.href);return page.frameLocator('iframe');};
 for(const test of cases){
  c=test;f=fixture(c);invalid=null;
  const map=await guide();await map.locator('[data-guide-objective-pin]').waitFor();await map.locator('[data-guide-temporary-story-npc]').first().waitFor();
  assert.equal(await map.locator('[data-guide-temporary-story-npc]').count(),c.actorLabels.length);
  for(const label of c.actorLabels)assert.equal(await map.locator('[data-guide-temporary-story-npc][aria-label*="'+label+'"]').count(),1);
  assert.equal(await map.locator('[data-guide-temporary-story-npc] image').count(),c.spriteCount??(c.section==='40'?2:3));
  assert.match(await map.locator('[data-guide-scene-group-preview]').innerText(),c.note?new RegExp(c.note):c.section==='40'?/Dawn or Lucas/:/no separate catches/);
  assert.equal(await map.locator('[data-guide-reference-path]').count(),0);
  for(const mode of ['stale','ambiguous']){
   invalid=mode;const bad=await guide();await bad.locator('svg rect[fill="#354550"]').first().waitFor();
   // Invalid selected-actor evidence can remove the objective pin too. Wait for the actual section terrain instead.
   assert.equal(await bad.locator('[data-guide-temporary-story-npc]').count(),0);
  }
  invalid=null;const normal=await guide(false);await normal.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor();
  assert.equal(await normal.locator('[data-guide-temporary-story-npc]').count(),0);
  console.log(width,c.area,'PASS original scene sprites, counterpart/containment note, stale suppression, normal map unchanged');
 }
 assert.equal(await profile(),before);console.log(width,'PASS synthetic profile unchanged');
 }finally{await ctx.close()}}}
 finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
