/* Dashboard entry points reuse validated, character-local report storage. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port,engine=process.env.V5_SIGHTING_ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch();
 try{
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:760},isMobile:width<500,hasTouch:width<500});
  const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()!=='GET')writes.push(r.url())});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin);
  await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
  await page.evaluate(()=>{V().ui.discordFeedEnabledV5=false;go('Dashboard','Overview')});
  assert.equal(await page.locator('[data-vdetails="overview-local-sightings"]').count(),0);
  for(const [group,kind] of [['alpha','Alpha'],['swarm','Swarm'],['pheno','Phenomenon']]){
   const scope=page.locator('[data-local-sighting-kind="'+group+'"]');
   await scope.getByText('Add '+kind.toLowerCase()+' sighting',{exact:true}).click();
   const form=scope.locator('form');
   assert.equal(await form.locator('[name=kind]').inputValue(),kind);
   assert.equal(await form.locator('[name=spawnAt]').isVisible(),false);
   await form.locator('[name=label]').fill('Synthetic '+kind);
   await form.locator('[name=area]').fill('Route 6');
   await form.locator('[name=confirmed]').check();
   await form.getByRole('button',{name:'Save local sighting'}).click();
   await scope.getByText(/Latest local sighting/).waitFor();
   assert.match(await scope.innerText(),new RegExp('Synthetic '+kind));
   assert.match(await scope.innerText(),/Expiry unknown/);
  }
  const scope=page.locator('[data-local-sighting-kind=rotation]');
  await scope.getByText('Add rotation sighting',{exact:true}).click();
  const form=scope.locator('form');
  await form.locator('[name=site]').selectOption('hoenn-altering-cave');
  await form.locator('[name=label]').fill('Synthetic rotation');
  await form.locator('[name=area]').fill('Entrance');
  await form.locator('[name=confirmed]').check();
  await form.getByRole('button',{name:'Save observation'}).click();
  await scope.getByText(/Latest local observation/).waitFor();
  assert.match(await scope.innerText(),/Synthetic rotation/);
  assert.match(await scope.innerText(),/Reset unknown/);
  assert.deepEqual(await page.evaluate(()=>V().drafts.eventHubV5.reports.map(r=>[r.kind,r.expiresAt])),[['Alpha',null],['Swarm',null],['Phenomenon',null]]);
  assert.equal(await page.evaluate(()=>V().drafts.rotationsObservedV5.rows[0].site),'hoenn-altering-cave');
  await page.reload();await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
  await scope.getByText(/Latest local observation/).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  await page.close();console.log('Dashboard sighting entry passed at '+width+'px');
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
