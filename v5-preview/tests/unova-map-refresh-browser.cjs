/* Real player-view update behavior, with synthetic catalog/terrain only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const makeCatalog=(release,removeFloor=false)=>{
 const floors=[{label:'Outdoor',kind:'native',zone:1,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]}];
 if(!removeFloor)floors.push({label:'Inside',kind:'native',zone:2,w:1,h:1,cells:[{x:0,y:0,id:1,size:1}],markers:[{key:'npc',type:'actor',x:.5,y:.5,sprite:2,sw:16,sh:16,label:'Fixture NPC'}]});
 // Synthetic padding reproduces the real 1.1 MB decoded catalog (no private artwork).
 return {version:'v122',release,padding:'x'.repeat(1109315),areas:[{name:'Synthetic Town',views:floors}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Synthetic Town'}],labels:[{name:'Synthetic Town',x:5.5,y:5.5}],access:[]}]};
};
(async()=>{
 const browser=await chromium.launch();
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),base='http://127.0.0.1:9875',errors=[],requests=[];
  const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64);let release=a,failCatalog=false,removeFloor=false;
  page.on('pageerror',e=>errors.push(e.message));await page.clock.install();
  if(width===390)await page.addInitScript(()=>{delete AbortSignal.any;delete AbortSignal.timeout;delete AbortSignal.prototype.throwIfAborted});
  await page.route(base+'/**',route=>{
   const u=new URL(route.request().url());requests.push(u.pathname+u.search);
   if(u.pathname==='/unova-local-review.html')return route.fulfill({contentType:'text/html',body:read('unova-local-review.html')});
   if(['/v5-unova-map-refresh.js','/v5-map-npc-card.js','/v5-map-request.js','/v5-guide-arrival-references.js','/v5-incremental-map-viewer.js'].includes(u.pathname))return route.fulfill({contentType:'text/javascript',body:read(u.pathname.slice(1))});
   if(u.pathname==='/api/unova-map/current/catalog')return failCatalog?route.fulfill({status:503,body:'unavailable'}):route.fulfill({json:makeCatalog(release,removeFloor)});
   if(u.pathname==='/api/unova-map/v122/catalog'){const {release:_,...fallback}=makeCatalog(release,removeFloor);return route.fulfill({json:fallback});}
   if(u.pathname.startsWith('/api/unova-map/v122/image/'))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="green"/></svg>'});
   if(u.pathname==='/api/unova-map/current/release')return route.fulfill({json:{release}});
   if(u.pathname.startsWith('/api/unova-map/current/image/'))return u.searchParams.get('release')!==release?route.fulfill({status:409,body:'stale'}):route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="'+(release===a?'red':'blue')+'"/></svg>'});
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
  release=b;failCatalog=true;await page.clock.runFor(31000);
  assert.equal(await host.getAttribute('data-map-release'),a);assert.equal(await select.inputValue(),'1');
  failCatalog=false;await page.clock.runFor(30000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,b);
  await host.getByText('Map landmarks (1)',{exact:true}).click();
  await host.getByText('Fixture NPC',{exact:true}).waitFor();assert.equal(await select.inputValue(),'1');
  await host.getByText('Fixture NPC',{exact:true}).click();await host.getByRole('dialog',{name:'NPC card'}).waitFor();
  assert.match(await host.getByRole('dialog',{name:'NPC card'}).locator('img').getAttribute('src'),new RegExp('release='+b+'$'));
  await host.getByRole('button',{name:'Close NPC card'}).click();
  // Removed floor must return to the regional view, not silently select another floor.
  release=c;removeFloor=true;await page.clock.runFor(31000);
  await page.waitForFunction(d=>document.getElementById('hostedPlayerMap')?.dataset.mapRelease===d,c);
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
  assert.deepEqual(errors,[]);await page.close();console.log('Unova live release and oversized legacy fallback viewer passed at '+width+'px');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
