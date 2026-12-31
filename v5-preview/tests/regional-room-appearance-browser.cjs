/* Real authenticated native Guide iframe; synthetic terrain and sprite images only. */
'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),pw=require('playwright'),Q=require('../v5-map-npc-card.js'),{cases,fixture,read,routes,sectionFor,release,image}=require('./regional-room-appearance-fixtures.cjs');
function namedFixture(){
 const r=routes.get('kanto:route-25'),ref=read(r.name,r.region),key=JSON.stringify([r.id,'rooms','bill-ticket']),goal=Q.guideObjectiveDescriptor(ref,key);assert(goal);
 const id=goal.section,code='BPRE',unit=1,markers=[{key:goal.appearanceKey,type:'object',script:goal.appearanceScript,graphics:goal.appearanceGraphics,x:goal.appearanceX,z:goal.appearanceZ},{key:goal.alternateKey,type:'object',script:goal.alternateScript,graphics:goal.alternateGraphics,x:goal.alternateX,z:goal.alternateZ}];
 const directory={unit,names:{[id]:goal.label,other:goal.group+' · Other floor'},groups:{[goal.group]:[id,'other']}},sprites=Object.fromEntries(markers.map(m=>[m.graphics,{src:image,w:16,h:24}]));
 return {r,ref,key,goal,id,code,unit,region:r.region,directory,markers,sprites,s:sectionFor(markers,unit),named:true};
}
async function check(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];let current,mode='normal',minMapHeight=Infinity;
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-regional-room-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:'+ (width===320?250:280) +'px;border:0}</style><main></main><script>window.presentations=[];window.addEventListener("message",e=>{if(e.origin===location.origin&&e.source===document.querySelector("iframe")?.contentWindow&&e.data?.type==="pokemmo:guide-map-presentation-v1")presentations.push(e.data.state)})</script>'});
  if(current&&u.pathname==='/api/map-npc-references')return r.fulfill({json:current.ref});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  if(current&&u.pathname==='/api/incremental-map/v1/current/'+current.code){
   let directory=current.directory;
   if(mode==='wrongRoom')directory={...directory,names:{...directory.names,[current.id]:'Wrong original room'}};
   return r.fulfill({json:{schema:1,release,region:current.code,payload:directory}});
  }
  const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([A-Za-z0-9_]+)$/);
  if(current&&m&&m[1]===current.code){
   const id=m[2];let s=id===current.id?current.s:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0,image:'terrain'}],markers:[]};
   let sprites=id===current.id?current.sprites:{};
   if(id===current.id){
    if(mode==='duplicate')s={...s,markers:[...s.markers,s.markers[0]]};
    if(mode==='badSource')s={...s,markers:s.markers.map((m,i)=>i===0?{...m,referenceSource:'wrong'}:m)};
    if(mode==='partialTerrain')s={...s,complete_terrain:false};
    if(mode==='missingSprite')sprites={};
   }
   return r.fulfill({json:{schema:1,release,region:current.code,sectionId:id,payload:{region:current.code,sectionId:id,section:s,images:{terrain:image},sprites:{[current.code]:sprites}}}});
  }
  return r.continue();
 });
 function urlFor(key,additional={}){const url=new URL('/unova-local-review.html',origin);Object.entries({region:current.region,area:current.r.name,goal:key,...additional}).forEach(([k,v])=>url.searchParams.set(k,v));return url.href}
 async function open(row,variant='normal'){
  current=row===null?namedFixture():fixture(row);mode=variant;const url=urlFor(current.key,{guide:'1'});
  await page.evaluate(url=>{window.presentations=[];const f=document.createElement('iframe');f.src=url;document.querySelector('main').replaceChildren(f)},url);
  const f=page.frameLocator('iframe');await f.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({timeout:20000});return f;
 }
 async function assertPreview(f){
  const previews=f.locator('[data-guide-scene-appearance]');await previews.first().waitFor({timeout:20000});
  const count=current.named?2:Math.min(new Set(current.markers.map(m=>m.graphics)).size,3);
  assert.equal(await previews.count(),count);assert.match(await previews.first().getAttribute('alt'),/original map appearance/);
  const rect=await f.locator('[data-guide-scene-group-preview]').evaluate(e=>{const r=e.getBoundingClientRect(),v=document.querySelector('svg[aria-label="Map viewport, drag to pan or pinch to zoom"]').getBoundingClientRect();return {top:r.top,bottom:r.bottom,h:innerHeight,mapTop:v.top,mapBottom:v.bottom,mapHeight:v.height,width:document.documentElement.scrollWidth,viewport:innerWidth}});
  minMapHeight=Math.min(minMapHeight,rect.mapHeight);
  assert(rect.top>=0&&rect.bottom<=rect.h&&rect.mapTop>=rect.bottom-1&&rect.mapHeight>=130&&rect.mapBottom<=rect.h+1&&rect.width<=rect.viewport+1,JSON.stringify(rect));
  assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
  assert.match(await f.locator('[data-guide-scene-group-preview]').innerText(),/position unverified/);
  // Original group staging markers are not individual map targets.
  if(!current.named)for(const m of current.markers)assert.equal(await f.getByRole('button',{name:'Inspect '+m.referenceLabel,exact:true}).count(),0);
  await page.waitForFunction(()=>window.presentations.includes('scene'));
 }
 try{
  await page.goto(origin+'/synthetic-regional-room-host.html');
  const rows=width===390?cases:cases.filter((_,i)=>[0,2,3,4,15,22,27,28,29].includes(i));
  for(const row of rows){const f=await open(row);await assertPreview(f);console.log(width,current.region,row[1],'appearance visible inside Guide frame');}
  let f=await open(cases[0]);await assertPreview(f);
  await f.getByLabel('Browse sections in this area').selectOption('other');await f.locator('[data-guide-scene-group-preview]').waitFor({state:'hidden'});assert.equal(await f.locator('[data-guide-scene-appearance]').count(),0);
  await f.getByLabel('Browse sections in this area').selectOption(current.id);await assertPreview(f);
  f=await open(null);await assertPreview(f);assert.equal(await f.getByAltText(current.goal.appearanceName+' · original map appearance',{exact:true}).count(),1);
  console.log(width,'existing named Bill appearance pair visible inside Guide frame');
  if(width===390){
   for(const bad of ['duplicate','badSource','partialTerrain','missingSprite','wrongRoom']){
    f=await open(cases[0],bad);
    if(bad==='wrongRoom'){const picker=f.getByLabel('Choose section',{exact:true});if(!await picker.isVisible())await f.getByRole('button',{name:'Find',exact:true}).click();await f.getByLabel('Find area or floor').fill('');await picker.selectOption(current.id);await f.getByRole('button',{name:'Open area',exact:true}).click();}
    // Wait on current native section, not the transient empty map.
    await f.locator('h2').filter({hasText:new RegExp(bad==='wrongRoom'?'Wrong original room':current.goal.section)}).waitFor({state:'attached',timeout:20000});
    assert.equal(await f.locator('[data-guide-scene-appearance]').count(),0,bad);
    assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0,bad);
   }
   // Wiki from a generic trainer card retains a room/appearance reference.
   current=fixture(cases[0]);mode='normal';
   const trainer=current.r.trainers.find(t=>Q.guideObjectiveDescriptor(current.ref,JSON.stringify([current.r.id,'trainers',t.id]))?.id===current.goal.id);
   assert(trainer);await page.goto(urlFor(JSON.stringify([current.r.id,'trainers',trainer.id]),{locate:'1'}));
   await page.locator('[data-guide-scene-appearance]').first().waitFor();assert.match(await page.locator('[data-wiki-map-lookup]').innerText(),/Original reference room only/);
   assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
   const ordinary=new URL('/unova-local-review.html',origin);ordinary.searchParams.set('region',current.region);ordinary.searchParams.set('area',current.r.name);await page.goto(ordinary.href);
   const find=page.getByRole('button',{name:'Find',exact:true});await find.waitFor();if(!(await page.getByLabel('Choose section',{exact:true}).isVisible()))await find.click();
   const search=page.getByLabel('Find area or floor');await search.fill('');await page.getByLabel('Choose section',{exact:true}).selectOption(current.id);await page.getByRole('button',{name:'Open area',exact:true}).click();
   await page.getByRole('heading',{name:new RegExp(current.goal.section)}).waitFor({state:'attached'});
   assert.equal(await page.locator('[data-guide-scene-appearance]').count(),0);
  }
  assert.deepEqual(errors,[]);console.log(width,'PASS; minimum visible map height',Math.round(minMapHeight));
 }finally{await context.close()}
}
(async()=>{const password='synthetic-regional-room-preview-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of process.env.APPEARANCE_WIDTH?[Number(process.env.APPEARANCE_WIDTH)]:[320,390,1280]){await check(browser,origin,password,width);console.log(name,width,'PASS')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
