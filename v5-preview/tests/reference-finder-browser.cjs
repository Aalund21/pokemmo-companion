const assert=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-quick-reference-12345',server=createServer({password});
async function check(page,origin){
 const problems=[];page.on('pageerror',e=>problems.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const progress=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await progress();
 const root=page.locator('[data-area-browser]');
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 const dialog=page.getByRole('dialog',{name:'Quick reference search'}),query=dialog.getByLabel('Search references'),launch=page.getByRole('button',{name:'Quick search',exact:true});
 await page.keyboard.press('Control+k');await dialog.waitFor();
 assert.match(await dialog.getByRole('status').innerText(),/only loaded references/);
 await query.fill('Kanto Route 6');
 await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
 await root.getByRole('heading',{name:'Route 6',exact:true}).waitFor();assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'kanto:route-6');await fit();
 await launch.click();
 await query.fill('Joey Route 30');
 await dialog.getByRole('button',{name:/Youngster Joey/}).click();
 await root.getByRole('heading',{name:'Youngster Joey',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.trainer),'npc:johto:route-30:joey');
 await root.getByRole('link',{name:'Find on map',exact:true}).waitFor();await fit();
 await launch.click();await query.fill('Hiker Oreburgh Gate');await dialog.getByLabel('Filter by type').selectOption('npc');
 assert.equal(await dialog.locator('[data-v5-find-result]').count(),1);await dialog.getByRole('button',{name:/Hiker/}).click();
 const hiker=root.locator('[data-ab-npc="interaction:sinnoh:oreburgh-gate:hiker"]');
 await hiker.locator('a[data-ab-map-objective]').waitFor();assert.equal(await hiker.getAttribute('open'),'');
 assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-ab-npc]')?.dataset.abNpc),'interaction:sinnoh:oreburgh-gate:hiker');
 const hikerGoal=JSON.parse(new URL(await hiker.getByRole('link',{name:'Find on map',exact:true}).getAttribute('href'),origin).searchParams.get('goal'));assert.deepEqual(hikerGoal,['sinnoh:oreburgh-gate','npcs','interaction:sinnoh:oreburgh-gate:hiker']);await fit();
 await launch.click();await query.fill('Rock Smash Oreburgh Gate');await dialog.getByLabel('Filter by type').selectOption('collectible');
 assert.equal(await dialog.locator('[data-v5-find-result]').count(),1);await query.press('Enter');
 const hm=root.locator('[data-ab-item-row="rock-smash"]');await hm.waitFor();await page.waitForFunction(()=>document.activeElement.dataset.abItemRow==='rock-smash');
 assert.deepEqual(JSON.parse(new URL(await hm.getByRole('link',{name:'Find on map',exact:true}).getAttribute('href'),origin).searchParams.get('goal')),['sinnoh:oreburgh-gate','items','rock-smash']);
 assert.match(await hm.innerText(),/Not marked collected/);await fit();
 assert.equal(await progress(),before,'no story, collection, dex, inventory or profile progress mutations');
 // Invalid/fuzzy key cannot activate a canonical card.
 assert.equal(await page.evaluate(()=>window.v5OpenCompactAreaObjective('["sinnoh:oreburgh-gate","items","Rock Smash"]')),false);
 assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'sinnoh:oreburgh-gate');
 // A result prepared for another profile must not be opened or mutate state.
 await launch.click();await query.fill('Kanto Route 6');
 const staleResult=dialog.locator('[data-v5-find-result]').first();await staleResult.waitFor();
 await staleResult.evaluate(el=>{const owner=state.current;try{state.current='synthetic-different-owner';el.click();}finally{state.current=owner;}});
 await dialog.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'sinnoh:oreburgh-gate');assert.equal(await progress(),before);

 console.log('exact area, trainer, NPC, collectible cards and unchanged progress');
 await page.evaluate(()=>{
  v5Owner=state.current;
  v5Loaded.species={data:[{id:448,name:'Lucario',types:['Fighting','Steel'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[]}]};
  v5Loaded.moves={data:[{id:57,name:'Surf',type:'Water',skill_damage_type:'Special'}]};
  v5Loaded.items={data:[{id:9,name:'Surf Tag',desc:'Synthetic item',icon_id:0}]};
 });
 await launch.click();
 await query.fill('Surf');await dialog.getByLabel('Filter by type').selectOption('item');
 assert.ok(await dialog.getByRole('button',{name:/Surf Tag.*Imported details/s}).count());
 await dialog.getByRole('button',{name:/Surf Tag.*Imported details/s}).click();
 await page.getByRole('heading',{name:'Surf Tag · #9',exact:true}).waitFor();
 await launch.click();await query.fill('Surf');await dialog.getByLabel('Filter by type').selectOption('move');assert.ok(await dialog.getByRole('button',{name:/Surf.*Acquisition sources/s}).count());await dialog.getByRole('button',{name:/Surf.*Imported details/s}).click();await page.getByRole('heading',{name:'Surf · #57',exact:true}).waitFor();
 await launch.click();await query.fill('448');await query.press('Enter');
 await page.waitForFunction(()=>sub==='Find Pokémon'&&V().ui.starterDexV5.selected===448);
 await page.locator('#starter-dex-popup').waitFor();
 assert.match(await page.locator('#starter-dex-popup').innerText(),/Lucario/);
 await page.keyboard.press('Escape');await page.locator('#starter-dex-popup').waitFor({state:'hidden'});
 await launch.click();await query.fill('Missing test species');
 assert.match(await dialog.getByRole('status').innerText(),/No matching references/);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});await launch.focus();await fit();
 assert.deepEqual(problems,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const b=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.FINDER_WIDTH?[Number(process.env.FINDER_WIDTH)]:[320,375,390,430,1280]){
   const p=await b.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});p.setDefaultTimeout(12000);
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await check(p,origin);console.log(engine,width+' px quick reference search passed')}finally{await p.close()}
  }}finally{await b.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
