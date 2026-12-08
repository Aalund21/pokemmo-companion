const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port,b=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const page=await b.newPage({viewport:{width,height:740},isMobile:width<500,hasTouch:width<500});
  await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');
  const nav=page.locator('#vsub'),content=page.locator('#content');
  a.equal(await nav.locator('[data-value="Dashboard|Reviewed events"]').count(),0);
  await page.evaluate(()=>go('Settings','Preferences'));
  const tools=nav.locator('details').filter({has:page.locator('[data-value="Settings|Reviewed events"]')});
  await tools.locator('summary').click();await nav.getByRole('button',{name:'Reviewed events',exact:true}).click();
  a.equal(await page.evaluate(()=>currentModule),'Settings');
  a.equal(await content.locator('form:visible').count(),0);
  a.equal(await content.getByText(/Alpha cycle/).count(),0,'historical reference is not duplicated');
  a.deepEqual(await content.locator('[data-vdetails^="v5review-"] > summary').allTextContents(),[
   'Trainer / gym victories (0)','Raid outcomes (0)','Local sighting reports (0)','Historical Pokédex evidence (0)','Berry actions and existing crop timers',
  ]);
  const report=content.locator('[data-vdetails="v5review-report"]');
  await report.locator('summary').click();
  await report.locator('form [name=label]').fill('Synthetic report');
  await report.locator('form [name=area]').fill('Synthetic area');
  await report.locator('form [name=confirmed]').check();
  await report.getByRole('button',{name:'Save local report',exact:true}).click();
  a.equal(await page.evaluate(()=>V().drafts.eventHubV5.reports.length),1);
  a.equal(await page.evaluate(()=>V().drafts.eventHubV5.reports[0].expiresAt),null);
  await page.evaluate(()=>go('Dashboard','Reviewed events'));
  a.equal(await page.evaluate(()=>sub),'Reviewed events');
  a.equal(await content.getByText('Local sighting reports (1)',{exact:true}).count(),1);
  a.equal(await report.getByText('Alpha · Synthetic report',{exact:true}).count(),1);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.deepEqual(errors,[]);await page.close();console.log('Reviewed events tools passed at '+width+'px');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
