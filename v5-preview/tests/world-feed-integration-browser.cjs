/* Hosted dashboard and Discord feed regression. No external network or credentials. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const engine=process.env.V5_WORLD_TEST_ENGINE||'chromium';
const password='synthetic-world-feed-test-password',username='beta',alphaChannel='123456789012345678',swarmChannel='123456789012345679',alphaWebhook='123456789012345680',swarmWebhook='123456789012345681',alphaId='123456789012345682',swarmId='123456789012345683';
const secondAlphaId='123456789012345686';
const secondSwarmId='123456789012345684',pastSwarmId='123456789012345685';
// A Discord message's timestamp is its creation time, not its retrieval time.
// Keep messages immutable even if the server cache expires during a long browser run.
const messageEpoch=Date.now();
let reads=0,clockOffset=0;
const discordConfig={token:'synthetic-only',shareMessageLinks:true,publicPhenomena:true,guild:'123456789012345677',pairs:[{kind:'alpha',channel:alphaChannel,webhook:alphaWebhook},{kind:'swarm',channel:swarmChannel,webhook:swarmWebhook}]};
async function discordFetch(url){
 reads++;
 if(url==='https://alpha.pokemmotools.org/'){
  const card=(type,species,area,age)=>'<article class="pheno-card"><p class="swarm-card-region">'+type+' Pheno</p><span data-pokemon="'+species+'"></span><span data-location="'+area+'"></span><p data-timedelta="'+age+'"></p><a href="/pheno-list?location='+encodeURIComponent(area)+'&amp;type='+type+'">Details</a></article>';
  return new Response('<article id="pheno-section"><div class="pheno-grid">'+card('Dust','Drilbur','Wellspring Cave',52)+card('Grass','Emolga','Lostlorn Forest',90)+'</div></article>',{headers:{'Content-Type':'text/html','Date':new Date().toUTCString()}});
 }
 const alpha=url.includes('/'+alphaChannel+'/'),swarm=url.includes('/'+swarmChannel+'/');
 assert.ok(alpha||swarm,'unexpected synthetic provider endpoint');
 const at=messageEpoch,expiry=Math.floor((at+3600000)/1000);
 const message={id:alpha?alphaId:swarmId,channel_id:alpha?alphaChannel:swarmChannel,webhook_id:alpha?alphaWebhook:swarmWebhook,timestamp:new Date(at-60000).toISOString(),embeds:[{title:alpha?'Alpha Ariados':'Lucario Swarm',description:alpha?'**Region:** Johto\n**Location:** Ilex Forest (From Goldenrod)\n**HMs Required:** None required\n**Despawns approximately:** <t:'+expiry+':R>':'**Region:** Sinnoh\n**Location:** Iron Island\n**HMs Required:** None required\n**Despawns approximately:** <t:'+expiry+':R>'}]};
 // Exercise the format observed in production, not the old embed-only fixture.
 const {title,description}=message.embeds[0];
 message.embeds=[];message.flags=32768;
 message.components=[{type:17,components:[{type:10,content:'# **'+title+'**'},{type:9,components:[{type:10,content:description}]},...(alpha?[]:[{type:12,items:[{media:{url:'https://example.invalid/not-shared.png'}}]}])]}];
 const otherSwarm=(id,region,area,expires,minutes)=>({...message,id,timestamp:new Date(at-minutes*60000).toISOString(),components:[{type:17,components:[
  {type:10,content:'# **Lucario Swarm**'},
  {type:10,content:'**Region:** '+region+'\n**Location:** '+area+'\n**Despawns approximately:** <t:'+expires+':R>'}
 ]}]});
 const rows=alpha?[message,{...message,id:secondAlphaId,timestamp:new Date(at-120000).toISOString(),components:[{type:17,components:[{type:10,content:'# **Alpha Axew**'},{type:10,content:'**Region:** Unova\n**Location:** Guidance Chamber\n**Despawns approximately:** <t:'+expiry+':R>'}]}]}]:[message,otherSwarm(secondSwarmId,'Johto','Lighthouse',expiry,2),
  otherSwarm(pastSwarmId,'Hoenn','Route 104',Math.floor((at-30000)/1000),30)];
 return new Response(JSON.stringify(rows));
}
async function run(page,origin){
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
 const u=new URL(r.request().url()),release='a'.repeat(64),region='CPUE';
 if(u.origin===origin&&u.pathname==='/api/incremental-map/v1/current/CPUE')return r.fulfill({json:{schema:1,region,release,payload:{unit:32,names:{'312':'Iron Island'},groups:{'Iron Island':['312']}}}});
 if(u.origin===origin&&u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
 if(u.origin===origin&&u.pathname==='/api/incremental-map/v1/regions/CPUE/sections/312')return r.fulfill({json:{schema:1,region,release,sectionId:'312',payload:{region,sectionId:'312',section:{bounds:[0,0,1,1],cells:[{x:0,z:0}],complete_terrain:true,markers:[]},images:{},sprites:{}}}});
 if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/(?:master\/sprites\/pokemon\/other\/official-artwork\/(?:shiny\/)?\d+|d7b009d97244ac1454f6ef44ed808ad5b9f8edab\/sprites\/items\/[a-z0-9-]+)\.png$/.test(r.request().url()))return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="475" height="475"><rect width="475" height="475" fill="#999"/></svg>'});const url=r.request().url();if(!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')){external.push(url);return r.abort()}return r.continue()});
 await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready',null,{timeout:60000});
 await page.evaluate(()=>go('Dashboard','Timers'));
 assert.equal(await page.evaluate(()=>sub),'Overview');
 assert.deepEqual(await page.locator('[data-local-sighting-kind]').evaluateAll(xs=>xs.map(x=>x.dataset.localSightingKind)),['alpha','swarm','pheno','rotation']);
 assert.equal(await page.locator('[data-vdetails="overview-local-sightings"]').count(),0);
 assert.equal(await page.locator('[data-activity-group="raids"]').count(),1);
 const before=reads;
 await page.locator('[data-discord-show-all]').waitFor();
 await page.getByRole('button',{name:'All reports',exact:true}).click();
 assert.equal(await page.evaluate(()=>currentModule+'|'+sub),'Dashboard|Overview');
 // Show all reports without navigating away or forcing a refresh.
 const alpha=page.locator('[data-discord-report="'+alphaId+'"]'),swarm=page.locator('[data-discord-report="'+swarmId+'"]');
 await alpha.waitFor();await swarm.waitFor();
 const phenomena=page.locator('[data-discord-latest=pheno]');
 await phenomena.getByText('Drilbur',{exact:true}).waitFor();
 assert.match(await phenomena.innerText(),/Dust phenomenon.*Wellspring Cave.*Grass phenomenon.*Lostlorn Forest/s);
 assert.equal(await phenomena.locator('[data-countdown]').count(),0);
 const dust=phenomena.locator('[data-discord-kind="pheno"]').filter({hasText:'Wellspring Cave'});
 assert.equal(await dust.locator('[data-discord-native-map]').getAttribute('href'),'./unova-local-review.html?region=Unova&area=Wellspring+Cave');
 assert.equal(await dust.locator('[data-discord-inline-map] iframe').getAttribute('src'),'./unova-local-review.html?region=Unova&area=Wellspring+Cave&map=1&report=1');
 assert.equal(await dust.locator('[data-discord-travel]').count(),1);
 assert.equal(await dust.locator('[data-discord-done]').count(),0);
 const calPheno=await page.evaluate(()=>v5CalendarCommunityWindows().filter(r=>r.category==='Phenomenon').map(r=>({type:r.report.phenomenonType,area:r.report.area,until:r.until||null})));
 assert.deepEqual(calPheno.sort((a,b)=>a.type.localeCompare(b.type)),[{type:'Dust',area:'Wellspring Cave',until:null},{type:'Grass',area:'Lostlorn Forest',until:null}]);


 const secondAlpha=page.locator('[data-discord-report="'+secondAlphaId+'"]');await secondAlpha.waitFor();
 const alphaOrder=()=>page.locator('[data-discord-report]').evaluateAll(xs=>xs.map(x=>x.dataset.discordReport)).then(ids=>ids.filter(id=>[alphaId,secondAlphaId].includes(id)));
 assert.deepEqual(await alphaOrder(),[alphaId,secondAlphaId]);
 const coverage=page.locator('[data-discord-swarm-coverage]');
 const secondSwarm=page.locator('[data-discord-report="'+secondSwarmId+'"]');
 const pastSwarm=page.locator('[data-discord-report="'+pastSwarmId+'"]');
 await secondSwarm.waitFor();
 assert.match(await secondSwarm.innerText(),/Johto · Lighthouse/);
 assert.match(await coverage.textContent(),/2 open estimated windows · 0 uncertain or stale · 1 past or completed/);
 assert.match(await coverage.textContent(),/latest 20 notifications.*not every swarm/i);
 assert.equal(await pastSwarm.count(),1);
 assert.equal(await pastSwarm.isVisible(),false);

 assert.equal(await alpha.locator('[data-art-variant="alpha"]').count(),1);
 assert.equal(await swarm.locator('[data-art-variant="normal"]').count(),1);
 assert.match(await alpha.locator('[data-official-art] img').getAttribute('src'),/\/168\.png$/);
 assert.match(await swarm.locator('[data-official-art] img').getAttribute('src'),/\/448\.png$/);
 assert.match(await alpha.innerText(),/Ilex Forest/);
 assert.equal(await alpha.locator('[data-discord-spot]').isVisible(),false,'Secondary map details should not crowd the collapsed card');
 assert.match(await alpha.locator('.discord-place').innerText(),/Johto · Ilex Forest/);
 const show=async item=>{const d=item.locator('.discord-report-details');if(await d.getAttribute('open')===null)await d.locator(':scope > summary').click()};
 await show(alpha);await show(swarm);await show(secondSwarm);await show(secondAlpha);
 assert.equal(await secondSwarm.locator('[data-discord-native-map]').getAttribute('href'),'./unova-local-review.html?region=Johto&area=Glitter+Lighthouse');
 assert.equal(await secondAlpha.locator('[data-discord-native-map]').getAttribute('href'),'./unova-local-review.html?region=Unova&area=Guidance+Chamber');
 assert.match(await secondAlpha.locator('[data-discord-spot]').innerText(),/Travel directions reach Mistralton Cave[\s\S]*Final chamber access is unverified/);
 assert.equal(await secondAlpha.locator('[data-discord-local-preview]').count(),0);
 assert.equal(await secondAlpha.locator('[data-discord-hunt]').count(),0);

 assert.match(await alpha.locator('[data-discord-spot]').innerText(),/From Goldenrod/);
 assert.match(await alpha.locator('[data-discord-hm]').innerText(),/Reported HMs: None required/);
 assert.match(await swarm.locator('[data-discord-hm]').innerText(),/Reported HMs: None required/);
 const ironAccess=swarm.locator('.discord-access');
 assert.match(await ironAccess.textContent(),/Canalave City · ship transport/);
 assert.match(await ironAccess.textContent(),/exact unlock unknown/i);
 assert.equal(await ironAccess.locator('a[href^="https://"]').isVisible(),false);
 assert.match(await ironAccess.locator('a[href^="https://"]').getAttribute('href'),/Iron_Island$/);
 assert.equal(await ironAccess.locator('[data-discord-connection-map]').filter({hasText:'Canalave City'}).getAttribute('href'),'./unova-local-review.html?region=Sinnoh&area=Canalave+City');
 assert.match(await secondSwarm.locator('[data-discord-hm]').innerText(),/Not reported/);
 assert.match(await swarm.innerText(),/Iron Island/);
 assert.equal(await alpha.locator('[data-countdown]').count(),1);
 assert.ok(reads-before<=3,'shared server cache should limit provider reads');
 assert.equal(await coverage.isVisible(),false,'Long coverage text stays behind its disclosure');
 assert.equal(await swarm.getByText(/© The Pokémon Company/).isVisible(),true);
 const spot=swarm.locator('[data-discord-spot="area-only"]');
 assert.match(await spot.innerText(),/Iron Island[\s\S]*Exact spot not verified/);
 assert.equal(await spot.getByRole('link',{name:'Alphapedia source'}).getAttribute('href'),'https://alpha.pokemmotools.org/swarm-list?pokemon=Lucario&region=Sinnoh&location=Iron+Island');
 assert.match(await spot.getByRole('link',{name:/Original illustration/}).getAttribute('href'),new RegExp('/'+swarmId+'$'));
 assert.equal(await secondSwarm.getByRole('link',{name:/Original illustration/}).count(),0);
 const preview=spot.getByRole('button',{name:'Preview local map',exact:true}),local=spot.locator('.discord-local-map');
 await preview.click();
 await local.getByText('No linked local map image for this area in this browser.').waitFor();
 await spot.getByRole('button',{name:'Hide local map'}).click();
 assert.equal(await local.isVisible(),false);
 // Seed a synthetic image in the existing local atlas, plus an unrelated profile's image.
 const seed=async action=>page.evaluate(async action=>{
  const d=await new Promise((resolve,reject)=>{const r=indexedDB.open('mmo-atlas-v5-preview',1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('maps',{keyPath:'id'});s.createIndex('owner','owner')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  try{await new Promise((resolve,reject)=>{const tx=d.transaction('maps','readwrite'),s=tx.objectStore('maps');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
   if(action==='clear'){s.delete('synthetic-inline-map');s.delete('synthetic-other-map');s.delete('synthetic-second-map');return}
   const c=document.createElement('canvas');c.width=4;c.height=4;const png=Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]),v=>v.charCodeAt(0));
   const row={id:'synthetic-inline-map',owner:state.current,region:'Sinnoh',title:'Iron Island',floor:'1F',visualReference:{routeId:'sinnoh:iron-island'},blob:new Blob([png],{type:'image/png'})};
   if(action==='multiple')s.put({...row,id:'synthetic-second-map',floor:'B1F'});else{s.put(row);s.put({...row,id:'synthetic-other-map',owner:state.current+'-other'})}
  })}finally{d.close()}
 },action);
 // Local-asset IndexedDB canvas seeding is a Chromium-only legacy fixture
 // (WPE cannot manufacture that synthetic canvas blob). All actual native
 // Map and route actions below, and no-local-image behavior above, run in both engines.
 if(engine==='chromium'){
 await seed('one');
 await preview.click();
 await local.locator('img').waitFor();
 await page.waitForFunction(()=>{const i=document.querySelector('[data-discord-report="123456789012345683"] .discord-local-map img');return i?.complete&&i.naturalWidth===4});
 assert.match(await local.innerText(),/Exact encounter tile not verified/);
 await spot.getByRole('button',{name:'Hide local map'}).click();
 await seed('multiple');
 await preview.click();
 await local.getByText(/Multiple linked map sections/).waitFor();
 assert.equal(await local.locator('img').count(),0);
 await spot.getByRole('button',{name:'Hide local map'}).click();
 await seed('clear');
 }
 const nativeMap=swarm.getByRole('link',{name:'Area map',exact:true});
 assert.equal(await nativeMap.getAttribute('href'),'./unova-local-review.html?region=Sinnoh&area=Iron+Island');
 await nativeMap.click();
 await page.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor();
 await page.getByRole('heading',{name:/Iron Island · 312$/}).waitFor();
 assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
 await page.goBack({waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready',null,{timeout:60000});
 await page.evaluate(()=>go('World','Sightings'));
 await alpha.getByRole('button',{name:'Mark done',exact:true}).click();
 assert.equal(await alpha.isVisible(),true);
 assert.equal(await alpha.locator('.discord-completed').innerText(),'✓ Completed');
 assert.equal(await alpha.locator('[data-countdown]').count(),0);
 assert.deepEqual(await alphaOrder(),[secondAlphaId,alphaId]);
 assert.equal(await secondAlpha.locator('.discord-completed').count(),0);
 await alpha.getByRole('button',{name:'Undo completion',exact:true}).click();
 assert.equal(await alpha.locator('.discord-completed').count(),0);
 assert.deepEqual(await alphaOrder(),[alphaId,secondAlphaId]);
 assert.equal(await alpha.locator('[data-countdown]').count(),1);
 await alpha.getByRole('button',{name:'Mark done',exact:true}).click();
 await show(swarm);
 await swarm.locator('[data-discord-hunt]').click();
 assert.equal(await page.evaluate(()=>sub),'Hunting');
 assert.match(await page.locator('#content').innerText(),/Reported alert spot/);
 assert.match(await page.locator('#content').innerText(),/Sinnoh · Iron Island/);
 assert.equal(await page.locator('[data-hunting-task-search] [name=species]').inputValue(),'Lucario');
 assert.equal(await page.locator('[data-hunting-task-search] [name=region]').inputValue(),'Sinnoh');
 await page.evaluate(()=>go('World','Sightings'));
 await swarm.locator('[data-discord-travel]').click();
 assert.equal(await page.evaluate(()=>sub),'Walking & Fly');
 const form=page.locator('form[data-fly-approach="plan"]');
 assert.equal(await form.locator('[name="from"]').inputValue(),'');
 assert.equal(await form.locator('[name="to"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Sinnoh','Iron Island')));
 await page.locator('[data-sighting-directions]').getByText(/Choose your actual starting area/).waitFor();
 assert.equal(await page.locator('[data-sighting-destination-map]').getAttribute('href'),'./unova-local-review.html?region=Sinnoh&area=Iron+Island');
 await form.locator('[name="from"]').selectOption(await page.evaluate(()=>V5PathGraph.key('Sinnoh','Canalave City')));
 await form.getByRole('button',{name:'Compare walking and Fly routes'}).click();
 await page.getByRole('heading',{name:'Approaches to Iron Island'}).waitFor();
 assert.match(await page.locator('#content').innerText(),/Area-level references only; not exact tile directions/);
 assert.match(await page.locator('.sighting-source-approaches').innerText(),/Canalave City · ship transport[\s\S]*exact unlock unknown/);
 assert.equal(await page.locator('[data-sighting-connection-map]').filter({hasText:'Canalave City'}).getAttribute('href'),'./unova-local-review.html?region=Sinnoh&area=Canalave+City');
 assert.equal(await page.locator('[data-sighting-route-map]').count(),0,'Unknown ship access must not be shown as a verified route');
 await page.evaluate(()=>go('World','Sightings'));
 await swarm.locator('[data-discord-travel]').click();
 assert.equal(await page.locator('form[data-fly-approach="plan"] [name="from"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Sinnoh','Canalave City')));
 await page.getByRole('heading',{name:'Approaches to Iron Island'}).waitFor();
 await page.evaluate(()=>go('World','Sightings'));
 await alpha.locator('[data-discord-travel]').click(); // another region: no guessed origin
 assert.equal(await page.locator('form[data-fly-approach="plan"] [name="from"]').inputValue(),'');
 assert.match(await page.locator('[data-sighting-directions]').innerText(),/Reported approach: From Goldenrod/);
 const alphaPlan=page.locator('form[data-fly-approach="plan"]');
 await alphaPlan.locator('[name="from"]').selectOption(await page.evaluate(()=>V5PathGraph.key('Johto','Azalea Town')));
 await alphaPlan.getByRole('button',{name:'Compare walking and Fly routes'}).click();
 await page.getByRole('heading',{name:'Approaches to Ilex Forest'}).waitFor();
 assert.ok(await page.locator('[data-sighting-route-map]').count()>0,'Source-listed walking route has map per step');
 assert.equal(await page.locator('[data-sighting-route-map]').first().getAttribute('href'),'./unova-local-review.html?region=Johto&area=Ilex+Forest');

 await page.evaluate(()=>go('World','Sightings'));
 await secondSwarm.locator('[data-discord-travel]').click();
 assert.equal(await page.locator('form[data-fly-approach="plan"] [name="to"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Johto','Glitter Lighthouse')));
 assert.equal(await page.locator('[data-sighting-destination-map]').getAttribute('href'),'./unova-local-review.html?region=Johto&area=Glitter+Lighthouse');
 assert.ok(await page.locator('[data-sighting-directions] a[href*="location=Lighthouse"]').count());
 await page.evaluate(()=>go('World','Sightings'));
 await secondAlpha.locator('[data-discord-travel]').click();
 assert.equal(await page.locator('form[data-fly-approach="plan"] [name="from"]').inputValue(),'');
 assert.equal(await page.locator('form[data-fly-approach="plan"] [name="to"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Unova','Mistralton Cave')));
 assert.equal(await page.locator('[data-sighting-destination-map]').getAttribute('href'),'./unova-local-review.html?region=Unova&area=Guidance+Chamber');
 assert.match(await page.locator('[data-sighting-directions]').innerText(),/Final chamber access is unverified/);
 await page.evaluate(()=>go('World','Sightings'));
 await dust.locator('[data-discord-travel]').click();
 assert.match(await page.locator('[data-sighting-directions]').innerText(),/Dust phenomenon · Drilbur · Wellspring Cave[\s\S]*Expiry unknown; check in game/);
 assert.equal(await page.locator('[data-sighting-destination-map]').getAttribute('href'),'./unova-local-review.html?region=Unova&area=Wellspring+Cave');
 const dustPlan=page.locator('form[data-fly-approach="plan"]');
 await dustPlan.locator('[name="from"]').selectOption(await page.evaluate(()=>V5PathGraph.key('Unova','Route 3')));
 await dustPlan.getByRole('button',{name:'Compare walking and Fly routes'}).click();
 await page.getByRole('heading',{name:'Approaches to Wellspring Cave'}).waitFor();
 assert.ok(await page.locator('[data-sighting-route-map]').count()>0);
 assert.equal(await page.locator('[data-sighting-route-map]').first().getAttribute('href'),'./unova-local-review.html?region=Unova&area=Wellspring+Cave');
 // Like Alpha, a completed fresh Swarm stays visible below unfinished reports.
 await page.evaluate(()=>go('World','Sightings'));
 const swarmOrder=()=>page.locator('[data-discord-report]').evaluateAll(xs=>xs.map(x=>x.dataset.discordReport)).then(ids=>ids.filter(id=>[swarmId,secondSwarmId].includes(id)));
 await swarm.getByRole('button',{name:'Mark done',exact:true}).click();
 assert.equal(await swarm.isVisible(),true);
 assert.equal(await swarm.locator('.discord-completed').innerText(),'✓ Completed');
 assert.equal(await swarm.locator('[data-countdown]').count(),0);
 assert.deepEqual(await swarmOrder(),[secondSwarmId,swarmId]);
 assert.equal(await secondSwarm.locator('.discord-completed').count(),0);
 assert.equal(await pastSwarm.isVisible(),false);
 assert.match(await coverage.textContent(),/1 open estimated window · 0 uncertain or stale · 2 past or completed/);
 // Force a real provider re-read before reloading. The same report identity
 // must retain completion even after the reader cache has expired.
 const beforeExpiry=reads;
 clockOffset+=121000;
 await page.evaluate(async()=>{const response=await fetch('/api/discord-world-feed',{cache:'no-store'});if(!response.ok)throw Error('Synthetic refresh failed');await response.json()});
 assert.ok(reads>beforeExpiry,'server cache was refreshed');
 await page.reload({waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready',null,{timeout:60000});
 await page.evaluate(()=>go('World','Sightings'));await page.locator('[data-discord-refresh]').click();
 await swarm.waitFor();
 assert.equal(await alpha.isVisible(),true);
 assert.equal(await alpha.locator('.discord-completed').innerText(),'✓ Completed');
 assert.equal(await page.locator('[data-discord-report]').count(),7);
 assert.deepEqual(await alphaOrder(),[secondAlphaId,alphaId]);
 await alpha.getByRole('button',{name:'Undo completion',exact:true}).click();
 await alpha.getByRole('button',{name:'Mark done',exact:true}).waitFor();
 assert.equal(await swarm.isVisible(),true);
 assert.equal(await swarm.locator('.discord-completed').innerText(),'✓ Completed');
 assert.deepEqual(await swarmOrder(),[secondSwarmId,swarmId]);
 assert.match(await coverage.textContent(),/1 open estimated window · 0 uncertain or stale · 2 past or completed/);
 await swarm.getByRole('button',{name:'Undo completion',exact:true}).click();
 assert.equal(await swarm.locator('.discord-completed').count(),0);
 assert.equal(await swarm.locator('[data-countdown]').count(),1);
 assert.deepEqual(await swarmOrder(),[swarmId,secondSwarmId]);
 assert.equal(await pastSwarm.isVisible(),false);
 assert.match(await coverage.textContent(),/2 open estimated windows · 0 uncertain or stale · 1 past or completed/);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}
(async()=>{const server=createServer({password,username,discordConfig,discordFetch,now:()=>Date.now()+clockOffset});let browser;try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(origin+'/api/discord-world-feed')).status,401);
 browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='webkit'&&process.env.WEBKIT_EXECUTABLE?{executablePath:process.env.WEBKIT_EXECUTABLE}:{})});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
 const ctx=await browser.newContext({viewport,httpCredentials:{username,password}});try{await run(await ctx.newPage(),origin);console.log(engine+' '+viewport.width+'px: grouped dashboard, shared feed, exact completion, navigation and reload passed')}finally{await ctx.close()}
 }
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
