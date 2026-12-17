/* Fresh-profile detailed-card smoke for sourced special evolutions. */
'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const host=createServer();
(async()=>{
 await new Promise(r=>host.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+host.address().port;
 let browser;
 try{
  browser=await chromium.launch(process.env.DEX_CHROMIUM?{executablePath:process.env.DEX_CHROMIUM}:{});
  for(const width of [320,390]){
   const p=await browser.newPage({viewport:{width,height:812},hasTouch:true,isMobile:true});
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   await p.goto(origin+'/');await p.waitForFunction(()=>v5ReadState.status==='ready');await p.evaluate(()=>go('Adventure','Find Pokémon'));
   const search=p.locator('[data-starter-dex] [name=query]');
   for(const [name,from,to,message] of [['Nincada',290,292,/party slot.*Poké Ball/],['Feebas',349,350,/170 Beauty/],['Magneton',82,462,/magnetic field/],['Mantyke',458,226,/Remoraid/],['Karrablast',588,589,/Shelmet/]]){
    await search.fill(name);await p.locator('[data-starter-select="'+from+'"] [data-starter-card-open]').click();
    const dlg=p.getByRole('dialog',{name:name+' details',exact:true});
    const edge=dlg.locator('[data-dex-evolution-method="pokemmo-reference"][data-from="'+from+'"][data-to="'+to+'"]');
    a.match(await edge.innerText(),message);await dlg.locator('.dex-evolution-sources summary').click();a.ok(await dlg.locator('.dex-evolution-sources').getByRole('link').count());
    await dlg.getByRole('button',{name:'Close Pokémon details'}).click();
   }
   await p.close();console.log(width,'PASS special evolution sources');
  }
 } finally {if(browser)await browser.close();await new Promise(r=>host.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
