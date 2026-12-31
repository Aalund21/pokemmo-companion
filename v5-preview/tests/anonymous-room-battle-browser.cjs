/* Existing reviewed metadata, synthetic terrain and sprites; real authenticated Guide and NPC API. */
'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),pw=require('playwright'),{release,image}=require('./regional-room-appearance-fixtures.cjs'),{cases,fixture}=require('./anonymous-room-battle-fixtures.cjs');
async function check(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[],api=[];let current,mode='normal';
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-anonymous-room-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:90vh;border:0}</style><main></main>'});
  if(u.pathname==='/api/map-npc-references'||u.pathname==='/api/unova-map/v122/npc-references'){api.push([u.searchParams.get('region')||'Unova',u.searchParams.get('area')]);return r.continue();}
  if(current?.isUnova&&/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname)){
   const v=current.view,views=[current.other,v];
   if(mode==='staleActor')views[1]={...v,markers:v.markers.map(m=>m.key===current.expected[0].key?{...m,label:'Wrong actor'}:m)};
   if(mode==='duplicateActor')views[1]={...v,markers:[...v.markers,current.expected[0]]};
   if(mode==='duplicateView')views.push({...v});
   if(mode==='partialTerrain')views[1]={...v,cells:v.cells.slice(1)};
   return r.fulfill({json:{version:'v122',release,areas:[{name:current.area,views}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:current.area}],labels:[{name:current.area,x:5.5,y:5.5}],access:[]}]}});}
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(image.split(',')[1],'base64')});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  if(current&&u.pathname==='/api/incremental-map/v1/current/'+current.code){
   let directory=current.directory;
   if(mode==='wrongRoom')directory={...directory,names:{...directory.names,[current.id]:'Wrong original room'}};
   return r.fulfill({json:{schema:1,release,region:current.code,payload:directory}});
  }
  const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([A-Za-z0-9_]+)$/);
  if(current&&m&&m[1]===current.code){
   const id=m[2];let s=id===current.id?current.s:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0,image:'terrain'}],markers:[]};
   if(mode==='partialTerrain')s={...s,complete_terrain:false};
   if(mode==='staleActor')s={...s,markers:s.markers.map((m,i)=>i===0?{...m,referenceSource:'wrong'}:m)};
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
  if(current.isUnova)await f.locator('#hostedMapCanvas').waitFor({timeout:20000});else await f.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({timeout:20000});return f;
 }
 const level=t=>t.level!=null?'Lv '+t.level:t.levelRange?'Lv '+t.levelRange.min+'–'+t.levelRange.max:'Level unknown';
 async function inspect(f,ids){
  const button=f.locator('[data-guide-room-battle-card]');await button.waitFor({timeout:15000});
  const strip=f.locator('[data-guide-scene-group-preview]'),previews=f.locator('[data-guide-scene-appearance]');
  assert.equal(await previews.count(),Math.min(new Set(current.isUnova?current.expected.map(m=>m.sprite):current.markers.map(m=>m.graphics)).size,3));
  assert.match(await strip.innerText(),/position unverified/);
  const b=await button.boundingBox(),s=await strip.boundingBox();assert.ok(b&&s&&b.width>80&&b.x>=s.x-1&&b.x+b.width<=s.x+s.width+1&&b.y>=s.y-1&&b.y+b.height<=s.y+s.height+1,JSON.stringify({b,s}));
  if(!current.isUnova)for(const m of current.markers)assert.equal(await f.getByRole('button',{name:'Inspect '+m.referenceLabel,exact:true}).count(),0);
  else assert(!(await f.locator('details button').allTextContents()).includes(current.proof.label+' · reference'));
  await button.click();
  const d=f.getByRole('dialog',{name:'NPC card'});await d.getByText('Source-listed battle context. Current availability, individual position and walking path are unverified.',{exact:true}).waitFor({timeout:15000});
  const rows=ids.map(id=>current.ref.trainers.find(t=>t.id===id));assert.deepEqual(await d.getByText(/^Lv |^Level unknown$/).allTextContents(),rows.flatMap(r=>[...(r.team||[]),...(r.partnerTeam||[])]).map(level));
  if(ids.length===1)assert.equal(await d.getByRole('heading',{name:rows[0].name,exact:true}).count(),1);
  else for(const [i,row] of rows.entries())assert.equal(await d.getByRole('heading',{name:'Listed reference '+(i+1)+' · '+row.name,exact:true}).count(),1);
  assert.deepEqual(api.at(-1),[current.region,current.r.name]);assert.equal(await d.locator('img').isVisible(),false);
  await d.getByRole('button',{name:'Close NPC card'}).click();
  assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger],#guideReferenceCorridor').count(),0);
 }
 try{
  const before=await profile();await page.goto(origin+'/synthetic-anonymous-room-host.html');
  for(const c of cases){
   current=fixture(c);
   for(const id of c.ids){const f=await open(JSON.stringify([c.routeId,'trainers',id]));await inspect(f,[id]);console.log(width,id,'PASS');}
   const f=await open(current.key);await inspect(f,c.ids);console.log(width,c.room,'room list PASS');
  }
  const u=cases[0],r=cases.find(c=>c.fixture==='regional');
  current=fixture(u);let f=await open(current.key);
  await f.locator('[data-guide-room-battle-card]').waitFor();
  await f.getByLabel('Map section',{exact:true}).selectOption('0');await f.locator('[data-guide-room-battle-card]').waitFor({state:'hidden'});
  await f.getByLabel('Map section',{exact:true}).selectOption('1');await inspect(f,u.ids);
  for(const bad of ['staleActor','duplicateActor','duplicateView','partialTerrain']){
   mode=bad;f=await open(current.key);
   await f.getByLabel('Map section',{exact:true}).selectOption('1');await f.getByText(/rendered pixels/).waitFor({state:'attached',timeout:20000});
   assert.equal(await f.locator('[data-guide-room-battle-card]').count(),0,bad);
  }
  mode='normal';current=fixture(r);f=await open(current.key);await f.locator('[data-guide-room-battle-card]').waitFor();
  await f.getByLabel('Browse sections in this area').selectOption('other');await f.locator('[data-guide-room-battle-card]').waitFor({state:'hidden'});
  await f.getByLabel('Browse sections in this area').selectOption(current.id);await inspect(f,r.ids);
  for(const bad of ['partialTerrain','staleActor']){
   mode=bad;f=await open(current.key);await f.locator('h2').filter({hasText:new RegExp(current.goal.section)}).waitFor({state:'attached',timeout:20000});
   assert.equal(await f.locator('[data-guide-room-battle-card]').count(),0,bad);
  }
  mode='normal';assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 }finally{await context.close()}
}
(async()=>{const password='synthetic-anonymous-room-test-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{const browser=await pw.chromium.launch({headless:true});try{for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280]){await check(browser,origin,password,width);console.log('Chromium',width,'PASS 32 individual and 11 anonymous group contexts, group appearances and unchanged profile')}}finally{await browser.close()}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
