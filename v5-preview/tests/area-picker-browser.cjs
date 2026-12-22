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
   const origin='http://127.0.0.1:'+server.address().port;
   await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
   await page.goto(origin);
   await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.evaluate(()=>window.v5OpenAreaReference('johto:route-30'));
   const progress=()=>page.evaluate(()=>JSON.stringify(V().routeChecksV5||{}));
   const before=await progress();
   for(const mode of ['battle','collect','travel']){
    await page.locator('[data-library-focus="'+mode+'"]').click();
    const picker=page.locator('[data-quick-npc-area]').first(),search=picker.getByRole('searchbox',{name:'Find an area'}),area=picker.getByLabel('Current area');
    await search.fill('not a real area');
    assert.equal(await picker.getByRole('status').textContent(),'No matching areas');
    assert.equal(await picker.getByRole('button',{name:'Change area'}).isDisabled(),true);
    await search.fill('route');
    assert.equal(await picker.getByRole('button',{name:'Change area'}).isDisabled(),true); // no previous selection after zero matches
    await search.fill('kanto');
    assert.equal(await area.inputValue(),'');
    assert.equal(await picker.getByRole('button',{name:'Change area'}).isDisabled(),true);
    await area.selectOption('kanto:pokemon-tower');
    assert.equal(await picker.getByRole('button',{name:'Change area'}).isDisabled(),false);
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
   // Visit the newly connected building references through the area workspace.
   for(const [city,interior] of [["johto:blackthorn-city","johto:blackthorn-gym"],["kanto:route-25","kanto:sea-cottage"],["sinnoh:canalave-city","sinnoh:canalave-gym"],["sinnoh:canalave-city","sinnoh:canalave-library"],["sinnoh:pastoria-city","sinnoh:pastoria-gym"],["sinnoh:snowpoint-city","sinnoh:snowpoint-gym"],["sinnoh:veilstone-city","sinnoh:veilstone-gym"]]){
    assert.equal(await page.evaluate(id=>window.v5OpenAreaWorkspace(id),city),true);
    const go=(source,target)=>page.locator('[data-workspace-connections="'+source+'"] [data-workspace-neighbor="'+target+'"]');
    await go(city,interior).click();
    assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),interior);
    assert.equal(await progress(),before);
    await go(interior,city).click();
    assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),city);
    assert.equal(await progress(),before);
   }
   // Visit the one-way Sinnoh story connections in the actual area workspace.
   const departure=(source,target)=>page.locator('[data-workspace-connections="'+source+'"] [data-workspace-neighbor="'+target+'"]');
   for(const [source,target,gate] of [
    ['sinnoh:floaroma-town','sinnoh:floaroma-meadow','Valley Windworks exterior guard defeated'],
    ['sinnoh:spear-pillar','sinnoh:distortion-world','Spear Pillar commanders defeated'],
    ['sinnoh:distortion-world','sinnoh:sendoff-spring','Distortion World Giratina defeated']
   ]){
    assert.equal(await page.evaluate(id=>window.v5OpenAreaWorkspace(id),source),true);
    const link=departure(source,target);
    assert.ok((await link.locator('..').innerText()).includes(gate));
    await link.click();
    assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),target);
    assert.equal(await progress(),before);
    if(source!=='sinnoh:floaroma-town')assert.equal(await departure(target,source).count(),0);
   }
   assert.equal(await departure('sinnoh:sendoff-spring','sinnoh:sandgem-town').count(),0,'Fly is not a direct departure');
   assert.deepEqual(errors,[]);
   console.log(viewport.width+'px: search, explicit navigation, focus mode, story building connections and checklist preservation passed');
   await context.close();
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
