'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{cases,fixture,release}=require('./regional-departure-origin-fixtures.cjs');
const password='synthetic-regional-return-reference',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage();let c,f,invalid=null;page.setDefaultTimeout(90000);page.setDefaultNavigationTimeout(90000);
 try{
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/regional-return-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['IPKE','BPEE','BPRE']}});
  if(c&&u.pathname==='/api/incremental-map/v1/current/'+c.code)return r.fulfill({json:{schema:1,region:c.code,release,payload:f.directory}});
  const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/(\w+)\/sections\/([\d_]+)$/);
  if(c&&m?.[1]===c.code&&f.sections[m[2]]){
   const section=structuredClone(f.sections[m[2]]);
   if(m[2]===c.source){
    if(invalid==='stale')section.markers[0].script=1234;
    if(invalid==='ambiguous')section.markers.push({...section.markers[0]});
    if(invalid==='incomplete')section.complete_terrain=false;
   }
   return r.fulfill({json:{schema:1,release,region:c.code,sectionId:m[2],payload:{region:c.code,sectionId:m[2],section,images:{},sprites:{}}}});
  }
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:90000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 const before=await profile();
 const guide=async()=>{const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams({region:c.region,area:c.area,guide:'1',goal:JSON.stringify([c.route,'exits','handoff:'+c.toRoute]),fromGoal:JSON.stringify([c.route,c.kind,c.prior]),hasPrior:'1'});
 await page.goto(origin+'/regional-return-host.html');await page.locator('iframe').evaluate((frame,src)=>frame.src=src,u.href);return page.frameLocator('iframe');};
 for(const test of cases){
  c=test;f=fixture(c);invalid=null;
  const map=await guide();await map.locator('[data-guide-previous-room]').waitFor();
  assert.equal(await map.locator('[data-guide-departure-origin]').count(),c.roomOnly?0:1);
  assert.equal(await map.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
  assert.match(await map.getByText(/Last completed scene map retained/).innerText(),/exact next walking path unavailable/);
  const exit=map.locator('[data-guide-previous-exit-map]');assert.equal(await exit.isVisible(),true);await exit.click();
  await map.locator('[data-guide-objective-pin]').waitFor();
  assert.match(await map.locator('[data-guide-objective-pin]').getAttribute('aria-label'),new RegExp(c.to));
  assert.equal(await map.locator('[data-guide-previous-room],[data-guide-reference-path]').count(),0);
  assert.equal(await exit.isVisible(),false);
  for(const mode of ['stale','ambiguous','incomplete']){
   invalid=mode;const bad=await guide();await bad.locator('[data-guide-objective-pin]').waitFor();
   assert.equal(await bad.locator('[data-guide-previous-room],[data-guide-departure-origin],[data-guide-reference-path]').count(),0);
  }
  console.log(width,c.area,'PASS original prior floor retained, explicit exit selection, stale/ambiguous/incomplete suppression');
 }
 invalid=null;assert.equal(await profile(),before);console.log(width,'PASS synthetic profile unchanged');
 }finally{await ctx.close()}}}
 finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
