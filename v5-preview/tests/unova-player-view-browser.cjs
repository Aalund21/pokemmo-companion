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
   const pack2=Buffer.from(pack.toString().replace('Kanto</button>','Kanto v2</button>'));
   const hash2=require('node:crypto').createHash('sha256').update(pack2).digest('hex');
   const dualPackHtml=packHtml.replace(/bytes:8463829,sha256:'[a-f0-9]{64}'/,"bytes:"+pack2.length+",sha256:'"+hash2+"'");
   assert.notEqual(dualPackHtml,packHtml);
   const pack4=Buffer.from(pack.toString().replace('Kanto</button>','Kanto NPC v4</button>'));
   const hash4=require('node:crypto').createHash('sha256').update(pack4).digest('hex');
   const allPackHtml=dualPackHtml.replace(/bytes:9999121,sha256:'[a-f0-9]{64}'/,"bytes:"+pack4.length+",sha256:'"+hash4+"'");
   assert.notEqual(allPackHtml,dualPackHtml);
   const pack5=Buffer.from(pack.toString().replace('Kanto</button>','Kanto sprites v5</button>'));
   const hash5=require('node:crypto').createHash('sha256').update(pack5).digest('hex');
   const spritePackHtml=allPackHtml.replace(/bytes:10193398,sha256:'[a-f0-9]{64}'/,"bytes:"+pack5.length+",sha256:'"+hash5+"'");
   assert.notEqual(spritePackHtml,allPackHtml);
   const pack6=Buffer.from(pack.toString().replace('Kanto</button>','Kanto sprites v6</button>'));
   const hash6=require('node:crypto').createHash('sha256').update(pack6).digest('hex');
   const dsPackHtml=spritePackHtml.replace(/bytes:10422837,sha256:'[a-f0-9]{64}'/,"bytes:"+pack6.length+",sha256:'"+hash6+"'");
   assert.notEqual(dsPackHtml,spritePackHtml);
   const pack8=Buffer.from(pack.toString().replace('Kanto</button>','Kanto sprites v8</button>'));
   const hash8=require('node:crypto').createHash('sha256').update(pack8).digest('hex');
   const staticPackHtml=dsPackHtml.replace(/bytes:10460551,sha256:'[a-f0-9]{64}'/,"bytes:"+pack8.length+",sha256:'"+hash8+"'");
   assert.notEqual(staticPackHtml,dsPackHtml);
   const pack9=Buffer.from(pack.toString().replace('Kanto</button>','Kanto sprites v9</button>'));
   const hash9=require('node:crypto').createHash('sha256').update(pack9).digest('hex');
   const envPackHtml=staticPackHtml.replace(/bytes:10508260,sha256:'[a-f0-9]{64}'/,"bytes:"+pack9.length+",sha256:'"+hash9+"'");
   assert.notEqual(envPackHtml,staticPackHtml);
   const pack11=Buffer.from(pack.toString().replace('Kanto</button>','Kanto trainers v11</button>'));
   const hash11=require('node:crypto').createHash('sha256').update(pack11).digest('hex');
   const trainerPackHtml=envPackHtml.replace(/bytes:10826646,sha256:'[a-f0-9]{64}'/,"bytes:"+pack11.length+",sha256:'"+hash11+"'");
   assert.notEqual(trainerPackHtml,envPackHtml);
   // The fixture deliberately sends only public region/area metadata from an opaque iframe.
   const pack12=Buffer.from(pack.toString().replace('Kanto</button>','Kanto references v12</button>').replace('</body>', '<button id="requestRef">Request reference</button><p id="refResult"></p><script>document.getElementById("requestRef").onclick=()=>parent.postMessage({type:"pokemmo:regional-npc-request-v1",request:1,region:"Kanto",area:"Route 3"},"*");addEventListener("message",e=>{if(e.source===parent&&e.data.type==="pokemmo:regional-npc-response-v1"&&e.data.request===1)document.getElementById("refResult").textContent=e.data.reference?.trainers?.[0]?.name||"No reference"});<'+'/script></body>'));
   const hash12=require('node:crypto').createHash('sha256').update(pack12).digest('hex');
   const bridgePackHtml=trainerPackHtml.replace(/bytes:10832089,sha256:'[a-f0-9]{64}'/,"bytes:"+pack12.length+",sha256:'"+hash12+"'");
   assert.notEqual(bridgePackHtml,trainerPackHtml);
   const pack13=Buffer.from(pack12.toString().replace('Kanto references v12</button>','Kanto interactions v13</button>').replace('e.data.reference?.trainers?.[0]?.name||"No reference"','[e.data.reference?.gifts?.[0]?.name,e.data.reference?.shops?.[0]?.name,e.data.reference?.trades?.[0]?.name,e.data.reference?.npcs?.[0]?.name].join(" / ")'));
   const hash13=require('node:crypto').createHash('sha256').update(pack13).digest('hex');
   const interactionPackHtml=bridgePackHtml.replace(/bytes:10836693,sha256:'[a-f0-9]{64}'/,"bytes:"+pack13.length+",sha256:'"+hash13+"'");
   assert.notEqual(interactionPackHtml,bridgePackHtml);
   const pack14=Buffer.from(pack13.toString().replace('Kanto interactions v13</button>','Kanto walk trace v14</button>'));
   const hash14=require('node:crypto').createHash('sha256').update(pack14).digest('hex');
   const walkPackHtml=interactionPackHtml.replace(/bytes:11586399,sha256:'[a-f0-9]{64}'/,"bytes:"+pack14.length+",sha256:'"+hash14+"'");
   assert.notEqual(walkPackHtml,interactionPackHtml);
   const pack15=Buffer.from(pack14.toString().replace('Kanto walk trace v14</button>','Kanto walk trace v15</button>'));
   const hash15=require('node:crypto').createHash('sha256').update(pack15).digest('hex');
   const dsWalkPackHtml=walkPackHtml.replace(/bytes:13760200,sha256:'[a-f0-9]{64}'/,"bytes:"+pack15.length+",sha256:'"+hash15+"'");
   assert.notEqual(dsWalkPackHtml,walkPackHtml);
   const pack16=Buffer.from(pack15.toString().replace('Kanto walk trace v15</button>','Kanto named sections v16</button>'));
   const hash16=require('node:crypto').createHash('sha256').update(pack16).digest('hex');
   const namedPackHtml=dsWalkPackHtml.replace(/bytes:13761880,sha256:'[a-f0-9]{64}'/,"bytes:"+pack16.length+",sha256:'"+hash16+"'");
   assert.notEqual(namedPackHtml,dsWalkPackHtml);
   const pack17=Buffer.from(pack16.toString().replace('Kanto named sections v16</button>','Kanto quick filters v17</button>'));
   const hash17=require('node:crypto').createHash('sha256').update(pack17).digest('hex');
   const filterPackHtml=namedPackHtml.replace(/bytes:13763994,sha256:'[a-f0-9]{64}'/,"bytes:"+pack17.length+",sha256:'"+hash17+"'");
   assert.notEqual(filterPackHtml,namedPackHtml);
   const pack19=Buffer.from(pack17.toString().replace('Kanto quick filters v17</button>','Kanto recorded facing v19</button>'));
   const hash19=require('node:crypto').createHash('sha256').update(pack19).digest('hex');
   const facingPackHtml=filterPackHtml.replace(/bytes:14584115,sha256:'[a-f0-9]{64}'/,"bytes:"+pack19.length+",sha256:'"+hash19+"'");
   assert.notEqual(facingPackHtml,filterPackHtml);
   const pack20=Buffer.from(pack19.toString().replace('Kanto recorded facing v19</button>','Kanto interior names v20</button>'));
   const hash20=require('node:crypto').createHash('sha256').update(pack20).digest('hex');
   const interiorPackHtml=facingPackHtml.replace(/bytes:14584828,sha256:'[a-f0-9]{64}'/,"bytes:"+pack20.length+",sha256:'"+hash20+"'");
   assert.notEqual(interiorPackHtml,facingPackHtml);
   const pack21=Buffer.from(pack20.toString().replace('Kanto interior names v20</button>','Kanto item identities v21</button>'));
   const hash21=require('node:crypto').createHash('sha256').update(pack21).digest('hex');
   const itemPackHtml=interiorPackHtml.replace(/bytes:14649750,sha256:'[a-f0-9]{64}'/,"bytes:"+pack21.length+",sha256:'"+hash21+"'");
   assert.notEqual(itemPackHtml,interiorPackHtml);
   const base='http://127.0.0.1:9876',fixture={version:'v122',regional:[{matrix:'0',season:'Standard',cells:[{x:8,y:10,id:0,size:1,name:'Route 1'},{x:9,y:10,id:1,size:1,name:'Route 1'}],labels:[{name:'Route 1',x:9,y:10.5}],access:[{name:'Anville Town',source:'Route 1',x:9.4,y:10.5,kind:'native entrance'}]}],areas:[{name:'Route 1',views:[{label:'Outdoor map',kind:'native',zone:1,w:2,h:1,cells:[{x:0,y:0,id:0,size:1},{x:1,y:0,id:1,size:1}]}]},{name:'Anville Town',views:[{label:'Town map',kind:'native',zone:418,w:2,h:2,cells:[{x:0,y:0,id:2,size:2}],markers:[{key:'npc',type:'actor',x:26.5/32,y:38.5/32,label:'Native NPC',conditional:false,sprite:1,sw:18,sh:29,script:3097},{key:'den',type:'footage-registration',x:44.5/32,y:16.5/32,label:'Raid den staircase bottom',conditional:false},{key:'conditional',type:'interactable',x:1.5,y:1.5,label:'Conditional interaction',conditional:true}]}]}]};
   fixture.areas[0].views[0].markers=[{key:'route-exit',type:'warp',x:1.8,y:.5,label:'Native transition to Anville Town',conditional:false,destination:{name:'Anville Town',zone:418,arrival:[.25,.25]}},{key:'false-edge',type:'adjacent',x:.03,y:.5,label:'Unverified neighboring chunk',destination:{name:'Anville Town',zone:418}}];
   fixture.areas[0].views[0].matrix='0';fixture.areas[0].views[0].cells[0].winterId=1;fixture.areas[0].views.push({...fixture.areas[0].views[0],matrix:'175',cells:[{x:0,y:0,id:1,size:1},{x:1,y:0,id:0,size:1}]});
   fixture.regional[0].access[0].zone=418;
   fixture.areas[1].views.unshift({label:'Different room',kind:'native',zone:419,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[{key:'ambiguous-exit',type:'warp',x:.5,y:.5,label:'Ambiguous seasonal exit',destination:{name:'Route 1',zone:1}},{key:'three-tile-door',type:'warp',x:5.5/32,y:9.5/32,label:'Three-tile doorway',footprint:[3,1],destination:{name:'Route 1',zone:1,matrix:'0'}}]});
   fixture.regional.push({...fixture.regional[0],matrix:'175',season:'Winter variant',access:[{...fixture.regional[0].access[0],source:'Route 1 winter gate'}]});
   let hostedFixture=false;
   await page.route(base+'/**',route=>{
    const u=new URL(route.request().url());requests.push(u.pathname);
    if(u.pathname==='/unova-local-review.html')return route.fulfill({contentType:'text/html',body:hostedFixture?itemPackHtml.replace('const bytes=19622499,','const bytes='+pack.length+','):u.searchParams.has('regionPackFixture')?itemPackHtml:html});
    if(u.pathname==='/api/private-region-pack/v69'&&hostedFixture)return route.fulfill({contentType:'application/octet-stream',body:pack});
    if(['/v5-map-request.js','/v5-guide-arrival-references.js','/v5-unova-map-refresh.js','/v5-native-map-landmark-data.js','/v5-map-wiki-reference-data.js','/v5-map-wiki-resolver.js','/v5-map-story-reference-data.js','/v5-map-crossing-reference-data.js'].includes(u.pathname))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(__dirname,'..'+u.pathname),'utf8')});
    if(u.pathname==='/v5-map-npc-card.js')return route.fulfill({contentType:'text/javascript',body:require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-map-npc-card.js'),'utf8')});
    if(u.pathname==='/api/unova-map/collectibles'){
     assert.equal(u.searchParams.get('area'),'Anville Town');
     return route.fulfill({json:{area:'Anville Town',requestedArea:'Anville Town',guide:[['Winter visit','Fixture season guidance']],items:[
      {name:'Rare Candy',kind:'gift',location:'Southeastern house',quantity:1,requires:null,floor:'1F'},
      {name:'Fixture Herb',kind:'hidden',location:'Fixture shelf',quantity:2,requires:['Surf'],floor:'B1F'},
      {name:'Fixture Note',kind:'item',location:'Unplaced reference',quantity:1,requires:null}
     ]}});
    }
    if(u.pathname==='/api/unova-map/v122/npc-references')return route.fulfill({contentType:'application/json',body:JSON.stringify({region:'Unova',requestedArea:'Anville Town',area:'Anville Town',routeId:'fixture',scriptLinks:{3097:'fixture-trainer'},trainers:[{id:'fixture-trainer',name:'Fixture Trainer',listedReward:500,rematchListed:true,team:[{species:'Lillipup',level:10}],rematchStages:[{stage:'Badge scaling',scaling:'Source-listed range',team:[{species:'Herdier',levelRange:{min:30,max:50},moves:['Crunch']}]}]}],npcs:[{name:'Gift giver',role:'Show a Pokémon',itemIds:['gift']}],gifts:[{id:'gift',name:'Rare Candy',location:'Show a Pokémon'}],shops:[{name:'Fixture shop',items:['Potion']}],trades:[{name:'Revive',input:'2 Escape Ropes'}],randomRewards:[]})});

    if(u.pathname==='/api/map-npc-references'){assert.deepEqual([...u.searchParams],[['region','Kanto'],['area','Route 3']]);return route.fulfill({contentType:'application/json',body:JSON.stringify({region:'Kanto',area:'Route 3',trainers:[{id:'fixture-lass',name:'Lass Janice',team:[{species:null,level:9}]}],gifts:[{name:'Fixture gift'}],shops:[{name:'Fixture shop'}],trades:[{name:'Fixture trade'}],npcs:[{name:'Fixture NPC'}]})})}
    if(u.pathname==='/api/unova-map/v122/catalog'){const body=JSON.stringify(fixture);return route.fulfill({contentType:'application/json',body})}
    if(/^\/api\/unova-map\/v122\/image\/[0-4]$/.test(u.pathname)){const density=u.pathname.endsWith('/4')?4096:u.pathname.endsWith('/3')?1024:512;return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="'+density+'" height="'+density+'"><rect width="'+density+'" height="'+density+'" fill="'+(u.pathname.endsWith('/1')?'blue':'red')+'"/></svg>'})}

    return route.fulfill({status:404,body:'not found'});
   });
   await page.goto(base+'/unova-local-review.html');
   await page.locator('[data-map-mode="world"]').waitFor();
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
   // Reject wheel anchors outside the visible viewBox (including letterboxing) and zero deltas.
   await map.evaluate(svg=>{
    const [x,y,w,h]=svg.getAttribute('viewBox').split(' ').map(Number);
    const screen=(a,b)=>{const p=svg.createSVGPoint();p.x=a;p.y=b;return p.matrixTransform(svg.getScreenCTM())};
    for(const [a,b,delta] of [[x-1,y+h/2,-100],[x+w+1,y+h/2,-100],[x+w/2,y-1,-100],[x+w/2,y+h+1,-100],[x+w/2,y+h/2,0]]){
     const c=screen(a,b);svg.dispatchEvent(new WheelEvent('wheel',{clientX:c.x,clientY:c.y,deltaY:delta,bubbles:true,cancelable:true}));
    }
    const outside=screen(x-1,y+h/2),inside=screen(x+w/2,y+h/2);
    for(const [type,c] of [['pointerdown',outside],['pointermove',inside],['pointerup',inside]])svg.dispatchEvent(new PointerEvent(type,{pointerId:91,pointerType:'touch',clientX:c.x,clientY:c.y,bubbles:true}));
   });
   assert.equal(await map.getAttribute('viewBox'),before,'Outside gestures and zero wheel deltas must not change the world camera');

   await map.evaluate(svg=>{const p=svg.createSVGPoint();p.x=15;p.y=6;const c=p.matrixTransform(svg.getScreenCTM());for(let i=0;i<8;i++)svg.dispatchEvent(new WheelEvent('wheel',{clientX:c.x,clientY:c.y,deltaY:-100,bubbles:true,cancelable:true}))});
   assert.equal(await map.getAttribute('data-map-mode'),'world','Zoom into ocean must not open a region');
   await world.getByLabel('Fit overview').click();assert.equal(await map.getAttribute('viewBox'),before);

   await world.getByLabel('Zoom map in').click();assert.notEqual(await map.getAttribute('viewBox'),before);
   await world.getByLabel('Fit overview').click();assert.equal(await map.getAttribute('viewBox'),before);
   await world.getByRole('button',{name:'Unova',exact:true}).locator('[data-region-land]').click();
   await page.getByText('Unova ready · 2 named areas',{exact:true}).waitFor();
   assert.equal(await map.getAttribute('data-map-mode'),'region');
   assert.equal(await world.getByRole('button',{name:'Route 1',exact:true}).isVisible(),true);
   assert.equal(await world.getByRole('button',{name:'Anville Town',exact:true}).isVisible(),true);
   const winterShown=(await world.textContent()).includes('estimated winter variant');
   assert.equal(await world.getByRole('button',{name:'Anville Town',exact:true}).locator('title').textContent(),'Access from '+(winterShown?'Route 1 winter gate':'Route 1')+' · native entrance · destination position and traversal unverified');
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
   assert.deepEqual(await hosted.getByLabel('Map section').locator('option').allTextContents(),['Outdoor map · section 1 · Standard','Outdoor map · section 1 · Winter variant']);
   const seasonSection=hosted.getByLabel('Map section');
   assert.equal(await seasonSection.inputValue(),winterShown?'1':'0');
   const firstTileColor=()=>hosted.locator('#hostedMapCanvas').evaluate(c=>[...c.getContext('2d').getImageData(64,64,1,1).data]);
   await seasonSection.selectOption('0');await hosted.getByText(/Original-ROM terrain with restored/).waitFor();assert.deepEqual(await firstTileColor(),[255,0,0,255]);
   await seasonSection.selectOption('1');await hosted.getByText(/Original-ROM terrain with restored/).waitFor();assert.deepEqual(await firstTileColor(),[0,0,255,255]);
   await seasonSection.selectOption(winterShown?'1':'0');await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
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
   // A zero-delta wheel event cannot change zoom or camera position.
   const beforeZero=await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop,v.querySelector('canvas').clientWidth]);
   await areaViewport.dispatchEvent('wheel',{clientX:cx,clientY:cy,deltaY:0,bubbles:true,cancelable:true});
   assert.deepEqual(await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop,v.querySelector('canvas').clientWidth]),beforeZero);
   // Section changes cancel a previous gesture, even if the browser delivers a late move.
   await event('pointerdown',94,cx+45,cy);
   const selectedSeason=await seasonSection.inputValue();
   await seasonSection.selectOption(selectedSeason==='0'?'1':'0');
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   await hosted.getByLabel('Original image size').click();
   const beforeStale=await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop]);
   await event('pointermove',94,cx-45,cy);
   await event('pointerup',94,cx-45,cy);
   assert.deepEqual(await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop]),beforeStale);
   assert.equal(await areaViewport.evaluate(v=>v.style.cursor),'grab');
   await seasonSection.selectOption(selectedSeason);
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();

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
   assert.equal(await hosted.getByLabel('Map section').inputValue(),'1','Regional entrance opens the exact section rather than the first room');
   assert.equal(requests.filter(x=>x.includes('/image/2')).length,1);
   assert.equal(await hosted.getByText('Map landmarks (2)',{exact:true}).count(),1);
   assert.equal(requests.filter(x=>x.endsWith('/npc-references')).length,0);
   assert.equal(requests.filter(x=>x.endsWith('/collectibles')).length,0);
   await hosted.getByRole('button',{name:'Items & gifts',exact:true}).click();
   const collection=page.getByRole('dialog',{name:'Area items and gifts'});
   await collection.getByText('Rare Candy',{exact:true}).waitFor();
   assert.match(await collection.innerText(),/not exact map pins[\s\S]+1F[\s\S]+Rare Candy[\s\S]+Requirements not fully verified[\s\S]+B1F[\s\S]+Fixture Herb ×2[\s\S]+Field moves: Surf/);
   const floorFilter=collection.getByLabel('Filter by listed floor');
   assert.equal(await floorFilter.inputValue(),'','Unlabeled map sections do not determine a floor');
   assert.match(await collection.innerText(),/3 of 3 listed entries/);
   const guide=collection.locator('details').filter({hasText:'Optional collection route'});
   assert.equal(await guide.getByText('Fixture season guidance').isVisible(),false);
   await guide.locator('summary').click();
   assert.equal(await guide.getByText('Fixture season guidance').isVisible(),true);
   await floorFilter.selectOption({label:'B1F'});
   assert.match(await collection.innerText(),/1 of 3 listed entries[\s\S]+Fixture Herb ×2[\s\S]+Field moves: Surf/);
   assert.equal(await collection.getByText('Rare Candy',{exact:true}).count(),0);
   assert.equal(await collection.getByText('Fixture Note',{exact:true}).count(),0);
   assert.equal(await guide.getByText('Fixture season guidance').isVisible(),true);
   await floorFilter.selectOption({label:'Floor not listed'});
   assert.equal(await collection.getByText('Fixture Note',{exact:true}).count(),1);
   assert.equal(await collection.getByText('Fixture Herb ×2',{exact:true}).count(),0);
   await floorFilter.selectOption({label:'All floors'});
   assert.equal(await collection.getByText('Rare Candy',{exact:true}).count(),1);
   const collectionBox=await collection.boundingBox();
   assert.ok(collectionBox.x>=0&&collectionBox.x+collectionBox.width<=width);
   await collection.getByRole('button',{name:'Close items and gifts'}).click();
   assert.equal(await collection.isVisible(),false);
   assert.equal(await hosted.getByLabel('Map section').inputValue(),'1');
   assert.equal(requests.filter(x=>x.endsWith('/collectibles')).length,1);
   await hosted.getByLabel('Fit map').click();
   await areaCanvas.click({position:await areaCanvas.evaluate(c=>({x:(26.5/64)*c.clientWidth,y:(38.5/64)*c.clientHeight-7}))});
   const npc=page.getByRole('dialog',{name:'NPC card'});
   await npc.getByRole('heading',{name:'Fixture Trainer',exact:true}).waitFor();
   await npc.getByLabel('NPC battle stage').selectOption('1');
   assert.match(await npc.innerText(),/Herdier/);assert.match(await npc.innerText(),/30–50/);assert.match(await npc.innerText(),/Crunch/);
   await npc.getByLabel('Close NPC card').click();
   assert.equal(await npc.isVisible(),false);assert.equal(await hosted.locator('#hostedMapCanvas').isVisible(),true);
   assert.equal(requests.filter(x=>x.endsWith('/npc-references')).length,1);

   // Inspect the non-NPC map marker without deleting the other landmark actions.
   await areaCanvas.click({position:await areaCanvas.evaluate(c=>({x:(44.5/64)*c.clientWidth,y:(16.5/64)*c.clientHeight}))});
   const landmarkList=hosted.getByText('Map landmarks (2)',{exact:true}).locator('..');
   assert.equal(await landmarkList.evaluate(d=>d.open),true);
   const selectedReference=landmarkList.locator('[aria-live="polite"]');
   assert.match(await selectedReference.innerText(),/Raid den staircase bottom/);
   assert.match(await selectedReference.innerText(),/MMO placement reference, not confirmed/);
   assert.equal(await landmarkList.getByRole('button').count(),2);
   await landmarkList.getByRole('button',{name:'Raid den staircase bottom',exact:true}).click();
   assert.equal(await landmarkList.getByRole('button',{name:'Native NPC',exact:true}).count(),1);
   assert.match(await selectedReference.innerText(),/Raid den staircase bottom/);

   await hosted.getByText('Map layers',{exact:true}).click();
   await hosted.getByLabel('Conditional NPCs / events').check();
   await hosted.getByText('Map landmarks (3)',{exact:true}).waitFor();
   assert.equal(await hosted.getByText('Map landmarks (3)',{exact:true}).locator('..').locator('[aria-live="polite"]').textContent(),'','Redraw clears stale selected reference');
   await hosted.getByLabel('NPCs',{exact:true}).uncheck();
   await hosted.getByText('Map landmarks (2)',{exact:true}).waitFor();
   await hosted.getByLabel('MMO references').uncheck();
   await hosted.getByText('Map landmarks (1)',{exact:true}).waitFor();

   await hosted.getByRole('button',{name:'↑ Region map',exact:true}).click();
   await world.getByRole('button',{name:'Route 1',exact:true}).locator('[data-map-label-box]').click();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   const exit=hosted.locator('[data-connection-pin="route-exit"]'),exitLabel=hosted.locator('[data-connection-label="route-exit"]');
   await exit.waitFor({state:'visible'});
   assert.equal(await exit.textContent(),'');assert.equal(await exit.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await hosted.locator('[data-connection-pin="false-edge"], [data-connection-label="false-edge"]').count(),0);
   // ResizeObserver can replace overlay children after Playwright resolves an element
   // handle. Resolve the active node and read its geometry in one browser callback.
   const connectionBox=async (key,kind='label')=>{
    const result=await page.waitForFunction(({key,kind})=>{
     const canvas=document.querySelector('#hostedAreaViewport #hostedMapCanvas');
     const layer=canvas?.nextElementSibling;
     const element=layer?.querySelector('[data-connection-'+kind+'="'+CSS.escape(key)+'"]');
     if(!element?.isConnected||!element.getClientRects().length)return false;
     const c=canvas.getBoundingClientRect(),box=element.getBoundingClientRect();
     if(!c.width||!c.height||!box.width||!box.height)return false;
     return {x:box.left-c.left,y:box.top-c.top,right:c.right-box.right,bottom:c.bottom-box.bottom,center:(box.left+box.width/2-c.left)/c.width,width:box.width,height:box.height,canvasWidth:c.width,canvasHeight:c.height,pointer:getComputedStyle(element).pointerEvents,background:getComputedStyle(element).backgroundColor,border:getComputedStyle(element).borderTopWidth,fontSize:getComputedStyle(element).fontSize,text:element.innerText};
    },{key,kind},{timeout:5000});
    try{return await result.jsonValue()}finally{await result.dispose()}
   };
   const inMap=async key=>{
    const metrics=await connectionBox(key);
    assert.ok(['x','y','right','bottom'].every(k=>metrics[k]>=3),JSON.stringify(metrics));
    assert.equal(metrics.pointer,'none');
    assert.equal(metrics.background,'rgba(0, 0, 0, 0)','Exit name is drawn directly on the tiles');
    assert.equal(metrics.border,'0px');
    assert.equal(metrics.fontSize,'10px');
    return metrics;
   };
   assert.equal((await inMap('route-exit')).text,'Anville Town');
   await hosted.getByText('Map layers',{exact:true}).evaluate(e=>e.parentElement.open=true);
   await hosted.getByLabel('Exits',{exact:true}).uncheck();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(await exit.count(),0);assert.equal(await exitLabel.count(),0);
   await hosted.getByLabel('Exits',{exact:true}).check();
   await exit.waitFor({state:'visible'});
   await exit.click();
   await hosted.getByRole('heading',{name:'Anville Town',exact:true}).waitFor();
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(await world.isVisible(),false,'Exit navigation stays in the area viewer');
   assert.equal(await hosted.locator('#hostedMapCanvas').evaluate(c=>{
    const px=c.width/2,data=c.getContext('2d').getImageData(px*.25-20,px*.25-20,40,40).data;
    for(let i=0;i<data.length;i+=4)if(data[i]>240&&data[i+1]>190&&data[i+1]<235&&data[i+2]<150)return true;
    return false;
   }),false,'Arrival must not paint a yellow circle over the artwork');
   const previous=hosted.getByRole('button',{name:'Previous map: Route 1',exact:true});await previous.click();
   await hosted.getByRole('heading',{name:'Route 1',exact:true}).waitFor();await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(await hosted.getByLabel('Map section').inputValue(),winterShown?'1':'0');assert.equal(await hosted.getByText('← Previous map',{exact:true}).isVisible(),false);
   await hosted.getByLabel('Original image size').click();
   await hosted.getByLabel('Zoom in',{exact:true}).click();
   await inMap('route-exit');
   await areaViewport.evaluate(v=>{v.scrollLeft=120;v.scrollTop=50});
   const previousCamera=await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop,v.querySelector('canvas').clientWidth]);
   assert.ok(previousCamera[0]>0,'Fixture must have a nonzero horizontal camera offset');
   await hosted.getByText(/Map landmarks \(/).evaluate(e=>e.parentElement.open=true);
   await hosted.getByRole('button',{name:'Native transition to Anville Town',exact:true}).click();
   await hosted.getByRole('heading',{name:'Anville Town',exact:true}).waitFor();await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   await previous.click();await hosted.getByRole('heading',{name:'Route 1',exact:true}).waitFor();await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.deepEqual(await areaViewport.evaluate(v=>[v.scrollLeft,v.scrollTop,v.querySelector('canvas').clientWidth]),previousCamera,'Previous map restores pan and zoom');
   await hosted.getByLabel('Fit map').click();
   await exit.waitFor({state:'visible'});await exit.click();await hosted.getByRole('heading',{name:'Anville Town',exact:true}).waitFor();await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   await hosted.getByRole('button',{name:'↑ Region map',exact:true}).click();await world.getByRole('button',{name:'Anville Town',exact:true}).locator('[data-map-label-box]').click();await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(await hosted.getByText('← Previous map',{exact:true}).isVisible(),false,'New regional selection clears connection history');
   await hosted.getByLabel('Map section').selectOption('0');await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   const ambiguous=hosted.locator('[data-connection-pin="ambiguous-exit"]');
   assert.equal(await ambiguous.count(),0,'Ambiguous exits must not create clickable targets');
   assert.equal(await hosted.locator('[data-connection-label="ambiguous-exit"]').count(),0);
   assert.equal(await hosted.locator('[data-connection-label="three-tile-door"]').innerText(),'Route 1');
   assert.equal(await hosted.getByRole('heading',{name:'Anville Town',exact:true}).isVisible(),true);
   assert.equal(await hosted.getByLabel('Map section').inputValue(),'0');
   assert.equal(await hosted.getByText('← Previous map',{exact:true}).isVisible(),false);
   const door=hosted.locator('[data-connection-pin="three-tile-door"]');await door.waitFor({state:'visible'});
   const geometry=await connectionBox('three-tile-door','pin');
   assert.ok(Math.abs(geometry.x/geometry.canvasWidth-5/32)<.002&&Math.abs(geometry.width/geometry.canvasWidth-3/32)<.002&&Math.abs(geometry.height/geometry.canvasHeight-1/32)<.002,'Door includes all three native tiles from the left anchor');
   const doorBox=await door.boundingBox();await door.click({position:{x:doorBox.width*5/6,y:doorBox.height/2}});
   await hosted.getByRole('heading',{name:'Route 1',exact:true}).waitFor();
   assert.equal(requests.some(x=>x.startsWith('/api/unova-checkpoint/')),false);
   assert.equal(await page.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
   // The user's north-exit example: a compact destination name stays inside the artwork.
   fixture.areas.push({name:'Nuvema Town',views:[{label:'Outdoor map',kind:'native',zone:500,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[
    {key:'verified:nuvema-north',type:'adjacent',walkable:true,x:.65,y:.025,label:'Path to Route 1',destination:{name:'Route 1',zone:1,matrix:'0'}},
    {key:'nuvema-trees',type:'adjacent',walkable:false,x:.025,y:.5,label:'Unverified boundary',destination:{name:'Route 1',zone:1,matrix:'0'}}
   ]}]});
   await page.goto(base+'/unova-local-review.html?region=Unova&area=Nuvema+Town');
   await hosted.getByRole('heading',{name:'Nuvema Town',exact:true}).waitFor();
   const north=hosted.locator('[data-connection-label="verified:nuvema-north"]');
   await north.waitFor();
   const northPosition=await inMap('verified:nuvema-north');
   assert.equal(northPosition.text,'Route 1');
   const northHitbox=await connectionBox('verified:nuvema-north','pin');
   assert.ok(Math.abs(northPosition.center-.65)<.04&&northPosition.y<20&&northPosition.height<=13,JSON.stringify(northPosition));
   assert.ok(Math.abs(northPosition.y+northPosition.height/2-northHitbox.y-northHitbox.height/2)<=8,'Label stays on the north exit tiles');
   assert.equal(await hosted.locator('[data-connection-label="nuvema-trees"]').count(),0);
   assert.equal(await hosted.locator('#hostedMapCanvas').evaluate(c=>c.width),512);
   // An authorized higher-density image uses the same map coordinates, and
   // a clean no-import view can use all its pixels instead of clipping them.
   fixture.areas.find(a=>a.name==='Nuvema Town').views[0].cells[0].id=4;
   await page.goto(base+'/unova-local-review.html?region=Unova&area=Nuvema+Town');
   await hosted.locator('#hostedMapCanvas[data-high-density][width="4096"]').waitFor({state:'attached'});
   await hosted.locator('[data-connection-label="verified:nuvema-north"]').waitFor();
   assert.ok(Math.abs((await inMap('verified:nuvema-north')).center-northPosition.center)<.01);
   fixture.areas.find(a=>a.name==='Nuvema Town').views[0].cells[0].id=3;
   fixture.areas.find(a=>a.name==='Nuvema Town').views.push({label:'Mixed density fixture',kind:'native',zone:501,w:2,h:1,cells:[{x:0,y:0,id:3,size:1},{x:1,y:0,id:0,size:1}],markers:[]});
   await page.goto(base+'/unova-local-review.html?region=Unova&area=Nuvema+Town');
   await hosted.locator('#hostedMapCanvas[data-high-density]').waitFor({state:'attached'});
   await hosted.locator('[data-connection-label="verified:nuvema-north"]').waitFor();
   assert.equal(await hosted.locator('#hostedMapCanvas').evaluate(c=>c.width),1024);
   const hdPosition=await inMap('verified:nuvema-north'),hdHitbox=await connectionBox('verified:nuvema-north','pin');
   assert.ok(Math.abs(hdPosition.center-northPosition.center)<.01,'Density never moves a logical destination');
   // A single-tile exit deliberately keeps its 22 CSS-pixel touch
   // allowance. Relative width may differ when HD fit shows more pixels;
   // the native tile center and touch-size rule must remain identical.
   for(const hit of [northHitbox,hdHitbox]){
    assert.ok(Math.abs(hit.width-Math.max(22,hit.canvasWidth/32))<1,JSON.stringify(hit));
    assert.ok(Math.abs((hit.x+hit.width/2)/hit.canvasWidth-.65)<.002,JSON.stringify(hit));
   }
   assert.equal(await hosted.locator('[data-connection-label="nuvema-trees"]').count(),0);
   await hosted.getByLabel('Original image size').click();
   assert.equal(await hosted.locator('#hostedMapCanvas').evaluate(c=>c.clientWidth),1024);
   await hosted.getByLabel('Fit map').click();
   await hosted.getByLabel('Map section').selectOption('1');
   await hosted.getByText(/Original-ROM terrain with restored/).waitFor();
   assert.equal(await hosted.locator('#hostedMapCanvas').evaluate(c=>c.width),1024);
   assert.equal(await hosted.locator('#hostedMapCanvas[data-high-density]').count(),0,'Mixed sources must not be called HD');
   await hosted.getByLabel('Map section').selectOption('0');
   await hosted.locator('[data-connection-label="verified:nuvema-north"]').waitFor();
   await hosted.locator('[data-connection-pin="verified:nuvema-north"]').click();
   await hosted.getByRole('heading',{name:'Route 1',exact:true}).waitFor();
   // All four regions open from the authenticated hosted fixture without file selection.
   hostedFixture=true;
   await page.goto(base+'/unova-local-review.html');await page.locator('[data-map-mode="world"]').waitFor();
   for(const region of ['Kanto','Johto','Hoenn','Sinnoh']){
    await page.locator('[data-world-region="'+region+'"]').press('Enter');
    await page.frameLocator('iframe[title="Private regional map preview"]').locator('#selected').getByText(region,{exact:true}).waitFor();
    assert.equal(await page.locator('iframe').getAttribute('sandbox'),'allow-scripts');
    await page.getByRole('button',{name:'↑ World map',exact:true}).click();await page.locator('[data-map-mode="world"]').waitFor();
   }
   assert.equal(requests.filter(x=>x==='/api/private-region-pack/v69').length,1,'Verified package stays in memory across region choices');
   hostedFixture=false;
   // Missing hosted storage opens local-file fallback without uploading anything.
   await page.goto(base+'/unova-local-review.html?regionPackFixture=1');
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await page.getByText(/Choose the verified four-region HTML preview/).waitFor();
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
   await page.getByText(/Remembered on this browser/).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto',{exact:true}).waitFor();
   await page.getByRole('button',{name:'↑ World map',exact:true}).click();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Sinnoh"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Sinnoh',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await page.getByRole('button',{name:'Forget private preview'}).click();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Johto"]').press('Enter');
   await page.getByText(/Choose the verified four-region HTML preview/).waitFor();
   assert.equal(await page.locator('iframe').count(),0);
   await regionInput.setInputFiles({name:'preview-v2.html',mimeType:'text/html',buffer:pack2});
   await privateFrame.locator('#selected').getByText('Johto',{exact:true}).waitFor();
   await page.getByRole('button',{name:'↑ World map',exact:true}).click();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto v2',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto v2',{exact:true}).waitFor();
   // Corrupt a saved pack, then reload: never render unverified bytes.
   await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('pokemmo-private-region-preview',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});try{await new Promise((resolve,reject)=>{const tx=db.transaction('packs','readwrite');tx.objectStore('packs').put(new Blob(['corrupt']),'active');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}});
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await page.getByText(/Saved preview unavailable or invalid/).waitFor();
   assert.equal(await page.locator('iframe').count(),0);
   await page.getByLabel('Remember on this browser').uncheck();
   await regionInput.setInputFiles({name:'preview.html',mimeType:'text/html',buffer:pack});
   await privateFrame.locator('#selected').getByText('Kanto',{exact:true}).waitFor();
   await page.getByText(/Available in this tab only/).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await page.getByText(/Choose the verified four-region HTML preview/).waitFor();
   assert.equal(await page.locator('iframe').count(),0);
   // Verify the newest private pack uses the same validated storage and reload path.
   await page.getByLabel('Remember on this browser').check();
   await regionInput.setInputFiles({name:'npc-v4.html',mimeType:'text/html',buffer:pack4});
   await privateFrame.locator('#selected').getByText('Kanto NPC v4',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto NPC v4',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'sprites-v5.html',mimeType:'text/html',buffer:pack5});
   await privateFrame.locator('#selected').getByText('Kanto sprites v5',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto sprites v5',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'sprites-v6.html',mimeType:'text/html',buffer:pack6});
   await privateFrame.locator('#selected').getByText('Kanto sprites v6',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto sprites v6',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'sprites-v8.html',mimeType:'text/html',buffer:pack8});
   await privateFrame.locator('#selected').getByText('Kanto sprites v8',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto sprites v8',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'sprites-v9.html',mimeType:'text/html',buffer:pack9});
   await privateFrame.locator('#selected').getByText('Kanto sprites v9',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto sprites v9',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'trainers-v11.html',mimeType:'text/html',buffer:pack11});
   await privateFrame.locator('#selected').getByText('Kanto trainers v11',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto trainers v11',{exact:true}).waitFor();
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'references-v12.html',mimeType:'text/html',buffer:pack12});
   await privateFrame.locator('#selected').getByText('Kanto references v12',{exact:true}).waitFor();
   // Top-level messages are not accepted as opaque child requests.
   await page.evaluate(()=>window.postMessage({type:'pokemmo:regional-npc-request-v1',request:1,region:'Kanto',area:'Route 3'},'*'));
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Lass Janice',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,1);
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,1);
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto references v12',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Lass Janice',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,2);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'interactions-v13.html',mimeType:'text/html',buffer:pack13});
   await privateFrame.locator('#selected').getByText('Kanto interactions v13',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,2);
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto interactions v13',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,3);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'walk-v14.html',mimeType:'text/html',buffer:pack14});
   await privateFrame.locator('#selected').getByText('Kanto walk trace v14',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto walk trace v14',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,4);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'walk-v15.html',mimeType:'text/html',buffer:pack15});
   await privateFrame.locator('#selected').getByText('Kanto walk trace v15',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto walk trace v15',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,5);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'named-sections-v16.html',mimeType:'text/html',buffer:pack16});
   await privateFrame.locator('#selected').getByText('Kanto named sections v16',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto named sections v16',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,6);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'quick-filters-v17.html',mimeType:'text/html',buffer:pack17});
   await privateFrame.locator('#selected').getByText('Kanto quick filters v17',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto quick filters v17',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,7);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'recorded-facing-v19.html',mimeType:'text/html',buffer:pack19});
   await privateFrame.locator('#selected').getByText('Kanto recorded facing v19',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto recorded facing v19',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,8);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'interior-names-v20.html',mimeType:'text/html',buffer:pack20});
   await privateFrame.locator('#selected').getByText('Kanto interior names v20',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto interior names v20',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,9);
   await page.locator('#mapOptions summary').click();
   await regionInput.setInputFiles({name:'item-identities-v21.html',mimeType:'text/html',buffer:pack21});
   await privateFrame.locator('#selected').getByText('Kanto item identities v21',{exact:true}).waitFor();
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto item identities v21',{exact:true}).waitFor();
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,10);
   // An older decoded response must not replace the cache after a newer request wins.
   await page.reload();
   await page.locator('[data-map-mode="world"]').waitFor();
   await page.locator('[data-world-region="Kanto"]').press('Enter');
   await privateFrame.locator('#selected').getByText('Kanto item identities v21',{exact:true}).waitFor();
   await page.evaluate(()=>{
    const original=readHostedCatalog;
    let first=true;
    window.staleReferenceWaiting=false;
    readHostedCatalog=async response=>{
     const data=await original(response);
     if(first&&data.region==='Kanto'&&data.area==='Route 3'){
      first=false;data.gifts[0].name='Stale gift';
      await new Promise(resolve=>{window.releaseStaleReference=resolve;window.staleReferenceWaiting=true});
     }
     return data;
    };
   });
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await page.waitForFunction(()=>window.staleReferenceWaiting===true);
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   await page.evaluate(async()=>{window.releaseStaleReference();await new Promise(resolve=>setTimeout(resolve,0))});
   // Clear the fixture's previous display to require a fresh message from the cache.
   await privateFrame.locator('#refResult').evaluate(e=>e.textContent='');
   await privateFrame.getByRole('button',{name:'Request reference'}).click();
   await privateFrame.locator('#refResult').getByText('Fixture gift / Fixture shop / Fixture trade / Fixture NPC',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/api/map-npc-references').length,12);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
 console.log('Unova player map browser checks passed on 320, 390 and 1280px');
})().catch(e=>{console.error(e);process.exitCode=1});
