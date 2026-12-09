const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const [engine,width] of [[chromium,320],[chromium,1280],[webkit,390]]){
 const b=await engine.launch();try{
 const page=await b.newPage({viewport:{width,height:812},isMobile:width<500,hasTouch:width<500}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 await page.goto(url+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Workshop','EV locations'));
 const q=page.locator('[data-ev-quick]');await q.waitFor();assert.equal(await q.locator('[data-ev-stat]').count(),7);
 const region=page.getByRole('combobox',{name:'EV reference region'});for(const name of ['Johto','Hoenn','Sinnoh','Unova','Kanto']){await region.selectOption(name);assert.equal(await q.locator('[data-ev-stat]').count(),7);}
 await region.selectOption('Unova');assert.match(await q.locator('[data-ev-stat="Speed"]').innerText(),/Tamato.*Basculin.*Route 1/s);
 const more=q.locator('[data-ev-stat="Speed"] details');await more.locator('summary').click();assert.match(await more.innerText(),/Striaton City/);
 await page.getByText('Calculate berries needed',{exact:true}).click();
 const form=page.locator('[data-ev-quick-correct]');await form.locator('[name=current]').fill('13,252,0,17,0,20');await form.locator('[name=target]').fill('4,252,0,0,0,10');await form.getByRole('button',{name:'Calculate'}).click();
 assert.match(await page.locator('[data-ev-quick-total]').innerText(),/4 berries needed/);assert.match(await page.locator('[data-ev-quick-total]').locator('..').innerText(),/train 1 EV/);
 await form.locator('[name=current]').fill('253,0,0,0,0,0');await form.getByRole('button',{name:'Calculate'}).click();assert.match(await form.locator('[data-ev-quick-error]').innerText(),/six whole EV/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 const map=q.locator('[data-ev-stat="Speed"] [data-dex-area-map]').first();assert.equal(await map.getAttribute('data-dex-area-map'),'unova:route-1');await map.click();await page.waitForFunction(()=>sub==='Map atlas'||sub==='Route library');
 assert.deepEqual(errors,[]);await page.close();
 }finally{await b.close();}
}}finally{await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1});
