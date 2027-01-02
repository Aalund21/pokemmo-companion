/* Run by incremental-map-refresh-browser.cjs with the existing Chromium instance.
   Entirely synthetic same-origin responses. No game or bucket access. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const base='http://127.0.0.1:9846',url=base+'/unova-local-review.html',release='a'.repeat(64);
const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const cells=Array.from({length:30},(_,i)=>({id:i<15?'1':'2',x:i%6,z:Math.floor(i/6),image:(i+1).toString(16).padStart(64,'0')}));
const codes={Kanto:'BPRE',Johto:'IPKE',Hoenn:'BPEE',Sinnoh:'CPUE'};
const names={BPRE:{1:'Route 3',2:'Test Town',3:'Cave',4:'Cave',5:'Route 3 · Gate 1F'},IPKE:{1:'Route 30',2:'Test Town'},BPEE:{1:'Route 102',2:'Test Town'},CPUE:{1:'Route 202',2:'Test Town'}};
Object.assign(names.BPRE,{'5_0':'Viridian City · section 5_0'});
Object.assign(names.IPKE,{'343':'Safari Zone · section 343'});Object.assign(names.CPUE,{'518':'Turnback Cave · section 518'});
Object.assign(names.BPEE,{'24_26':'Underwater 128 · section 24_26','0_50':'Underwater 124','0_51':'Underwater 125','0_52':'Underwater 126','0_53':'Underwater 127','0_54':'Underwater','0_55':'Underwater','0_56':'Underwater','24_101':'Underwater · Underwater'});
const groups={BPRE:{'Route 3':[1,'5'],'Viridian City':['5_0']},IPKE:{'Safari Zone':['343']},CPUE:{'Turnback Cave':['518']},BPEE:{'Underwater 128':['24_26'],'Underwater 124':['0_50'],'Underwater 125':['0_51'],'Underwater 126':['0_52'],'Underwater 127':['0_53'],Underwater:['0_54','0_55','0_56','24_101']}};
const catalog={version:'v122',release,regional:[{matrix:'0',labels:[],access:[],cells:[{id:2,x:3,y:4,name:'Far Away'}]}],
 areas:[{name:'Route 3',views:[{zone:1,w:1,h:1,cells:[{id:0,x:0,y:0,size:1}],label:'Outside'}]}]};
const expectedMap=['/v5-map-interior-references.js','/v5-native-map-landmark-data.js','/v5-map-wiki-reference-data.js','/v5-map-wiki-resolver.js','/v5-map-story-reference-data.js','/v5-map-crossing-reference-data.js','/v5-map-npc-card.js','/v5-map-request.js','/v5-guide-arrival-references.js','/v5-incremental-map-viewer.js','/v5-unova-map-refresh.js'];
module.exports=async function testStreaming(browser){
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:true}),errors=[],requests=[];
  page.setDefaultTimeout(6000);page.on('pageerror',e=>errors.push(e.message));
  let hold=false,releaseLoad,holdTiles=false,tileReplies=[];
  await page.route(base+'/**',async route=>{
   const u=new URL(route.request().url()),p=u.pathname;
   if(p==='/map-host')return route.fulfill({contentType:'text/html',body:'<details id="sighting-map" open><summary>Show area map</summary><div id="map-card"><iframe id="v5-live-map" style="width:100%;height:600px" src="/unova-local-review.html?region=Kanto&area=Route+3"></iframe></div></details>'});
   if(p==='/map-overview-host')return route.fulfill({contentType:'text/html',body:'<details id="sighting-map" open><summary>Show area map</summary><div id="map-card"><iframe id="v5-live-map" style="width:100%;height:600px" src="/unova-local-review.html?map=1"></iframe></div></details>'});
   if(p==='/unova-local-review.html')return route.fulfill({contentType:'text/html',body:read(p.slice(1))});
   if(expectedMap.includes(p))return route.fulfill({contentType:'text/javascript',body:read(p.slice(1))});
   if(p.startsWith('/api/'))requests.push(p);
   if(p==='/api/incremental-map/v1/release')return route.fulfill({json:{schema:1,release,regions:Object.values(codes)}});
   if(p==='/api/unova-map/current/release')return route.fulfill({json:{release}});
   if(p==='/api/unova-map/current/catalog')return route.fulfill({json:catalog});
   if(p.startsWith('/api/unova-map/current/image/'))return route.fulfill({contentType:'image/png',body:Buffer.from(img.split(',')[1],'base64')});
   if(p==='/api/incremental-map/v1/places')return route.fulfill({json:{schema:1,release,places:names,groups}});
   if(p==='/api/map-npc-references'){
    assert.equal(u.searchParams.get('region'),'Kanto');assert.equal(u.searchParams.get('area'),'Route 3');
    return route.fulfill({json:{region:'Kanto',area:'Route 3',requestedArea:'Route 3',trainers:[{id:'t',name:'Lass Test',team:[{species:'Fixture',level:9}]}],npcs:[],shops:[],trades:[],gifts:[],randomRewards:[]}});
   }
   const start=p.match(/\/current\/([A-Z]{4})$/);
   if(start){
    const region=start[1];
    if(hold&&region==='IPKE')await new Promise(r=>{releaseLoad=r});
    return route.fulfill({json:{schema:1,release,region,payload:{unit:1,names:names[region],groups:groups[region],overview:{schema:1,unit:1,components:[{name:'Main',cells}]}}}}).catch(()=>{});
   }
   const region=p.split('/')[5];
   if(p.endsWith('/tiles')){
    assert.equal(u.searchParams.get('release'),release);
    const ids=u.searchParams.get('ids').split(',');assert.ok(ids.length<=12);
    const images=Object.fromEntries(ids.map(id=>[id,img]));
    if(holdTiles)await new Promise(resolve=>tileReplies.push(resolve));
    return route.fulfill({json:{schema:1,region,release,component:0,payload:{component:0,images}}}).catch(()=>{});
   }
   if(p.includes('/sections/')){
    const sectionId=p.split('/').pop();
    const section={bounds:[0,0,10,10],cells:[{x:0,z:0,w:10,h:10,image:'a'}],markers:[{type:'object',x:5,z:5,key:'example',nativeTrainerClass:'Lass',nativeTrainerName:'Test',graphics:1},{type:'warp',x:1,z:2,status:'linked',arrival:[1,2],target:sectionId==='2'?'1':'2'},{type:'background',nativeItemName:'Test Item',x:3,z:7},{type:'warp',x:8,z:8,status:'unresolved',target:3}]};
    return route.fulfill({json:{schema:1,region,release,sectionId,payload:{region,sectionId,section,images:{a:img},sprites:{[region]:{1:{src:img,w:16,h:16}}}}}});
   }
   return route.fulfill({status:404});
  });
  const world=page.locator('[data-map-mode="world"]'),viewport=page.getByLabel('Map viewport, drag to pan or pinch to zoom',{exact:true});
  const button=name=>page.getByRole('button',{name,exact:true});
  const waitView=prior=>page.waitForFunction(v=>document.querySelector('[aria-label^="Map viewport"]')?.getAttribute('viewBox')!==v,prior);
  await page.goto(url);await world.waitFor();assert.deepEqual(requests,[],'No map API on first paint');
  // A slow prior choice cannot replace the latest user action.
  hold=true;
  const delayed=page.waitForRequest('**/current/IPKE');await world.locator('[data-world-region="Johto"]').press('Enter');await delayed;
  await world.locator('[data-world-region="Kanto"]').press('Enter');
  await viewport.waitFor();hold=false;releaseLoad?.();
  await page.waitForFunction(()=>document.querySelectorAll('svg image[href]').length===30);
  assert.equal(requests.some(p=>p.includes('/unova-map/')||p.endsWith('/release')),false);
  assert.equal(requests.filter(p=>p.endsWith('/tiles')).length,3);
  const labels=viewport.locator('[data-area-label] text');
  assert.deepEqual((await labels.allTextContents()).sort(),['Route 3','Test Town']);
  const first=await viewport.getAttribute('viewBox');
  await button('Zoom in').click();await waitView(first);
  const zoomed=await viewport.getAttribute('viewBox');
  await viewport.press('ArrowRight');await waitView(zoomed);
  const offset=await viewport.getAttribute('viewBox');
  await button('Open Route 3').press('Enter');
  await page.getByRole('heading',{name:'Route 3 · 1'}).waitFor();
  await page.locator('summary').filter({hasText:'2 sections'}).click();
  const floors=page.getByLabel('Browse sections in this area');await floors.selectOption('5');
  await page.getByRole('heading',{name:'Route 3 · Gate 1F · 5'}).waitFor();
  await button('Inspect Lass Test').press('Enter');
  const dialog=page.getByRole('dialog',{name:'NPC card'});await dialog.getByText('Fixture',{exact:true}).waitFor();
  assert.match(await dialog.innerText(),/unverified/);
  assert.equal(await dialog.locator('img').getAttribute('src'),img);
  await button('Close NPC card').click();
  await button('← Previous section').click();await page.getByRole('heading',{name:'Route 3 · 1'}).waitFor();
  await page.locator('summary').filter({hasText:'2 sections'}).click();
  await button('Items (1)').click();await button('Test Item · 3, 7').click();
  assert.equal(await viewport.locator('[data-map-pin]').count(),0);
  await button('Zoom in').click();
  await page.waitForFunction(()=>!document.querySelector('[aria-label="Zoom out"]').disabled);
  const areaCamera=await viewport.getAttribute('viewBox');
  assert.equal(await viewport.locator('[data-native-exit]').count(),1);assert.equal(await viewport.locator('[data-native-exit]').getAttribute('fill'),'transparent');await button('Open Test Town').press('Enter');
  await page.getByRole('heading',{name:'Test Town · 2'}).waitFor();
  assert.equal(await viewport.locator('[data-map-pin]').count(),0);
  await page.getByText(/Arrival from Route 3/).waitFor();
  await button('← Previous section').click();await page.getByRole('heading',{name:'Route 3 · 1'}).waitFor();
  assert.equal(await viewport.getAttribute('viewBox'),areaCamera);
  await button('↑ Region overview').click();await page.getByRole('heading',{name:'Kanto · regional overview'}).waitFor();
  assert.equal(await viewport.getAttribute('viewBox'),offset);
  assert.equal(requests.filter(p=>p.endsWith('/tiles')).length,3,'reused terrain after return');
  await button('Fit map').click();
  await page.waitForFunction(v=>document.querySelector('[aria-label^="Map viewport"]').getAttribute('viewBox')===v,first);
  // Pinching must change the camera without opening the pressed area.
  await viewport.evaluate(svg=>{
   const r=svg.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   for(const [type,i,x] of [['pointerdown',1,-18],['pointerdown',2,18],['pointermove',2,76],['pointerup',1,-18],['pointerup',2,76]]){
    svg.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:i,pointerType:'touch',clientX:cx+x,clientY:cy,button:0}));
   }
  });
  await waitView(first);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await button('↑ World map').click();await world.waitFor();
  await button('Search all regions').click();const input=page.getByRole('searchbox');
  await input.fill('Route 3');
  await page.getByRole('button',{name:/Route 3\s*Kanto/}).waitFor();
  await page.getByRole('button',{name:/Route 3\s*Unova/}).waitFor();
  assert.equal(await page.getByRole('button',{name:/Route 30/}).count(),0);
  await page.getByRole('button',{name:/Route 3\s*Kanto/}).click();
  await page.getByRole('heading',{name:'Route 3 · 1'}).waitFor();
  assert.equal(requests.filter(p=>p.endsWith('/tiles')).length,3,'direct entry skipped overview terrain');
  // The global search must open the corrected native underwater section,
  // not the different room carrying its old route label.
  await button('↑ World map').click();await world.waitFor();
  await button('Search all regions').click();
  await page.getByRole('searchbox').fill('Underwater 126 Hoenn');
  const corrected=page.getByRole('button',{name:/Route 126 · Underwater\s*Hoenn/});
  await corrected.waitFor();assert.equal(await corrected.count(),1);
  await corrected.click();
  await page.getByRole('heading',{name:'Route 126 · Underwater · 0_51'}).waitFor();
  assert.ok(requests.includes('/api/incremental-map/v1/regions/BPEE/sections/0_51'));
  assert.equal(requests.includes('/api/incremental-map/v1/regions/BPEE/sections/0_52'),false);
  await button('↑ World map').click();await world.waitFor();await button('Search all regions').click();
  await page.getByRole('searchbox').fill('Seafloor Cavern underwater entrance');
  await page.getByRole('button',{name:/Seafloor Cavern · Underwater entrance\s*Hoenn/}).click();
  await page.getByRole('heading',{name:'Seafloor Cavern · Underwater entrance · 24_26'}).waitFor();
  await button('↑ World map').click();await world.waitFor();await button('Search all regions').click();
  await page.getByRole('searchbox').fill('Viridian City Original house');
  await page.getByRole('button',{name:/Viridian City · Original house\s*Kanto/}).click();
  await page.getByRole('heading',{name:'Viridian City · Original house · 5_0'}).waitFor();
  await button('↑ World map').click();await world.waitFor();await button('Search all regions').click();
  await page.getByRole('searchbox').fill('Safari Zone Original zone 1 Johto');
  await page.getByRole('button',{name:/Safari Zone · Original zone 1\s*Johto/}).click();
  await page.getByRole('heading',{name:'Safari Zone · Original zone 1 · 343'}).waitFor();
  await button('↑ World map').click();await world.waitFor();await button('Search all regions').click();
  await page.getByRole('searchbox').fill('Turnback Cave Original pillar 1 room 4 Sinnoh');
  await page.getByRole('button',{name:/Turnback Cave · Original pillar 1 room 4\s*Sinnoh/}).click();
  await page.getByRole('heading',{name:'Turnback Cave · Original pillar 1 room 4 · 518'}).waitFor();
  requests.length=0;
  for(const [name,code] of Object.entries(codes)){
   await page.goto(url+'?'+new URLSearchParams({region:name,area:names[code][1]}));
   await page.getByRole('heading',{name:names[code][1]+' · 1'}).waitFor();
   assert.deepEqual(requests.splice(0),['/api/incremental-map/v1/current/'+code,'/api/incremental-map/v1/regions/'+code+'/sections/1']);
  }
  await page.goto(url+'?region=Unova&area=Route+3');
  await page.getByRole('heading',{name:'Route 3',exact:true}).waitFor();
  await page.waitForFunction(()=>document.body.textContent.includes('Original-ROM terrain with restored NPC and landmark references.')&&document.querySelector('#hostedMapCanvas')?.width===512);
  assert.equal(requests.includes('/api/unova-map/current/image/2'),false);
  await page.goto(url+'?region=Kanto&area=Cave');
  await page.getByLabel('Choose section').waitFor();
  assert.equal(await page.getByLabel('Choose section').locator('option').count(),2);
  assert.equal(await page.getByRole('heading',{name:'Kanto · regional overview'}).count(),1);
  assert.equal(requests.some(p=>p.includes('checkpoint')||p.includes('private-region-pack')),false);
  // The app deliberately preserves its world-map iframe while another tab
  // is active; hiding an iframe does not change document.visibilityState.
  if(width===390){
   await page.addInitScript(()=>{
    if(window.parent===window||location.pathname!=='/unova-local-review.html')return;
    // Drive the actual poll callback explicitly. Browser timer throttling
    // for hidden iframes must not decide whether the test passes.
    const nativeInterval=window.setInterval,fetcher=window.fetch;
    window.mapPollCallbacks=[];window.mapPollReads=[];window.mapTileSignals=[];
    window.setInterval=(callback,delay,...args)=>{
     if(delay===30000){window.mapPollCallbacks.push(()=>callback(...args));return nativeInterval(callback,3600000,...args)}
     return nativeInterval(callback,delay,...args);
    };
    window.fetch=(resource,...args)=>{const p=new URL(typeof resource==='string'?resource:resource.url,location.href).pathname;if(p.endsWith('/release'))window.mapPollReads.push(p);if(p.endsWith('/tiles'))window.mapTileSignals.push(args[0]?.signal);return fetcher(resource,...args)};
   });
   await page.goto(base+'/map-host');
   const child=page.frameLocator('#v5-live-map');
   await child.getByRole('heading',{name:'Route 3 · 1'}).waitFor();
   for(const region of ['Kanto','Unova']){
    if(region==='Unova'){
     await page.evaluate(()=>document.querySelector('#v5-live-map').src='/unova-local-review.html?region=Unova&area=Route+3');
     await child.getByRole('heading',{name:'Route 3',exact:true}).waitFor();
    }
    const frame=page.frames().find(f=>f!==page.mainFrame()&&f.url().includes('/unova-local-review.html'));
    await frame.waitForFunction(()=>window.mapPollCallbacks?.length>0);
    const poll=()=>frame.evaluate(()=>{const before=mapPollReads.length;mapPollCallbacks.at(-1)();return mapPollReads.length-before});
    const path=region==='Kanto'?'/api/incremental-map/v1/release':'/api/unova-map/current/release';
    // Sighting cards put the map inside a native disclosure; closing the
    // disclosure or hiding the card cannot leave a background map polling.
    for(const hide of ['disclosure','parent-hidden','parent-css','frame-hidden']){
     const count=await frame.evaluate(()=>mapPollReads.length);
     const setHidden=async value=>page.evaluate(({hide,value})=>{
      const f=document.querySelector('#v5-live-map'),d=document.querySelector('#sighting-map'),card=document.querySelector('#map-card');
      if(hide==='disclosure')d.open=!value;else if(hide==='parent-hidden')card.hidden=value;else if(hide==='parent-css')card.style.display=value?'none':'';else f.hidden=value;
     },{hide,value});
     await setHidden(true);
     assert.equal(await poll(),0,region+' '+hide+' must not poll');
     const resumed=page.waitForRequest(r=>new URL(r.url()).pathname===path);
     await setHidden(false);await resumed;
     assert.equal(await frame.evaluate(()=>mapPollReads.length),count+1,region+' '+hide+' resumes automatic release checking once');
     await child.getByRole('heading',{name:region==='Kanto'?'Route 3 · 1':'Route 3',exact:true}).waitFor();
    }
   }
   await page.goto(base+'/map-overview-host');
   const map=page.frameLocator('#v5-live-map');
   await map.locator('[data-map-mode="world"]').waitFor();
   holdTiles=true;
   await map.locator('[data-world-region="Kanto"]').press('Enter');
   const overviewFrame=page.frames().find(f=>f!==page.mainFrame()&&f.url().includes('/unova-local-review.html'));
   await overviewFrame.waitForFunction(()=>window.mapTileSignals?.length>0);
   const started=await overviewFrame.evaluate(()=>mapTileSignals.length);
   await page.evaluate(async()=>{document.querySelector('#sighting-map').open=false;await new Promise(r=>setTimeout(r,0))});
   assert.equal(await overviewFrame.evaluate(()=>mapTileSignals.every(s=>s?.aborted)),true,'collapsed regional overview cancels pending terrain reads');
   holdTiles=false;tileReplies.splice(0).forEach(resolve=>resolve());
   await page.evaluate(()=>document.querySelector('#sighting-map').open=true);
   await overviewFrame.waitForFunction(n=>mapTileSignals.length>n,started);
   await overviewFrame.waitForFunction(()=>document.querySelectorAll('svg image[href]').length===30);
   await map.getByRole('heading',{name:'Kanto · regional overview'}).waitFor();

  }
  assert.deepEqual(errors,[]);await page.close();
  console.log('World search, direct entry, viewport streaming, camera and NPC cards passed at '+width+'px');
 }
};
