/* Synthetic dashboard roster art and public-feed-shaped data only. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-dashboard-only',server=createServer({password});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},timezoneId:'America/Chicago',httpCredentials:{username:'beta',password}});
  const page=await ctx.newPage();
  const errors=[],remote=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  const now=new Date('2026-12-31T17:00:00Z');await page.clock.setFixedTime(now);
  await page.route('**/*',route=>{
   const url=route.request().url();
   if(url===origin+'/api/discord-world-feed')return route.fulfill({json:{enabled:true,status:{rotation:{last:now.valueOf()}},reports:[{id:'123456789012345678',kind:'rotation',observedAt:now.valueOf(),expiresAt:now.valueOf()+3600000,sections:[{name:'Altering Cave',value:'Ghost'},{name:'Legendary Roamers',value:'Synthetic stale roamer string'}]}]}});
   if(url.startsWith(origin+'/'))return route.continue();
   if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/(144|145|243|244)\.png$/.test(url))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><circle cx="18" cy="18" r="12"/></svg>'});
   remote.push(url);return route.abort();
  });
  await page.goto(origin);
  await page.waitForFunction(()=>v5ReadState.status==='ready');
  const content=page.locator('#content'),roam=content.locator('[data-dashboard-roamers]');
  assert.equal(await roam.count(),1);
  assert.equal(await roam.getAttribute('data-dashboard-roamers'),'2026-12');
  assert.deepEqual(await roam.locator('[data-roamer-region] b').allTextContents(),['Articuno · Kanto','Raikou · Johto']);
  assert.deepEqual(await roam.locator('time').evaluateAll(xs=>xs.map(x=>x.dateTime)),['2026-12-31','2026-12-31']);
  for(const id of [144,243])await roam.locator('img[src$="/'+id+'.png"]').waitFor();
  assert.equal(await roam.locator('[data-countdown]').count(),0);
  assert.doesNotMatch(await content.innerText(),/Set up your local reference library|Gameplay reference — resume reviewed context|v5 development preview|Continue adventure/);
  assert.match(await roam.innerText(),/Exact rollover time isn’t verified/);
  await content.getByRole('button',{name:'Refresh now',exact:true}).click();
  await content.getByText('Altering Cave',{exact:true}).waitFor();
  assert.equal(await content.getByText('Synthetic stale roamer string',{exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await roam.getByRole('button',{name:'View calendar',exact:true}).click();
  await page.locator('[data-cal-track="roamer"]').waitFor();
  await page.getByRole('button',{name:/Articuno · Kanto · December 2026/}).waitFor();
  await page.evaluate(()=>go('World','Sightings'));
  await content.getByText('Synthetic stale roamer string',{exact:true}).waitFor();
  await page.evaluate(()=>go('Settings','Import center'));
  await content.getByText('Set up your local reference library',{exact:true}).waitFor();
  await page.evaluate(()=>go('Settings','Offline log review'));
  await content.getByText('Gameplay reference — resume reviewed context',{exact:true}).waitFor();
  await page.clock.setFixedTime(new Date('2027-01-01T18:00:00Z'));
  await page.evaluate(()=>{V().ui.externalArtworkV5=false;go('Dashboard','Overview')});
  assert.deepEqual(await roam.locator('[data-roamer-region] b').allTextContents(),['Zapdos · Kanto','Entei · Johto']);
  assert.deepEqual(await roam.locator('time').evaluateAll(xs=>xs.map(x=>x.dateTime)),['2027-01-31','2027-01-31']);
  assert.equal(await roam.locator('img').count(),0,'Artwork opt-out keeps names and dates without remote sprites');
  assert.deepEqual(errors,[]);
  assert.deepEqual(remote,[]);
  console.log('Dashboard roamers passed '+width+' px');
  await ctx.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
