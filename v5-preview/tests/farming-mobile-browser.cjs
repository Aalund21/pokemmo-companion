/* Local-only mobile regression; all prices, locations and records are synthetic. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function workflow(page,origin){
 const errors=[],failed=[];
 // This farming workflow does not inspect artwork. The dashboard may load
 // these exact public sprite URLs before switching to Workshop; make their
 // unrelated CDN availability deterministic, without ignoring any HTTP
 // failure in the application or mocking farming behavior.
 await page.route(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/\d+\.png$/,async route=>{
  if(route.request().resourceType()!=='image')return route.continue();
  return route.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','base64')});
 });
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url())});
 page.on('dialog',async d=>{if(d.type()==='prompt'&&d.message()==='Trainer name')await d.accept('Synthetic second character');else if(d.type()==='confirm'&&d.message().startsWith('Remove this incorrect seed extraction'))await d.accept();else{errors.push(d.message());await d.dismiss()}});
 await page.goto(origin,{waitUntil:'load'});await page.evaluate(()=>go('Workshop','Farming'));
 const pane=async name=>{await page.getByRole('group',{name:'Farming views'}).locator('[data-farming-pane="'+name+'"]').click();assert.equal(await page.locator('[data-farming-workshop]').getAttribute('data-farming-workshop'),name)};
 await pane('more');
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
 // Record a fully accounted crop using the actual UI, including one lost plot.
 const fixtureNow=await page.evaluate(()=>Math.floor(Date.now()/60000)*60000);
 const time=hours=>page.evaluate(({hours,fixtureNow})=>dt(fixtureNow-hours*3600000),{hours,fixtureNow});
 const care=k=>page.locator('form[data-farm-care="'+k+'"]');
 const enter=async(k,values)=>{
  const f=care(k);await open(f);
  for(const [name,value] of Object.entries(values)){const el=f.locator('[name="'+name+'"]');const tag=await el.evaluate(e=>e.tagName);if(tag==='SELECT')await el.selectOption(String(value));else await el.fill(String(value));}
  await f.locator('button[type=submit]').click();
 };
 await pane('crops');
 await enter('plant',{name:'Leppa',location:'Synthetic plot site',plots:4,start:await time(22),growth:20,wilt:8});
 await care('observe').waitFor({state:'attached'});
 await enter('observe',{at:await time(21),checkHours:6,action:'watered',moisture:'dry',inspected:4,note:'Synthetic first watering'});
 await enter('observe',{at:await time(13),checkHours:6,action:'watered',moisture:'moist',inspected:4,note:'Synthetic second watering'});
 await enter('harvest',{at:await time(1),actual:15,harvestedPlots:3,lostPlots:1,coverage:'complete'});
 await page.waitForFunction(()=>V().farmCareV5?.[0]?.harvestEvidence?.actual===15);
 await pane('more');
 await enter('seed',{name:'Leppa',at:await time(.5),crushed:10,seed0:3,seed5:2});
 await enter('seed',{name:'Leppa',at:await time(.25),crushed:5,seed0:1});
 const evidence=page.locator('[data-vdetails="farm-evidence-v5"]');
 await page.waitForFunction(()=>V().farmSeedEvidenceV5?.length===2);
 let summary=await evidence.textContent();assert.ok(summary.includes('3.75 berries per planted plot'));assert.ok(summary.includes('8.00–8.00h (1 intervals)'));assert.ok(summary.includes('15 berries crushed'));
 // Confirm correction removes only the selected sample, not inventory or crop evidence.
 const remove=page.locator('[data-farm-action="removeSeed"]').first();await open(remove);await remove.click();
 await page.waitForFunction(()=>V().farmSeedEvidenceV5?.length===1);
 assert.equal(await page.evaluate(()=>V().farmSeedEvidenceV5[0].crushed),10);
 assert.equal(await page.evaluate(()=>V().farmCareV5[0].observations.length),2);
 assert.ok((await evidence.textContent()).includes('10 berries crushed'));
 // Wait for app DOM and actual profile initialization, not unrelated image/network load events.
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof go==='function'&&typeof V==='function'&&V().drafts.fullBerryV5?.seedSupply?.targetLocation==='Synthetic plot site');
 await page.evaluate(()=>go('Workshop','Farming'));await pane('more');await form.waitFor({state:'attached'});assert.equal(await field('targetLocation').inputValue(),'Synthetic plot site');assert.ok(await field('sitesEnabled').isChecked());
 assert.equal(await page.evaluate(()=>V().farmCareV5[0].harvestEvidence.lostPlots),1);
 assert.equal(await page.evaluate(()=>V().farmSeedEvidenceV5[0].seeds[5]),2);
 const profile=page.locator('#profile'),original=await profile.inputValue();
 assert.equal(await profile.isVisible(),false);await page.evaluate(()=>go('Settings','Character profile'));
 assert.equal(await profile.isVisible(),true);
 await page.getByRole('button',{name:'+ Trainer',exact:true}).click();await page.evaluate(()=>go('Workshop','Farming'));await pane('more');await form.waitFor({state:'attached'});
 assert.notEqual(await profile.inputValue(),original);assert.equal(await field('targetLocation').inputValue(),'');assert.equal(await field('sitesEnabled').isChecked(),false);
 assert.equal(await page.evaluate(()=>(V().farmCareV5||[]).length),0);assert.equal(await page.evaluate(()=>(V().farmSeedEvidenceV5||[]).length),0);
 await page.evaluate(()=>go('Settings','Character profile'));await profile.selectOption(original);await page.evaluate(()=>go('Workshop','Farming'));await pane('more');assert.equal(await field('targetLocation').inputValue(),'Synthetic plot site');
 assert.equal(await page.evaluate(()=>V().farmCareV5[0].actual),15);assert.equal(await page.evaluate(()=>V().farmSeedEvidenceV5.length),1);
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
