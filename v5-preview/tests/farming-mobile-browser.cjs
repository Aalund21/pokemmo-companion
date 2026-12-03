/* Local-only mobile regression; all prices, locations and records are synthetic. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function workflow(page,origin){
 const errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url())});
 page.on('dialog',async d=>{if(d.type()==='prompt'&&d.message()==='Trainer name')await d.accept('Synthetic second character');else{errors.push(d.message());await d.dismiss()}});
 await page.goto(origin,{waitUntil:'load'});await page.evaluate(()=>go('Workshop','Farming'));
 const open=async f=>{await f.evaluate(e=>{for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true})};
 const form=page.locator('form[data-fullberry="supply"]'),panel=page.locator('[data-vdetails="v5-seed-supply"]');
 await form.waitFor({state:'attached'});
 // Seed known synthetic prices/availability only; exercise the actual planner form.
 await page.evaluate(()=>{const d=V().drafts.fullBerryV5;d.prices=Array(10).fill('100');d.sale.Leppa='1000';d.fee=0;V().drafts.berryScheduleV5={...(V().drafts.berryScheduleV5||{}),week:Array(7).fill('00:00-24:00'),horizon:2,duration:10,buffer:0};save();rerender()});
 await open(form);
 const field=n=>form.locator('[name="'+n+'"]');
 await field('target').selectOption('Leppa');await field('plots').fill('4');await field('sourcePlots').fill('0');await field('toolCost').fill('0');await field('prepMinutes').fill('15');
 await field('schedule').check();await field('rotation').check();await field('adaptive').check();await field('cycles').fill('3');
 await open(field('sitesEnabled'));await field('sitesEnabled').check();await field('targetRegion').selectOption('Unova');await field('targetLocation').fill('Synthetic plot site');
 await field('targetCapacity').fill('4');await field('targetTravel').fill('10');await field('targetConfirmed').check();
 await form.locator('button[type=submit]').click();
 await page.waitForFunction(()=>document.querySelector('[data-vdetails="v5-seed-supply"]')?.textContent.includes('Adaptive crop allocation'));
 const contents=await panel.textContent();assert.ok(contents.includes('Recurring calendar forecast'));assert.ok(contents.includes('Calendar-fit candidates'));assert.ok(contents.includes('Synthetic plot site'));assert.ok(contents.includes('includes 10 min travel'));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
 assert.equal(await page.evaluate(()=>V().drafts.fullBerryV5.seedSupply.targetTravel),'10');
 await page.reload();await page.evaluate(()=>go('Workshop','Farming'));await form.waitFor({state:'attached'});assert.equal(await field('targetLocation').inputValue(),'Synthetic plot site');assert.ok(await field('sitesEnabled').isChecked());
 const profile=page.getByRole('combobox',{name:'Character profile'}),original=await profile.inputValue();
 await page.getByRole('button',{name:'+ Trainer',exact:true}).click();await page.evaluate(()=>go('Workshop','Farming'));await form.waitFor({state:'attached'});
 assert.notEqual(await profile.inputValue(),original);assert.equal(await field('targetLocation').inputValue(),'');assert.equal(await field('sitesEnabled').isChecked(),false);
 await profile.selectOption(original);await page.evaluate(()=>go('Workshop','Farming'));assert.equal(await field('targetLocation').inputValue(),'Synthetic plot site');
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
}
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin='http://127.0.0.1:'+server.address().port;
 for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});page.setDefaultTimeout(20000);try{await workflow(page,origin);console.log(name+' farming mobile regression passed');}finally{await page.close();}}finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
