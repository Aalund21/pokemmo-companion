/* Focused browser regression for keyboard/touch-size area navigation. No game data. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch();
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const context=await browser.newContext({viewport}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   await page.evaluate(()=>window.v5OpenAreaReference('johto:route-30'));
   const progress=()=>page.evaluate(()=>JSON.stringify(V().routeChecksV5||{}));
   const before=await progress();
   for(const mode of ['battle','collect','travel']){
    await page.locator('[data-library-focus="'+mode+'"]').click();
    const picker=page.locator('[data-quick-npc-area]'),search=picker.getByRole('searchbox',{name:'Find an area'}),area=picker.getByLabel('Current area');
    await search.fill('not a real area');
    assert.equal(await picker.getByRole('status').textContent(),'No matching areas');
    assert.equal(await picker.getByRole('button',{name:'Change area'}).isDisabled(),true);
    await search.fill('pokemon tower kanto');
    assert.equal(await area.inputValue(),'kanto:pokemon-tower');
    assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),'johto:route-30','typing never changes the active area');
    assert.equal(await search.evaluate(input=>input===document.activeElement),true);
    await picker.getByRole('button',{name:'Change area'}).click();
    assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),'kanto:pokemon-tower');
    assert.equal(await page.locator('[data-library-focus="'+mode+'"]').getAttribute('aria-pressed'),'true');
    await search.fill('johto route 30');
    await picker.getByRole('button',{name:'Change area'}).click();
    assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),'johto:route-30');
    assert.equal(await progress(),before);
   }
   assert.deepEqual(errors,[]);
   console.log(viewport.width+'px: search, explicit navigation, focus mode and checklist preservation passed');
   await context.close();
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
