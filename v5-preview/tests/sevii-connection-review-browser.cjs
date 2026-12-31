const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-sevii-connection-review-12345',server=createServer({password});
const additions=[["kanto:memorial-pillar", "kanto:five-isle-meadow", "Five Isle Meadow"], ["kanto:outcast-island", "kanto:green-path", "Green Path"], ["kanto:water-path", "kanto:pattern-bush", "Pattern Bush"], ["kanto:three-isle-port", "kanto:three-island", "Three Island"], ["kanto:three-isle-port", "kanto:three-isle-path", "Three Isle Path"], ["kanto:cape-brink", "kanto:two-island", "Two Island"], ["kanto:route-9", "kanto:cerulean-city", "Cerulean City"], ["hoenn:route-114", "hoenn:desert-underpass", "Desert Underpass"], ["kanto:one-island", "kanto:kindle-road", "Kindle Road"], ["kanto:one-island", "kanto:treasure-beach", "Treasure Beach"], ["kanto:kindle-road", "kanto:one-island", "One Island"], ["kanto:treasure-beach", "kanto:one-island", "One Island"]];
async function check(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const progress=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await progress(),root=page.locator('[data-area-browser]'),exits=root.locator('[data-ab-exits]');
 const open=async(id)=>{a.equal(await page.evaluate(id=>window.v5OpenCompactArea(id),id),true);await root.getByRole('button',{name:'Exits & access',exact:true}).click();await exits.waitFor();};
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 for(const [from,to,name] of additions){
  await open(from); const link=exits.locator('[data-ab-action="open"][data-ab-value="'+to+'"]');
  await link.waitFor();a.match(await link.innerText(),/Field requirements unknown/);
  a.match(await link.locator('..').getByRole('link',{name:/^Connection source/}).getAttribute('href'),/^https:\/\//);await fit();
  await link.click();a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),to);await root.getByRole('heading',{name,exact:true}).waitFor();
 }
 // Existing saved encounter-only selection maps to the exact new canonical town.
 await page.evaluate(()=>{Object.assign(V().ui.compactAreasV5,{id:'reference:kanto:one-island',recent:['reference:kanto:one-island','kanto:one-island'],tab:'pokemon',view:'area'});go('Adventure','Area browser')});
 await root.getByRole('heading',{name:'One Island',exact:true}).waitFor();
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'kanto:one-island');
 a.deepEqual(await page.evaluate(()=>V().ui.compactAreasV5.recent),['kanto:one-island']);
 const key='["public",116,"Horsea"]';
 a.equal(await page.evaluate(key=>window.v5OpenCompactAreaEncounter('reference:kanto:one-island',key),key),true);
 await page.waitForFunction(key=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey===key,key);
 a.equal(await root.locator('[data-ab-encounter-key]').count(),1);
 a.match(await root.locator('[data-ab-encounter-key]').innerText(),/Horsea.*Public reference · OT not assessed/s);
 a.equal(await page.evaluate(()=>window.v5OpenCompactAreaEncounter('kanto:one-island','["public",1,"Bulbasaur"]')),false);
 a.equal(await page.evaluate(key=>window.v5OpenCompactAreaEncounter('kanto:cerulean-city',key),key),false);
 await page.evaluate(()=>go('Adventure','Find Pokémon'));
 await page.locator('[data-starter-dex] [name=query]').fill('Horsea');
 await page.locator('[data-starter-select="116"] [data-starter-card-open]').click();
 const dialog=page.getByRole('dialog',{name:'Horsea details',exact:true});
 await dialog.locator('[data-dex-detail-jump="encounters"]').click();
 const island=dialog.getByRole('link',{name:'One Island encounter reference, Kanto',exact:true}).first();
 await island.waitFor();a.equal(await island.getAttribute('data-dex-area-reference'),'kanto:one-island');a.equal(await island.getAttribute('data-dex-encounter-key'),key);
 await island.click();await dialog.waitFor({state:'hidden'});await page.waitForFunction(key=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey===key,key);
 await fit();
 // A malformed imported identity must not shadow the real public row.
 await page.evaluate(()=>{v5Owner=state.current;v5Loaded.species={data:[{id:'9116',name:'Horsea',locations:[{region_name:'Kanto',location_name:'One Island',location_name_full:'One Island',type:'Surf'}]}]};});
 a.equal(await page.evaluate(key=>window.v5OpenCompactAreaEncounter('kanto:one-island',key),key),true);
 await page.waitForFunction(key=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey===key,key);
 a.equal(await root.locator('[data-ab-encounter-key]').count(),1);
 a.match(await root.locator('[data-ab-encounter-key]').innerText(),/Public reference · OT not assessed/);
 a.equal(await page.evaluate(()=>window.v5OpenCompactAreaEncounter('kanto:one-island','["imported",9116,"Horsea"]')),false);
 a.equal(await progress(),before);a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const b=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.CONNECTION_WIDTH?[Number(process.env.CONNECTION_WIDTH)]:[320,390,1280]){
   const p=await b.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});p.setDefaultTimeout(12000);
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await check(p,origin);console.log(engine,width+'px twelve explicit approaches and exact One Island promotion passed')}finally{await p.close()}
  }}finally{await b.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
