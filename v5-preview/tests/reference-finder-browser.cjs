const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function check(page,origin){
 const problems=[];page.on('pageerror',e=>problems.push(e.message));
 await page.goto(origin);
 const dialog=page.getByRole('dialog',{name:'Quick reference search'}),query=dialog.getByLabel('Search references'),launch=page.getByRole('button',{name:'Quick search',exact:true});
 await page.keyboard.press('Control+k');await dialog.waitFor();
 await query.fill('Kanto Route 6');
 await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
 await page.getByRole('heading',{name:'Area workspace · Kanto · Route 6',exact:true}).waitFor();
 await launch.click();
 await query.fill('Joey Route 30');
 await dialog.getByRole('button',{name:/Youngster Joey/}).click();
 await page.getByRole('heading',{name:'Area workspace · Johto · Route 30',exact:true}).waitFor();
 await page.evaluate(()=>{
  v5Owner=state.current;
  v5Loaded.species={data:[{id:448,name:'Lucario',types:['Fighting','Steel'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[{region_name:'Sinnoh',location_name:'Synthetic Meadow',type:'Grass',season:'Spring',min_level:20,max_level:21,rarity_morning:'Rare',rarity_day:'Uncommon',is_horde_3x:true,requires:'Surf'}]}]};
  v5Loaded.moves={data:[{id:57,name:'Surf',type:'Water',skill_damage_type:'Special'}]};
  v5Loaded.items={data:[{id:9,name:'Surf Tag',desc:'Synthetic item',icon_id:0}]};
  let j=V5HuntJournal.start(V5HuntJournal.initial(),{species:'Lucario',area:'Sinnoh, Synthetic Meadow',method:'horde3'},1000);
  j=V5HuntJournal.startClock(j,1000);j=V5HuntJournal.log(j,{quantity:100,outcome:'none',targetCount:3},500000);j=V5HuntJournal.pauseClock(j,1001000);V5HuntJournal.save(localStorage,state.current,j);
 });
 await launch.click();
 await query.fill('Surf');await dialog.getByLabel('Filter by type').selectOption('item');
 assert.equal(await dialog.locator('[data-v5-find-result]').count(),1);
 await dialog.getByRole('button',{name:/Surf Tag/}).click();
 await page.getByRole('heading',{name:'Surf Tag · #9',exact:true}).waitFor();
 await launch.click();await query.fill('448');await query.press('Enter');
 await page.getByRole('heading',{name:'Lucario · #448',exact:true}).waitFor();
 const hunt=page.getByText('Shiny hunt locations (1 named areas)',{exact:true});await hunt.click();await page.locator('b').filter({hasText:/^Sinnoh · Synthetic Meadow$/}).waitFor();assert.match(await page.locator('details').filter({has:hunt}).innerText(),/Morning \/ day \/ night: Rare \/ Uncommon \/ Unknown/);const locator=page.locator('details').filter({has:hunt});await locator.getByLabel('Hunting horde').selectOption('5');await locator.getByRole('button',{name:'Filter hunting locations'}).click();await locator.getByText('No named areas match these filters.',{exact:true}).waitFor();await locator.getByLabel('Hunting horde').selectOption('3');await locator.getByRole('button',{name:'Filter hunting locations'}).click();const compare=locator.getByText('Compare hunting efficiency',{exact:true});await compare.click();const comparison=locator.locator('[data-hunt-efficiency]');assert.equal(await comparison.locator('[data-hunt-mode="mixed0"]').isVisible(),false);assert.equal(await comparison.locator('input[name="mixed0Count3"]').isDisabled(),true);await comparison.getByText('Use Hunt Journal for spot 1',{exact:true}).click();await comparison.locator('select[name="journal0"]').selectOption({index:1});page.once('dialog',d=>d.accept());await comparison.getByRole('button',{name:'Review and copy spot 1 journal',exact:true}).click();assert.equal(await comparison.locator('input[name="mixed0Count3"]').inputValue(),'100');assert.equal(await comparison.locator('input[name="mixedSeconds0"]').inputValue(),'1000');assert.equal(await comparison.locator('select[name="method0"]').inputValue(),'other');assert.equal(await comparison.locator('select[name="boost0"]').inputValue(),'other');await comparison.locator('select[name="model0"]').selectOption('fixed');await comparison.locator('select[name="method0"]').selectOption('single');await comparison.locator('select[name="boost0"]').selectOption('none');assert.equal(await comparison.locator('[data-hunt-mode="mixed0"]').isVisible(),false);assert.equal(await comparison.locator('input[name="mixed0Count3"]').inputValue(),'100');await comparison.getByText('Use observed sample for spot 1',{exact:true}).click();await comparison.getByLabel('Spot 1 observed attempts',{exact:true}).fill('100');await comparison.getByLabel('Spot 1 observed qualifying attempts',{exact:true}).fill('50');await comparison.getByLabel('Spot 1 elapsed sample seconds',{exact:true}).fill('1000');await comparison.getByRole('button',{name:'Use spot 1 sample',exact:true}).click();assert.equal(await comparison.getByLabel('Spot 1 average seconds per attempt').inputValue(),'10');assert.equal(await comparison.getByLabel('Spot 1 qualifying attempts %').inputValue(),'50');await comparison.getByLabel('Spot 2 average seconds per attempt').fill('20');await comparison.getByLabel('Spot 2 qualifying attempts %').fill('50');await comparison.getByRole('button',{name:'Compare hunting spots'}).click();await comparison.getByText('Spot 1 has the higher modeled one-hour probability under your inputs.',{exact:true}).waitFor();assert.match(await comparison.locator('[data-hunt-efficiency-result]').innerText(),/180.00 expected target checks\/hour/);await comparison.locator('select[name="model0"]').selectOption('mixed');await comparison.locator('select[name="method0"]').selectOption('natural');assert.equal(await comparison.locator('[data-hunt-mode="fixed0"]').isVisible(),false);assert.equal(await comparison.getByLabel('Spot 1 average seconds per attempt').isDisabled(),true);await comparison.getByText('Mixed target-count sample for spot 1',{exact:true}).click();await comparison.locator('input[name="mixed0Count3"]').fill('0');await comparison.getByLabel('Spot 1 attempts with 0 targets',{exact:true}).fill('50');await comparison.getByLabel('Spot 1 attempts with 2 targets',{exact:true}).fill('25');await comparison.getByLabel('Spot 1 attempts with 5 targets',{exact:true}).fill('25');await comparison.getByLabel('Spot 1 mixed sample seconds',{exact:true}).fill('1000');await comparison.getByRole('button',{name:'Compare hunting spots'}).click();assert.match(await comparison.locator('[data-hunt-efficiency-result]').innerText(),/630.00 expected target checks\/hour/);await locator.getByRole('button',{name:'Find on map',exact:true}).click();const destinations=page.locator('details').filter({has:page.getByText('Pokémon hunting destinations',{exact:true})});await destinations.getByText('Sinnoh · Synthetic Meadow · Grass',{exact:true}).waitFor();assert.match(await destinations.innerText(),/requires: Surf/);
 // Opening a reference location must not replace the existing hunt or start a new one.
 await launch.click();await query.fill('448');await query.press('Enter');
 await page.getByRole('heading',{name:'Lucario · #448',exact:true}).waitFor();
 const loc2=page.locator('details').filter({has:page.getByText('Shiny hunt locations (1 named areas)',{exact:true})});
 await loc2.getByRole('button',{name:'Open Hunt Journal',exact:true}).click();
 await page.getByText('An active hunt already exists. It has not been changed. Finish or archive it before starting another location.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>V5HuntJournal.load(localStorage,state.current).active.entries[0].battles),100);
 await page.getByRole('button',{name:'Archive unfinished',exact:true}).click();
 await launch.click();await query.fill('448');await query.press('Enter');
 await page.getByRole('heading',{name:'Lucario · #448',exact:true}).waitFor();
 await loc2.getByRole('button',{name:'Open Hunt Journal',exact:true}).click();
 const start=page.locator('[data-hj-form="start"]');
 assert.equal(await start.getByLabel('Target Pokémon').inputValue(),'Lucario');
 assert.equal(await start.getByLabel('Region and area').inputValue(),'Sinnoh, Synthetic Meadow');
 assert.equal(await start.getByLabel('Encounter method').inputValue(),'');
 assert.equal(await page.evaluate(()=>V5HuntJournal.load(localStorage,state.current).active),null);
 await start.getByLabel('Encounter method').selectOption('horde3');
 await start.getByRole('button',{name:'Start hunt',exact:true}).click();
 assert.equal(await page.evaluate(()=>V5HuntJournal.load(localStorage,state.current).active.area),'Sinnoh, Synthetic Meadow');
 const beforeReturn=await page.evaluate(()=>JSON.stringify(V5HuntJournal.load(localStorage,state.current)));
 await page.locator('[data-hj-action="locations"][data-hj-index="active"]').click();
 await page.getByRole('heading',{name:'Lucario · #448',exact:true}).waitFor();
 await loc2.getByRole('button',{name:'Open Hunt Journal',exact:true}).waitFor();
 assert.equal(await loc2.getByLabel('Hunting horde').inputValue(),'all');
 assert.equal(await page.evaluate(()=>JSON.stringify(V5HuntJournal.load(localStorage,state.current))),beforeReturn);
 await loc2.getByRole('button',{name:'Open Hunt Journal',exact:true}).click();
 await page.getByRole('button',{name:'Archive unfinished',exact:true}).click();
 await page.locator('details.card').filter({has:page.getByText('Lucario · Sinnoh, Synthetic Meadow · Archived',{exact:true})}).first().locator('summary').click();
 await page.locator('[data-hj-action="locations"][data-hj-index="0"]').click();
 await page.getByRole('heading',{name:'Lucario · #448',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>V5HuntJournal.load(localStorage,state.current).active),null);
 // Independent synthetic Safari entries must not alter the earlier single-area species assertions.
 await page.evaluate(()=>{v5Loaded.species={data:[...v5Loaded.species.data,{id:999,name:'Safari test Pokémon',obtainable:true,locations:[{region_name:'Kanto',location_name:'Safari Zone',location_name_full:'Safari Zone (Area 1)',type:'Grass',rarity_day:'12%',requires:'Test rotation'}]}]};rerender()});
 const safari=page.locator('details').filter({has:page.getByText('Safari encounter browser',{exact:true})});
 await safari.locator('summary').click();await safari.getByLabel('Safari time of day').selectOption('day');await safari.getByLabel('Safari order').selectOption('percent');await safari.getByRole('button',{name:'Filter Safari encounters'}).click();
 await safari.getByText('Highest matching listed day value: 12%',{exact:true}).waitFor();assert.match(await safari.innerText(),/requires: Test rotation/);
 await safari.getByLabel('Safari method').selectOption('Grass');await safari.getByRole('button',{name:'Filter Safari encounters'}).click();
 await safari.getByRole('button',{name:'Find Safari area on map',exact:true}).click();
 const safariDest=page.locator('details').filter({has:page.getByText('Pokémon hunting destinations',{exact:true})});
 await safariDest.getByText('Kanto · Safari Zone (Area 1) · Grass',{exact:true}).waitFor();
 assert.deepEqual(await page.evaluate(()=>V().ui.atlasHuntV5),{query:'',speciesId:null,region:'Kanto',area:'Safari Zone (Area 1)',method:'Grass',horde:'all',season:''});
 await launch.click();await query.fill('999');await query.press('Enter');await page.getByRole('heading',{name:'Safari test Pokémon · #999',exact:true}).waitFor();
 await safari.getByRole('button',{name:'View hunting locations',exact:true}).click();await page.getByRole('heading',{name:'Safari test Pokémon · #999',exact:true}).waitFor();
 await page.evaluate(()=>{v5Loaded.species={data:[...v5Loaded.species.data,{id:998,name:'Rotation test Pokémon',obtainable:true,locations:[{region_name:'Johto',location_name:'Safari Zone (Forest)',type:'Grass'}]}]};const now=Date.now();V().drafts.rotationsObservedV5={rows:V5Rotations.add([],{site:'johto-safari',area:'Safari Zone (Forest)',label:'Historical test report',at:now-2000,resetAt:now-1000,confirmed:true},now),calc:{base:'',bonus:30,encounters:1000}};rerender()});
 await safari.getByLabel('Safari area').selectOption(JSON.stringify(['Johto','Safari Zone (Forest)']));await safari.getByRole('button',{name:'Filter Safari encounters'}).click();
 await safari.getByText('Historical test report',{exact:true}).first().waitFor();assert.match(await safari.innerText(),/Past entered reset/);
 const pool=safari.locator('details').filter({has:safari.getByText('Historical rotation candidates (1)',{exact:true})});await pool.locator('summary').click();await pool.getByText('1 reports · 1 distinct observation times · slots unknown',{exact:true}).waitFor();
 await safari.getByRole('button',{name:'Record rotation observation',exact:true}).click();
 const obs=page.locator('[data-rotation-evidence="observe"]');assert.equal(await obs.locator('select[name="site"]').inputValue(),'johto-safari');assert.equal(await obs.getByLabel('Exact area / floor').inputValue(),'Safari Zone (Forest)');assert.equal(await page.evaluate(()=>V().drafts.rotationsObservedV5.rows.length),1);
 await launch.click();await query.fill('Missing test species');
 assert.match(await dialog.getByRole('status').innerText(),/No matching references/);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 assert.deepEqual(problems,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true});
 try{for(const width of [375,390,430,1280]){
  const p=await b.newPage({viewport:{width,height:900}});p.setDefaultTimeout(10000);
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  try{await check(p,origin);console.log(width+' px quick reference search passed')}finally{await p.close()}
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
