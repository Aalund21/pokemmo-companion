/* Cross-feature smoke on a fresh hosted-profile browser, without external requests. */
'use strict';
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),engine=process.env.DEX_ENGINE==='webkit'?webkit:chromium;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await engine.launch();
 try{for(const width of [320,390]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin);await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>go('Adventure','Find Pokémon'));
  const search=page.locator('[data-starter-dex] [name=query]');
  const open=async(id,name,jump='encounters')=>{
   await search.fill(name);await page.locator('[data-starter-select="'+id+'"] [data-starter-card-open]').click();
   const p=page.getByRole('dialog',{name:name+' details',exact:true});
   await p.locator('[data-dex-detail-jump="'+jump+'"]').click();return p;
  };
  const close=async p=>p.getByRole('button',{name:'Close Pokémon details'}).click();
  let p=await open(286,'Breloom','moves');
  const learnset=p.locator('[data-dex-learnset]');
  a.match(await learnset.innerText(),/selected, not a complete compatibility list/);
  await learnset.getByRole('button',{name:/TM \/ HM/}).click();
  const swipe=learnset.locator('[data-dex-move-group="MACHINE"] [data-dex-move-card]').filter({hasText:'False Swipe'});
  await swipe.waitFor();a.match(await swipe.innerText(),/Power\s*40.*Accuracy\s*100.*PP\s*40/s);
  a.equal(await swipe.locator('[data-dex-move-level]').count(),0,'machine methods must not invent a level');
  await close(p);
  p=await open(495,'Snivy');
  const other=p.getByText('Other acquisition methods',{exact:true});await other.click();
  a.match(await p.locator('[data-dex-encounter-locations]').innerText(),/Starter choice · Unova · Nuvema Town/);
  await close(p);
  p=await open(587,'Emolga');
  await p.getByText(/NPC trade acquisition references/).click();
  a.match(await p.locator('[data-dex-encounter-locations]').innerText(),/Offer Boldore → receive Emolga/);
  await close(p);
  p=await open(485,'Heatran');
  a.match(await p.locator('[data-dex-permanent-raid]').innerText(),/Sinnoh · Stark Mountain/);
  await close(p);
  p=await open(529,'Drilbur');
  const phenomenon=p.locator('[data-dex-encounter-row]').filter({hasText:'Wellspring Cave'}).filter({hasText:'Dust Cloud'});
  a.ok(await phenomenon.count()>0);
  a.deepEqual(await phenomenon.first().locator('[data-dex-time]').allTextContents(),['—','—','—']);
  await close(p);
  p=await open(292,'Shedinja');
  const lead=p.locator('[data-dex-encounter-evolution]');
  a.match(await lead.innerText(),/Nincada.*party slot.*Poké Ball/s);
  await lead.getByRole('button',{name:'Nincada',exact:true}).click();
  p=page.getByRole('dialog',{name:'Nincada details',exact:true});await p.waitFor();
  await close(p);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.deepEqual(errors,[]);
  await page.close();console.log('Integrated moves, acquisition, legendary, phenomenon and evolution cards passed at '+width+'px');
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
