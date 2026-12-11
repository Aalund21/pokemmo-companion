/* One real entry point, synthetic owned snapshot, no external art or player files. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),engine=process.env.V5_TRACKER_TEST_ENGINE==='webkit'?webkit:chromium;
const mon=(id,species_name,flags={})=>({object_id:'synthetic-'+id,species_id:id,species_name,ivs:'0/0/0/0/0/0',evs:'0/0/0/0/0/0',...flags});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,b=await engine.launch();
 try{for(const width of [320,390,1280]){
  const page=await b.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin);await page.waitForFunction(()=>v5ReadState.status==='ready');
  const dex=async()=>{await page.locator('#nav [data-value="Adventure"]').click();await page.locator('#vsub [data-value="Adventure|Pokédex"]').click()};
  const input=page.locator('[data-starter-dex] [name=query]');
  const marks=page.locator('dialog [data-dex-mark-progress]');
  const card=id=>page.locator('[data-starter-select="'+id+'"]');
  const flag=(id,k)=>card(id).locator('[data-dex-mark-progress='+k+']');
  const open=async id=>card(id).locator('[data-starter-card-open]').click();
  const close=async()=>page.locator('[data-dex-popup-close]').click();
  const pressed=key=>marks.filter({hasText:new RegExp('\\b'+key+'$')}).getAttribute('aria-pressed');
  await dex();a.equal(await input.count(),1);a.equal(await page.locator('#v5-owned-snapshot').count(),0);
  await input.fill('pidge');
  const sizes=await page.locator('[data-starter-select]').evaluateAll(xs=>xs.map(card=>card.getBoundingClientRect().height));a.equal(new Set(sizes).size,1);
  for(const key of ['seen','caught','ot','owned','shiny','alpha']){
   const inline=flag(17,key);
   a.equal(await inline.getAttribute('aria-pressed'),'false');
   if(width<500)await inline.tap();else await inline.press('Space');
   a.equal(await inline.getAttribute('aria-pressed'),'true');
   a.equal(await page.locator('dialog[open]').count(),0,'tapping a badge does not open any dialog');
   a.equal(await page.locator('#starter-dex-popup').count(),0,'tapping a badge does not create Pokémon details');
   a.equal(await inline.evaluate(el=>document.activeElement===el),true);
  }
  const after=await card(17).evaluate(el=>el.getBoundingClientRect().height);
  a.equal(after,sizes[0],'progress edits never resize the card');
  await open(17);
  for(const key of ['Seen','Caught','OT','Owned','Shiny','Alpha'])a.equal(await pressed(key),'true','popup uses the same flags');
  const hero=page.locator('dialog .dex-art-identity[data-dex-combat]');
  a.ok(await hero.evaluate(el=>{const [stats,art,types]=Array.from(el.children,n=>n.getBoundingClientRect());return stats.right<=art.left&&art.right<=types.left}));
  await marks.filter({hasText:/\bCaught$/}).click();
  a.equal(await pressed('Caught'),'false');
  await close();
  a.equal(await flag(17,'caught').getAttribute('aria-pressed'),'false');
  await flag(17,'caught').click();
  a.match(await card(17).locator('[data-dex-progress]').innerText(),/✓ Caught/);
  const filters=page.locator('.dex-search-filters');
  await filters.locator('summary').first().click();
  await filters.locator('.dex-extra-filters summary').click();
  await filters.locator('select[name=completion]').selectOption('missing-caught');
  a.equal(await card(17).count(),0);
  await flag(18,'caught').click();
  a.equal(await card(18).count(),0,'a newly marked species leaves the Missing Caught results');
  a.equal(await input.evaluate(el=>document.activeElement===el),true,'filter removal returns focus to search');
  await filters.locator('select[name=completion]').selectOption('all');
  await page.reload();await page.waitForFunction(()=>v5ReadState.status==='ready');
  a.equal(await input.count(),1);await input.fill('pidge');await open(17);a.equal(await pressed('Caught'),'true');await close();
  await page.evaluate(()=>go('Settings','Import center'));
  const file=page.locator('#v5-owned-snapshot');
  await file.setInputFiles({name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({total:{total_encounter:1,history:[],data:[]}}))});
  await page.getByText(/Choose an owned Pokémon snapshot only/).waitFor();
  await page.evaluate(()=>{window.confirm=()=>true});
  await file.setInputFiles({name:'synthetic-owned.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
   party:[mon(16,'Pidgey',{shiny:true})],pc:[mon(19,'Rattata',{alpha:true})],accountPC:[mon(18,'Pidgeot',{shiny:true,alpha:true})]
  }))});
  await page.waitForFunction(()=>v5Data('owned')?.records.length===3);
  await page.getByText(/Imported: owned/).waitFor();
  await dex();await input.fill('pidge');
  for(const key of ['seen','owned','shiny']){
   a.equal(await flag(16,key).getAttribute('aria-pressed'),'true');
   a.equal(await flag(16,key).getAttribute('aria-disabled'),'true');
   await flag(16,key).evaluate(el=>el.click());
   a.equal(await flag(16,key).getAttribute('aria-pressed'),'true','imported facts cannot be unchecked manually');
  }
  a.equal(await flag(16,'caught').getAttribute('aria-pressed'),'false');
  a.equal(await flag(16,'ot').getAttribute('aria-pressed'),'false');
  await input.fill('rattata');
  a.equal(await flag(19,'alpha').getAttribute('aria-pressed'),'true');
  a.equal(await flag(19,'alpha').getAttribute('aria-disabled'),'true');
  await input.fill('pidge');
  await open(16);a.equal(await pressed('Owned'),'true');a.equal(await pressed('Seen'),'true');a.equal(await pressed('Shiny'),'true');a.equal(await pressed('Caught'),'false');a.equal(await pressed('OT'),'false');await close();
  await open(18);a.equal(await pressed('Owned'),'false');a.equal(await pressed('Shiny'),'false');a.equal(await pressed('Alpha'),'false');await close();
  await page.evaluate(()=>{state.profiles['Fixture B']=blank();switchLocalProfile('Fixture B')});
  await page.waitForFunction(()=>v5ReadState.status==='ready'&&v5ReadState.owner==='Fixture B');
  await dex();await input.fill('pidge');await open(16);a.equal(await pressed('Owned'),'false');a.equal(await pressed('Shiny'),'false');await close();
  await open(17);a.equal(await pressed('Caught'),'false');await close();
  a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));a.deepEqual(errors,[]);
  await page.close();console.log('Unified Pokédex and isolated snapshot passed at '+width+'px');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
