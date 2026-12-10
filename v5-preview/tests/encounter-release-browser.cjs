const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 try{
  for(const [engine,width] of [[chromium,320],[chromium,390],[chromium,1280],[webkit,390]]){
   const browser=await engine.launch();
   try{
    const page=await browser.newPage({viewport:{width,height:812},isMobile:width<500,hasTouch:width<500});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
    await page.goto(url+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');
    await page.evaluate(()=>go('Adventure','Find Pokémon'));
    const search=page.locator('[data-starter-dex] [name=query]'),card=id=>page.locator('[data-starter-select="'+id+'"]');
    const single=id=>card(id).locator('[data-dex-result-single]');
    await search.fill('unown');await single(201).waitFor();
    a.match(await single(201).innerText(),/Solaceon Ruins.*100%.*Form #3/s);
    a.equal(await single(201).locator('.dex-result-region').innerText(),'S');
    a.equal(await single(201).locator('.dex-result-region').getAttribute('title'),'Sinnoh');
    a.match(await single(201).getAttribute('title'),/not a combined species probability/);
    await search.fill('psyduck');await single(54).waitFor();
    a.match(await single(54).innerText(),/Safari Zone.*100% spawn/s);
    a.equal(await single(54).locator('.dex-result-region').innerText(),'H');
    a.equal(await single(54).locator('.dex-result-region').getAttribute('title'),'Hoenn');
    a.match(await single(54).getAttribute('title'),/capture and flee probabilities are separate/);
    a.match(await card(54).locator('[data-dex-result-multi]').innerText(),/Oreburgh Gate.*100%/s);
    a.equal(await card(54).locator('[data-dex-result-multi] .dex-result-region').innerText(),'S');
    a.equal(await card(54).locator('[data-dex-result-multi] .dex-result-region').getAttribute('title'),'Sinnoh');
    await card(54).locator('[data-starter-card-open]').click();
    const popup=page.getByRole('dialog',{name:'Psyduck details'});await popup.waitFor();
    await popup.getByText('Where to find it',{exact:true}).click();
    const results=popup.locator('[data-dex-ranked-results]');
    const safari=results.locator('[data-dex-encounter-row]').filter({has:page.getByRole('cell',{name:'Hoenn',exact:true})}).filter({has:page.locator('[data-dex-map-place]').filter({hasText:/^Safari Zone(?:\s+Map overview)?$/})}).filter({has:page.locator('[data-dex-time][title="Safari spawn rate, not catch rate"]').filter({hasText:/^100%$/})});
    a.ok(await safari.count()>0,'Hoenn Safari Zone 100% spawn rate must remain in the exact encounter row');
    const row=safari.first();
    await row.locator('details > summary').click();
    a.match(await row.innerText(),/Listed spawn rarity \(not capture probability\)/);
    a.match(await popup.locator('[data-dex-encounter-locations]').innerText(),/Safari percentages are spawn rates, not catch rates/);
    await popup.getByRole('button',{name:'Close Pokémon details'}).click();
    a.equal(await search.inputValue(),'psyduck');
    a.deepEqual(errors,[]);
    await page.close();
   }finally{await browser.close();}
  }
 }finally{await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
