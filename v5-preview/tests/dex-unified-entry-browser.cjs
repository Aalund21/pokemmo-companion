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
  const open=async id=>card(id).locator('[data-starter-card-open]').click();
  const close=async()=>page.locator('[data-dex-popup-close]').click();
  const pressed=key=>marks.filter({hasText:new RegExp('\\b'+key+'$')}).getAttribute('aria-pressed');
  await dex();a.equal(await input.count(),1);a.equal(await page.locator('#v5-owned-snapshot').count(),0);
  await input.fill('pidge');
  const sizes=await page.locator('[data-starter-select]').evaluateAll(xs=>xs.map(card=>card.getBoundingClientRect().height));a.equal(new Set(sizes).size,1);
  await open(17);a.equal(await pressed('Caught'),'false');a.equal(await pressed('Owned'),'false');
  const hero=page.locator('dialog .dex-art-identity[data-dex-combat]');
  a.ok(await hero.evaluate(el=>{const [stats,art,types]=Array.from(el.children,n=>n.getBoundingClientRect());return stats.right<=art.left&&art.right<=types.left}));
  await marks.filter({hasText:/\bCaught$/}).click();
  a.equal(await pressed('Caught'),'true');a.equal(await pressed('OT'),'false');a.equal(await pressed('Owned'),'false');
  await close();a.match(await card(17).locator('[data-dex-progress]').innerText(),/✓ Caught/);
  await page.reload();await page.waitForFunction(()=>v5ReadState.status==='ready');
  a.equal(await input.count(),1);await input.fill('pidge');await open(17);a.equal(await pressed('Caught'),'true');await close();
  await page.evaluate(()=>go('Settings','Import center'));
  const file=page.locator('#v5-owned-snapshot');
  await file.setInputFiles({name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({total:{total_encounter:1,history:[],data:[]}}))});
  await page.getByText(/Choose an owned Pokémon snapshot only/).waitFor();
  await page.evaluate(()=>{window.confirm=()=>true});
  await file.setInputFiles({name:'synthetic-owned.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
   party:[mon(16,'Pidgey',{shiny:true})],pc:[],accountPC:[mon(18,'Pidgeot',{shiny:true,alpha:true})]
  }))});
  await page.waitForFunction(()=>v5Data('owned')?.records.length===2);
  await page.getByText(/Imported: owned/).waitFor();
  await dex();await input.fill('pidge');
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
