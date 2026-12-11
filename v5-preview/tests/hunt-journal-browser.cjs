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
    if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/(144|145|146|243|244|245)\.png$/.test(route.request().url()))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><circle cx="18" cy="18" r="12"/></svg>'});
    if(!route.request().url().startsWith(origin+'/')){external.push(route.request().url());return route.abort();}
    assert.equal(route.request().method(),'GET','Journal never makes a write request');
    return route.continue();
   });
   await page.goto(origin+'/',{waitUntil:'load'});
   const button=name=>page.getByRole('button',{name,exact:true});
   const open=async()=>{await page.locator('#nav [data-value="Adventure"]').click();await page.locator('#vsub [data-value="Adventure|Hunting"]').click();await page.locator('#vsub [data-value="Adventure|Hunt journal"]').click();};
   await open();
   // Without any import, the exact built-in species reference remains reachable.
   await page.evaluate(()=>{V().ui.externalArtworkV5=false;save()});
   assert.equal(await page.evaluate(()=>window.v5OpenJournalHuntingLocations('Pikachu')),true);
   assert.equal(await page.evaluate(()=>sub),'Find Pokémon');
   assert.match(await page.locator('#starter-dex-detail').innerText(),/Pikachu/);
   assert.equal(await page.evaluate(()=>window.v5OpenJournalHuntingLocations('Synthetic unlisted species')),false);
   assert.equal(await page.evaluate(()=>V5HuntJournal.load(localStorage,state.current).active),null);
   const dexPopup=page.getByRole('dialog',{name:'Pikachu details'});
   await dexPopup.getByRole('button',{name:'Close Pokémon details'}).click();
   await dexPopup.waitFor({state:'hidden'});
   assert.equal(await page.locator('form[data-starter-dex] [name=query]').inputValue(),'Pikachu');
   assert.equal(await page.evaluate(()=>V5HuntJournal.load(localStorage,state.current).active),null);
   await open();
   const speciesInput=page.getByLabel('Target Pokémon',{exact:true});
   await speciesInput.fill('Pika');
   await page.getByRole('group',{name:'Pokémon suggestions'}).getByRole('button',{name:'Pikachu',exact:true}).click();
   assert.equal(await speciesInput.inputValue(),'Pikachu');
   assert.equal(await page.getByRole('group',{name:'Pokémon suggestions'}).count(),0);
   const region=page.locator('[data-hj-form="start"] select[name="region"]');
   assert.deepEqual(await region.locator('option').allTextContents(),['Not specified','Kanto','Johto','Hoenn','Sinnoh','Unova']);
   await page.evaluate(()=>window.v5OpenHuntJournalLocation('Pikachu','Unova','Route 1'));
   assert.equal(await speciesInput.inputValue(),'Pikachu');
   assert.equal(await region.inputValue(),'Unova');
   assert.equal(await page.getByLabel('Area',{exact:true}).inputValue(),'Route 1');
   assert.equal(await page.getByLabel('Encounter method').inputValue(),'');
   async function start(target,method){
    await page.getByLabel('Target Pokémon').fill(target);
    await page.getByLabel('Area',{exact:true}).fill('Synthetic area <test>');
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
   const profile=page.getByRole('combobox',{name:'Character profile'});
   const settings=()=>page.locator('#nav').getByRole('button',{name:/Settings/}).click();
   const switchProfile=async name=>{await settings();await profile.selectOption(name);};
   await start('Synthetic Pikachu','horde5');
   // A second location handoff must neither replace nor mutate the current hunt.
   const savedHunt=await page.evaluate(()=>JSON.stringify(V5HuntJournal.load(localStorage,state.current)));
   await page.evaluate(()=>window.v5OpenHuntJournalLocation('Eevee','Kanto','Route 1'));
   assert.match(await page.locator('#hunt-journal-status').innerText(),/active hunt already exists/i);
   assert.equal(await page.evaluate(()=>JSON.stringify(V5HuntJournal.load(localStorage,state.current))),savedHunt);
   await button('View hunting locations').click();
   assert.match(await page.locator('#hunt-journal-status').innerText(),/No unique exact species match/);
   assert.equal(await page.evaluate(()=>JSON.stringify(V5HuntJournal.load(localStorage,state.current))),savedHunt);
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
   const quick=page.getByRole('group',{name:'Target encounter quick count',includeHidden:true});
   assert.deepEqual(await quick.getByRole('button',{includeHidden:true}).allTextContents(),['1 target','3 targets','5 targets']);
   assert.equal(await button('3 targets').isVisible(),false);
   await page.getByText('Detailed encounter log',{exact:true}).click();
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
   const metric=async label=>page.locator('#content .vrow').filter({has:page.getByText(label,{exact:true})}).locator('b').innerText();
   await button('View hunter profile').click();
   assert.equal(await metric('Hunts recorded'),'1');
   assert.equal(await metric('Pokémon encountered (including eggs)'),'15');
   assert.equal(await metric('Caught'),'1');
   assert.equal(await metric('Fled / escaped'),'1');
   assert.equal(await metric('Hatched'),'0');
   assert.equal(await metric('Attempts with known / unknown target count'),'0 / 3');
   assert.match(await content(),/Synthetic Pikachu/);
   await button('Open Hunt Journal').click();
   await settings();
   page.once('dialog',dialog=>dialog.accept('Synthetic Trainer B'));
   await button('+ Trainer').click();
   await open();
   assert.doesNotMatch(await content(),/Synthetic Pikachu/);
   await start('Synthetic Eevee','egg');
   assert.deepEqual(await page.getByRole('group',{name:'Target encounter quick count',includeHidden:true}).getByRole('button',{includeHidden:true}).allTextContents(),['1 target']);
   await button('+10 eggs').click();
   await button('+1 egg').click();
   assert.match(await content(),/0 battles · 11 Pokémon encounters/);
   assert.match(await content(),/Shiny Pokémon recorded: 0/);
   await button('Undo last entry').click();
   await button('Undo last entry').click();
   await log(3,'Eggs hatched','hatched');
   assert.match(await content(),/0 battles · 3 Pokémon encounters/);
   await button('View hunter profile').click();
   assert.equal(await metric('Hatched'),'1');
   assert.equal(await metric('Pokémon encountered (including eggs)'),'3');
   assert.doesNotMatch(await content(),/Synthetic Pikachu/);
   await button('Open Hunt Journal').click();
   await switchProfile('Trainer 1');await open();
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
   await page.getByText('Synthetic Pikachu · Unova, Synthetic area <test> · Archived',{exact:true}).click();
   await button('Resume hunt').click();
   assert.match(await content(),/Active hunting time: .* · Paused/);
   await button('Finish hunt').click();
   assert.match(await content(),/Synthetic Pikachu.*Finished/);
   await page.getByText('Synthetic Pikachu · Unova, Synthetic area <test> · Finished',{exact:true}).click();
   const archivedBefore=await page.evaluate(()=>JSON.stringify(V5HuntJournal.load(localStorage,state.current)));
   await button('View hunting locations').click();
   assert.match(await page.locator('#hunt-journal-status').innerText(),/No unique exact species match/);
   assert.equal(await page.evaluate(()=>JSON.stringify(V5HuntJournal.load(localStorage,state.current))),archivedBefore);
   page.once('dialog',dialog=>dialog.accept());
   await button('Delete hunt').click();
   assert.doesNotMatch(await content(),/Synthetic Pikachu/);
   await switchProfile('Synthetic Trainer B');await open();
   assert.match(await content(),/Synthetic Eevee/);
   assert.doesNotMatch(await content(),/Synthetic Pikachu/);
   await button('View hunter profile').click();
   assert.equal(await metric('Hunts recorded'),'1');
   await switchProfile('Trainer 1');
   await page.evaluate(()=>go('Adventure','Hunter profile'));
   assert.equal(await metric('Hunts recorded'),'0');
   assert.equal(await metric('Pokémon encountered (including eggs)'),'0');
   assert.equal(await metric('Measured time at last refresh'),'Not measured');
   await switchProfile('Synthetic Trainer B');
   await page.evaluate(()=>go('Adventure','Hunter profile'));
   assert.equal(await metric('Hatched'),'1');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'No horizontal page overflow');
   // Exercise the actual imported-reference locator and filtered map handoff.
   await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready');
   assert.equal(await page.evaluate(()=>{
    v5Loaded.species={data:[{id:448,name:'Lucario',types:['Fighting','Steel'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[
     {region_name:'Sinnoh',location_name:'Synthetic Meadow',type:'Grass',season:'Spring',min_level:20,max_level:21,rarity_day:'20%',is_horde_3x:true,requires:'Surf'},
     {region_name:'Sinnoh',location_name:'Synthetic Meadow',type:'Fishing',season:'Winter',rarity_day:'90%',is_horde_5x:true},
     {region_name:'Sinnoh',location_name:'Synthetic Grove',type:'Grass',season:'Spring',rarity_day:'30%',is_horde_3x:true}
    ]}]};
    V().ui.externalArtworkV5=false;v5Owner=state.current;return window.v5OpenJournalHuntingLocations('Lucario');
   }),true);
   const filter=page.locator('form[data-reference-v5="hunt-filter"]');
   await filter.getByLabel('Hunting method').selectOption('Grass');
   await filter.getByLabel('Hunting season').selectOption('Spring');
   await filter.getByLabel('Hunting horde').selectOption('5');
   await filter.getByRole('button',{name:'Filter hunting locations'}).click();
   await page.getByText('No named areas match these filters.',{exact:true}).waitFor();
   await filter.getByLabel('Hunting horde').selectOption('3');
   await filter.getByLabel('Compare time of day').selectOption('day');
   await filter.getByLabel('Hunting order').selectOption('percent');
   await filter.getByRole('button',{name:'Filter hunting locations'}).click();
   const buttons=page.locator('[data-ref-hunt-area]');
   assert.equal(await buttons.count(),2);
   assert.match(await buttons.nth(0).evaluate(el=>el.parentElement.innerText),/Synthetic Grove.*30%/s);
   assert.match(await buttons.nth(1).evaluate(el=>el.parentElement.innerText),/Synthetic Meadow.*20%.*requires: Surf/s);
   const comparison=page.locator('form[data-hunt-efficiency="448"]');
   if(!await comparison.isVisible())await page.getByText('Compare hunting efficiency',{exact:true}).click();
   const field=name=>comparison.locator('[name="'+name+'"]'),fixed=comparison.locator('[data-hunt-mode="fixed0"]'),mixed=comparison.locator('[data-hunt-mode="mixed0"]');
   assert.equal(await fixed.isVisible(),true);assert.equal(await mixed.isVisible(),false);assert.equal(await field('mixed0Count3').isDisabled(),true);
   for(const i of [0,1]){
    await field('seconds'+i).fill('10');await field('qualifying'+i).fill('50');
   }
   await field('method0').selectOption('natural');await field('targets0').fill('3');
   await comparison.getByRole('button',{name:'Compare hunting spots'}).click();
   const result=comparison.locator('[data-hunt-efficiency-result]');
   assert.match(await result.innerText(),/540.00 expected target checks\/hour/);
   await field('model0').selectOption('mixed');
   assert.equal(await fixed.isVisible(),false);assert.equal(await field('seconds0').isDisabled(),true);assert.equal(await mixed.isVisible(),true);assert.equal(await field('mixed0Count3').isDisabled(),false);
   await mixed.getByText('Mixed target-count sample for spot 1',{exact:true}).click();
   await field('mixed0Count0').fill('50');await field('mixed0Count3').fill('50');await field('mixedSeconds0').fill('1000');
   await comparison.getByRole('button',{name:'Compare hunting spots'}).click();
   assert.match(await result.innerText(),/Mixed sample: 100 observed attempts/);
   assert.match(await result.innerText(),/540.00 expected target checks\/hour/);
   await field('model0').selectOption('fixed');
   assert.equal(await field('targets0').inputValue(),'3');
   assert.equal(await field('mixedSeconds0').inputValue(),'1000');
   assert.equal(await field('mixed0Count3').isDisabled(),true);
   await field('method0').selectOption('single');assert.equal(await field('targets0').isDisabled(),true);
   await field('method0').selectOption('natural');assert.equal(await field('targets0').isDisabled(),false);
   await buttons.nth(1).click();
   assert.deepEqual(await page.evaluate(()=>{const {speciesId,region,area,method,horde,season}=V().ui.atlasHuntV5;return {speciesId,region,area,method,horde,season}}),{speciesId:448,region:'Sinnoh',area:'Synthetic Meadow',method:'Grass',horde:'3',season:'Spring'});
   // Map Atlas reads private maps asynchronously after the exact handoff.
   await page.waitForFunction(()=>{const root=document.querySelector('#content');return root&&!root.innerText.includes('Loading private maps')&&root.innerText.includes('Synthetic Meadow');});
   assert.match(await page.locator('#content').innerText(),/Synthetic Meadow/);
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
