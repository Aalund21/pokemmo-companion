'use strict';
// Actual authenticated Map and embedded Guide viewer with independently
// sourced synthetic original metadata; real canonical reference API.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),R=require('../beta-map-content-links.cjs'),{cases,markers,directory}=require('./sinnoh-shared-scene-card-fixtures.cjs');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const release='a'.repeat(64),region='CPUE',pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',sprite={src:pixel,w:16,h:16};
const title='Galactic Grunts · shared encounter';
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[],requested=[];
 let dir=directory,invalid=null;
 page.on('pageerror',e=>errors.push(e.stack));page.on('dialog',d=>{errors.push('Unexpected dialog: '+d.message());return d.accept()});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-pair-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:80vh;border:0}</style><main></main>'});
  if(u.pathname==='/api/map-npc-references'){requested.push([u.searchParams.get('region'),u.searchParams.get('area')]);return r.continue();}
  if(u.pathname==='/api/incremental-map/v1/current/'+region)return r.fulfill({json:{schema:1,region,release,payload:dir}});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/(\d+)$/)?.[1];
  if(id&&dir.names[id]){
   const c=cases.find(x=>x.section===id);
   let ms=markers(c).map(m=>R.regionalMarkerAnnotation(region,id,{...m,...(m.type==='object'?{role:'Native object — role unverified'}:{})}));
   if(invalid==='missing')ms=ms.filter(m=>m.key!==c.actors[1][0]);
   if(invalid==='duplicate')ms.push({...ms[0]});
   if(invalid==='stale')ms=ms.map((m,i)=>i===0?{...m,graphics:999}:m);
   const bounds=id==='3'?[5,23,6,24]:id==='132'?[21,18,22,19]:[0,0,2,2],cells=[];
   for(let x=bounds[0];x<bounds[2];x++)for(let z=bounds[1];z<bounds[3];z++)cells.push({x,z});
   const sprites=invalid==='noSprite'?{}:{[region]:{124:sprite,125:sprite}};
   return r.fulfill({json:{schema:1,release,region,sectionId:id,payload:{region,sectionId:id,section:{bounds,cells,complete_terrain:true,markers:ms},images:{},sprites}}});
  }
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 function url(c,extra={}){const u=new URL('/unova-local-review.html',origin);for(const [k,v] of Object.entries({region:'Sinnoh',area:dir.names[c.section],...extra}))u.searchParams.set(k,v);return u.href;}
 async function open(c){
  await page.goto(url(c),{waitUntil:'domcontentloaded'});
  await page.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({timeout:20000});
  const h=page.getByRole('heading',{name:new RegExp('· '+c.section+'$')});
  if(!(await h.count())){
   const picker=page.getByLabel('Choose section',{exact:true});if(!await picker.isVisible())await page.getByRole('button',{name:'Find',exact:true}).click();
   await page.getByLabel('Find area or floor').fill('');await picker.selectOption(c.section);await page.getByRole('button',{name:'Open area',exact:true}).click();
  }
  await h.waitFor({timeout:20000});
 }
 async function card(scope,c,button){
  const before=requested.length;await button.waitFor({timeout:20000});await button.focus();await button.press('Enter');
  const d=scope.getByRole('dialog',{name:'NPC card'});
  await d.getByText('Two source-listed opponents in one documented encounter. Neither original map actor identifies an individual opponent. Current placement, roster and battle state are unverified.',{exact:true}).waitFor({timeout:15000});
  const h=d.getByRole('heading',{name:/^Listed opponent /});
  assert.equal(await h.count(),2);
  const expected=c.levels.flat().map(x=>'Lv '+x),actual=(await d.getByText(/^Lv \d+$/).allTextContents());assert.deepEqual(actual,expected);
  assert.equal(await d.getByText('Unknown Pokémon',{exact:true}).count(),expected.length);
  assert.equal(await d.getByText(/What happens here hasn’t been verified yet/).count(),0);
  if(requested.length>before)assert.deepEqual(requested.at(-1),['Sinnoh',c.area]);
  await d.getByRole('button',{name:'Close NPC card'}).click();
 }
 async function reject(c,mode,wrongDir=false){
  invalid=mode;dir=wrongDir?{...directory,groups:{...directory.groups,Wrong:[c.section]}}:directory;
  await open(c);
  assert.equal(await page.getByRole('button',{name:'Inspect '+title,exact:true}).count(),0,mode);
  const generic=page.getByRole('button',{name:'Inspect Native object — role unverified',exact:true});
  assert.ok(await generic.count(),mode);await generic.first().focus();await generic.first().press('Enter');
  const d=page.getByRole('dialog',{name:'NPC card'});await d.getByText('What happens here hasn’t been verified yet.',{exact:true}).waitFor({timeout:15000});assert.equal(await d.getByRole('heading',{name:/^Listed opponent /}).count(),0);
  await d.getByRole('button',{name:'Close NPC card'}).click();
 }
 try{
  const before=await profile();
  for(const c of cases){
   await open(c);
   const buttons=page.getByRole('button',{name:'Inspect '+title,exact:true});
   assert.equal(await buttons.count(),2,c.area);await card(page,c,buttons.first());await card(page,c,buttons.nth(1));
   assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger]').count(),0);
  }
  if(width===390){for(const bad of ['missing','duplicate','stale'])await reject(cases[0],bad);await reject(cases[0],null,true);}
  invalid=null;dir=directory;
  for(const c of cases){
   await page.goto(origin+'/synthetic-pair-host.html');
   const src=url(c,{area:c.area,guide:'1',goal:JSON.stringify([c.route,...c.keys[0]])});
   await page.evaluate(src=>{const f=document.createElement('iframe');f.src=src;document.querySelector('main').replaceChildren(f)},src);
   const f=page.frameLocator('iframe'),btn=f.getByRole('button',{name:/^Inspect Galactic Grunt.*\(original appearance\)$/});
   await btn.first().waitFor({timeout:20000});assert.equal(await btn.count(),2,c.area);await card(f,c,btn.first());await card(f,c,btn.nth(1));
   assert.equal(await f.locator('[data-guide-scene-trigger]').count(),c.coords?1:0);
   assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
   assert.equal(await f.locator('[data-guide-room-reference]').count(),1,'card did not conceal Guide directions');
  }
  if(width===390){
   invalid='noSprite';const c=cases[0];await page.goto(origin+'/synthetic-pair-host.html');
   const src=url(c,{area:c.area,guide:'1',goal:JSON.stringify([c.route,...c.keys[0]])});
   await page.evaluate(src=>{const f=document.createElement('iframe');f.src=src;document.querySelector('main').replaceChildren(f)},src);
   const f=page.frameLocator('iframe');await card(f,c,f.getByRole('button',{name:'View paired encounter',exact:true}));
   assert.equal(await f.locator('[data-guide-room-reference]').count(),1);
   assert.equal(await f.locator('[data-guide-scene-appearance]').count(),0);
  }
  assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-sinnoh-pair-card-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await verify(browser,origin,password,width);console.log(name,width,'PASS three paired encounters from both actors in Map and Guide, no progress mutation')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}}
)().catch(e=>{console.error(e);process.exitCode=1});
