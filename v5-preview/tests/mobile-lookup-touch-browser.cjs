const assert=require('node:assert/strict'),{webkit,chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
async function fit(page,width,label){
 const m=await page.evaluate(()=>({layout:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth,scale:window.visualViewport?.scale,visual:window.visualViewport?.width,nav:[...document.querySelectorAll('#nav button')].map(b=>({left:b.getBoundingClientRect().left,right:b.getBoundingClientRect().right,width:b.getBoundingClientRect().width,scroll:b.scrollWidth,client:b.clientWidth})),overflow:[...document.querySelectorAll('main *')].filter(el=>{const r=el.getBoundingClientRect();return r.width&&r.right>document.documentElement.clientWidth+1&&!el.closest('.chips,.vtable,.v5-lookup-results,[style*="overflow"]')}).slice(0,6).map(el=>el.tagName+'.'+String(el.className).slice(0,70))}));
 assert.ok(Math.abs(m.layout-width)<=1,label+' device layout width '+JSON.stringify(m));
 assert.ok(m.scroll<=width+1&&m.body<=width+1,label+' horizontal overflow '+JSON.stringify(m));
 assert.ok(Math.abs(m.scale-1)<.02&&Math.abs(m.visual-width)<=1,label+' initial visual viewport '+JSON.stringify(m));
 assert.equal(m.nav.length,5,label+' bottom navigation count');
 assert.ok(m.nav.every(x=>x.left>=-1&&x.right<=width+1&&x.width>=44&&x.scroll<=x.client+1),label+' navigation clipping '+JSON.stringify(m.nav));
}
async function run(browser,origin,width){
 const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true});
 try{
  const page=await ctx.newPage();await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());
  await page.goto(origin+'/',{waitUntil:'load'});await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
  await fit(page,width,'Initial dashboard');
  await page.evaluate(()=>go('Adventure','Find Pokémon'));
  await page.locator('form[data-starter-dex]').waitFor();
  const formDex=page.locator('form[data-starter-dex]'),query=formDex.locator('input[name="query"]'),popup=page.getByRole('dialog');
  assert.equal(await formDex.locator('.dex-search-filters').getAttribute('open'),null);
  await query.fill('Snorl');
  const result=page.getByRole('button',{name:'View Snorlax details',exact:true});
  await result.waitFor();assert.equal(await query.evaluate(el=>document.activeElement===el),true);
  assert.equal(await popup.count(),0,'a single match must not open detail while typing');
  assert.ok(await page.evaluate(()=>document.querySelector('form[data-starter-dex]').closest('.card').nextElementSibling.querySelector('[data-dex-live-results]')));
  const snorlax=page.locator('[data-starter-select="143"]');assert.match(await snorlax.innerText(),/normal/i);assert.equal(await snorlax.locator('[data-official-art="143"]').count(),1);
  await result.tap();
  await popup.locator('.dex-sprite [data-official-art="143"]').getByText('Artwork unavailable',{exact:true}).waitFor();
  assert.equal(await popup.getAttribute('aria-label'),'Snorlax details');
  const bounds=await popup.boundingBox();assert.ok(bounds.x>0&&bounds.width<width);
  await page.touchscreen.tap(1,Math.floor(bounds.y+bounds.height/2));
  await popup.waitFor({state:'hidden'});
  assert.equal(await query.inputValue(),'Snorl');
  assert.equal(await result.evaluate(el=>document.activeElement===el),true);
  await query.fill('Fe');await query.press('a');await query.press('r');
  const fearow=page.getByRole('button',{name:'View Fearow details',exact:true});await fearow.waitFor();
  await fearow.tap();
  await popup.locator('.dex-sprite [data-official-art="22"]').waitFor();
  const variant=page.locator('[data-dex-art-variant="alpha"]');await variant.tap();
  await page.locator('#starter-dex-detail .dex-sprite [data-official-art="22"][data-art-variant="alpha"]').waitFor();
  assert.equal(await variant.getAttribute('aria-pressed'),'true');
  await fit(page,width,'Fearow alpha detail');
  const buttons=await page.locator('.dex-art-variants button').evaluateAll(bs=>bs.map(b=>({width:b.clientWidth,height:b.getBoundingClientRect().height,scroll:b.scrollWidth,top:b.getBoundingClientRect().top})));
  assert.equal(new Set(buttons.map(b=>b.top)).size,1,'four compact variants share one mobile row');assert.ok(buttons.every(b=>b.height>=28&&b.height<44&&b.scroll<=b.width+1),'compact buttons stay readable and fit');

  await page.evaluate(()=>go('Adventure','Route library'));
  const form=page.locator('form[data-route-library]'),region=form.locator('[name="region"]'),search=form.locator('[name="q"]');
  await region.selectOption('Unova');await search.fill('S');
  const results=form.locator('.v5-lookup-results'),target=results.getByRole('button',{name:'Unova · Striaton City',exact:true});
  await target.waitFor();await fit(page,width,'Area suggestions');const sizes=await results.evaluate(el=>({width:el.getBoundingClientRect().width,formWidth:el.closest('form').getBoundingClientRect().width,rows:[...el.querySelectorAll('button')].map(b=>({height:b.getBoundingClientRect().height,scroll:b.scrollHeight,client:b.clientHeight}))}));
  assert.ok(sizes.width>=sizes.formWidth*.9,'suggestions occupy full mobile form width');assert.ok(sizes.rows.every(r=>r.height>=47&&r.scroll<=r.client+1),'rows are not clipped or compressed');
  // Reproduce WebKit blur without a related target before the tap is delivered.
  await search.evaluate(el=>el.dispatchEvent(new FocusEvent('focusout',{bubbles:true,relatedTarget:null})));
  assert.equal(await results.isVisible(),true);await target.tap();
  await page.locator('[data-area-atlas="unova:striaton-city"]').waitFor();await fit(page,width,'Striaton workspace');
  assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),'unova:striaton-city');
  await page.evaluate(()=>go('World','Sightings'));
  const alpha=page.locator('[data-local-sighting-kind=alpha]');await alpha.getByText('Add alpha sighting',{exact:true}).click();
  const sight=alpha.locator('form[data-event-hub="report"]'),loc=sight.locator('[name="area"]');
  await sight.locator('[name="region"]').selectOption('Unova');await loc.fill('Icirrus');
  const wrap=loc.locator('xpath=ancestor::div[contains(@class,"v5-lookup")][1]');
  await loc.evaluate(el=>el.dispatchEvent(new FocusEvent('focusout',{bubbles:true,relatedTarget:null})));
  await wrap.getByRole('button',{name:'Unova · Icirrus City',exact:true}).tap();
  assert.equal(await loc.inputValue(),'Icirrus City');assert.equal(await wrap.locator('.v5-lookup-results').isVisible(),false);
  await loc.fill('Route');
  const expected=await page.evaluate(()=>new Set(V5Routes.filter(r=>r.region==='Unova'&&r.name.toLowerCase().includes('route')).map(r=>r.region+'|'+r.name)).size);
  assert.ok(expected>12,'fixture includes more than the visible limit');
  assert.equal(await wrap.locator('.v5-lookup-results button').count(),12);
  assert.equal(await wrap.locator('.v5-lookup-status').innerText(),expected+' matching suggestions · showing 12, type more to narrow');
  await loc.fill('Icirrus');
  assert.equal(await wrap.locator('.v5-lookup-results button').count(),2);
  assert.equal(await wrap.locator('.v5-lookup-status').innerText(),'2 matching suggestions');
  assert.equal(await wrap.getByRole('button',{name:'Unova · Icirrus City',exact:true}).count(),1);
  assert.equal(await wrap.getByRole('button',{name:'Unova · Moor of Icirrus',exact:true}).count(),1);
  await loc.fill('Icirrus City');
  assert.equal(await wrap.locator('.v5-lookup-results button').count(),1);
  assert.equal(await wrap.locator('.v5-lookup-status').innerText(),'1 matching suggestion');
  await loc.fill('Route');await sight.locator('[name="region"]').tap();assert.equal(await wrap.locator('.v5-lookup-results').isVisible(),false);
  console.log(width+'px touch: full-width suggestions, null blur, area navigation, exact text selection and outside dismissal passed');
 }finally{await ctx.close()}
}
(async()=>{const server=createServer();try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;for(const engine of [webkit,chromium]){const b=await engine.launch({headless:true});try{for(const width of [320,390,430])await run(b,origin,width)}finally{await b.close()}}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
