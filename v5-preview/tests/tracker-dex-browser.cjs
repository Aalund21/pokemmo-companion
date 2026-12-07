/* Synthetic browser fixture; no remote image fetched or private exports. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const {fixtureZip}=require('./fixture-zip.cjs'),server=createServer();
const synthetic={id:1,name:'Bulbasaur',obtainable:true,gender_ratio:127,egg_groups:['field'],evolutions:[],types:['FIRE','WATER'],catch_rate:45,stats:{hp:60,attack:60,defense:60,sp_attack:60,sp_defense:60,speed:60},yields:{ev_attack:1},moves:[],abilities:[],locations:[],tiers:[]};
(async()=>{
 let browser;
 try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch();
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
   await context.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(origin+'/'))return route.continue();
    if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/\d+\.png$/.test(url))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24"/></svg>'});
    return route.abort();
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin);
   await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.evaluate(()=>go('Adventure','Pokédex'));
   const field=k=>page.locator('select[name="tracker'+k+'"]');
   assert.match(await page.locator('#content').innerText(),/National reference types/);
   await field('TypeFirst').selectOption('Poison');
   await field('TypeSecond').selectOption('Grass');
   await field('Tier').selectOption('0');
   const list=page.locator('[data-dex-reference]');
   assert.deepEqual(await list.evaluateAll(xs=>xs.map(x=>Number(x.dataset.dexReference))),[1,2,3]);
   const bull=list.first();
   await bull.scrollIntoViewIfNeeded();
   await bull.locator('.tracker-dex-icon img:not([hidden])').waitFor();
   assert.equal(await bull.locator('.tracker-dex-icon').getAttribute('aria-hidden'),'true');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'No mobile horizontal overflow');
   await field('TypeFirst').selectOption('Dragon');
   assert.equal(await list.count(),0);
   assert.match(await page.locator('#content').innerText(),/No Pokémon match|not listed/);
   await field('TypeFirst').selectOption('Poison');
   await bull.click();
   const pane=page.locator('[data-starter-species-summary]');
   assert.match(await pane.innerText(),/Shiny tier 0/);
   assert.match(await pane.innerText(),/1 in 30,000/);
   assert.match(await pane.innerText(),/Base catch rate:.*Not listed/);
   assert.match(await pane.innerText(),/National reference: grass \/ poison/);
   assert.equal(await page.evaluate(()=>Object.values(p().dex).length),0);
   await page.evaluate(()=>{V().ui.externalArtworkV5=false;go('Adventure','Pokédex')});
   assert.equal(await bull.locator('.tracker-dex-icon [data-reference-icon]').count(),1);
   await page.evaluate(()=>go('Settings','Game exports'));page.once('dialog',d=>d.accept());
   await page.locator('#v5File').setInputFiles({name:'synthetic-types.zip',mimeType:'application/zip',buffer:fixtureZip([['info/monsters.json',[synthetic]]])});
   await page.waitForFunction(()=>v5Data('species')?.some(x=>x.id===1));
   await page.evaluate(()=>go('Adventure','Pokédex'));
   assert.match(await page.locator('#content').innerText(),/Imported PokeMMO types/);
   await field('TypeFirst').selectOption('Water');
   await field('TypeSecond').selectOption('Fire');
   assert.deepEqual(await list.evaluateAll(xs=>xs.map(x=>Number(x.dataset.dexReference))),[1]);
   await bull.click();
   assert.match(await pane.innerText(),/Base catch rate: 45 \/ 255/);
   assert.match(await pane.innerText(),/Imported base stat total: 360/);
   assert.deepEqual(errors,[]);
   console.log('Tracker dex passed at '+width+' px');
   await context.close();
  }
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
