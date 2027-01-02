/* Real player-view update behavior, with synthetic catalog/terrain only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const makeCatalog=(release,{removeFloor=false,duplicateFloor=false,connections=false,reorder=false,removeArea=false}={})=>{
 const floors=[{label:'Outdoor',kind:'native',zone:1,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]}];
 if(!removeFloor)floors.push({label:'Inside',kind:'native',zone:2,w:1,h:1,cells:[{x:0,y:0,id:1,size:1}],markers:[{key:'npc',type:'actor',x:.5,y:.5,sprite:2,sw:16,sh:16,label:'Fixture NPC'}]});
 const areas=removeArea?[{name:'Unrelated Town',views:floors}]:[{name:'Synthetic Town',views:floors}];
 if(duplicateFloor)areas.push({name:'Synthetic Town',views:[{...floors[1],label:'Competing Inside'}]});
 if(connections){
  floors[1].markers.push({key:'cave-portal',type:'warp',x:.75,y:.75,label:'Cave entrance',destination:{name:'Synthetic Cave',zone:5,matrix:'0'}});
  const views=[{label:'Entrance',kind:'native',zone:5,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:3,size:1}],markers:[]},{label:'Different room',kind:'native',zone:6,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:4,size:1}],markers:[]}];
  if(reorder)views.reverse();
  areas.push({name:'Synthetic Cave',views});
 }
 // Synthetic padding reproduces the real 1.1 MB decoded catalog (no private artwork).
 return {version:'v122',release,padding:'x'.repeat(1109315),areas,regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Synthetic Town'}],labels:[{name:'Synthetic Town',x:5.5,y:5.5}],access:[]}]};
};
(async()=>{
 const browser=await chromium.launch();
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),base='http://127.0.0.1:9875',errors=[],requests=[];
  const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64),d='d'.repeat(64),e='e'.repeat(64);let release=a,failCatalog=false,removeFloor=false,duplicateFloor=false,connections=false,reorder=false,highDensity=false,holdImage=null,removeArea=false;
  const fixture=()=>makeCatalog(release,{removeFloor,duplicateFloor,connections,reorder,removeArea});
  page.on('pageerror',e=>errors.push(e.message));await page.clock.install();
  if(width===390)await page.addInitScript(()=>{delete AbortSignal.any;delete AbortSignal.timeout;delete AbortSignal.prototype.throwIfAborted});
  await page.route(base+'/**',async route=>{
   const u=new URL(route.request().url());requests.push(u.pathname+u.search);
   if(u.pathname==='/embed-fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><iframe title="Map" style="width:100%;height:430px;border:0" src="/unova-local-review.html?region=Unova&amp;area=Synthetic%20Town&amp;'+(u.searchParams.get('mode')==='guide'?'guide=1':'map=1&amp;report=1')+'"></iframe>'});
   if(u.pathname==='/unova-local-review.html')return route.fulfill({contentType:'text/html',body:read('unova-local-review.html')});
   if(['/v5-unova-map-refresh.js','/v5-native-map-landmark-data.js','/v5-map-wiki-reference-data.js','/v5-map-wiki-resolver.js','/v5-map-story-reference-data.js','/v5-map-crossing-reference-data.js','/v5-map-npc-card.js','/v5-map-request.js','/v5-guide-arrival-references.js','/v5-incremental-map-viewer.js'].includes(u.pathname))return route.fulfill({contentType:'text/javascript',body:read(u.pathname.slice(1))});
   if(u.pathname==='/api/unova-map/current/catalog')return failCatalog?route.fulfill({status:503,body:'unavailable'}):route.fulfill({json:fixture()});
   if(u.pathname==='/api/unova-map/v122/catalog'){const {release:_,...fallback}=fixture();return route.fulfill({json:fallback});}
   if(u.pathname.startsWith('/api/unova-map/v122/image/'))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="green"/></svg>'});
   if(u.pathname==='/api/unova-map/current/release')return route.fulfill({json:{release}});
   if(u.pathname.startsWith('/api/unova-map/current/image/')){if(holdImage)await holdImage;return u.searchParams.get('release')!==release?route.fulfill({status:409,body:'stale'}):route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="'+(highDensity?1024:512)+'" height="'+(highDensity?1024:512)+'"><rect width="100%" height="100%" fill="'+(release===a?'red':'blue')+'"/></svg>'})}
   return route.fulfill({status:404,body:'not found'});
  });
  await page.goto(base+'/unova-local-review.html?area=Synthetic%20Town');
  const host=page.locator('#hostedPlayerMap'),select=host.getByLabel('Map section');
  await host.getByRole('heading',{name:'Synthetic Town',exact:true}).waitFor();
  await select.selectOption('1');
  await host.getByText('Map landmarks (1)',{exact:true}).click();
  await host.getByText('Fixture NPC',{exact:true}).waitFor();
  assert.equal(await host.getAttribute('data-map-release'),a);
  await host.getByText('Fixture NPC',{exact:true}).click();
  await host.getByRole('dialog',{name:'NPC card'}).waitFor();
  assert.match(await host.getByRole('dialog',{name:'NPC card'}).locator('img').getAttribute('src'),new RegExp('release='+a+'$'));
  await host.getByRole('button',{name:'Close NPC card'}).click();
  // A successful background refresh must not zoom out a player inspecting
  // the same floor, or move the visible portion of that map.
  const camera=()=>host.locator('#hostedAreaViewport').evaluate(v=>[v.querySelector('canvas').clientWidth,v.scrollLeft,v.scrollTop]);
  await host.getByRole('button',{name:'Original image size'}).click();
  await host.getByRole('button',{name:'Zoom in'}).click();
  await host.locator('#hostedAreaViewport').evaluate(v=>{v.scrollLeft=93;v.scrollTop=83});
  const priorCamera=await camera();assert.equal(priorCamera[0],768);assert.ok(priorCamera[2]>0);
  release=b;failCatalog=true;await page.clock.runFor(31000);
  assert.equal(await host.getAttribute('data-map-release'),a);assert.equal(await select.inputValue(),'1');
  failCatalog=false;await page.clock.runFor(30000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,b);
  await host.getByText('Map landmarks (1)',{exact:true}).click();
  await host.getByText('Fixture NPC',{exact:true}).waitFor();assert.equal(await select.inputValue(),'1');
  assert.deepEqual(await camera(),priorCamera,'same geometry retains zoom and pan');
  await host.getByText('Fixture NPC',{exact:true}).click();await host.getByRole('dialog',{name:'NPC card'}).waitFor();
  assert.match(await host.getByRole('dialog',{name:'NPC card'}).locator('img').getAttribute('src'),new RegExp('release='+b+'$'));
  await host.getByRole('button',{name:'Close NPC card'}).click();
  // New backing density invalidates the saved camera even if the logical
  // floor matches. Default fit must not inherit a stale scroll offset.
  release='f'.repeat(64);highDensity=true;await page.clock.runFor(31000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,release);
  await host.getByText('Map landmarks (1)',{exact:true}).waitFor();
  assert.equal(await host.locator('#hostedMapCanvas').evaluate(c=>c.width),1024);
  assert.equal((await camera())[2],0);assert.ok((await camera())[0]<priorCamera[0]);
  highDensity=false;
  // If the player changes the camera while new terrain is still in flight,
  // the snapshot must not overwrite that input when the images finish.
  await host.getByRole('button',{name:'Original image size'}).click();
  let finishImage;holdImage=new Promise(resolve=>{finishImage=resolve});
  release='9'.repeat(64);await page.clock.runFor(31000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,release);
  try{await host.getByRole('button',{name:'Fit map'}).click()}finally{finishImage();holdImage=null}
  await host.getByText('Map landmarks (1)',{exact:true}).waitFor();
  assert.equal(await host.getByRole('button',{name:'Original image size'}).getAttribute('aria-pressed'),'false');
  assert.equal((await camera())[2],0);
  // Even when the original first area row still has the selected floor, a
  // competing same-name/section/matrix row must not silently win restoration.
  release=c;duplicateFloor=true;await page.clock.runFor(31000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,c);
  assert.equal(await select.isVisible(),false,'ambiguous refreshed floor must not restore first area row');
  assert.equal(await host.locator('#worldMapStage svg').getAttribute('data-map-mode'),'region');
  // A strictly unique release still restores correctly, and a subsequent
  // removed floor must return to the regional view rather than another floor.
  release=d;duplicateFloor=false;
  await page.goto(base+'/unova-local-review.html?area=Synthetic%20Town');
  await host.getByRole('heading',{name:'Synthetic Town',exact:true}).waitFor();await select.selectOption('1');
  await host.getByText('Map landmarks (1)',{exact:true}).waitFor();
  release=e;removeFloor=true;await page.clock.runFor(31000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,e);
  assert.equal(await select.isVisible(),false);
  assert.equal(await host.locator('#worldMapStage svg').getAttribute('data-map-mode'),'region');
  assert.ok(requests.filter(x=>x.includes('/image/')).every(x=>x.includes('/current/image/')&&/\?release=[a-f0-9]{64}$/.test(x)));
  const count=requests.filter(x=>x.endsWith('/current/release')).length;
  await page.evaluate(()=>closeMap());await page.clock.runFor(61000);
  assert.equal(requests.filter(x=>x.endsWith('/current/release')).length,count);
  // Production regression: active catalog returns 503 and the larger legacy
  // catalog is still valid. The fallback must mount and load map images.
  failCatalog=true;removeFloor=false;
  const fallbackResponse=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/unova-map/v122/catalog'&&r.status()===200);
  await page.goto(base+'/unova-local-review.html?area=Synthetic%20Town');
  await fallbackResponse;await host.getByRole('heading',{name:'Synthetic Town',exact:true}).waitFor();
  await select.selectOption('1');
  await host.getByText('Map landmarks (1)',{exact:true}).click();
  await host.getByText('Fixture NPC',{exact:true}).click();
  await host.getByRole('dialog',{name:'NPC card'}).waitFor();
  assert.match(await host.getByRole('dialog',{name:'NPC card'}).locator('img').getAttribute('src'),/\/v122\/image\/2$/);
  assert(requests.some(x=>x==='/api/unova-map/v122/catalog'));
  await host.getByRole('button',{name:'Close NPC card'}).click();
  // Starting on the pinned fallback must not strand the player there.
  // An unavailable current catalog must leave the exact selected floor intact.
  release='7'.repeat(64);await page.clock.runFor(31000);
  assert.equal(await host.getAttribute('data-map-release'),null);
  assert.equal(await select.locator('option:checked').innerText(),'Inside');
  failCatalog=false;await page.clock.runFor(31000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,release,{timeout:10000});
  assert.equal(await select.locator('option:checked').innerText(),'Inside','fallback must recover to exact selected floor');
  await host.getByText('Map landmarks (1)',{exact:true}).click();
  await host.getByText('Fixture NPC',{exact:true}).click();
  await host.getByRole('dialog',{name:'NPC card'}).waitFor();
  assert.match(await host.getByRole('dialog',{name:'NPC card'}).locator('img').getAttribute('src'),new RegExp('release='+release+'$'));
  await host.getByRole('button',{name:'Close NPC card'}).click();
  // The catalog-local doorway index must be rebuilt when the same exact
  // destination moves to a different list index in a new release.
  release=a;failCatalog=false;removeFloor=false;connections=true;reorder=false;
  await page.goto(base+'/unova-local-review.html?area=Synthetic%20Town');
  await host.getByRole('heading',{name:'Synthetic Town',exact:true}).waitFor();await select.selectOption('1');
  const door=host.locator('[data-connection-pin="cave-portal"]');
  await door.waitFor({state:'visible'});assert.equal(await door.getAttribute('aria-label'),'Open Synthetic Cave · Entrance');
  await door.click();await host.getByRole('heading',{name:'Synthetic Cave',exact:true}).waitFor();
  assert.equal(await select.inputValue(),'0');
  await host.getByRole('button',{name:'Previous map: Synthetic Town',exact:true}).click();
  await host.getByRole('heading',{name:'Synthetic Town',exact:true}).waitFor();assert.equal(await select.inputValue(),'1');
  release=b;reorder=true;await page.clock.runFor(31000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,b);
  await door.waitFor({state:'visible'});assert.equal(await door.getAttribute('aria-label'),'Open Synthetic Cave · Entrance');
  await door.click();await host.getByRole('heading',{name:'Synthetic Cave',exact:true}).waitFor();
  assert.equal(await select.inputValue(),'1','must open the unique exact section in the refreshed catalog');
  assert.equal(await select.locator('option:checked').innerText(),'Entrance');
  // A background release must not substitute an unrelated region preview
  // for a Guide objective or hide the only map in a sighting card.
  for(const [mode,conflict] of [['guide','removed'],['report','duplicate']]){
   release=a;removeFloor=false;duplicateFloor=false;connections=false;reorder=false;
   await page.goto(base+'/embed-fixture?mode='+mode);
   const embedded=page.frameLocator('iframe'),section=embedded.getByLabel('Map section');
   await embedded.locator('#hostedAreaViewport').waitFor({state:'visible'});
   await section.selectOption('1');
   assert.equal(await section.locator('option:checked').innerText(),'Inside');
   release=b;await page.clock.runFor(31000);
   await embedded.locator('#hostedPlayerMap[data-map-release="'+b+'"]').waitFor();
   assert.equal(await section.locator('option:checked').innerText(),'Inside','unchanged floor survives refresh');
   release=c;removeFloor=conflict==='removed';duplicateFloor=conflict==='duplicate';
   await page.clock.runFor(31000);
   await Promise.race([embedded.getByText(/selected map section is no longer available/i).waitFor({state:'visible'}),embedded.locator('#hostedPlayerMap[data-map-release="'+c+'"]').waitFor({state:'attached'})]);
   assert.equal(await embedded.locator('#worldMapStage').count(),0,'no unrelated regional overview in an area embed');
   await embedded.getByText(/selected map section is no longer available/i).waitFor({state:'visible'});
   assert.equal(await embedded.locator('#hostedAreaViewport').count(),0);
   if(mode==='guide')await embedded.getByRole('link',{name:'Open full area map'}).waitFor({state:'visible'});
   release=(mode==='guide'?'ab':'cd').repeat(32);removeFloor=false;duplicateFloor=false;
   await page.clock.runFor(31000);
   await embedded.locator('#hostedPlayerMap[data-map-release="'+release+'"]').waitFor({state:'attached'});
   await embedded.locator('#hostedAreaViewport').waitFor({state:'visible'});
   assert.equal(await section.locator('option:checked').innerText(),'Inside','exact previous floor recovers without substituting another floor');
  }
  for(const [mode,digests] of [['guide','123'],['report','456']]){
   const [before,ambiguous,recovered]=[...digests].map(x=>('0'+x).repeat(32));
   release=before;removeArea=true;removeFloor=false;duplicateFloor=false;connections=false;reorder=false;
   await page.goto(base+'/embed-fixture?mode='+mode);
   const embedded=page.frameLocator('iframe');
   await embedded.getByText(/No matching native area map in this release/).waitFor();
   const count=requests.filter(p=>p.includes('/image/')).length;
   // The same unavailable message is visible before the asynchronous
   // refresh. Wait for the old text node to be replaced by the new render.
   await embedded.locator('#status').evaluate(el=>{window.previousUnavailableText=el.firstChild});
   release=ambiguous;removeArea=false;duplicateFloor=true;
   await page.clock.runFor(31000);
   await page.waitForFunction(()=>{const win=document.querySelector('iframe')?.contentWindow;return win?.previousUnavailableText&&!win.previousUnavailableText.isConnected&&/No matching native area map in this release/.test(win.document.getElementById('status')?.textContent)});
   await embedded.getByText(/No matching native area map in this release/).waitFor();
   assert.equal(requests.filter(p=>p.includes('/image/')).length,count,'ambiguous initial area must not request either map');
   release=recovered;duplicateFloor=false;
   await page.clock.runFor(31000);
   await embedded.locator('#hostedPlayerMap[data-map-release="'+recovered+'"]').waitFor({state:'attached',timeout:10000});
   await embedded.locator('#hostedAreaViewport').waitFor({state:'visible'});
   assert.equal(await embedded.getByLabel('Map section').locator('option:checked').innerText(),'Outdoor');
  }
  // The pinned fallback may itself lack a requested area. Embedded maps
  // must recover to a new exact available area without a manual page reload.
  for(const mode of ['guide','report']){
   failCatalog=true;removeArea=true;duplicateFloor=false;
   await page.goto(base+'/embed-fixture?mode='+mode);
   const embedded=page.frameLocator('iframe');
   await embedded.getByText(/No matching native area map in this release/).waitFor();
   const count=requests.filter(p=>p.includes('/image/')).length;
   release=(mode==='guide'?'8a':'8b').repeat(32);failCatalog=false;removeArea=false;
   await page.clock.runFor(31000);
   await embedded.locator('#hostedPlayerMap[data-map-release="'+release+'"]').waitFor({state:'attached',timeout:10000});
   await embedded.locator('#hostedAreaViewport').waitFor({state:'visible'});
   assert.equal(await embedded.getByLabel('Map section').locator('option:checked').innerText(),'Outdoor');
   assert.ok(requests.filter(p=>p.includes('/image/')).slice(count).every(p=>p.endsWith('release='+release)),'fallback recovery never requests stale image IDs');
  }
  assert.deepEqual(errors,[]);await page.close();console.log('Unova live release, compatible camera restoration, density reset, duplicate-floor rejection, reindexed doorway and oversized legacy fallback passed at '+width+'px');
 }await require('./embedded-map-outage-browser.cjs')(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
