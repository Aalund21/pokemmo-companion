/* Hosted world/region/area drill-down; no external artworks or private map imports. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const engine=process.env.V5_WORLD_MAP_ENGINE==='webkit'?'webkit':'chromium',server=createServer();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await (engine==='webkit'?webkit:chromium).launch();
 try{for(const width of engine==='webkit'?[320,390]:[320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin);await page.evaluate(()=>go('Adventure','Map atlas'));
  await page.getByRole('button',{name:'World map',exact:true}).click();
  const world=page.locator('[data-world-map-overview]'),region=r=>world.locator('[data-world-map-region="'+r+'"]');
  a.equal(await world.getByRole('heading',{name:'World map',exact:true}).isVisible(),true);
  a.equal(await world.locator('.ow-sheet').count(),5);
  await world.getByRole('button',{name:'Zoom in',exact:true}).click();
  a.match(await world.locator('.ow-canvas').getAttribute('style'),/125%/);
  a.ok(await world.locator('.ow-viewport').evaluate(x=>x.scrollWidth>x.clientWidth));
  a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await region('Unova').click();
  a.equal(await world.getByRole('heading',{name:'Unova map',exact:true}).isVisible(),true);
  a.match(await world.locator('.ow-region-banner').innerText(),/Castelia City/);
  await world.getByLabel('Find an area in Unova').fill('Dragonspiral');
  a.equal(await world.locator('#ow-area-count').innerText(),'1 area');
  a.equal(await world.getByText('Built-in diagram',{exact:true}).isVisible(),true);
  await world.getByLabel('Find an area in Unova').fill('Route 4');
  await world.getByRole('button',{name:'Route 4',exact:true}).click();
  await page.waitForFunction(()=>sub==='Route library'&&V().ui.routeLibraryV5?.id==='unova:route-4');
  await page.evaluate(()=>go('Adventure','Map atlas'));
  await world.getByRole('heading',{name:'Unova map',exact:true}).waitFor();
  a.equal(await world.getByLabel('Find an area in Unova').inputValue(),'Route 4');
  await region('').click();await region('Kanto').click();
  await world.getByLabel('Find an area in Kanto').fill('Route 4');
  await world.getByRole('button',{name:'Route 4',exact:true}).click();
  await page.waitForFunction(()=>sub==='Route library'&&V().ui.routeLibraryV5?.id==='kanto:route-4');
  await page.evaluate(()=>go('Adventure','Map atlas'));
  await world.getByRole('heading',{name:'Kanto map',exact:true}).waitFor();
  await world.getByRole('button',{name:'Atlas tools',exact:true}).click();
  await page.getByRole('heading',{name:'Map atlas',exact:true}).first().waitFor();
  a.equal(await world.count(),0);
  a.deepEqual(errors,[]);
  await page.close();console.log('World map '+engine+' passed at '+width+' px');
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
