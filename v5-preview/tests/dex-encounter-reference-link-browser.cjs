/* Authenticated local-only Chromium/WebKit encounter handoff regression. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-dex-encounter-12345',host=createServer({password});
async function flow(p,origin){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:60000});
 await p.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await p.evaluate(()=>{V().ui.externalArtworkV5=false;go('Adventure','Find Pokémon')});
 // The application's p() function is a global lexical binding.
 const flags=()=>p.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),search=p.locator('[data-starter-dex] [name=query]');
 const open=async(id,name)=>{
  await search.fill(name);await p.locator('[data-starter-select="'+id+'"] [data-starter-card-open]').click();
  const dialog=p.getByRole('dialog',{name:name+' details',exact:true});
  await dialog.locator('[data-dex-detail-jump="encounters"]').click();return dialog;
 };
 const fit=async()=>a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 let dialog=await open(42,'Golbat');
 const lost=dialog.locator('[data-dex-area-map]').filter({hasText:'Lost Cave'}).first();await lost.waitFor();
 a.equal(await lost.getAttribute('data-dex-area-map'),'kanto:lost-cave');a.equal(await lost.getAttribute('data-dex-area-reference'),null);
 a.equal(await lost.getAttribute('data-dex-encounter-key'),null);
 await lost.click();await dialog.waitFor({state:'hidden'});
 await p.evaluate(()=>go('Adventure','Find Pokémon'));a.equal(await search.inputValue(),'Golbat');
 const area='reference:unova:trial-chamber',pub='["public",95,"Onix"]',imp='["imported",9095,"Onix"]';
 const trial=dialog=>dialog.getByRole('link',{name:'Trial Chamber encounter reference, Unova',exact:true}).first();
 const root=p.locator('[data-area-browser]');
 async function exact(key,sourceText){
  await p.getByText(/Encounter-only location\. Map, access/).waitFor();await root.locator('[data-ab-encounter-key]').first().waitFor();
  const card=root.locator('[data-ab-encounter-key]').filter({hasText:'Onix'});
  a.equal(await card.count(),1);a.equal(await card.getAttribute('data-ab-encounter-key'),key);
  await p.waitForFunction(k=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey===k,key);
  a.equal(await card.locator('details').getAttribute('open'),'');
  a.match(await card.innerText(),sourceText);
  a.equal(await root.locator('#ab-encounter-search').inputValue(),'Onix');
  a.equal(await root.locator('#ab-encounter-method').inputValue(),'');
  for(const id of ['dex','condition','horde'])a.equal(await root.locator('#ab-encounter-'+id).inputValue(),'all');
  await fit();
 }
 dialog=await open(95,'Onix');let link=trial(dialog);await link.waitFor();
 a.equal(await link.getAttribute('data-dex-area-reference'),area);a.equal(await link.getAttribute('data-dex-area-map'),null);a.equal(await link.getAttribute('data-dex-encounter-key'),pub);
 a.match(await link.getAttribute('href'),/^https:\/\//);
 const blocked=await link.evaluate(el=>{const owner=state.current;try{state.current='synthetic-other-owner';const e=new MouseEvent('click',{bubbles:true,cancelable:true,button:0});el.dispatchEvent(e);return e.defaultPrevented;}finally{state.current=owner;}});
 a.equal(blocked,true);await dialog.waitFor();a.equal(await flags(),before);
 await link.click();await dialog.waitFor({state:'hidden'});await exact(pub,/Public reference · OT not assessed/);
 // Same-area handoff clears stale search, method, dex and condition choices.
 await p.evaluate(()=>{const q=V().ui.compactAreasV5;Object.assign(q,{encounterQuery:'Wrong species',encounterMethod:'Surf',encounterDex:'ot',encounterCondition:'lure',encounterHorde:'5'});go('Adventure','Find Pokémon')});
 dialog=await open(95,'Onix');await trial(dialog).click();await exact(pub,/Public reference · OT not assessed/);
 const old=await p.evaluate(()=>JSON.stringify(V().ui.compactAreasV5));
 for(const [id,key] of [[area,imp],[area,'["public",95,"Wrong name"]'],['reference:sinnoh:honey-tree',pub],['kanto:lost-cave',pub]])a.equal(await p.evaluate(([id,key])=>window.v5OpenCompactAreaEncounter(id,key),[id,key]),false);
 a.equal(await p.evaluate(()=>JSON.stringify(V().ui.compactAreasV5)),old);
 a.equal(await flags(),before);
 await p.evaluate(()=>go('Adventure','Find Pokémon'));dialog=await open(1,'Bulbasaur');
 const forest=dialog.locator('[data-dex-area-map]').filter({hasText:'Viridian Forest'}).first();await forest.waitFor();
 a.equal(await forest.getAttribute('data-dex-area-reference'),null);a.equal(await forest.getAttribute('data-dex-encounter-key'),null);
 await dialog.locator('[data-dex-popup-close]').click();
 // Synthetic import deliberately uses an ID different from National #95.
 await p.evaluate(()=>{v5Owner=state.current;v5Loaded.species={data:[{id:9095,name:'Onix',types:['Rock','Ground'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[{region_name:'Unova',location_name:'Trial Chamber',location_name_full:'Trial Chamber',type:'Cave',min_level:22,max_level:24,rarity_day:'20%'}]}]};go('Adventure','Find Pokémon')});
 const importBefore=await flags();
 dialog=await open(95,'Onix');link=trial(dialog);await link.waitFor();a.equal(await link.getAttribute('data-dex-encounter-key'),imp);
 await link.click();await exact(imp,/Imported Pokédex/);a.equal(await flags(),importBefore);
 // A duplicated imported internal ID is no longer a unique Dex mapping.
 await p.evaluate(()=>{const data=v5Loaded.species.data;v5Loaded.species={data:[...data,{...data[0],name:'Synthetic duplicate'}]};});
 a.equal(await p.evaluate(([id,key])=>window.v5OpenCompactAreaEncounter(id,key),[area,imp]),false);
 // Invalid internal ID is excluded by the shared National directory; the existing public source and exact National row remain available.
 await p.evaluate(()=>{const row=v5Loaded.species.data[0];v5Loaded.species={data:[{...row,id:'9095'}]};go('Adventure','Find Pokémon')});
 dialog=await open(95,'Onix');link=trial(dialog);await link.waitFor();
 a.equal(await link.getAttribute('data-dex-area-reference'),area);
 a.equal(await link.getAttribute('data-dex-encounter-key'),pub);
 a.match(await link.getAttribute('href'),/^https:\/\//);
 a.equal(await p.evaluate(([id,key])=>window.v5OpenCompactAreaEncounter(id,key),[area,imp]),false);
 await link.click();await exact(pub,/Public reference · OT not assessed/);
 a.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,process.env.DEX_CHROMIUM],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.DEX_REFERENCE_WIDTH?[Number(process.env.DEX_REFERENCE_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px exact public/import encounter, stale filter reset, source scope and canonical map unchanged')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
