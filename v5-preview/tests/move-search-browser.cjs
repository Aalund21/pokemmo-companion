/* Run with Playwright installed; use a fresh browser and synthetic references only. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch();
  for(const width of [390,1280]){
   const page=await browser.newPage({viewport:{width,height:844}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready');
   await page.evaluate(()=>{
    v5Owner=state.current;V().ui.externalArtworkV5=false;
    v5Loaded.moves={data:[{id:1,name:'Synthetic First'},{id:2,name:'Synthetic Second'}]};
    v5Loaded.species={data:[{id:11,name:'Synthetic Match',moves:[{id:1,type:'level',level:12},{id:1,type:'TM??'},{id:2,type:'EGG'}]},{id:12,name:'Synthetic Partial',moves:[{id:1,type:'TUTOR'}]}]};
    go('Adventure','Linked reference');
   });
   await page.getByText('Move combination search',{exact:true}).click();
   await page.getByLabel('Move 1',{exact:true}).fill('Synthetic First');
   await page.getByLabel('Move 2 (optional)',{exact:true}).fill('2');
   await page.getByRole('button',{name:'Find Pokémon'}).click();
   const form=page.locator('[data-v5-move-combination]');
   const panel=page.locator('details[data-vdetails="v5-move-combination"]');
   assert.match(await panel.innerText(),/1 matching Pokémon/);
   assert.match(await panel.innerText(),/Synthetic First: Level 12 \/ TM/);
   assert.match(await panel.innerText(),/Synthetic Second: Egg move/);
   assert.doesNotMatch(await panel.innerText(),/Synthetic Partial/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.getByLabel('Move 2 (optional)',{exact:true}).fill('Not a real test move');
   await page.getByRole('button',{name:'Find Pokémon'}).click();
   assert.match(await panel.getByRole('alert').innerText(),/not in the loaded move catalog/);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('Move search browser passed at '+width+'px');
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
