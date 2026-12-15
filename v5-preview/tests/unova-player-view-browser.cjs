/* Player-view regression using synthetic assets only; actual ROM assets stay private. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../unova-local-review.html'),'utf8');
const start=html.indexOf(' function playerView(data,version){'),end=html.indexOf(' async function load(buffer,version){',start);
assert.ok(start>=0&&end>start);
const boot=html.slice(start,end);
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<main><h1>Research inspector fixture</h1><section id="winterAccessPanel">Research only</section></main>');
   await page.addScriptTag({content:boot});
   await page.evaluate(()=>{
    const img=color=>URL.createObjectURL(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="'+color+'"/></svg>'],{type:'image/svg+xml'}));
    const a=img('red'),b=img('blue');
    playerView({zoneDirectory:[
     {zone:1,name:'Route 1',regional:[[0,1,1],[0,2,1]]},{zone:2,name:'Route 1',regional:[]},{zone:3,name:'Anville Town',anville:true},{zone:4,name:''},{zone:5,name:'Missing Cave'},{zone:6,name:'Castelia City'}
    ],matrices:{0:[{x:1,y:1},{x:2,y:1}]},stitchedImages:{'0_1_1':a,'0_2_1':b},interiorArtwork:{zones:{2:{'0_0':{path:b}}}},pokemmoOverlay:{areas:{anville:{image:a}}},railTerrainReview:{zones:{6:{image:b}}}},'v122');
   });
   const ui=page.locator('#playerMap'),names=ui.locator('#pmNames button');
   assert.equal(await names.count(),4);
   assert.equal(await page.getByText('Research inspector fixture').isVisible(),false);
   await ui.getByRole('searchbox').fill('Route');
   assert.equal(await names.count(),1);
   await names.first().click();
   await page.waitForFunction(()=>document.getElementById('pmInfo').textContent.startsWith('Original-ROM'));
   const terrain=await page.locator('#pmCanvas').evaluate(c=>({w:c.width,h:c.height,left:[...c.getContext('2d').getImageData(64,64,1,1).data],right:[...c.getContext('2d').getImageData(600,64,1,1).data]}));
   assert.deepEqual(terrain,{w:1024,h:512,left:[255,0,0,255],right:[0,0,255,255]});
   assert.equal(await ui.getByLabel('Map section').locator('option').count(),2);
   await ui.getByLabel('Zoom in').click();
   assert.equal(await ui.getByLabel('Reset zoom').innerText(),'150%');
   await ui.getByLabel('Map section').selectOption('1');
   await page.waitForFunction(()=>document.getElementById('pmInfo').textContent.startsWith('Original-ROM'));
   assert.equal(await page.locator('#pmCanvas').evaluate(c=>c.width),512);
   await ui.getByRole('searchbox').fill('');
   await ui.getByRole('button',{name:'Anville Town',exact:true}).click();
   await page.waitForFunction(()=>document.getElementById('pmInfo').textContent.startsWith('Original-ROM'));
   assert.equal(await page.locator('#pmCanvas').evaluate(c=>c.width),1024);
   await ui.getByRole('button',{name:'Castelia City',exact:true}).click();
   await page.waitForFunction(()=>document.getElementById('pmInfo').textContent.startsWith('Incomplete terrain'));
   await ui.getByRole('button',{name:'Missing Cave',exact:true}).click();
   assert.match(await ui.locator('#pmInfo').innerText(),/No reviewed terrain/);
   assert.equal(await ui.locator('#pmViewport').isVisible(),false);
   assert.equal(await page.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
   await ui.getByRole('button',{name:'Research tools',exact:true}).click();
   assert.equal(await page.getByText('Research inspector fixture').isVisible(),true);
   assert.equal(await ui.isVisible(),false);
   await page.getByRole('button',{name:'← Return to Unova maps',exact:true}).click();
   assert.equal(await ui.isVisible(),true);
   assert.equal(await page.getByText('Research inspector fixture').isVisible(),false);
   assert.deepEqual(errors,[]);
   // Hosted player uses catalog plus selected images, never the archive at startup.
   const requests=[];
   // Synthetic private pack, pinned only in the test response; production hash is unchanged.
   const pack=Buffer.from('<!doctype html><html><head><meta charset="utf-8"></head><body><button id="kanto">Kanto</button><button id="hoenn">Hoenn</button><button id="johto">Johto</button><button id="sinnoh">Sinnoh</button><p id="selected"></p><script>for(const b of document.querySelectorAll("button"))b.onclick=()=>document.getElementById("selected").textContent=b.textContent;<'+ '/script></body></html>');
   const packHash=require('node:crypto').createHash('sha256').update(pack).digest('hex');
   const packHtml=html.replace(/bytes:8389065,sha256:'[a-f0-9]{64}'/,"bytes:"+pack.length+",sha256:'"+packHash+"'");
   assert.notEqual(packHtml,html);
   const base='http://127.0.0.1:9876',fixture={version:'v122',regional:[{matrix:'0',season:'Standard',cells:[{x:8,y:10,id:0,size:1,name:'Route 1'},{x:9,y:10,id:1,size:1,name:'Route 1'}],labels:[{name:'Route 1',x:9,y:10.5}],access:[{name:'Anville Town',source:'Route 1',x:9.4,y:10.5,kind:'native entrance'}]}],areas:[{name:'Route 1',views:[{label:'Outdoor map',kind:'native',zone:1,w:2,h:1,cells:[{x:0,y:0,id:0,size:1},{x:1,y:0,id:1,size:1}]}]},{name:'Anville Town',views:[{label:'Town map',kind:'native',zone:418,w:2,h:2,cells:[{x:0,y:0,id:2,size:2}],markers:[{key:'npc',type:'actor',x:26.5/32,y:38.5/32,label:'Native NPC',conditional:false,sprite:1,sw:18,sh:29,script:3097},{key:'den',type:'footage-registration',x:44.5/32,y:16.5/32,label:'Raid den staircase bottom',conditional:false},{key:'conditional',type:'interactable',x:1.5,y:1.5,label:'Conditional interaction',conditional:true}]}]}]};
   fixture.areas[0].views[0].markers=[{key:'route-exit',type:'warp',x:1.8,y:.5,label:'Native transition to Anville Town',conditional:false,destination:{name:'Anville Town',zone:418}}];
   await page.route(base+'/**',route=>{
    const u=new URL(route.request().url());requests.push(u.pathname);
    if(u.pathname==='/unova-local-review.html')return route.fulfill({contentType:'text/html',body:u.searchParams.has('regionPackFixture')?packHtml:html});
    if(u.pathname==='/v5-map-npc-card.js')return route.fulfill({contentType:'text/javascript',body:require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-map-npc-card.js'),'utf8')});
    if(u.pathname==='/api/unova-map/v122/npc-references')return route.fulfill({contentType:'application/json',body:JSON.stringify({area:'Anville Town',routeId:'fixture',scriptLinks:{3097:'fixture-trainer'},trainers:[{id:'fixture-trainer',name:'Fixture Trainer',listedReward:500,rematchListed:true,team:[{species:'Lillipup',level:10}],rematchStages:[{stage:'Badge scaling',scaling:'Source-listed range',team:[{species:'Herdier',levelRange:{min:30,max:50},moves:['Crunch']}]}]}],npcs:[{name:'Gift giver',role:'Show a Pokémon',itemIds:['gift']}],gifts:[{id:'gift',name:'Rare Candy',location:'Show a Pokémon'}],shops:[{name:'Fixture shop',items:['Potion']}],trades:[{name:'Revive',input:'2 Escape Ropes'}],randomRewards:[]})});

    if(u.pathname==='/api/unova-map/v122/catalog'){const body=JSON.stringify(fixture);return route.fulfill({contentType:'application/json',body})}
    if(/^\/api\/unova-map\/v122\/image\/[0-2]$/.test(u.pathname))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="red"/></svg>'});
    return route.fulfill({status:404,body:'not found'});
   });
   await page.goto(base+'/unova-local-review.html');
   await page.getByText('Unova ready · 2 named areas',{exact:true}).waitFor();
   assert.equal(requests.filter(x=>x.includes('/image/')).length,0);
   const hosted=page.locator('#hostedPlayerMap'),world=hosted.locator('#worldMapStage');
   assert.equal(await world.getByRole('button',{name:'Unova',exact:true}).count(),1);
   for(const name of ['Kanto','Johto','Hoenn','Sinnoh'])assert.equal(await world.getByRole('button',{name,exact:true}).count(),1);
   assert.equal(await hosted.getByRole('searchbox').isVisible(),false);
   const map=world.locator('svg'),before=await map.getAttribute('viewBox');
   assert.equal(await map.getAttribute('data-map-mode'),'world');
   assert.deepEqual((await map.locator('[data-world-label]').allTextContents()).sort(),['Hoenn','Johto','Kanto','Sinnoh','Unova']);
   assert.equal(await map.locator('[data-region-land]').count(),5);
   assert.equal(await map.locator('[data-world-region] rect').count(),0,'World regions are landmasses, not rectangular buttons');
   const worldGeometry=await map.evaluate(svg=>{
    const pts=name=>[...svg.querySelector('[data-world-region="'+name+'"] polygon').points].map(p=>Number(p.x.toFixed(4))+','+Number(p.y.toFixed(4)));
    const johto=pts('Johto'),kanto=pts('Kanto');
    const labels=[...svg.querySelectorAll('[data-world-label]')],boxes=labels.map(t=>t.getBBox());
    const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
    return {shared:johto.filter(p=>kanto.includes(p)).sort(),overlap:boxes.some((b,i)=>boxes.slice(i+1).some(t=>overlap(b,t))),font:Number(labels[0].getAttribute('font-size'))*Math.hypot(svg.getScreenCTM().a,svg.getScreenCTM().b)};
   });
   assert.deepEqual(worldGeometry.shared,['25,13.5','25,18.9']);assert.equal(worldGeometry.overlap,false);assert.ok(worldGeometry.font>=9&&worldGeometry.font<=18.01);
   await map.evaluate(svg=>{const p=svg.createSVGPoint();p.x=15;p.y=6;const c=p.matrixTransform(svg.getScreenCTM());for(let i=0;i<8;i++)svg.dispatchEvent(new WheelEvent('wheel',{clientX:c.x,clientY:c.y,deltaY:-100,bubbles:true,cancelable:true}))});
   assert.equal(await map.getAttribute('data-map-mode'),'world','Zoom into ocean must not open a region');
   await world.getByLabel('Fit overview').click();assert.equal(await map.getAttribute('viewBox'),before);

   await world.getByLabel('Zoom map in').click();assert.notEqual(await map.getAttribute('viewBox'),before);
   await world.getByLabel('Fit overview').click();assert.equal(await map.getAttribute('viewBox'),before);
   await world.getByRole('button',{name:'Unova',exact:true}).locator('[data-region-land]').click();
   assert.equal(await map.getAttribute('data-map-mode'),'region');
   assert.equal(await world.getByRole('button',{name:'Route 1',exact:true}).isVisible(),true);
   assert.equal(await world.getByRole('button',{name:'Anville Town',exact:true}).isVisible(),true);
   assert.equal(await world.getByRole('button',{name:'Anville Town',exact:true}).locator('title').textContent(),'Access from Route 1 · native entrance · destination position and traversal unverified');
   assert.match(await world.locator('svg').textContent(),/↳ Anville Town/);
   // Map names must occupy empty space, not cover the native artwork or one another.
   const measureLabels=()=>map.evaluate(svg=>{
    const labels=[...svg.querySelectorAll('[data-regional-label]')].filter(g=>g.getAttribute('visibility')==='visible');
    const shown=labels.filter(g=>g.querySelector('[data-map-label-box]').getAttribute('visibility')==='visible');
    const bounds=shown.map(g=>{const r=g.querySelector('[data-map-label-box]');return ['x','y','width','height'].map(k=>Number(r.getAttribute(k)))});
    const terrain=[...svg.querySelectorAll('image')].map(r=>['x','y','width','height'].map(k=>Number(r.getAttribute(k))));
    const intersects=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
    const route=labels.find(g=>g.getAttribute('aria-label')==='Route 1'),text=route.querySelector('text');
    const m=svg.getScreenCTM();
    return {shown:shown.length,terrainOverlap:bounds.some(b=>terrain.some(t=>intersects(b,t))),labelOverlap:bounds.some((b,i)=>bounds.slice(i+1).some(t=>intersects(b,t))),anchor:[route.querySelector('circle').getAttribute('cx'),route.querySelector('circle').getAttribute('cy')],font:Number(text.getAttribute('font-size'))*Math.hypot(m.a,m.b)};
   });
   const fitLabels=await measureLabels();assert.equal(fitLabels.shown,2);assert.equal(fitLabels.terrainOverlap,false);assert.equal(fitLabels.labelOverlap,false);assert.deepEqual(fitLabels.anchor,['9','10.5']);assert.ok(fitLabels.font>=8&&fitLabels.font<=15.01);
   await world.getByLabel('Zoom map in').click();
   const zoomLabels=await measureLabels();assert.equal(zoomLabels.terrainOverlap,false);assert.equal(zoomLabels.labelOverlap,false);assert.deepEqual(zoomLabels.anchor,fitLabels.anchor);assert.ok(zoomLabels.font>fitLabels.font&&zoomLabels.font<=15.01);
   await world.getByLabel('Fit overview').click();

   await world.getByRole('button',{name:'Route 1',exact:true}).locator('[data-map-label-box]').click();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.deepEqual([...new Set(requests.filter(x=>x.includes('/image/')))].sort(),['/api/unova-map/v122/image/0','/api/unova-map/v122/image/1']);
   assert.equal(await hosted.locator('canvas').evaluate(c=>c.width),1024);
   await hosted.getByLabel('Original image size').click();
   assert.equal(await hosted.locator('canvas').evaluate(c=>[c.width,c.getBoundingClientRect().width].join(',')),'1024,1024');
   await hosted.getByLabel('Fit map').click();
   assert.ok(await hosted.locator('canvas').evaluate(c=>c.getBoundingClientRect().width<=c.width));
   const areaViewport=hosted.getByLabel('Area map: drag to pan, pinch to zoom',{exact:true}),areaCanvas=hosted.locator('#hostedMapCanvas');
   const initialWidth=await areaCanvas.evaluate(c=>c.getBoundingClientRect().width);
   const rect=await areaViewport.boundingBox(),cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
   const event=(name,pointerId,x,y)=>areaViewport.dispatchEvent(name,{pointerId,pointerType:'touch',clientX:x,clientY:y,button:0,bubbles:true});
   await event('pointerdown',1,cx-40,cy);
   await event('pointerdown',2,cx+40,cy);
   await event('pointermove',2,cx+100,cy);
   await event('pointerup',1,cx-40,cy);
   await event('pointerup',2,cx+100,cy);
   assert.ok(await areaCanvas.evaluate(c=>c.getBoundingClientRect().width)>initialWidth,'Pinch preserves source canvas and increases displayed scale');
   assert.equal(await areaCanvas.evaluate(c=>c.width),1024);
   await hosted.getByLabel('Original image size').click();
   await hosted.getByLabel('Zoom in',{exact:true}).click();
   await areaViewport.evaluate(v=>{v.scrollLeft=0;v.scrollTop=0});
   await event('pointerdown',3,cx+45,cy);
   await event('pointermove',3,cx-45,cy);
   await event('pointerup',3,cx-45,cy);
   assert.ok(await areaViewport.evaluate(v=>v.scrollLeft)>30,'Dragging pans within the original-resolution terrain');
   const camera=await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop]);
   await hosted.getByText('Map layers',{exact:true}).click();
   await hosted.getByLabel('NPCs',{exact:true}).uncheck();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.deepEqual(await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop]),camera,'Layer changes preserve map camera');
   await hosted.getByLabel('NPCs',{exact:true}).check();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   await hosted.getByText('Map layers',{exact:true}).click();
   await hosted.getByLabel('Fit map').click();
   await hosted.getByLabel('Zoom out',{exact:true}).click();
   assert.equal(await world.isVisible(),true,'Zooming out at fit returns to the region');
   await world.getByRole('button',{name:'Route 1',exact:true}).locator('[data-map-label-box]').click();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();

   await hosted.getByRole('button',{name:'↑ Region map',exact:true}).click();
   await world.getByRole('button',{name:'Anville Town',exact:true}).locator('[data-map-label-box]').click();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(requests.filter(x=>x.includes('/image/2')).length,1);
   assert.equal(await hosted.getByText('Map landmarks (2)',{exact:true}).count(),1);
   assert.equal(requests.filter(x=>x.endsWith('/npc-references')).length,0);
   await hosted.getByLabel('Fit map').click();
   await areaCanvas.click({position:await areaCanvas.evaluate(c=>({x:(26.5/64)*c.clientWidth,y:(38.5/64)*c.clientHeight-7}))});
   const npc=page.getByRole('dialog',{name:'NPC card'});
   await npc.getByRole('heading',{name:'Fixture Trainer',exact:true}).waitFor();
   await npc.getByLabel('NPC battle stage').selectOption('1');
   assert.match(await npc.innerText(),/Herdier/);assert.match(await npc.innerText(),/30–50/);assert.match(await npc.innerText(),/Crunch/);
   await npc.getByLabel('Close NPC card').click();
   assert.equal(await npc.isVisible(),false);assert.equal(await hosted.locator('#hostedMapCanvas').isVisible(),true);
   assert.equal(requests.filter(x=>x.endsWith('/npc-references')).length,1);

   await hosted.getByText('Map layers',{exact:true}).click();
   await hosted.getByLabel('Conditional NPCs / events').check();
   await hosted.getByText('Map landmarks (3)',{exact:true}).waitFor();
   await hosted.getByLabel('NPCs',{exact:true}).uncheck();
   await hosted.getByText('Map landmarks (2)',{exact:true}).waitFor();
   await hosted.getByLabel('MMO references').uncheck();
   await hosted.getByText('Map landmarks (1)',{exact:true}).waitFor();

   await hosted.getByRole('button',{name:'↑ Region map',exact:true}).click();
   await world.getByRole('button',{name:'Route 1',exact:true}).locator('[data-map-label-box]').click();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   const exit=hosted.locator('[data-connection-label="route-exit"]');
   await exit.waitFor({state:'visible'});
   assert.equal(await exit.textContent(),'→ Anville Town');
   await hosted.getByText('Map layers',{exact:true}).evaluate(e=>e.parentElement.open=true);
   await hosted.getByLabel('Exits',{exact:true}).uncheck();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(await exit.count(),0);
   await hosted.getByLabel('Exits',{exact:true}).check();
   await exit.waitFor({state:'visible'});
   await exit.click();
   await hosted.getByRole('heading',{name:'Anville Town',exact:true}).waitFor();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(await world.isVisible(),false,'Exit navigation stays in the area viewer');
   assert.equal(requests.some(x=>x.startsWith('/api/unova-checkpoint/')),false);
   assert.equal(await page.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
   // A regional click opens local-file options without any upload or speculative fetch.
   await page.goto(base+'/unova-local-review.html?regionPackFixture=1');
   await page.getByText('Unova ready · 2 named areas',{exact:true}).waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await page.getByText(/Choose the verified four_region_navigation_preview/).waitFor();
   assert.equal(await page.locator('#mapOptions').evaluate(d=>d.open),true);
   const regionInput=page.getByLabel('Verified four-region map preview');
   const bad=Buffer.from(pack);bad[bad.length-2]^=1;
   await regionInput.setInputFiles({name:'preview.html',mimeType:'text/html',buffer:bad});
   await page.getByText(/Private preview integrity check failed/).waitFor();
   assert.equal(await page.locator('iframe').count(),0);
   await regionInput.setInputFiles({name:'preview.html',mimeType:'text/html',buffer:pack});
   const privateFrame=page.frameLocator('iframe[title="Private regional map preview"]');
   await privateFrame.locator('#selected').getByText('Kanto',{exact:true}).waitFor();
   assert.equal(await page.locator('iframe').getAttribute('sandbox'),'allow-scripts');
   await page.getByRole('button',{name:'↑ World map',exact:true}).click();
   await page.getByText('Unova ready · 2 named areas',{exact:true}).waitFor();
   await page.locator('[data-world-region="Sinnoh"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Sinnoh',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await page.getByRole('button',{name:'Forget private preview'}).click();
   await page.getByText('Unova ready · 2 named areas',{exact:true}).waitFor();
   await page.locator('[data-world-region="Johto"]').press('Enter');
   await page.getByText(/Choose the verified four_region_navigation_preview/).waitFor();
   assert.equal(await page.locator('iframe').count(),0);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
 console.log('Unova player map browser checks passed on 320, 390 and 1280px');
})().catch(e=>{console.error(e);process.exitCode=1});
