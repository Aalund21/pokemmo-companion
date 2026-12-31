/* Authenticated synthetic map response and real Guide iframe/mobile browser.
   Sprite images are only synthetic one-pixel fixtures, never private assets. */
'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),pw=require('playwright'),{groups,fixture}=require('./unova-room-appearance-fixtures.cjs'),{release,image}=require('./guide-arrival-expansion-fixtures.cjs');
async function check(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];let current,mode='normal';
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-guide-room-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:280px;border:0}</style><main></main><script>window.presentations=[];window.addEventListener("message",e=>{if(e.origin===location.origin&&e.source===document.querySelector("iframe")?.contentWindow&&e.data?.type==="pokemmo:guide-map-presentation-v1")presentations.push(e.data.state)})</script>'});
  if(u.pathname==='/api/unova-map/v122/npc-references')return r.fulfill({json:current.ref});
  if(/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname)){
   const v=current.view,views=[current.other,v];
   if(mode==='stale')views[1]={...v,markers:v.markers.map(m=>m===current.expected[0]?{...m,label:'Wrong actor'}:m)};
   if(mode==='duplicate')views[1]={...v,markers:[...v.markers,current.expected[0]]};
   if(mode==='duplicateView')views.push({...v});
   if(mode==='missingSprite')views[1]={...v,markers:v.markers.map(m=>current.expected.includes(m)?{...m,sprite:undefined}:m)};
   return r.fulfill({json:{version:'v122',release,areas:[{name:current.area,views}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:current.area}],labels:[{name:current.area,x:5.5,y:5.5}],access:[]}]}});
  }
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(image.split(',')[1],'base64')});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  return r.continue();
 });
 const urlFor=(key,additional)=>{const url=new URL('/unova-local-review.html',origin);Object.entries({region:'Unova',area:current.area,goal:key,...additional}).forEach(([k,v])=>url.searchParams.set(k,v));return url.href};
 async function open(row,variant='normal'){
  current=fixture(row);mode=variant;const url=urlFor(current.key,{guide:'1'});
  await page.evaluate(url=>{window.presentations=[];const f=document.createElement('iframe');f.src=url;document.querySelector('main').replaceChildren(f)},url);
  const f=page.frameLocator('iframe');await f.locator('#hostedMapCanvas').waitFor({timeout:20000});return f;
 }
 async function assertPreview(f){
  const previews=f.locator('[data-guide-scene-appearance]');await previews.first().waitFor({timeout:20000});
  const count=new Set(current.expected.map(m=>m.sprite)).size;
  assert.equal(await previews.count(),Math.min(count,3));
  assert.match(await previews.first().getAttribute('alt'),/original appearance reference/);
  const position=await f.locator('[data-guide-scene-group-preview]').evaluate(e=>{const r=e.getBoundingClientRect(),v=document.querySelector('#hostedAreaViewport').getBoundingClientRect();return {top:r.top,bottom:r.bottom,h:innerHeight,mapTop:v.top,mapHeight:v.height,width:document.documentElement.scrollWidth,viewport:innerWidth}});
  assert(position.top>=0&&position.bottom<=position.h&&position.mapTop>=position.bottom-1&&position.mapHeight>=100&&position.width<=position.viewport+1,JSON.stringify(position));
  assert.equal(await f.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
  assert.match(await f.locator('[data-guide-scene-group-preview]').innerText(),/position unverified/);
  assert.equal(await f.locator('#hostedAreaViewport').getAttribute('data-scene-preview'),'');
  // The selected group's staging markers must not remain as clickable
  // destination entries in the Guide map.
  const hits=await f.locator('details button').allTextContents();assert(!hits.some(t=>t===current.proof.label+' · reference'),JSON.stringify(hits));
  await page.waitForFunction(()=>window.presentations.includes('scene'));
 }
 try{
  await page.goto(origin+'/synthetic-guide-room-host.html');
  const rows=width===390?groups:groups.filter((_,i)=>[0,1,3,9,10,11].includes(i));
  for(const row of rows){const f=await open(row);await assertPreview(f);console.log(width,row[1],'appearance visible inside Guide frame');}
  // A change to the ordinary floor removes the appearance immediately, and
  // returning to the exact original view restores it.
  let f=await open(groups[0]);await assertPreview(f);await f.getByLabel('Map section',{exact:true}).selectOption('0');await f.locator('[data-guide-scene-group-preview]').waitFor({state:'hidden'});assert.equal(await f.locator('[data-guide-scene-appearance]').count(),0);
  await f.getByLabel('Map section',{exact:true}).selectOption('1');await assertPreview(f);
  if(width===390){
   for(const bad of ['stale','duplicate','duplicateView','missingSprite']){
    f=await open(groups[2],bad);
    // For a duplicate native view there is no automatic room selection.
    await f.getByLabel('Map section',{exact:true}).selectOption('1');
    await f.getByText(/rendered pixels/).waitFor({state:'attached',timeout:20000});
    assert.equal(await f.locator('[data-guide-scene-appearance]').count(),0,bad);
    assert.equal(await f.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0,bad);
   }
   // Wiki item lookup reuses the exact group preview, without a Guide run.
   current=fixture(groups[10]);mode='normal';await page.goto(urlFor(JSON.stringify([current.ref.routeId,'items','nugget']),{locate:'1'}));await page.locator('[data-guide-scene-appearance]').first().waitFor();
   assert.match(await page.locator('[data-wiki-map-lookup]').innerText(),/Nugget.*Original reference room only/s);
   assert.equal(await page.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
   // Ordinary Map entry never shows the group panel.
   const ordinary=new URL('/unova-local-review.html',origin);ordinary.searchParams.set('region','Unova');ordinary.searchParams.set('area',current.area);await page.goto(ordinary.href);
   await page.getByLabel('Map section',{exact:true}).selectOption('1');await page.getByText(/rendered pixels/).waitFor({timeout:20000});
   assert.equal(await page.locator('[data-guide-scene-appearance]').count(),0);
  }
  assert.deepEqual(errors,[]);console.log(width,'PASS');
 }finally{await context.close()}
}
(async()=>{const password='synthetic-room-preview-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of process.env.APPEARANCE_WIDTH?[Number(process.env.APPEARANCE_WIDTH)]:[320,390,1280]){await check(browser,origin,password,width);console.log(name,width,'PASS')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
