/* Hosted Pokédex filter geometry and missing-portrait regression, synthetic profile. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),engine=process.env.V5_TRACKER_TEST_ENGINE==='webkit'?webkit:chromium;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await engine.launch();
 try{for(const width of [320,390,1280]){
  const page=await b.newPage({viewport:{width,height:840},deviceScaleFactor:2,isMobile:width<500,hasTouch:width<500});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());await page.goto(origin);
  await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>{V().ui.externalArtworkV5=false;V5ArtUI.trackerIcon=()=>'';go('Adventure','Pokédex')});
  const form=page.locator('[data-starter-dex]'),input=form.locator('input[name="query"]'),filters=form.locator('.dex-search-filters'),toggle=filters.locator(':scope > summary');
  const clear=form.getByRole('button',{name:'Clear filters'}),done=form.getByRole('button',{name:'Done',exact:true});
  const more=filters.getByText('More filters',{exact:true}),rows=page.locator('[data-starter-select]');
  assert.equal(await filters.evaluate(x=>x.open),false);
  assert.ok(await form.evaluate(form=>{const b=form.querySelector('input').getBoundingClientRect(),s=form.querySelector('summary').getBoundingClientRect();return Math.abs(b.top-s.top)<2&&b.right<s.left&&form.getBoundingClientRect().height<=46}));
  const all=await rows.evaluateAll(xs=>xs.map(el=>{const q=n=>el.querySelector(n).getBoundingClientRect(),a=q('.dex-result-side'),b=q('.dex-result-info'),arrow=q('.dex-result-arrow'),footer=q('.dex-progress-flags');return [el.offsetHeight,a.right<=b.left&&b.right<=arrow.left&&b.bottom<=footer.top,!!el.querySelector('.dex-result-art:empty'),el.scrollWidth<=el.clientWidth+1];}));
  assert.equal(new Set(all.map(x=>x[0])).size,1);
  assert.ok(all.every(x=>x[1]&&x[2]&&x[3]),JSON.stringify(all.slice(0,2)));
  await input.fill('Bulba');assert.deepEqual(await rows.evaluateAll(xs=>xs.map(el=>el.dataset.starterSelect)),['1']);
  await toggle.click();
  assert.equal(await form.locator('[name=completion]').isVisible(),false);
  const type=form.locator('[name=typeFirst]'),egg=form.locator('[name=eggGroup]');
  await type.selectOption('Grass');await egg.selectOption('Monster');
  assert.equal(await toggle.getAttribute('aria-label'),'Filters, 2 active');
  await more.click();await form.locator('[name=completion]').selectOption('missing-shiny');
  assert.ok(await form.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth));
  await done.click();assert.equal(await filters.evaluate(x=>x.open),false);assert.equal(await toggle.getAttribute('aria-label'),'Filters, 3 active');
  assert.equal(await toggle.evaluate(el=>el===document.activeElement),true);
  await page.reload();await page.waitForFunction(()=>v5ReadState.status==='ready');
  assert.equal(await filters.evaluate(x=>x.open),false);
  assert.equal(await toggle.getAttribute('aria-label'),'Filters, 3 active');
  await toggle.click();await clear.click();assert.equal(await toggle.getAttribute('aria-label'),'Filters');
  assert.equal(await input.inputValue(),'Bulba');
  assert.equal(await type.inputValue(),'');assert.equal(await egg.inputValue(),'');
  await done.click();
  await rows.first().locator('[data-starter-card-open]').click();
  await page.getByRole('dialog',{name:'Bulbasaur details'}).waitFor();
  await page.getByRole('button',{name:'Close Pokémon details'}).click();
  assert.equal(await input.inputValue(),'Bulba');assert.deepEqual(errors,[]);
  console.log('Compact filters and fixed missing-portrait columns passed at '+width+'px');
  await page.close();
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
