/* Authenticated local-only source-scoped trades and services. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-service-trade-12345',host=createServer({password});
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),root=page.locator('[data-area-browser]');
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 async function area(id,query=''){
  a.equal(await page.evaluate(k=>window.v5OpenCompactArea(k),id),true);
  await root.getByRole('button',{name:'NPCs',exact:true}).click();
  await root.getByRole('searchbox',{name:'Find NPC or service'}).fill(query);
  await fit();
 }
 async function details(locator){await locator.waitFor();if(await locator.getAttribute('open')===null)await locator.locator('summary').click();return locator}
 const trade=id=>root.locator('[data-ab-trade-reference="'+id+'"]');
 const service=id=>root.locator('[data-ab-service-reference="'+id+'"]');
 async function dex(button,name,id){
  await button.click();await page.waitForFunction(()=>sub==='Find Pokémon');
  a.equal(await page.evaluate(()=>V().ui.starterDexV5.query),name);
  if(id!==undefined)a.equal(Number(await page.evaluate(()=>V().ui.starterDexV5.selected)),id);
 }
 // Separate exact service notes; never inserted into unrelated NPC or map card.
 await area('hoenn:weather-institute','healing bed');
 a.equal(await root.locator('[data-ab-service-reference]').count(),1);
 let q=await details(service('rest-bed'));a.match(await q.innerText(),/Far left of first floor/i);
 a.equal(await q.locator('[data-ab-action], [href*="goal="]').count(),0);
 a.equal(await q.evaluate(el=>!!el.closest('[data-ab-npc]')),false);
 await area('johto:route-34','breeding service');
 q=await details(service('daycare'));a.match(await q.innerText(),/pricing and mechanics not inferred/);
 // Complete trade with exact canonical held item, no scope injection.
 await area('johto:violet-city','Bellsprout Onix Persim');
 q=await details(trade('item:trade-persim'));
 a.match(await q.innerText(),/Offer: Bellsprout/);a.match(await q.innerText(),/Receive: Onix/);
 const held=q.getByRole('button',{name:'Open held-item reference'});
 await held.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify(['johto:olivine-city','item:cheri','reward','["johto:olivine-city","items","cheri"]']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'johto:violet-city');
 await held.click();await root.locator('[data-ab-item-row="trade-persim"]').waitFor();
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.tab),'items');
 await area('johto:blackthorn-city','female Dragonair smoke ball');
 q=await details(trade('item:smoke-ball'));a.match(await q.innerText(),/female required/);a.match(await q.innerText(),/Smoke Ball/);
 const offer=q.getByRole('button',{name:'Find Dragonair',exact:true});
 await offer.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify(['johto:blackthorn-city','item:smoke-ball','input','Dodrio']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>sub),'Area browser');await dex(offer,'Dragonair',148);
 // Gendered species remain exact, separate National number.
 await area('kanto:underground-route-5-6','Nidoran♂');
 q=await details(trade('note:kanto:underground-route-5-6'));await dex(q.getByRole('button',{name:'Find Nidoran♂',exact:true}),'Nidoran♂',32);
 await area('kanto:underground-route-5-6','Nidoran female');
 q=await details(trade('note:kanto:underground-route-5-6'));await dex(q.getByRole('button',{name:'Find Nidoran♀',exact:true}),'Nidoran♀',29);
 // Exact actor scope for the two explicit NPC sources, no duplicate or generic attribution.
 await area('hoenn:rustboro-city','Ralts Seedot Chesto');
 const actor=await details(root.locator('[data-ab-npc="interaction:hoenn:rustboro-city:trade-kid"]'));
 q=actor.locator('[data-ab-trade-reference]');a.equal(await q.count(),1);a.equal(await root.locator('[data-ab-trade-reference]').count(),1);
 a.match(await q.innerText(),/Receive: Seedot/);await dex(q.getByRole('button',{name:'Find Seedot'}),'Seedot',273);
 await area('unova:driftveil-city','Minccino Basculin');
 const trader=await details(root.locator('[data-ab-npc="interaction:unova:driftveil-city:basculin-trader"]'));
 a.match(await trader.locator('[data-ab-trade-reference]').innerText(),/reported forms conflict/i);
 // Incomplete and conflicting records explicitly remain read-only.
 await area('unova:nacrene-city','Petilil');
 q=await details(trade('item:cheri'));a.match(await q.innerText(),/Incomplete trade reference/);a.match(await q.innerText(),/Offer: Unresolved/);a.equal(await q.locator('[data-ab-action]').count(),0);
 await area('unova:route-15','Klang Ditto Rotom');
 q=await details(trade('note:unova:route-15'));a.match(await q.innerText(),/Conflicting trade references/);a.equal(await q.locator('[data-ab-action]').count(),0);
 await fit();a.equal(await flags(),before);a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.SERVICE_TRADE_WIDTH?[Number(process.env.SERVICE_TRADE_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: distinct searchable service and trade cards, exact NPC scope, held-item and species links, gendered Nidoran, uncertainty and no progress changes')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
