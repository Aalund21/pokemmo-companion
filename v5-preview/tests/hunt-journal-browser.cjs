/* Real browser workflow, entirely synthetic; no game or private data. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true});
  for(const config of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true},{viewport:{width:1280,height:900}}]){
   const ctx=await browser.newContext(config);
   const page=await ctx.newPage(), external=[],errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await ctx.route('**/*',route=>{
    if(!route.request().url().startsWith(origin+'/')){external.push(route.request().url());return route.abort();}
    assert.equal(route.request().method(),'GET','Journal never makes a write request');
    return route.continue();
   });
   await page.goto(origin+'/',{waitUntil:'load'});
   const button=name=>page.getByRole('button',{name,exact:true});
   const open=async()=>{await page.locator('#nav [data-value="Adventure"]').click();const target=page.locator('#vsub [data-value="Adventure|Hunt journal"]');if(!(await target.isVisible()))await page.locator('#vsub .vsub-more summary').click();await target.click();};
   await open();
   async function start(target,method){
    await page.getByLabel('Target Pokémon').fill(target);
    await page.getByLabel('Region and area').fill('Synthetic area <test>');
    await page.getByLabel('Encounter method').selectOption(method);
    await button('Start hunt').click();
   }
   async function log(n,method,outcome,targetCount=''){
    const detail=page.locator('details').filter({has:page.getByText('Detailed encounter log',{exact:true})});
    if(!(await detail.evaluate(el=>el.open)))await detail.locator('summary').click();
    await page.locator('select[name="targetCount"]').selectOption(targetCount);
    await page.getByLabel(method).fill(String(n));
    await page.getByLabel('Shiny outcome').selectOption(outcome);
    await button('Log encounters').click();
   }
   const content=()=>page.locator('#content').innerText();
   const profile=page.getByLabel('Character profile');
   await start('Synthetic Pikachu','horde5');
   assert.match(await content(),/Active hunting time: 00:00:00 · Not measured/);
   await button('Start timer').click();
   assert.match(await content(),/Active hunting time: .* · Running/);
   await page.reload({waitUntil:'load'});
   await button('Pause timer').click();
   assert.match(await content(),/Active hunting time: .* · Paused/);
   await button('Resume timer').click();
   await button('Pause timer').click();
   await button('+1 battle').click();
   await button('+10 battles').click();
   assert.match(await content(),/11 battles · 55 Pokémon encounters/);
   assert.match(await content(),/Shiny Pokémon recorded: 0/);
   assert.equal(await button('+10 battles').evaluate(el=>document.activeElement===el),true);
   assert.match(await content(),/0 confirmed target Pokémon · 0 counted encounters · 11 with target count unknown/);
   const quick=page.getByRole('group',{name:'Target encounter quick count'});
   assert.deepEqual(await quick.getByRole('button').allTextContents(),['1 target','3 targets','5 targets']);
   await button('3 targets').click();
   assert.equal(await button('3 targets').evaluate(el=>document.activeElement===el),true);
   await log(1,'Battles to add','none','0');
   assert.match(await content(),/3 confirmed target Pokémon · 2 counted encounters · 11 with target count unknown/);
   await button('Undo last entry').click();await button('Undo last entry').click();
   await button('Undo last entry').click();
   assert.match(await content(),/1 battles · 5 Pokémon encounters/);
   await button('Undo last entry').click();
   await log(2,'Battles to add','fled');
   await log(1,'Battles to add','caught');
   await log(1,'Battles to add','fainted');
   assert.match(await content(),/4 battles · 20 Pokémon encounters/);
   assert.match(await content(),/3 · 1 caught · 1 fled \/ escaped · 1 fainted/);
   await button('Undo last entry').click();
   assert.match(await content(),/3 battles · 15 Pokémon encounters/);
   assert.match(await content(),/2 · 1 caught · 1 fled \/ escaped · 0 fainted/);
   assert.equal(await page.locator('test').count(),0,'Manual labels render as text');
   page.once('dialog',dialog=>dialog.accept('Synthetic Trainer B'));
   await button('+ Trainer').click();
   await open();
   assert.doesNotMatch(await content(),/Synthetic Pikachu/);
   await start('Synthetic Eevee','egg');
   assert.deepEqual(await page.getByRole('group',{name:'Target encounter quick count'}).getByRole('button').allTextContents(),['1 target']);
   await button('+10 eggs').click();
   await button('+1 egg').click();
   assert.match(await content(),/0 battles · 11 Pokémon encounters/);
   assert.match(await content(),/Shiny Pokémon recorded: 0/);
   await button('Undo last entry').click();
   await button('Undo last entry').click();
   await log(3,'Eggs hatched','hatched');
   assert.match(await content(),/0 battles · 3 Pokémon encounters/);
   await profile.selectOption('Trainer 1');
   assert.match(await content(),/Synthetic Pikachu/);
   assert.doesNotMatch(await content(),/Synthetic Eevee/);
   await page.reload({waitUntil:'load'});
   assert.match(await content(),/3 battles · 15 Pokémon encounters/);
   assert.match(await content(),/Synthetic Pikachu/);
   assert.equal(await page.evaluate(()=>Object.values(state.profiles).some(p=>Object.keys(p.dex).length)),false);
   assert.equal(await page.evaluate(()=>JSON.stringify(state).includes('Synthetic Pikachu')),false,'Excluded from normal state backups/sync');
   assert.equal(await page.evaluate(()=>JSON.stringify(state).includes('Synthetic Eevee')),false);
   await button('Resume timer').click();
   await button('Archive unfinished').click();
   await page.getByText('Synthetic Pikachu · Synthetic area <test> · Archived',{exact:true}).click();
   await button('Resume hunt').click();
   assert.match(await content(),/Active hunting time: .* · Paused/);
   await button('Finish hunt').click();
   assert.match(await content(),/Synthetic Pikachu.*Finished/);
   await page.getByText('Synthetic Pikachu · Synthetic area <test> · Finished',{exact:true}).click();
   page.once('dialog',dialog=>dialog.accept());
   await button('Delete hunt').click();
   assert.doesNotMatch(await content(),/Synthetic Pikachu/);
   await profile.selectOption('Synthetic Trainer B');
   assert.match(await content(),/Synthetic Eevee/);
   assert.doesNotMatch(await content(),/Synthetic Pikachu/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'No horizontal page overflow');
   assert.deepEqual(errors,[]);
   assert.deepEqual(external,[]);
   console.log('PASS: Hunt journal '+config.viewport.width+'×'+config.viewport.height);
   await ctx.close();
  }
 }finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
