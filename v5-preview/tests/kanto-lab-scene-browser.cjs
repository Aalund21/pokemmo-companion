'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{fixture,mutate,key,rivalKey,code,region,area,release}=require('./kanto-lab-scene-fixtures.cjs');
const password='synthetic-kanto-lab-scene',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(60000);page.setDefaultNavigationTimeout(60000);let f=fixture();
 try{
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/kanto-lab-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
  if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
  const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([\d_]+)$/)?.[1];
  if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:f.sprites}}});
  return r.continue();
 });
 const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5||[],V().routeChecksV5||{}]));
 const begin={region,area,guide:'1',goal:key,storyScene:'kanto-opening'},rival={region,area,guide:'1',goal:rivalKey,fromGoal:key,hasPrior:'1'};
 const open=async(mode,params=begin)=>{f=mutate(fixture(),mode);const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams(params);await page.goto(origin+'/kanto-lab-host.html');await page.locator('iframe').evaluate((el,src)=>el.src=src,u.href);return page.frameLocator('iframe');};
 const toOutdoor=async map=>{await map.getByRole('button',{name:/Next guide stair: .*1F/}).press('Enter');await map.getByRole('button',{name:'Next guide exit: Pallet Town',exact:true}).press('Enter');await map.getByText(/Approach the north grass to meet Oak/).waitFor();};
 const toLab=async map=>{await toOutdoor(map);await map.getByRole('button',{name:'Lab after escort',exact:true}).click();await map.getByText(/After Oak escorts you, choose Bulbasaur/).waitFor();assert.equal(await map.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);};
 const rivalScene=async map=>{await map.getByText(/After choosing a starter, head toward the lab exit/).waitFor();assert.equal(await map.locator('[data-guide-reference-path],[data-guide-objective-pin],[data-guide-starter-choice]').count(),0);};
 await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();await page.getByRole('button',{name:'New Game',exact:true}).click();await page.locator('#content').getByRole('button',{name:region,exact:true}).click();await page.locator('#content').getByRole('heading',{name:'Current area: Pallet Town',exact:true}).waitFor();
 const before=await progress(),map=page.frameLocator('.guide-map-frame iframe');await toLab(map);
 assert.equal(await map.locator('[data-guide-temporary-story-npc]').count(),2);assert.equal(await map.locator('[data-guide-starter-choice]').count(),3);assert.equal(await map.locator('[data-guide-temporary-story-npc] image').count(),2);
 for(const name of ['Bulbasaur','Squirtle','Charmander'])assert.equal(await map.getByRole('img',{name:new RegExp('^'+name+' · original starter choice')}).count(),1);
 assert.equal(await progress(),before);
 await page.getByRole('navigation',{name:'Walkthrough pages'}).getByRole('button',{name:'Mark done',exact:true}).click();
 await rivalScene(map);await map.locator('[data-guide-rival-trigger]').waitFor();await map.locator('[data-guide-rival-appearance]').waitFor();
 assert.equal(await map.getByRole('button',{name:'Inspect Rival Gary (original appearance)',exact:true}).count(),1);
 assert.equal(await map.getByRole('button',{name:'Inspect Rival Gary',exact:true}).count(),0);
 const after=await progress();await map.getByRole('button',{name:'Inspect Rival Gary (original appearance)',exact:true}).click();
 await map.getByRole('dialog').waitFor();assert.match(await map.getByRole('dialog').innerText(),/Rival Gary/);assert.equal(await progress(),after);
 console.log(width,'actual Guide scripted lab handoff, two temporary figures, three starter choices, Gary trigger and exact trainer card; no profile mutation');
 const staleDoor=await open('stale-lab-door');await toOutdoor(staleDoor);assert.equal(await staleDoor.locator('[data-guide-scripted-lab]').isVisible(),false);
 for(const mode of ['missing-choice','stale-oak','duplicate-gary']){const bad=await open(mode);await toLab(bad);assert.equal(await bad.locator('[data-guide-temporary-story-npc],[data-guide-starter-choice]').count(),0);}
 for(const mode of ['stale-gary','duplicate-gary','blocked-rival-trigger','incomplete-lab']){const bad=await open(mode,rival);await rivalScene(bad);assert.equal(await bad.locator('[data-guide-rival-trigger]').count(),0);assert.equal(await bad.locator('[data-guide-rival-appearance]').count(),mode==='blocked-rival-trigger'?1:0);}
 const noPrior=await open(null,{region,area,guide:'1',goal:rivalKey});await noPrior.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await noPrior.locator('[data-guide-rival-trigger],[data-guide-rival-appearance]').count(),0);
 const normal=await open(null,{region,area,map:'1'});await normal.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await normal.locator('[data-guide-rival-trigger],[data-guide-rival-appearance],[data-guide-scripted-lab]:not([hidden]),[data-guide-starter-choice]').count(),0);
 assert.deepEqual(errors,[]);console.log(width,'stale lab door, missing/stale scene identities, occupied trigger, wrong phase and ordinary Map all fail closed');
 }finally{await context.close()}
 }}finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
