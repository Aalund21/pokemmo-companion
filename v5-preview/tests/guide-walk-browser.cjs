'use strict';
// Local test only. An optional pinned v122 archive exercises the actual hosted
// room selection before loading any synthetic Atlas records.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-guide-walking-preview',file=process.argv[2];
async function check(page,origin){
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());
 await page.goto(origin,{timeout:60000});
 await page.waitForFunction(()=>v5ReadState.status==='ready');
 const review=await page.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=160;c.height=96;
  c.getContext('2d').fillRect(0,0,160,96);
  const bytes=await (await new Promise(r=>c.toBlob(r))).arrayBuffer();
  const T=V5TilePath;
  function floor(id,name){
   const g={...T.create(5,3),revision:'r-'+id};g.cells.fill('walk');
   return {id,owner:state.current,region:'Unova',title:'Nuvema Town',floor:name,source:'Synthetic floor',width:160,height:96,imageBytesV1:bytes,imageMimeV1:'image/png',tileGrid:g,path:[],markers:[]};
  }
  const maps=[floor('lower','1F'),floor('upper','2F')];
  for(const [i,m] of maps.entries())m.tileGrid=T.edit(m.tileGrid,{col:i?0:4,row:1},'Stairs','Test stairs');
  await new Promise((resolve,reject)=>{
   const req=indexedDB.open('mmo-atlas-v5-preview',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('maps',{keyPath:'id'}).createIndex('owner','owner');
   req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{const d=req.result,t=d.transaction('maps','readwrite');for(const m of maps)t.objectStore('maps').put(m);t.oncomplete=()=>{d.close();resolve()};t.onabort=()=>reject(t.error)};
  });
  const route=V5Routes.find(x=>x.id==='unova:nuvema-town');
  const drafts=V().drafts;
  drafts.challengeV5={run:V5Challenge.newRun({id:'test',name:'Local',at:Date.now()-60000,mode:'story'}),area:route.id,quickStart:true};
  drafts.manualNavigationV5={position:V5RouteTools.manualNavigationPoint(maps[0],{col:0,row:1},T)};
  const evidence={source:'Synthetic only',reviewed:true,requires:[],after:[]};
  go('Adventure','Playthrough');
  return {version:1,areaId:route.id,stops:[{...evidence,key:V5Challenge.guideActionOptions(route)[0].key,mode:'stand',point:{mapId:'upper',col:3,row:1,revision:'r-upper'}}],
   passages:[{...evidence,type:'Stairs up',from:T.portalRef(maps[0],{col:4,row:1}),to:T.portalRef(maps[1],{col:0,row:1})}]};
 });
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 const frame=page.locator('.guide-map-frame'),label=page.locator('.guide-next');
 await frame.locator('iframe').waitFor();
 if(file){
  const child=page.frameLocator('.guide-map-frame iframe');
  await child.locator('#hostedAreaViewport:not([hidden]) canvas').waitFor();
  assert.match(await child.locator('#mapGuideFloor option:checked').innerText(),/Player’s room · 2F/);
  await child.locator('[aria-label*="Section 390"]').first().click();
  assert.match(await child.locator('#mapGuideFloor option:checked').innerText(),/Home · 1F/);
 }
 assert.match(await label.innerText(),/walking path not verified/);
 const snapshot=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().drafts.manualNavigationV5,V().routeChecksV5]));
 const before=await snapshot();
 await page.locator('[data-guide-review]').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(review))});
 const picker=frame.locator('[data-guide-segment]');
 await picker.waitFor();
 for(const [i,count] of [[0,5],[1,4],[0,5]]){
  await picker.selectOption(String(i));
  assert.equal(await picker.inputValue(),String(i));
  const points=await frame.locator('polyline').first().getAttribute('points');
  assert.equal(points.split(' ').length,count);
  assert.match(await label.innerText(),i?/2F/:/1F/);
  assert.equal(await frame.locator('svg image').evaluate(async e=>{const im=new Image();im.src=e.getAttribute('href');await im.decode();return im.naturalWidth}),160);
 }
 // Merely reading another reference page must keep the selected private
 // route segment and its exact SVG mounted; no stale replacement or reset.
 await picker.selectOption('1');
 const mounted=await frame.locator('svg').elementHandle();
 const pages=page.locator('.guide-pages'),next=pages.getByRole('button',{name:'Next',exact:true}),prev=pages.getByRole('button',{name:'Previous',exact:true});
 assert.equal(await next.isEnabled(),true);
 await next.click();
 assert.equal(await picker.inputValue(),'1');
 assert.equal(await mounted.evaluate(el=>el.isConnected&&el===document.querySelector('.guide-map-frame svg')),true);
 await prev.click();
 assert.equal(await picker.inputValue(),'1');
 assert.equal(await mounted.evaluate(el=>el.isConnected&&el===document.querySelector('.guide-map-frame svg')),true);
 assert.match(await label.innerText(),/2F/);
 assert.equal(await snapshot(),before);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('[data-guide-clear-review]').evaluate(e=>e.click());
 await frame.locator('iframe').waitFor();
 assert.equal(await frame.locator('polyline').count(),0);
 assert.equal(await snapshot(),before);
 assert.deepEqual(errors,[]);
}
(async()=>{
 const server=createServer({password,unovaArchivePath:file?path.resolve(file):''});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const p=await browser.newPage({viewport,httpCredentials:{username:'beta',password}});
   p.setDefaultTimeout(18000);
   try{await check(p,'http://127.0.0.1:'+server.address().port);console.log('Guide walk browser OK',viewport.width,file?'v122 and synthetic':'synthetic')}
   finally{await p.close()}
  }
 }finally{await browser?.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
