/* Physical device testing still required. Synthetic profiles, loopback only. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {createServer}=require('../beta-server.cjs');
const server=createServer();
const ship='hoenn:abandoned-ship', scanner='item:b1f-locked-rooms-scanner-6', mossdeep='hoenn:mossdeep-city';
async function workflow(page,origin){
 const errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)failed.push(r.url()+' '+r.status())});
 await page.goto(origin,{waitUntil:'load'});
 await page.evaluate(()=>{V().drafts.atlasRegionalAccessV5={enabled:true,records:[],flyMaps:[]};go('Adventure','Route library')});
 const focus=m=>page.locator('[data-library-focus="'+m+'"]');
 const form=page.locator('[data-puzzle-objective]');
 const choose=async id=>{
  await form.evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
  await form.locator('[name="objective"]').selectOption(id);
  await form.getByRole('button',{name:'Show objective',exact:true}).click();
 };
 const open=async id=>page.getByRole('button',{name:'Open',exact:true}).and(page.locator('[data-library-route="'+id+'"]')).click();
 const before=await page.evaluate(()=>JSON.stringify(V().routeChecksV5||{}));
 await open(ship);
 await focus('travel').click();
 await choose(scanner);
 await page.getByRole('heading',{name:'Scanner',exact:true}).waitFor();
 const target=page.locator('[data-puzzle-acquisition="'+mossdeep+'"]');
 await target.waitFor();
 assert.equal(await target.count(),1);
 assert.match(await page.locator('[data-puzzle-panel]').textContent(),/Candidate acquisition: Mossdeep City/);
 const widths=await page.locator('[data-puzzle-panel]').evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));
 assert.ok(widths.scroll<=widths.client+2,'Puzzle panel should not overflow the horizontal viewport');
 await target.click();
 await page.locator('[data-puzzle-return]').waitFor();
 assert.match(await page.getByRole('heading',{name:'Area workspace · Hoenn · Mossdeep City',exact:true}).textContent(),/Mossdeep/);
 await page.locator('[data-puzzle-return]').click();
 assert.equal(await focus('travel').getAttribute('aria-pressed'),'true');
 assert.equal(await form.locator('[name="objective"]').inputValue(),scanner);
 assert.equal(await page.evaluate(()=>JSON.stringify(V().routeChecksV5||{})),before);
 // Reload preserves the selected reference, not a completion.
 await page.evaluate(()=>{remember();save()});await page.reload({waitUntil:'load'});
 await page.evaluate(()=>go('Adventure','Route library'));
 assert.equal(await form.locator('[name="objective"]').inputValue(),scanner);
 assert.equal(await focus('travel').getAttribute('aria-pressed'),'true');
 await focus('collect').click();assert.equal(await form.locator('[name="objective"]').inputValue(),scanner);
 await focus('battle').click();assert.equal(await form.locator('[name="objective"]').inputValue(),scanner);
 // Another character has no selection or completion from this one.
 const original=await page.locator('#profile').inputValue();
 page.once('dialog',d=>d.accept('Synthetic mobile second character'));
 await page.locator('#newProfile').click();
 await page.evaluate(()=>go('Adventure','Route library'));
 await open(ship);await focus('travel').click();
 assert.equal(await form.locator('[name="objective"]').inputValue(),'');
 await page.locator('#profile').selectOption(original);
 await page.evaluate(()=>go('Adventure','Route library'));
 assert.equal(await form.locator('[name="objective"]').inputValue(),scanner);
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
   page.setDefaultTimeout(20000);
   try{await workflow(page,origin);console.log(name+' mobile puzzle regression passed at 390 × 844')}finally{await page.close()}
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
