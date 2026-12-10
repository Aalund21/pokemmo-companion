/* Real browser regression. Native input.list is checked; OS keyboard chrome is not emulated. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const srv=createServer();
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port;
 try{
  const engine=process.env.SUG_ENGINE==='webkit'?webkit:chromium;
  const b=await engine.launch();
  try{for(const width of [320,390,1280]){
   const p=await b.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(8000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
   await p.goto(url+'/');await p.waitForFunction(()=>v5ReadState.status==='ready');
   await p.evaluate(()=>go('Adventure','Find Pokémon'));
   const main=p.getByLabel('Pokémon name or National number');
   const values=x=>x.evaluate(el=>Array.from(el.list?.options??[],o=>o.value));
   a.equal((await values(main)).length,649);
   a.ok((await values(main)).includes('Pidgey'));
   await main.fill('Pikahcu');
   await main.press('ArrowDown');
   await p.keyboard.press('Enter');
   a.equal(await main.inputValue(),'Pikachu');
   await p.locator('[data-starter-select="25"]').waitFor();
   const compare=p.locator('[data-dex-comparison]');
   await compare.getByText('Compare Pokémon',{exact:true}).click();
   const first=compare.getByLabel('First Pokémon'),second=compare.getByLabel('Second Pokémon');
   a.equal(await first.getAttribute('list'),await main.getAttribute('list'));
   await first.fill('Pidgey');await second.fill('Charizard');
   const table=compare.getByRole('table',{name:'Base stat comparison'});
   await table.getByRole('button',{name:'Pidgey',exact:true}).waitFor();
   a.match(await table.innerText(),/Speed\s*56\s*100/);
   await compare.getByText('Defensive type matchups',{exact:true}).click();
   const defenses=compare.getByRole('table',{name:'Defensive type matchup comparison'});
   a.match(await defenses.locator('tbody tr').filter({has: p.getByText('Rock',{exact:true})}).innerText(),/2×\s+4×/);
   await compare.getByRole('button',{name:'Swap',exact:true}).click();
   a.equal(await first.inputValue(),'Charizard');
   await table.getByRole('button',{name:'Pidgey',exact:true}).click();
   const popup=p.getByRole('dialog',{name:'Pidgey details'});
   await popup.getByRole('button',{name:'Close Pokémon details'}).click();
   a.equal(await first.inputValue(),'Charizard');
   a.ok(await p.evaluate(()=>document.scrollingElement.scrollWidth<=document.scrollingElement.clientWidth+1),'no horizontal overflow');
   await compare.getByRole('button',{name:'Reset',exact:true}).click();
   a.equal(await second.inputValue(),'');
   await second.fill('Missing species');await first.fill('Pikachu');
   a.equal(await table.count(),0);
   await second.fill('025');
   await compare.getByText('Choose two different Pokémon.').waitFor();

   await p.evaluate(()=>go('Adventure','Find items & moves'));
   const wiki=p.locator('[data-wiki-acquisition-search]'),kind=wiki.locator('[name=kind]'),q=wiki.locator('[name=query]');
   await kind.selectOption('move');
   a.ok((await values(q)).includes('False Swipe'));
   await kind.selectOption('item');
   a.ok((await values(q)).includes('Potion'));
   a.ok(!(await values(q)).includes('False Swipe'));
   await q.fill('Potoin');
   await wiki.getByRole('button',{name:'Potion',exact:true}).click();
   a.equal(await q.inputValue(),'Potion');

   await p.evaluate(()=>go('Workshop','Farming'));
   const farm=p.locator('[data-farming-pane="plan"]');
   if(await farm.count())await farm.click();
   const berry=p.locator('[data-berry-plan-crop]');
   await berry.waitFor();
   const suggest=berry.locator('xpath=ancestor::div[contains(@class,"v5-lookup")][1]').locator('[data-v5-option-search]');
   a.ok((await values(suggest)).includes('Leppa Berry'));
   await suggest.fill('Leppa Berry');await suggest.evaluate(e=>e.dispatchEvent(new Event('change',{bubbles:true})));
   a.equal(await berry.inputValue(),'Leppa');
   a.deepEqual(errors,[]);console.log(width,'PASS shared suggestions, typo, comparison, item/move filters, berry selection');
   await p.close();
  }}finally{await b.close()}
 }finally{srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
