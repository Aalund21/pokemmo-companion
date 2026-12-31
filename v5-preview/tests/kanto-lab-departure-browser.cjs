'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{fixture,mutate,key,rivalKey,dexKey,exitKey,code,region,area,release}=require('./kanto-lab-departure-fixtures.cjs');
const password='synthetic-kanto-lab-departure',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(60000);page.setDefaultNavigationTimeout(60000);let f=fixture();
 try{
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/kanto-departure-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
  if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
  const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([\d_]+)$/)?.[1];
  if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:f.sprites}}});
  return r.continue();
 });
 const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5||[],V().routeChecksV5||{}]));
 const pin=map=>map.locator('[data-guide-objective-pin]'),path=map=>map.locator('[data-guide-reference-path]');
 const leaveLab=async(map,expectedLabWalk=false,expectedOutdoorWalk=true)=>{
  await map.getByText(/Leave Professor Oak’s laboratory by the marked doorway/).waitFor();await pin(map).waitFor();assert.match(await pin(map).getAttribute('aria-label'),/Next room · Pallet Town/);assert.doesNotMatch(await pin(map).getAttribute('aria-label'),/Route 1/);
  assert.equal(await path(map).count(),expectedLabWalk?1:0);
  await map.locator('g[role="button"][aria-label="Open Pallet Town"]:has(rect[x="6"][y="12"])').press('Enter');
  await map.getByText(/Continue north out of Pallet Town to Route 1/).waitFor();await map.locator('[data-guide-north-approach]').waitFor();assert.equal(await path(map).count(),expectedOutdoorWalk?1:0);assert.equal(await pin(map).count(),0);assert.equal(await map.locator('[data-guide-opening-trigger],[data-guide-opening-appearance]').count(),0);
 };
 await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();await page.getByRole('button',{name:'New Game',exact:true}).click();await page.locator('#content').getByRole('button',{name:region,exact:true}).click();await page.locator('#content').getByRole('heading',{name:'Current area: Pallet Town',exact:true}).waitFor();
 const mark=()=>page.getByRole('navigation',{name:'Walkthrough pages'}).getByRole('button',{name:'Mark done',exact:true}).click();
 await mark();await page.getByText(/Next: Rival Gary/).waitFor();await mark();await page.getByText(/Next: Go to Route 1/).waitFor();
 const iface=page.locator('.guide-map-frame iframe');const q=new URL(await iface.getAttribute('src'),origin).searchParams;assert.equal(q.get('goal'),exitKey);assert.equal(q.get('fromGoal'),rivalKey);assert.equal(q.get('hasPrior'),'1');
 const before=await progress();await leaveLab(page.frameLocator('.guide-map-frame iframe'));assert.equal(await progress(),before);
 console.log(width,'actual Kanto Guide after Gary: retain lab, real door into town, north-grass reference walk, no false Route 1 warp or profile changes');
 const rival={region,area,guide:'1',goal:exitKey,fromGoal:rivalKey,hasPrior:'1'},dex={...rival,fromGoal:dexKey};
 const open=async(mode,params=rival)=>{f=mutate(fixture(params.fromGoal===dexKey?'dex':'rival'),mode);const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams(params);await page.goto(origin+'/kanto-departure-host.html');await page.locator('iframe').evaluate((el,src)=>el.src=src,u.href);return page.frameLocator('iframe');};
 await leaveLab(await open(null,dex),true,true);await leaveLab(await open('missing-facing',dex),false,true);
 for(const mode of ['stale-lab-door','stale-gary','duplicate-gary','incomplete-lab']){const bad=await open(mode);await bad.getByText(/Last completed laboratory scene retained/).waitFor();assert.equal(await pin(bad).count(),0);assert.equal(await path(bad).count(),0);}
 await leaveLab(await open('blocked-outdoor'),false,false);await leaveLab(await open('no-outdoor-grid'),false,false);
 const normal=await open(null,{region,area,map:'1'});await normal.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await normal.locator('[data-guide-north-approach],[data-guide-reference-path]').count(),0);
 assert.deepEqual(errors,[]);console.log(width,'Pokédex prior, missing facing, stale/ambiguous/incomplete proof, blocked or missing grid, ordinary Map guards passed');
 }finally{await context.close()}
 }}finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
