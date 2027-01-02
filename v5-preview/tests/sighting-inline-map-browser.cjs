/* Reproduce the qualified Oreburgh Gate report without external provider or real gameplay. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs'),{image}=require('./guide-arrival-expansion-fixtures.cjs');
const username='beta',password='synthetic-private-map-test',alphaChannel='123456789012345678',swarmChannel='123456789012345679',alphaWebhook='123456789012345680',swarmWebhook='123456789012345681';
const alphaId='123456789012345682',swarmId='123456789012345683';
const discordConfig={token:'synthetic-only',shareMessageLinks:true,guild:'123456789012345677',pairs:[{kind:'alpha',channel:alphaChannel,webhook:alphaWebhook},{kind:'swarm',channel:swarmChannel,webhook:swarmWebhook}]};
async function discordFetch(url){
 const alpha=url.includes('/'+alphaChannel+'/'),swarm=url.includes('/'+swarmChannel+'/');a.ok(alpha||swarm);
 const at=Date.now()-120000,expiry=Math.floor((at+(alpha?60000:3600000))/1000);
 return new Response(JSON.stringify([{id:alpha?alphaId:swarmId,channel_id:alpha?alphaChannel:swarmChannel,webhook_id:alpha?alphaWebhook:swarmWebhook,timestamp:new Date(at).toISOString(),flags:32768,components:[{type:17,components:[{type:10,content:'# **'+(alpha?'Alpha Floatzel':'Floatzel Swarm')+'**'},{type:10,content:'**Region:** Sinnoh\n**Location:** '+(alpha?'Oreburgh Gate (Bike required)':'(unknown)')+'\n**HMs Required:** Rock Smash, Surf\n**Despawns approximately:** <t:'+expiry+':R>'}]}]}]));
}
(async()=>{const server=createServer({username,password,discordConfig,discordFetch});let browser;try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin='http://127.0.0.1:'+server.address().port,release='a'.repeat(64),region='CPUE';
 const engine=process.env.V5_INLINE_MAP_ENGINE==='webkit'?webkit:chromium;browser=await engine.launch({headless:true,...(engine===webkit&&process.env.WEBKIT_EXECUTABLE?{executablePath:process.env.WEBKIT_EXECUTABLE}:{})});
 for(const width of [320,390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username,password}});try{
   const page=await ctx.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{const u=new URL(r.request().url());
    if(u.origin===origin&&u.pathname==='/api/incremental-map/v1/current/CPUE')return r.fulfill({json:{schema:1,region,release,payload:{unit:32,names:{258:'Oreburgh Gate · 1F',259:'Oreburgh Gate · B1F'},groups:{'Oreburgh Gate':['258','259']}}}});
    if(u.origin===origin&&/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname))return r.fulfill({json:{version:'v122',release,regional:[],areas:[{name:'Wellspring Cave',views:[{label:'1F',kind:'native',zone:285,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]},{label:'B1F',kind:'native',zone:286,w:1,h:1,cells:[{x:0,y:0,id:1,size:1}],markers:[]}]}]}});
    if(u.origin===origin&&/\/api\/unova-map\/(?:current|v122)\/image\/[01]$/.test(u.pathname))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#24312d"/><rect x="30" y="40" width="180" height="180" fill="#ba8844"/></svg>'});
    if(u.origin===origin&&u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
    if(u.origin===origin&&u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
    const section=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/(258|259)$/)?.[1];
    if(u.origin===origin&&section)return r.fulfill({json:{schema:1,region,release,sectionId:section,payload:{region,sectionId:section,section:{bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1,image:'terrain'}],complete_terrain:true,markers:[]},images:{terrain:image},sprites:{}}}});
    if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\//.test(u.href))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><rect width="30" height="30" fill="#888"/></svg>'});
    if(u.origin!==origin&&!u.href.startsWith('blob:'+origin+'/')){external.push(u.href);return r.abort()}return r.continue();
   });
   await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready',null,{timeout:60000});
   await page.evaluate(()=>go('Dashboard','Timers'));
   const alpha=page.locator('[data-discord-report="'+alphaId+'"]'),swarm=page.locator('[data-discord-report="'+swarmId+'"]');
   await alpha.waitFor({timeout:60000});
   a.match(await alpha.innerText(),/Oreburgh Gate \(Bike required\)/);
   const map=alpha.locator('[data-discord-inline-map]'),frame=map.locator('iframe');
   await map.scrollIntoViewIfNeeded();
   a.equal(await frame.getAttribute('src'),'./unova-local-review.html?region=Sinnoh&area=Oreburgh+Gate&map=1&report=1');
   a.equal(await alpha.locator('[data-discord-native-map]').getAttribute('href'),'./unova-local-review.html?region=Sinnoh&area=Oreburgh+Gate');
   a.equal(await alpha.locator('.discord-card-actions a[href^="https://"]').count(),0);
   a.equal(await alpha.locator('[data-discord-travel]').count(),1);
   const inner=page.frameLocator('[data-discord-report="'+alphaId+'"] [data-discord-inline-map] iframe');
   await inner.locator('[data-sighting-ready]').waitFor({timeout:60000});
   a.equal(await inner.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).isVisible(),true);
   a.equal(await inner.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
   a.equal(await inner.locator('[data-sighting-hide]').first().isVisible(),false);
   const floors=inner.getByLabel('Browse sections in this area');a.equal(await floors.inputValue(),'258');await floors.selectOption('259');await inner.locator('[data-sighting-hide]').filter({hasText:'Oreburgh Gate · B1F'}).first().waitFor({state:'attached'});
   a.ok(await map.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await swarm.waitFor();
   a.equal(await swarm.locator('[data-discord-inline-map]').count(),0);
   a.equal(await swarm.locator('.discord-card-actions a[href^="https://"]').count(),0);
   a.match(await swarm.innerText(),/no local map available/i);
   const details=alpha.locator('.discord-report-details');await details.locator(':scope > summary').click();
   a.match(await details.innerText(),/Reported HMs: Rock Smash, Surf/);
   a.equal(await details.getByRole('link',{name:'Alphapedia source'}).count(),1);
   await alpha.getByRole('button',{name:'Directions',exact:true}).click();
   await page.locator('[data-sighting-directions]').waitFor();
   a.equal(await page.locator('[data-sighting-destination-map]').getAttribute('href'),'./unova-local-review.html?region=Sinnoh&area=Oreburgh+Gate');
   a.match(await page.locator('[data-sighting-directions]').innerText(),/Reported location: Oreburgh Gate \(Bike required\)/);
   // The original Unova renderer has different viewport CSS; verify it fills the embedded card too.
   await page.evaluate(()=>{const f=document.createElement('iframe');f.id='synthetic-unova-inline';f.src='./unova-local-review.html?region=Unova&area=Wellspring+Cave&map=1&report=1';f.style.cssText='display:block;width:100%;height:300px;border:0';document.body.append(f);f.scrollIntoView();});
   const unova=page.frameLocator('#synthetic-unova-inline'),viewport=unova.locator('#hostedAreaViewport');
   await viewport.waitFor({timeout:60000});await unova.locator('#hostedMapCanvas').waitFor();
   a.ok(await viewport.evaluate(el=>el.clientHeight>=innerHeight-42),'Native Unova map fills card height');
   a.equal(await unova.getByLabel('Map section').locator('option').count(),2);
   await unova.getByLabel('Map section').selectOption('1');
   a.equal(await unova.locator('#worldMapStage').isVisible(),false);
   // A source-only Guide area still needs a full, uncluttered map even
   // when there is no verified goal marker or walking line.
   await page.evaluate(()=>{const f=document.createElement('iframe');f.id='source-only-guide';f.src='./unova-local-review.html?region=Sinnoh&area=Oreburgh+Gate&guide=1';f.style.cssText='display:block;width:100%;height:300px;border:0';document.body.append(f);f.scrollIntoView()});
   const sourceGuide=page.frameLocator('#source-only-guide');
   const terrain=sourceGuide.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'});
   await sourceGuide.getByLabel('Browse sections in this area').waitFor();
   await terrain.waitFor();
   a.equal(await sourceGuide.getByRole('button',{name:'↑ World map',exact:true}).isVisible(),false,'Guide should not display the standalone map toolbar');
   a.ok(await terrain.evaluate(el=>el.clientHeight>=innerHeight-100),'Source-only Guide uses most of its short map panel');
   a.equal(await sourceGuide.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
   a.equal(await sourceGuide.getByLabel('Browse sections in this area').locator('option').count(),2);
   await sourceGuide.getByLabel('Browse sections in this area').selectOption('259');
   await sourceGuide.locator('[data-guide-area-ready="259"]').waitFor();
   a.equal(await sourceGuide.getByRole('button',{name:'↑ World map',exact:true}).isVisible(),false,'Floor changes retain focused Guide layout');
   await page.evaluate(()=>{document.querySelector('#source-only-guide').style.height='200px'});
   await page.waitForFunction(()=>document.querySelector('#source-only-guide').contentWindow.innerHeight===200);
   const compact=await terrain.evaluate(el=>({height:el.clientHeight,bottom:el.getBoundingClientRect().bottom,top:el.getBoundingClientRect().top,viewport:innerHeight,controls:document.querySelector('[data-guide-map-controls]')?.getBoundingClientRect().height}));
   a.ok(compact.height>=120&&compact.bottom<=compact.viewport+2,'Short Guide panel keeps the full map viewport visible: '+JSON.stringify(compact));
   await page.evaluate(()=>document.querySelector('#source-only-guide').remove());
   // Slow script loading must not flash the standalone world-map header
   // and import menus inside a Guide or report card. Plain embeds remain
   // ordinary full-map views unless explicitly requested.
   for(const [id,query,mode] of [['guide','guide=1','guide-embed'],['report','map=1&report=1','sighting-embed']]){
    let releaseLoading;const loadingGate=new Promise(resolve=>{releaseLoading=resolve});
    const delayed='**/v5-native-map-landmark-data.js',delay=async r=>{if(r.request().frame().parentFrame())await loadingGate;return r.fallback()};
    await page.route(delayed,delay);
    try{
     await page.evaluate(({id,query})=>{
      window.testEmbedLoad=new Promise(resolve=>{const f=document.createElement('iframe');f.id='test-loading-'+id;f.addEventListener('load',resolve,{once:true});f.src='./unova-local-review.html?region=Unova&area=Wellspring+Cave'+(query?'&'+query:'');document.body.append(f)});
     },{id,query});
     const early=page.frameLocator('#test-loading-'+id),head=early.locator('main > header');
     await head.waitFor({state:'attached'});
     a.equal(await head.isVisible(),!mode,id+' header during blocked map script');
     a.equal(await early.locator('#mapOptions').isVisible(),!mode,id+' loading options during blocked map script');
     a.equal(await early.locator('#status').innerText(),'Loading map…');
     if(mode)a.ok((await early.locator('body').getAttribute('class')).includes(mode));
    }finally{releaseLoading();await page.unroute(delayed,delay)}
    a.equal(await page.evaluate(()=>Promise.race([window.testEmbedLoad.then(()=>true),new Promise(r=>setTimeout(()=>r(false),15000))])),true,'embedded document finishes loading after release');
    await page.evaluate(id=>{document.querySelector('#test-loading-'+id).remove();delete window.testEmbedLoad},id);
   }
   // Ordinary full-map pages are intentionally not frameable (X-Frame-Options
   // DENY). Check the standalone page in its own tab, not a plain iframe.
   const plain=await ctx.newPage();let openStandalone;
   const standaloneGate=new Promise(resolve=>{openStandalone=resolve});
   try{
    await plain.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname.endsWith('/v5-native-map-landmark-data.js'))await standaloneGate;return r.continue()});
    await plain.goto(origin+'/unova-local-review.html?region=Unova&area=Wellspring+Cave',{waitUntil:'commit'});
    await plain.locator('main > header').waitFor({state:'attached'});
    a.equal(await plain.locator('main > header').isVisible(),true);
    a.equal(await plain.locator('#mapOptions').isVisible(),true);
    a.equal(await plain.locator('#status').innerText(),'Loading map…');
   }finally{openStandalone();await plain.close()}
   await page.evaluate(()=>{const f=document.createElement('iframe');f.id='missing-guide-area';f.src='./unova-local-review.html?region=Unova&area=No+such+area&guide=1';document.body.append(f)});
   const missing=page.frameLocator('#missing-guide-area');
   await missing.getByText('No matching native area map in this release. Open the full area map to retry.',{exact:true}).waitFor();
   a.equal(await missing.locator('[data-guide-objective-pin],[data-guide-reference-path],#worldMapStage').count(),0);
   a.equal(await missing.locator('#guideMapFallback').isVisible(),true);
   await page.evaluate(()=>document.querySelector('#missing-guide-area').remove());
   a.deepEqual(errors,[]);a.deepEqual(external,[]);
   console.log(width+'px: qualified expired Alpha native map, no external navigation, unknown swarm, directions, and Unova viewport passed');
  }finally{await ctx.close()}
 }
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
