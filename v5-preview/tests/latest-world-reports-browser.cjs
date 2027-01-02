/* Synthetic normalized beta feed. No Discord/game access. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-latest-feed-test',server=createServer({password}),engine=process.env.V5_LATEST_FEED_TEST_ENGINE||'chromium';
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await (engine==='webkit'?webkit:chromium).launch();
 const now=Date.parse('2026-12-08T19:00:00Z');
 const report=(kind,n,title,age,add={})=>({kind,id:'1234567890123456'+n,observedAt:now-age,expiresAt:now-age+1800000,title,region:'Johto',area:'Ilex Forest',...add});
 const initial=[
  report('alpha','01','Older Alpha',4e6),report('alpha','02','Newest Alpha',3e6,{species:'Ariados',shinyTier:'6'}),
  report('swarm','03','Newest swarm',3e6,{species:'Lucario'}),
  report('pheno','04','Dust fixture',3e6,{region:'Unova',area:'Wellspring Cave',phenomenonType:'Dust',expiresAt:null,publicReport:true}),
  report('pheno','08','Newest phenomenon',2e5,{region:'Unova',area:'Lostlorn Forest',phenomenonType:'Grass',expiresAt:null,publicReport:true}),
  report('rotation','05','Old rotation',2e6,{sections:[{name:'Altering Cave',value:'Fire'}]})];
 try{for(const width of engine==='webkit'?[320,390]:[320,390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:width<500,isMobile:width<500,httpCredentials:{username:'beta',password}});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  let rows=initial,checkedAt=now-60000;
  await page.clock.setFixedTime(new Date(now));
  await page.route('**/*',r=>r.request().url()===origin+'/api/discord-world-feed'?
   r.fulfill({json:{enabled:true,reports:rows,status:Object.fromEntries(['alpha','swarm','pheno','rotation'].map(kind=>[kind,{last:checkedAt,configured:true,supported:true}]))}}):
   r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin);await page.waitForFunction(()=>v5ReadState.status==='ready');
  const slot=kind=>page.locator('[data-discord-latest="'+kind+'"]'),refresh=async()=>{
   await Promise.all([page.waitForResponse(r=>r.url()===origin+'/api/discord-world-feed'),page.locator('[data-discord-refresh]').click()]);
   await page.waitForFunction(()=>!document.querySelector('[data-discord-refresh]').disabled);
  };
  await slot('alpha').getByText('Newest Alpha',{exact:true}).waitFor();
  a.match(await slot('alpha').innerText(),/Window ended/);
  a.equal(await page.getByText('Older Alpha',{exact:true}).count(),0);
  await slot('swarm').getByText('Newest swarm',{exact:true}).waitFor();
  a.equal(await slot('alpha').locator('[data-v5-shiny-tier="4"]').innerText(),'Species tier 4 · 2026');
  a.equal(await slot('swarm').locator('[data-v5-shiny-tier="0"]').innerText(),'Shiny tier 0 · 2026');
  await slot('alpha').locator('summary').filter({hasText:'Report details'}).click();
  a.match(await slot('alpha').innerText(),/Provider-reported shiny tier: 6/);
  await slot('alpha').locator('summary').filter({hasText:'Report details'}).click();
  await slot('pheno').getByText('Newest phenomenon',{exact:true}).waitFor();
  await slot('pheno').getByText('Dust fixture',{exact:true}).waitFor();
  a.match(await slot('pheno').innerText(),/Grass phenomenon.*Expiry unknown.*Newest phenomenon.*Unova · Lostlorn Forest/s);
  a.equal(await slot('pheno').locator('[data-v5-shiny-tier]').count(),0);
  a.equal(await slot('pheno').locator('[data-countdown]').count(),0);
  a.equal(await slot('pheno').locator('[data-discord-spot]').first().isVisible(),false);
  a.match(await slot('rotation').innerText(),/Fire/);
  a.equal(await slot('alpha').locator('[data-countdown]').count(),0);
  // A repeated check of the same feed is not a reason to replace the
  // interactive report map iframe or collapse the user's open details.
  const details=slot('alpha').locator('.discord-report-details');await details.locator(':scope > summary').click();
  await slot('alpha').locator('[data-discord-inline-map] iframe').waitFor();
  await page.evaluate(()=>{const card=document.querySelector('[data-discord-latest="alpha"]');window.unchangedSightingFrame=card.querySelector('iframe');window.unchangedSightingDocument=window.unchangedSightingFrame.contentWindow;});
  const diagnostic=page.locator('[data-discord-status-kind="alpha"]').first(),oldStatus=await diagnostic.textContent();
  checkedAt=now;await refresh();
  a.notEqual(await diagnostic.textContent(),oldStatus,'new diagnostic timestamp still updates');
  a.equal(await page.evaluate(()=>{const next=document.querySelector('[data-discord-latest="alpha"] iframe');return next===window.unchangedSightingFrame&&next.contentWindow===window.unchangedSightingDocument}),true,'unchanged feed must retain the active map');
  a.equal(await details.evaluate(el=>el.open),true,'unchanged feed must retain expanded report details');
  await details.locator(':scope > summary').click();
  checkedAt=now-300000;await refresh();a.match(await slot('pheno').innerText(),/Last reported/);
  checkedAt=now;await refresh();a.match(await slot('pheno').innerText(),/Expiry unknown/);
  rows=[];await refresh();
  a.match(await slot('alpha').innerText(),/Newest Alpha/);a.match(await slot('rotation').innerText(),/Fire/);
  await page.reload();await page.waitForFunction(()=>v5ReadState.status==='ready');
  await slot('swarm').getByText('Newest swarm',{exact:true}).waitFor();
  a.equal(await slot('swarm').locator('[data-countdown]').count(),0);
  rows=[report('pheno','09','New Dust fixture',1000,{region:'Unova',area:'Wellspring Cave',phenomenonType:'Dust',expiresAt:null,publicReport:true}),report('alpha','06','Replacement Alpha',2000),report('rotation','07','Later rotation',1000,{sections:[{name:'Altering Cave',value:'Water'}]})];
  await refresh();
  await slot('alpha').getByText('Replacement Alpha',{exact:true}).waitFor();
  a.equal(await slot('alpha').getByText('Newest Alpha',{exact:true}).count(),0);
  a.equal(await slot('alpha').locator('[data-v5-shiny-tier]').count(),0);
  a.equal(await slot('alpha').locator('[data-countdown]').count(),1);
  await slot('alpha').getByRole('button',{name:'Mark done',exact:true}).click();
  a.match(await slot('alpha').innerText(),/Completed/);
  a.match(await slot('swarm').innerText(),/Newest swarm/);
  a.match(await slot('pheno').innerText(),/Newest phenomenon/);
  await slot('pheno').getByText('New Dust fixture',{exact:true}).waitFor();
  a.equal(await slot('pheno').getByText('Dust fixture',{exact:true}).count(),0);
  a.match(await slot('rotation').innerText(),/Water/);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.deepEqual(errors,[]);await ctx.close();console.log('Latest world reports '+engine+' passed '+width+'px');
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
