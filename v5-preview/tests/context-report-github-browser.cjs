/* Local-only contextual report regression. Intercept GitHub draft navigation; never create an issue. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),destination='https://github.com/Aalund21/pokemmo-companion/issues/new';
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port,engine=process.env.V5_REPORT_ENGINE==='webkit'?webkit:chromium,browser=await engine.launch();
 try{for(const width of engine===webkit?[390]:[320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500}),requests=[],errors=[];
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{const url=r.request().url();if(url.startsWith(destination)){requests.push([r.request().method(),url]);return r.fulfill({body:'Synthetic GitHub draft'})}
   return url.startsWith(origin+'/')?r.continue():r.abort()});
  await page.goto(origin);
  await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>go('Workshop','Breeding'));
  await page.locator('[data-v5-report-toolbar] summary').click();
  await page.getByRole('button',{name:'Report page',exact:true}).click();
  const d=page.getByRole('dialog'),privateNotes='Private original notes: private-name and private@example.test';
  await d.locator('[name=description]').fill(privateNotes);
  await d.getByRole('checkbox').check();
  await d.getByRole('button',{name:'Save & prepare GitHub issue',exact:true}).click();
  await d.getByRole('heading',{name:'Prepare GitHub issue'}).waitFor();
  assert.equal(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.equal(requests.length,0);
  const title=d.getByRole('textbox',{name:'GitHub issue title'}),summary=d.getByRole('textbox',{name:'Description for GitHub'}),preview=d.getByRole('textbox',{name:'Exact GitHub body preview'}),confirm=d.getByRole('checkbox'),open=d.getByRole('button',{name:'Open GitHub issue draft'});
  assert.equal(await summary.inputValue(),'');
  await title.fill('Show applicable Egg Moves');
  await summary.fill('Selected a Pokémon. Expected the Egg Move picker to list its eligible moves.');
  assert.equal(await open.isDisabled(),true);
  await confirm.check();
  await summary.fill('Selected a Pokémon. Expected its Egg Moves in the picker.');
  assert.equal(await open.isDisabled(),true,'Editing invalidates the previous approval');
  await confirm.check();
  const text=await preview.inputValue();assert.ok(!text.includes(privateNotes));
  const popupPromise=page.waitForEvent('popup');await open.click();const popup=await popupPromise;await popup.waitForLoadState();
  assert.equal(requests.length,1);assert.equal(requests[0][0],'GET');
  assert.equal(new URL(requests[0][1]).searchParams.get('title'),'Show applicable Egg Moves');
  assert.equal(new URL(requests[0][1]).searchParams.get('body'),text);
  await popup.close();
  assert.equal(await page.evaluate(()=>V().drafts.contextFeedbackV5.length),1);
  await d.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>go('Settings','Problem reports'));
  await page.getByRole('button',{name:'Prepare GitHub issue',exact:true}).click();
  await d.getByRole('heading',{name:'Prepare GitHub issue'}).waitFor();
  await title.fill('Long synthetic report');await summary.fill('🧪'.repeat(550));
  await confirm.check();
  await d.getByRole('button',{name:'Copy issue body',exact:true}).waitFor();
  const fallbackPopup=page.waitForEvent('popup');await open.click();await (await fallbackPopup).waitForLoadState();
  assert.deepEqual(requests[1],['GET',destination],'A long report opens a blank issue without silently shortening or sharing text');
  assert.deepEqual(errors,[]);
  await context.close();console.log('Context report GitHub draft passed '+width+'px');
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
