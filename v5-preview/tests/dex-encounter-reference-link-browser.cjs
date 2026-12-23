/* Browser smoke: no imported profile or remote requests. */
'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const host=createServer();
(async()=>{
 await new Promise(r=>host.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+host.address().port;
 let browser;
 try{
  browser=await chromium.launch(process.env.DEX_CHROMIUM?{executablePath:process.env.DEX_CHROMIUM}:{});
  for(const width of [320,390]){
   const p=await browser.newPage({viewport:{width,height:812},hasTouch:true,isMobile:true});
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   await p.goto(origin+'/');await p.waitForFunction(()=>v5ReadState.status==='ready');
   await p.evaluate(()=>go('Adventure','Find Pokémon'));
   const search=p.locator('[data-starter-dex] [name=query]');
   const open=async(id,name)=>{
    await search.fill(name);await p.locator('[data-starter-select="'+id+'"] [data-starter-card-open]').click();
    const dialog=p.getByRole('dialog',{name:name+' details',exact:true});
    await dialog.locator('[data-dex-detail-jump="encounters"]').click();
    return dialog;
   };
   let dialog=await open(42,'Golbat');
   // Lost Cave is now a canonical area with a map reference, not an encounter-only placeholder.
   const lost=dialog.locator('[data-dex-area-map]').filter({hasText:'Lost Cave'}).first();
   await lost.waitFor();
   a.equal(await lost.getAttribute('data-dex-area-map'),'kanto:lost-cave');
   a.equal(await lost.getAttribute('data-dex-area-reference'),null);
   await lost.click();
   await p.getByRole('dialog',{name:'Golbat details',exact:true}).waitFor({state:'hidden'});
   await p.evaluate(()=>go('Adventure','Find Pokémon'));
   a.equal(await search.inputValue(),'Golbat');
   dialog=await open(95,'Onix');
   const trial=dialog.getByRole('link',{name:'Trial Chamber encounter reference, Unova',exact:true}).first();
   await trial.waitFor();a.match(await trial.getAttribute('data-dex-area-reference'),/^reference:/);a.equal(await trial.getAttribute('data-dex-area-map'),null);
   await trial.click();
   await p.getByText(/Encounter-only location\. Map, access/).waitFor();
   await p.evaluate(()=>go('Adventure','Find Pokémon'));
   dialog=await open(1,'Bulbasaur');
   const forest=dialog.locator('[data-dex-area-map]').filter({hasText:'Viridian Forest'}).first();
   await forest.waitFor();a.equal(await forest.getAttribute('data-dex-area-reference'),null);
   await p.close();console.log(width,'PASS real reference links, search retention, canonical map priority');
  }
 } finally {if(browser)await browser.close();await new Promise(r=>host.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
