/* Local Chromium regression for region-specific encounter observations. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');

async function verify(page,origin){
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(origin);
 await page.evaluate(()=>{
  const at=Date.now()-60000;
  V().drafts.rotationsObservedV5={
   rows:[{site:'altering-cave',area:'Historical fixture',label:'Synthetic prior type',
    slot:'unknown',at,resetAt:Date.now()+1800000},{site:'great-marsh',area:'Great Marsh (Area 1)',label:'Synthetic previous Safari',slot:'1',at:at-1000,resetAt:null},{site:'great-marsh',area:'Great Marsh (Area 1)',label:'Synthetic replacement Safari',slot:'1',at,resetAt:null}],
   calc:{base:'',bonus:30,encounters:1000}
  };
  go('Adventure','Rotating encounters');
 });
 await page.getByText('Add rotation sighting',{exact:true}).click();
 await page.getByText('Rotation history & reference',{exact:true}).click();
 const form=page.locator('form[data-rotation-evidence="observe"]');
 const choose=form.locator('[name=site]');
 assert.equal(await choose.locator('option[value="altering-cave"]').count(),0);
 await page.getByText('Altering Cave (region not recorded) · Historical fixture',{exact:true}).waitFor();
 const history=page.getByText('Region not recorded — historical only',{exact:true});
 await history.waitFor();
 for(const region of ['kanto','hoenn']){
  await choose.selectOption(region+'-altering-cave');
  await form.locator('[name=area]').fill('Synthetic area');
  await form.locator('[name=label]').fill('Synthetic type');
  await form.locator('[name=confirmed]').check();
  await form.getByRole('button',{name:'Save observation'}).click();
 }
 for(const region of ['Kanto','Hoenn'])
  await page.getByText('Altering Cave · '+region+' · Synthetic area',{exact:true}).waitFor();
 await page.getByRole('link',{name:/Official Shiny Wars 2026 encounter update/}).waitFor();
 await page.getByText('Safari historical candidates',{exact:true}).click();
 await page.getByText('Great Marsh · Sinnoh · Great Marsh (Area 1) — 2 historical candidates',{exact:true}).click();
 await page.getByText('Synthetic previous Safari',{exact:true}).waitFor();
 await page.getByText('Synthetic replacement Safari',{exact:true}).last().waitFor();
 assert.match(await page.getByText(/semi-random daily spawns/).textContent(),/Sky Pillar 2F and 4F/);
 assert.equal(await page.evaluate(()=>schedules41().filter(r=>r.id.startsWith('rotation:')).length),0);
 await page.reload();
 await page.getByText('Altering Cave · Kanto · Synthetic area',{exact:true}).waitFor();
 await page.getByText('Altering Cave · Hoenn · Synthetic area',{exact:true}).waitFor();
 await history.waitFor();
 // Exercise exact-area Safari shortcuts and private observations in the location atlas.
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>{
  v5Owner=state.current;
  const loc=(name,rate)=>({region_name:'Sinnoh',location_name:name,type:'Grass',rarity_day:rate,min_level:20,max_level:20});
  v5Loaded.species={data:[{id:1,name:'Bulbasaur',locations:[loc('Great Marsh (Area 1)','5%'),loc('Great Marsh Gate','5%'),loc('Great Marsh','5%')]},{id:2,name:'Ivysaur',locations:[loc('Great Marsh (Area 1)','30%')]},{id:3,name:'Synthetic unknown rate',locations:[loc('Great Marsh (Area 1)','Rare')]}]};
  V().ui['detail:v5-location-safari']=true;go('Adventure','Location atlas');
 });
 const safari=page.locator('form[data-location-v5="safari"]');
 const chooseArea=name=>safari.locator('[name=key]').selectOption(JSON.stringify(['Sinnoh',name]));
 const openArea=()=>safari.getByRole('button',{name:'Open Safari area'}).click();
 await chooseArea('Great Marsh (Area 1)');await openArea();
 await page.getByText('Safari rotation observations',{exact:true}).click();
 const reports=page.locator('details[data-vdetails^="v5-safari-reports-"]');
 await reports.getByText('Synthetic replacement Safari',{exact:true}).waitFor();
 assert.equal(await reports.getByText('Synthetic previous Safari',{exact:true}).count(),0);
 assert.match(await reports.innerText(),/Reset unknown/);
 await page.getByText('Record rotation observation',{exact:true}).click();
 const localForm=page.locator('form[data-rotation-evidence="observe"]');
 assert.equal(await localForm.locator('[name=site]').inputValue(),'great-marsh');
 assert.equal(await localForm.locator('[name=area]').inputValue(),'Great Marsh (Area 1)');
 assert.equal(await page.getByRole('button',{name:'Open exact area reference'}).count(),0);
 const encounterForm=page.locator('form[data-location-v5="encounters"]');
 await encounterForm.locator('[name=rankTime]').selectOption('day');await encounterForm.getByRole('button',{name:'Filter',exact:true}).click();
 const odds=page.locator('#content [data-v5-odds-reference]');
 assert.equal(await odds.count(),1);
 assert.match(await odds.innerText(),/1 in 30,000 per eligible Pokémon.*Not a species availability check/);
 assert.match(await page.locator('#content').innerText(),/Special encounter methods, including Safari, have no verified odds/);
 const rows=page.locator('[data-location-species]');
 assert.deepEqual(await rows.evaluateAll(bs=>bs.map(b=>b.dataset.locationSpecies)),['2','1','3']);
 for(const id of ['1','2'])assert.equal(await page.locator('[data-location-species="'+id+'"]').locator('..').locator('[data-v5-shiny-tier="0"]').innerText(),'Shiny tier 0 · 2026');
 assert.equal(await page.locator('[data-location-species="3"]').locator('..').locator('[data-v5-shiny-tier]').count(),0);
 await chooseArea('Great Marsh Gate');await openArea();
 assert.equal(await page.getByText('Record rotation observation',{exact:true}).count(),0);
 assert.match(await page.locator('#content').innerText(),/Gate area: not an inside-Safari encounter/);
 await chooseArea('Great Marsh');await openArea();
 await page.getByRole('button',{name:'Open exact area reference'}).click();
 assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.id),'sinnoh:great-marsh');
 assert.deepEqual(errors,[]);
}
(async()=>{
 const server=createServer();
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 let browser;
 try {
  browser=await chromium.launch();
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const page=await browser.newPage({viewport});
   page.setDefaultTimeout(10000);
   try{await verify(page,'http://127.0.0.1:'+server.address().port);console.log(viewport.width+'px: both regions persist, historical note creates no reminder')}
   finally{await page.close()}
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
