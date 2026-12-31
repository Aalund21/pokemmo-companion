/* Authenticated local-only Quick search, National and synthetic internal identities. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-national-quick-search-12345',host=createServer({password});
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),dialog=page.locator('#v5-reference-finder'),popup=page.locator('#starter-dex-popup');
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 async function open(query){
  if(await popup.isVisible())await page.keyboard.press('Escape');
  await page.locator('#v5-open-reference-finder').click();await dialog.waitFor();
  await dialog.locator('#v5-find-kind').selectOption('species');await dialog.locator('#v5-find-query').fill(query);
 }
 async function national(query,name,id,source){
  await open(query);
  const row=dialog.locator('[data-v5-find-results] button').first();await row.waitFor();a.match(await row.innerText(),new RegExp('National #'+id+'(?:\\D|$)'));a.ok((await row.innerText()).includes(name));a.match(await row.innerText(),source);
  await dialog.locator('#v5-find-query').press('Enter');
  await page.waitForFunction(id=>sub==='Find Pokémon'&&V().ui.starterDexV5.selected===id,id);
  await popup.waitFor();a.ok((await popup.innerText()).includes(name));await fit();
 }
 a.equal(await page.evaluate(()=>v5Data('species')?.length||0),0);
 await national('#001','Bulbasaur',1,/National reference/);
 await national('649','Genesect',649,/National reference/);
 await national('Nidoran female','Nidoran♀',29,/National reference/);
 await national('Nidoran male','Nidoran♂',32,/National reference/);
 // Stale filters reset, and wrong name or ID cannot open a card.
 await page.evaluate(()=>Object.assign(V().ui.starterDexV5,{generation:'1',typeFirst:'Fire',completion:'caught',region:'Kanto'}));
 await national('farfetchd',"Farfetch’d",83,/National reference/);
 a.equal(await page.evaluate(()=>V().ui.starterDexV5.generation),'all');a.equal(await page.evaluate(()=>V().ui.starterDexV5.typeFirst),'');
 a.equal(await page.evaluate(()=>window.v5OpenNationalSpecies(83,'Pikachu')),false);
 a.equal(await page.evaluate(()=>V().ui.starterDexV5.selected),83);
 // Synthetic import with national/internal ID collision and one alternate.
 await page.keyboard.press('Escape');
 await page.evaluate(()=>{v5Owner=state.current;const make=(id,name)=>({id,name,types:['Rock'],stats:{},abilities:[],egg_groups:[],moves:[],locations:[],obtainable:true});
  v5Loaded.species={data:[make(9095,'Onix'),make(95,'Synthetic Onix form'),make(649,'Synthetic alternate'),make(7781,'Genesect')]};
 });
 await national('95','Onix',95,/Imported details available/);
 await national('649','Genesect',649,/Imported details available/);
 await open('Synthetic Onix form');
 const r=dialog.locator('[data-v5-find-results] button');a.equal(await r.count(),1);a.match(await r.innerText(),/Internal #95/);await r.click();
 await page.getByRole('heading',{name:'Synthetic Onix form · #95',exact:true}).waitFor();
 a.equal(await page.evaluate(()=>sub),'Linked reference');
 // Stale imported result no longer unique: don't follow old key to a different record.
 await open('Synthetic alternate');
 const stale=dialog.locator('[data-v5-find-results] button');await stale.waitFor();
 await page.evaluate(()=>{v5Loaded.species={data:[...v5Loaded.species.data,{...v5Loaded.species.data[2],name:'Synthetic competing form'}]};});
 await stale.click();await dialog.waitFor({state:'hidden'});a.equal(await page.evaluate(()=>V().ui.referenceV5.selected),95);
 // Duplicate Onix name leaves public fallback rather than linking ambiguous import.
 await page.evaluate(()=>{v5Loaded.species={data:[...v5Loaded.species.data,{...v5Loaded.species.data[0],id:9195}]};});
 await national('Onix','Onix',95,/National reference/);
 a.equal(await flags(),before);a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.QUICK_NATIONAL_WIDTH?[Number(process.env.QUICK_NATIONAL_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: no-import National search, gender names, exact compact card, synthetic internal collision, stale/ambiguous imports, no progress changes')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
