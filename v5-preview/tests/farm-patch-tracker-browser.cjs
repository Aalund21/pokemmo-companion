/* Synthetic patches only. Run with Playwright installed. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function run(browser,width,url){
 const page=await browser.newPage({viewport:{width,height:840}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{if(d.message()!=='72 added · 0 already registered')errors.push(d.message());return d.dismiss()});
 await page.goto(url);await page.evaluate(()=>go('Workshop','Farming'));
 const tracker=page.locator('[data-patch-tracker]');await tracker.waitFor();
 assert.match(await tracker.innerText(),/Register the area/);
 const setup=page.locator('[data-berry-quick-setup]');await setup.waitFor();
 await setup.getByText('Mistralton City — 72-plot recorded sweep',{exact:true}).click();
 const preset=setup.locator('form[data-plot-review="mistralton"]');
 await preset.locator('input[name="confirmed"]').check();
 await preset.getByRole('button',{name:'Register Mistralton preset'}).click();
 assert.equal(await page.evaluate(()=>V().drafts.plotReviewV5.plots.length),72);
 assert.equal(await tracker.locator('[data-farm-patch-key]').count(),6);
 assert.match(await setup.innerText(),/72 \/ 72 preset plot identities registered/);
 await page.evaluate(()=>{
  const v=V();let plots=v.drafts.plotReviewV5.plots;
  plots=V5PlotReview.patchPlots(plots,{region:'Unova',location:'Synthetic second area',patch:'Northwest',rows:1,columns:2,confirmed:true},uid).plots;
  plots=V5PlotReview.patchPlots(plots,{region:'Hoenn',location:'Synthetic Hoenn farm',patch:'Northwest',rows:1,columns:2,confirmed:true},uid).plots;
  v.drafts.plotReviewV5={plots,observations:[],links:[]};save();rerender();
 });
 const cards=tracker.locator('[data-farm-patch-key]');assert.equal(await cards.count(),6);
 assert.match(await tracker.locator('[data-patch-area-summary]').innerText(),/6 patches · 72 plots · 0 tracked · 6 untracked/);
 const jump=tracker.locator('[data-patch-jump]');
 assert.equal(await jump.locator('option[data-patch-name]').count(),6);
 const lastKey=await cards.last().getAttribute('data-farm-patch-key');
 await jump.selectOption(lastKey);
 assert.equal(await cards.last().locator('[data-patch-heading]').evaluate(el=>el===document.activeElement),true);
 assert.equal(await jump.inputValue(),'');
 const bed=cards.first();
 assert.match(await bed.innerText(),/12 plots/);
 const recipe=bed.locator('[data-patch-recipe]');
 assert.equal(await bed.locator('select[name="berry"]').inputValue(),'');
 assert.equal(await recipe.textContent(),'');
 const planting=bed.locator('[data-patch-planting-details]');assert.equal(await planting.textContent(),'');
 await bed.locator('select[name="berry"]').selectOption('Leppa');
 const leppa=await recipe.textContent();assert.match(leppa,/Seeds per plot: .*Spicy/);
 const leppaDetails=await planting.textContent();assert.match(leppaDetails,/Growth: 20 h/);assert.match(leppaDetails,/Patch seed total: 12 ×/);
 assert.match(await bed.innerText(),/Estimated harvest: 60–84 berries/);
 let decisions=bed.getByText('Sell, hold or replant',{exact:true});
 await decisions.click();
 assert.match(await bed.innerText(),/Not enough data to compare sales/);
 await page.evaluate(()=>{
  V().drafts.fullBerryV5={prices:Array(10).fill('400'),sale:{Leppa:'100'},fee:5,seedSupply:{toolCost:'150'}};
  V().farmSeedEvidenceV5=[{id:'test',name:'Leppa',at:Date.now()-1000,crushed:5,seeds:[0,0,5,5,0,5,0,0,0,0]}];
 });
 await bed.locator('select[name="berry"]').selectOption('Oran');
 await bed.locator('select[name="berry"]').selectOption('Leppa');
 await decisions.click();
 assert.match(await bed.innerText(),/Extract and sell seeds/);
 assert.match(await bed.innerText(),/Planting seed replacement cost:/);
 assert.match(await bed.innerText(),/Estimated cycle profit:/);
 assert.match(await bed.innerText(),/Harvest scenarios:.*60 berries:/s);
 assert.match(await bed.innerText(),/84 berries: berry profit/);
 assert.match(await bed.innerText(),/keep about 12 berries to extract/);
 assert.match(await bed.innerText(),/Berry reserve: About 12 berries \(~12–13\)/);

 await bed.getByRole('button',{name:'Log planting now'}).click();
 assert.match(await bed.innerText(),/Leppa · 12 planted/);
 assert.match(await tracker.locator('[data-patch-area-summary]').innerText(),/1 tracked · 5 untracked/);
 const attention=tracker.locator('[data-patch-attention]');assert.match(await attention.innerText(),/1 need reading/);
 assert.equal(await recipe.textContent(),leppa);
 assert.equal(await bed.locator('select[name="berry"]').count(),0);
 assert.equal(await planting.textContent(),leppaDetails);
 // Care and harvest actions must precede the planning details on an active patch.
 assert.equal(await bed.evaluate(el=>{
  const drops=el.querySelector('[data-farm-drops]'),harvest=Array.from(el.querySelectorAll('summary')).find(x=>x.textContent.trim()==='Log harvest'),recipe=el.querySelector('[data-patch-recipe]');
  return !!(drops&&harvest&&recipe&&(drops.compareDocumentPosition(harvest)&Node.DOCUMENT_POSITION_FOLLOWING)&&(harvest.compareDocumentPosition(recipe)&Node.DOCUMENT_POSITION_FOLLOWING));
 }),true);
 assert.equal(await page.evaluate(()=>upcoming({calendar:true}).filter(x=>x.timerId?.startsWith('crop-care:')).length),1);
 for(const [code,label] of [['1',/Water growing/],['5',/Leave it alone/],['flooded',/Do not water/],['mixed',/separately/]]){
  const button=bed.locator('[data-farm-drops="'+code+'"]');await button.click();
  assert.match(await bed.getByRole('status').innerText(),label);
  assert.equal(await button.getAttribute('aria-pressed'),'true');
 }
 assert.equal(await bed.locator('[data-patch-last]').count(),1);
 // Refresh an aged reading in place, including after returning from another app.
 await bed.locator('[data-farm-drops="1"]').click();
 await page.evaluate(()=>{const b=V().farmCareV5[0];b.dropReading.at=Date.now()-901000;window.dispatchEvent(new Event('focus'))});
 assert.match(await bed.getByRole('status').innerText(),/Recheck the drops before watering/);
 assert.match(await attention.innerText(),/0 low at last check · 1 need reading/);
 assert.match(await jump.locator('option[data-patch-name="Northwest"]').innerText(),/Needs reading/);
 assert.equal(await bed.locator('[data-farm-drops="1"]').getAttribute('aria-pressed'),'true');
 await bed.locator('[data-farm-drops="mixed"]').click();
 assert.match(await attention.innerText(),/1 mixed/);
 assert.match(await jump.locator('option[data-patch-name="Northwest"]').innerText(),/Mixed/);
 // Estimated maturity must update both area summaries and the jump label without a rerender.
 await page.evaluate(()=>{const b=V().farmCareV5[0];b.start=Date.now()-(b.growth+1)*3600000;window.dispatchEvent(new Event('focus'))});
 assert.match(await tracker.locator('[data-patch-area-summary]').innerText(),/1 to check for maturity/);
 assert.match(await attention.innerText(),/1 check maturity/);
 assert.match(await jump.locator('option[data-patch-name="Northwest"]').innerText(),/Check maturity/);
 await page.evaluate(()=>{const b=V().farmCareV5[0];b.start=Date.now()-2000;window.dispatchEvent(new Event('focus'))});
 assert.doesNotMatch(await tracker.locator('[data-patch-area-summary]').innerText(),/to check for maturity/);
 assert.match(await attention.innerText(),/0 check maturity/);
 assert.equal(await page.evaluate(()=>V().farmCareV5[0].observation),null);
 await tracker.locator('[data-farm-patch-filter="location"]').selectOption('Synthetic second area');
 assert.equal(await cards.count(),1);assert.equal(await cards.first().locator('select[name="berry"]').count(),1);
 await tracker.locator('[data-farm-patch-filter="region"]').selectOption('Hoenn');
 assert.equal(await tracker.locator('[data-farm-patch-filter="location"]').inputValue(),'Synthetic Hoenn farm');
 assert.equal(await cards.first().locator('select[name="berry"]').count(),1);
 await tracker.locator('[data-farm-patch-filter="region"]').selectOption('Unova');
 await page.reload();await page.evaluate(()=>go('Workshop','Farming'));
 assert.match(await bed.innerText(),/Last reading: Mixed/);assert.equal(await bed.getByRole('button',{name:'Mixed'}).getAttribute('aria-pressed'),'true');
 assert.equal(await tracker.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),true);
 await bed.locator('summary').filter({hasText:'Log harvest'}).click();
 await bed.locator('input[name="actual"]').fill('65');
 await bed.getByRole('button',{name:'Save harvest total'}).click();
 assert.equal(await page.evaluate(()=>V().farmCareV5[0].actual),65);
 assert.match(await bed.locator('[data-patch-last-harvest]').innerText(),/65 berries \/ 12 planted \(5.42 per planted plot\)/);
 const actual=bed.locator('[data-patch-recorded-sales]');await actual.locator('summary').click();
 assert.match(await actual.innerText(),/Leppa · 65 recorded berries/);
 assert.match(await actual.innerText(),/Extracting and selling seeds gives the higher modeled return/);
 assert.match(await actual.innerText(),/Not current inventory/);
 const repeat=actual.locator('[data-patch-recorded-replant]');
 assert.match(await repeat.innerText(),/Repeat the same 12-plot recipe/);
 assert.match(await repeat.innerText(),/Reserve 12 of the recorded berries/);
 assert.match(await repeat.innerText(),/Remaining berries: 53/);
 assert.match(await tracker.locator('[data-patch-area-summary]').innerText(),/0 tracked · 6 untracked/);
 assert.equal(await page.evaluate(()=>upcoming({calendar:true}).filter(x=>x.timerId?.startsWith('crop-care:')).length),0);
 await page.reload();await page.evaluate(()=>go('Workshop','Farming'));
 assert.equal(await bed.locator('select[name="berry"]').inputValue(),'Leppa');
 assert.equal(await cards.nth(1).locator('select[name="berry"]').inputValue(),'');
 assert.equal(await recipe.textContent(),leppa);
 await bed.locator('select[name="berry"]').selectOption('Oran');
 const oran=await recipe.textContent();assert.match(oran,/Seeds per plot: /);assert.notEqual(oran,leppa);
 assert.match(await planting.textContent(),/Growth: 16 h/);assert.notEqual(await planting.textContent(),leppaDetails);
 assert.equal(await page.evaluate(()=>V().farmCareV5.length),1);
 assert.equal(await page.evaluate(()=>upcoming({calendar:true}).filter(x=>x.timerId?.startsWith('crop-care:')).length),0);
 await bed.getByRole('button',{name:'Log planting now'}).click();
 assert.match(await bed.innerText(),/Oran · 12 planted/);
 assert.match(await bed.getByRole('status').innerText(),/Check the drops/);
 assert.deepEqual(errors,[]);await page.close();console.log('Patch tracker passed at '+width+'px');
}
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let b;try{
 b=await (process.env.PATCH_WEBKIT?webkit:chromium).launch();for(const width of process.env.PATCH_WEBKIT?[320,390]:[320,390,1280])await run(b,width,'http://127.0.0.1:'+server.address().port);
 }finally{await b?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
