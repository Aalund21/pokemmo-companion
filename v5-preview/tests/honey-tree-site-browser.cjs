'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-honey-tree-12345',server=createServer({password});
async function check(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory,timers:V().timers,pTimers:p().timers}));
 const before=await flags(),root=page.locator('[data-area-browser]'),pool='reference:sinnoh:honey-tree';
 const sites=await page.evaluate(()=>V5HoneyTreeReferences.directory(V5Routes));
 a.equal(sites.length,21);
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no overflow');
 const open=async()=>{a.equal(await page.evaluate(id=>window.v5OpenCompactArea(id),pool),true);await root.getByRole('heading',{name:'Honey Tree',exact:true}).waitFor()};
 await open();
 a.match(await root.innerText(),/not a physical destination or an individual tree/);
 a.equal(await root.locator('[data-ab-encounter-key]').count(),9);
 const directory=root.locator('[data-ab-honey-sites]');
 for(const site of sites){
  await directory.getByText('21 source-listed tree sites',{exact:true}).click();
  const r=directory.locator('[data-ab-honey-site="'+site.key+'"]');
  a.equal(await r.count(),1);a.match(await r.innerText(),new RegExp(site.sector));
  const url=new URL(await r.getByRole('link',{name:'Map overview',exact:true}).getAttribute('href'),origin);
  a.equal(url.searchParams.get('region'),'Sinnoh');a.equal(url.searchParams.get('area'),site.areaName);a.equal(url.searchParams.has('goal'),false);
  const btn=r.locator('[data-ab-action="honey-site"]');await btn.click();
  await root.getByRole('heading',{name:site.areaName,exact:true}).waitFor();
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),site.areaId);a.equal(await page.evaluate(()=>V().ui.compactAreasV5.tab),'pokemon');
  const panel=root.locator('[data-ab-honey-area]'),selected=panel.locator('[data-ab-honey-selected]');
  a.equal(await selected.getAttribute('data-ab-honey-site'),site.key);
  a.equal(await panel.locator('[data-ab-honey-site]').count(),sites.filter(x=>x.areaId===site.areaId).length);
  a.match(await panel.innerText(),/current access are unverified/);await fit();
  a.equal(await root.locator('[data-ab-encounter-key]').filter({hasText:'Regional Honey Tree encounters'}).count(),0);
  await panel.getByRole('button',{name:'Regional Honey Tree encounters',exact:true}).click();
  await root.getByRole('heading',{name:'Honey Tree',exact:true}).waitFor();
  a.equal(await root.locator('[data-ab-encounter-key]').count(),9);
  a.equal(await directory.getAttribute('open'),null);
 }
 // Wrong identities and a stale current area cannot activate a site.
 const clickForged=async key=>page.evaluate(key=>{const b=document.createElement('button');b.dataset.abAction='honey-site';b.dataset.abValue=key;document.querySelector('[data-area-browser]').append(b);b.click();b.remove()},key);
 await clickForged('sinnoh:route-205|honey-tree-fake');a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),pool);
 await page.evaluate(()=>window.v5OpenCompactArea('sinnoh:route-205'));await clickForged(sites[2].key);a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'sinnoh:route-205');
 // Normal parent exits show the historical panel outside recorded travel exits.
 await root.getByRole('button',{name:'Exits & access',exact:true}).click();a.equal(await root.locator('[data-ab-exits] [data-ab-honey-area]').count(),0);
 a.equal(await root.locator('[data-ab-honey-area]').count(),1);
 await fit();a.equal(await flags(),before);
 // Dex retains the exact regional pool identity and focuses the correct row.
 await page.evaluate(()=>go('Adventure','Find Pokémon'));
 await page.locator('[data-starter-dex] [name=query]').fill('Munchlax');
 await page.locator('[data-starter-select="446"] [data-starter-card-open]').click();
 const dialog=page.getByRole('dialog',{name:'Munchlax details',exact:true});
 await dialog.locator('[data-dex-detail-jump="encounters"]').click();
 const link=dialog.getByRole('link',{name:'Honey Tree encounter reference, Sinnoh',exact:true}).first();await link.waitFor();
 a.equal(await link.getAttribute('data-dex-area-reference'),pool);a.equal(await link.getAttribute('data-dex-encounter-key'),'["public",446,"Munchlax"]');
 await link.click();await dialog.waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey==='["public",446,"Munchlax"]');
 a.equal(await root.locator('[data-ab-encounter-key]').count(),1);a.match(await root.locator('[data-ab-encounter-key]').innerText(),/Public reference · OT not assessed/);
 a.equal(await flags(),before);await fit();a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;const b=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.HONEY_WIDTH?[Number(process.env.HONEY_WIDTH)]:[320,390,1280]){const p=await b.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});p.setDefaultTimeout(12000);try{await check(p,origin);console.log(engine,width+'px all 21 tree sites and exact regional Munchlax handoff passed')}finally{await p.close()}}}
  finally{await b.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
