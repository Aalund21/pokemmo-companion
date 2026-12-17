/* Fresh and synthetic-import profile regression. No private records or remote requests. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const host=createServer();
(async()=>{
 await new Promise(r=>host.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+host.address().port;
 try{
 const engine=process.env.DEX_ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch(process.env.DEX_CHROMIUM?{executablePath:process.env.DEX_CHROMIUM}:{});
 try{for(const width of engine===webkit?[320,390,430]:[320,390,430,1280]){
  const page=await browser.newPage({viewport:{width,height:812},hasTouch:width<500,isMobile:width<500});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');
  const search=page.locator('[data-starter-dex] [name=query]');
  const open=async(id,q)=>{await search.fill(q);await page.locator('[data-starter-select="'+id+'"] [data-starter-card-open]').click();return page.getByRole('dialog',{name:q+' details',exact:true})};
  const close=async p=>p.getByRole('button',{name:'Close Pokémon details'}).click();
  await page.evaluate(()=>go('Adventure','Find Pokémon'));
  let p=await open(286,'Breloom');
  const stats=p.locator('[data-dex-base-stats]');
  a.match(await stats.getAttribute('aria-label'),/National reference/);
  a.equal(await stats.locator('[data-dex-stat-meter]').count(),6);
  const atk=stats.locator('[data-dex-stat="attack"]');
  a.equal(await atk.locator('dd').innerText(),'130');
  a.equal(await atk.getAttribute('data-dex-stat-meter'),'130');
  a.equal(await atk.evaluate(el=>el.style.getPropertyValue('--dex-stat-fill')),'50.98%');
  const catchOverview=p.locator('.dex-catch-overview');
  a.match(await catchOverview.innerText(),/PokeMMO catch rate:.*Not loaded/s);
  a.match(await catchOverview.locator('[data-dex-ball-advice]').innerText(),/Best ball depends on your setup/);
  a.ok(await catchOverview.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.children].every(n=>n.scrollWidth<=n.clientWidth+1)));
  a.match(await p.locator('[data-dex-shiny-catch]').innerText(),/No separate rate verified.*1 in 30,000/s);
  await p.locator('[data-dex-detail-jump="ability"]').click();
  a.match(await p.locator('[data-dex-combat-summary]').innerText(),/Effect Spore.*Ordinary.*Poison Heal.*Ordinary.*Technician.*Hidden/s);
  await p.locator('[data-dex-detail-jump="moves"]').click();
  const grid=p.locator('[data-dex-move-group="level"]');
  a.equal(await grid.evaluate(n=>n.open),true);
  a.equal(await grid.locator('[data-dex-move-card]').count(),24);
  const layout=await grid.locator('.dex-move-grid').evaluate(el=>{
   const cards=[...el.querySelectorAll('[data-dex-move-card]')],box=n=>n.getBoundingClientRect();
   const first=box(cards[0]),second=box(cards[1]),third=box(cards[2]);
   return {columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,
    leftToRight:second.left>first.left&&Math.abs(second.top-first.top)<1&&Math.abs(third.left-first.left)<1&&third.top>first.top,
    noOverflow:cards.every(c=>c.scrollWidth<=c.clientWidth+1&&[...c.querySelectorAll('.dex-move-heading,.dex-move-type,.dex-move-stats>span')].every(n=>n.scrollWidth<=n.clientWidth+1)),
    levels:cards.map(c=>Number(c.querySelector('[data-dex-move-level]')?.textContent.replace('Lv ','')))};
  });
  a.equal(layout.columns,2,'two move columns at '+width);
  a.equal(layout.leftToRight,true);
  a.equal(layout.noOverflow,true,'move names and statistics fit at '+width);
  a.deepEqual(layout.levels,[...layout.levels].sort((a,b)=>a-b));
  const punch=grid.locator('[data-dex-move-card]').filter({hasText:'Force Palm'});
  a.match(await punch.innerText(),/Lv 28.*Power\s*60.*Accuracy\s*100.*PP\s*10/s);
  const normal=grid.locator('[data-dex-move-card]').filter({has:page.getByText('Tackle',{exact:true})}).first();
  a.notEqual(await punch.evaluate(n=>getComputedStyle(n).backgroundColor),await normal.evaluate(n=>getComputedStyle(n).backgroundColor));
  await close(p);

  p=await open(285,'Shroomish');
  await p.locator('[data-dex-detail-jump="moves"]').click();
  const sh=p.locator('[data-dex-move-group="level"]');
  a.equal(await sh.locator('[data-dex-move-card]').count(),13);
  const spore=sh.locator('[data-dex-move-card]').filter({has:page.getByText('Spore',{exact:true})});
  a.equal(await spore.count(),1);
  a.equal(await spore.locator('[data-dex-move-level]').innerText(),'Lv 40');
  a.match(await spore.innerText(),/Accuracy\s*100.*PP\s*15/s);
  await close(p);

  p=await open(54,'Psyduck');
  await p.locator('[data-dex-detail-jump="encounters"]').click();
  a.match(await p.locator('[data-dex-encounter-coverage]').innerText(),/Bundled encounter references/);
  const panel=p.locator('[data-dex-encounter-locations]'),table=panel.getByRole('table');
  const regionSort=table.getByRole('button',{name:'Region',exact:true});
  await regionSort.click();a.equal(await table.getByRole('columnheader',{name:/Region/}).getAttribute('aria-sort'),'ascending');
  await table.getByRole('button',{name:/Region/}).click();a.equal(await table.getByRole('columnheader',{name:/Region/}).getAttribute('aria-sort'),'descending');
  await panel.getByText('Advanced filters',{exact:true}).click();
  await panel.getByLabel('Encounter region').selectOption('Sinnoh');
  const regions=await panel.locator('[data-dex-encounter-row]').evaluateAll(rs=>rs.map(r=>r.firstElementChild.textContent));
  a.ok(regions.length>0&&regions.every(x=>x==='Sinnoh'));
  await panel.getByLabel('Encounter group').selectOption('5');
  a.ok(await panel.locator('[data-dex-encounter-row]').count()>0);
  a.ok(await table.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'table fits at '+width);
  await close(p);

  p=await open(25,'Pikachu');
  await p.locator('[data-dex-detail-jump="moves"]').click();
  const pikachuGrid=p.locator('[data-dex-move-group="level"]');
  a.equal(await pikachuGrid.locator('[data-dex-move-card]').count(),25);
  a.match(await pikachuGrid.locator('[data-dex-move-card]').filter({hasText:'Thunderbolt'}).innerText(),/Lv 21.*Power\s*90.*Accuracy\s*100.*PP\s*15/s);
  await close(p);
  p=await open(495,'Snivy');
  await p.locator('[data-dex-detail-jump="moves"]').click();
  const snivyGrid=p.locator('[data-dex-move-group="level"]');
  a.equal(await snivyGrid.locator('[data-dex-move-card]').count(),16);
  a.match(await snivyGrid.locator('[data-dex-move-card]').filter({hasText:'Leaf Storm'}).innerText(),/Lv 40.*Power\s*130.*Accuracy\s*90.*PP\s*5/s);
  await close(p);
  p=await open(522,'Blitzle');
  await p.locator('[data-dex-detail-jump="moves"]').click();
  const blitzleGrid=p.locator('[data-dex-move-group="level"]');
  a.equal(await blitzleGrid.locator('[data-dex-move-card]').count(),13);
  a.match(await blitzleGrid.locator('[data-dex-move-card]').filter({hasText:'Thrash'}).innerText(),/Lv 40.*Power\s*120.*Accuracy\s*100.*PP\s*10/s);
  await close(p);
  p=await open(443,'Gible');
  await p.locator('[data-dex-detail-jump="moves"]').click();
  a.equal(await p.locator('[data-dex-move-group="level"] [data-dex-move-card]').count(),18);
  await close(p);
  await page.evaluate(async()=>{
   const s={id:9001,name:'Breloom',obtainable:true,stats:{hp:80},yields:{},types:['GRASS','FIGHTING'],egg_groups:['Plant'],moves:[],abilities:[{id:101,name:'Technician',is_hidden:true}],locations:[]};
   const b={...s,id:1,name:'Bulbasaur',moves:[{id:33,name:'Tackle',type:'level',level:1},{id:73,name:'Leech Seed',type:'level',level:7},{id:14,name:'Swords Dance',type:'TM??'}]};
   const moves=[{id:33,name:'Tackle',type:'NORMAL',skill_damage_type:'PHYSICAL',base_power:41,base_accuracy:97,base_pp:34},{id:73,name:'Leech Seed',type:'GRASS',skill_damage_type:'STATUS',base_power:0,base_accuracy:91,base_pp:11}];
   const spot={type:'Grass',region_name:'Kanto',min_level:12,max_level:12};
   const charmander={...s,id:4,name:'Charmander',types:['FIRE'],abilities:[],locations:[
    {...spot,location_name:'Practice Grove',rarity_day:'Lure',rarity_night:'--'},
    {...spot,location_name:'Practice Trail',rarity_day:'25%'},
    {...spot,location_name:'Practice Marsh',rarity_day:'Special',is_horde_5x:true}]};
   await v5Write({species:[s,b,charmander],moves},state.current);await v5Refresh(state.current);go('Adventure','Find Pokémon');
  });
  p=await open(286,'Breloom');
  const importedStats=p.locator('[data-dex-base-stats]');
  a.match(await importedStats.getAttribute('aria-label'),/PokeMMO base stats/);
  a.equal(await importedStats.locator('[data-dex-stat-meter]').count(),1);
  a.equal(await importedStats.locator('[data-dex-stat="hp"] dd').innerText(),'80');
  a.equal(await importedStats.locator('[data-dex-stat="attack"] dd').innerText(),'—');
  const ability=p.locator('[data-dex-combat-summary]');
  a.doesNotMatch(await ability.innerText(),/Poison Heal/);
  await p.locator('[data-dex-detail-jump="moves"]').click();
  await p.getByText('No move entries listed in this export.').waitFor();
  await ability.getByRole('button',{name:'Technician',exact:true}).click();
  const guide=page.getByRole('region',{name:'Ability acquisition guide'});
  await guide.getByText('Technician · Breloom',{exact:true}).waitFor();
  await guide.getByText(/not evidence of hidden-ability access/).waitFor();
  await page.evaluate(()=>go('Adventure','Find Pokémon'));
  p=await open(1,'Bulbasaur');
  await p.locator('[data-dex-detail-jump="moves"]').click();
  const learn=p.locator('[data-dex-learnset]'),level=learn.locator('[data-dex-move-method="level"]'),machine=learn.locator('[data-dex-move-method="TM??"]');
  a.equal(await level.getAttribute('aria-pressed'),'true');
  a.equal(await machine.getAttribute('aria-pressed'),'false');
  a.match(await learn.innerText(),/Tackle.*Leech Seed/s);
  a.doesNotMatch(await learn.innerText(),/Swords Dance|Sludge Wave|Public level-up reference/);
  a.ok(await learn.locator('[data-dex-move-method]').evaluateAll(ns=>ns.every(n=>n.getBoundingClientRect().height>=44)));
  if(width<500)await machine.tap();else await machine.press('Space');
  a.equal(await machine.getAttribute('aria-pressed'),'true');
  a.equal(await level.getAttribute('aria-pressed'),'false');
  a.match(await learn.innerText(),/Swords Dance/);
  a.doesNotMatch(await learn.innerText(),/Leech Seed/);
  a.match(await learn.innerText(),/Move metadata not imported/);
  await level.click();
  a.match(await learn.innerText(),/Tackle.*Power\s*41.*Accuracy\s*97.*PP\s*34.*Leech Seed/s);
  a.doesNotMatch(await learn.innerText(),/Swords Dance/);
  await close(p);
  p=await open(4,'Charmander');
  await p.locator('[data-dex-detail-jump="encounters"]').click();
  const importedEncounters=p.locator('[data-dex-encounter-locations]');
  const advanced=importedEncounters.locator('[data-dex-encounter-filter-summary]');
  if(!await advanced.evaluate(el=>el.parentElement.open))await advanced.click();
  await importedEncounters.getByLabel('Encounter region').selectOption('');
  const kind=importedEncounters.getByLabel('Encounter group');
  const importedRow=name=>importedEncounters.locator('[data-dex-encounter-row]').filter({hasText:name});
  const lure=importedRow('Practice Grove'),ordinary=importedRow('Practice Trail'),special=importedRow('Practice Marsh');
  await kind.selectOption('lure');
  a.match(await lure.innerText(),/Lure reference/);
  a.equal(await lure.locator('[data-dex-time="day"]').innerText(),'—','qualitative lure does not invent a rate');
  a.equal(await ordinary.count(),0);a.equal(await special.count(),0);
  await kind.selectOption('single');
  a.equal(await lure.count(),1,'lure can also be a single encounter');
  a.equal(await ordinary.locator('[data-dex-time="day"]').innerText(),'25%');
  a.equal(await special.count(),0);
  await kind.selectOption('horde');
  a.equal(await special.count(),0,'a Special export flag is not an ordinary horde');
  await kind.selectOption('special');
  a.match(await special.innerText(),/Special reference/);
  a.equal(await special.locator('[data-dex-time="day"]').innerText(),'—');
  a.equal(await lure.count(),0);a.equal(await ordinary.count(),0);
  await close(p);
  a.deepEqual(errors,[]);console.log(width,'PASS abilities, move grid, method switching, sortable/filterable encounters, import precedence and Lure/Special filters');
  await page.close();
 }}finally{await browser.close()}
 }finally{host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
