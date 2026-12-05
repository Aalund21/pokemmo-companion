const assert=require('node:assert/strict'),{webkit,chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
async function run(browser,origin,width){
 const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true});
 try{
  const page=await ctx.newPage();await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());
  await page.goto(origin+'/',{waitUntil:'load'});await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
  await page.evaluate(()=>go('Adventure','Route library'));
  const form=page.locator('form[data-route-library]'),region=form.locator('[name="region"]'),search=form.locator('[name="q"]');
  await region.selectOption('Unova');await search.fill('S');
  const results=form.locator('.v5-lookup-results'),target=results.getByRole('button',{name:'Unova · Striaton City',exact:true});
  await target.waitFor();const sizes=await results.evaluate(el=>({width:el.getBoundingClientRect().width,formWidth:el.closest('form').getBoundingClientRect().width,rows:[...el.querySelectorAll('button')].map(b=>({height:b.getBoundingClientRect().height,scroll:b.scrollHeight,client:b.clientHeight}))}));
  assert.ok(sizes.width>=sizes.formWidth*.9,'suggestions occupy full mobile form width');assert.ok(sizes.rows.every(r=>r.height>=47&&r.scroll<=r.client+1),'rows are not clipped or compressed');
  // Reproduce WebKit blur without a related target before the tap is delivered.
  await search.evaluate(el=>el.dispatchEvent(new FocusEvent('focusout',{bubbles:true,relatedTarget:null})));
  assert.equal(await results.isVisible(),true);await target.tap();
  await page.locator('[data-area-atlas="unova:striaton-city"]').waitFor();
  assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),'unova:striaton-city');
  await page.evaluate(()=>go('World','Sightings'));
  const sight=page.locator('form[data-vform="sighting"]'),loc=sight.locator('[name="location"]');
  await sight.locator('[name="region"]').selectOption('Unova');await loc.fill('Icirrus');
  const wrap=loc.locator('xpath=ancestor::div[contains(@class,"v5-lookup")][1]');
  await loc.evaluate(el=>el.dispatchEvent(new FocusEvent('focusout',{bubbles:true,relatedTarget:null})));
  await wrap.getByRole('button',{name:'Unova · Icirrus City',exact:true}).tap();
  assert.equal(await loc.inputValue(),'Icirrus City');assert.equal(await wrap.locator('.v5-lookup-results').isVisible(),false);
  await loc.fill('Route');await sight.locator('[name="region"]').tap();assert.equal(await wrap.locator('.v5-lookup-results').isVisible(),false);
  console.log(width+'px touch: full-width suggestions, null blur, area navigation, exact text selection and outside dismissal passed');
 }finally{await ctx.close()}
}
(async()=>{const server=createServer();try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;for(const engine of [webkit,chromium]){const b=await engine.launch({headless:true});try{for(const width of [320,390])await run(b,origin,width)}finally{await b.close()}}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
