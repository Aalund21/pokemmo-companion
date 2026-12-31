/* Authenticated local-only reference search and exact compact-card focus. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-quick-npc-reference-12345',host=createServer({password});
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),root=page.locator('[data-area-browser]'),dialog=page.locator('#v5-reference-finder');
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 async function search(query,kind,label,keyboard=false){
  await page.locator('#v5-open-reference-finder').click();
  await dialog.waitFor();
  await dialog.locator('#v5-find-kind').selectOption(kind);
  await dialog.locator('#v5-find-query').fill(query);
  const row=dialog.locator('[data-v5-find-results] button').filter({hasText:label});await row.waitFor();
  a.equal(await row.count(),1);a.match(await row.innerText(),kind==='service'?/Area service reference/:/Trade reference/);
  if(keyboard){a.equal(await dialog.locator('[data-v5-find-results] button').count(),1);await dialog.locator('#v5-find-query').press('ArrowDown');await row.press('Enter')}
  else await row.click();
  await root.waitFor();await page.waitForFunction(()=>sub==='Area browser'&&V().ui.compactAreasV5.tab==='npcs');
  a.equal(await root.getByRole('searchbox',{name:'Find NPC or service'}).inputValue(),'');
  await fit();
 }
 async function focused(kind,id,area,actor=null){
  const attr=kind==='service'?'data-ab-service-reference':'data-ab-trade-reference',row=root.locator('['+attr+'="'+id+'"]');
  await row.waitFor();
  await page.waitForFunction(({attr,id})=>document.activeElement?.closest('['+attr+']')?.getAttribute(attr)===id,{attr,id});
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),area);
  a.equal(await row.evaluate(el=>el.closest('[data-ab-npc]')?.dataset.abNpc||null),actor);
  if(actor)a.equal(await row.evaluate(el=>el.closest('[data-ab-npc]').open),true);
  else a.equal(await row.evaluate(el=>el.open),true);
  return row;
 }
 // Existing saved area search must not hide the focused source note.
 a.equal(await page.evaluate(()=>window.v5OpenCompactArea('hoenn:weather-institute')),true);
 await root.getByRole('button',{name:'NPCs',exact:true}).click();
 await root.getByRole('searchbox',{name:'Find NPC or service'}).fill('unrelated old filter');
 await search('Weather Institute healing bed','service','Healing bed',true);
 let q=await focused('service','rest-bed','hoenn:weather-institute');
 a.match(await q.innerText(),/Far left of first floor/);a.equal(await q.locator('[data-ab-action]').count(),0);
 await search('Blackthorn female Dragonair smoke ball','trade','Dragonair → Dodrio');
 q=await focused('trade','item:smoke-ball','johto:blackthorn-city');
 a.match(await q.innerText(),/female required/);await q.getByRole('button',{name:'Open held-item reference'}).click();
 await root.locator('[data-ab-item-row="smoke-ball"]').waitFor();
 await search('Rustboro Ralts Seedot','trade','Ralts → Seedot');
 q=await focused('trade','npc:interaction:hoenn:rustboro-city:trade-kid','hoenn:rustboro-city','interaction:hoenn:rustboro-city:trade-kid');
 a.match(await q.innerText(),/Chesto Berry/);
 await search('Nacrene Petilil','trade','Incomplete trade reference');
 q=await focused('trade','item:cheri','unova:nacrene-city');a.match(await q.innerText(),/Offer: Unresolved/);a.equal(await q.locator('[data-ab-action]').count(),0);
 await search('Route 15 Klang Ditto Rotom','trade','Conflicting trade references');
 q=await focused('trade','note:unova:route-15','unova:route-15');a.equal(await q.locator('[data-ab-action]').count(),0);
 // Direct API rejects stale or noncanonical source keys without navigation.
 for(const key of ['["johto:route-34", "service","daycare"]','["johto:route-34","trade","daycare"]','["unova:route-15","trade","fake"]']){
  a.equal(await page.evaluate(k=>window.v5OpenCompactNpcReference(k),key),false);
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'unova:route-15');
 }
 await fit();a.equal(await flags(),before);a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.QUICK_NPC_WIDTH?[Number(process.env.QUICK_NPC_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: global service and trade search, keyboard selection, exact card focus, source uncertainty, stale filters and keys, no progress changes')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
