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
   await page.close();
  }
 }finally{await browser.close()}
 console.log('Unova player map browser checks passed on 320, 390 and 1280px');
})().catch(e=>{console.error(e);process.exitCode=1});
