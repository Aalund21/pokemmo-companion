/* Native compact destination and route-step maps. Synthetic local terrain and reports. */
'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{image}=require('./guide-arrival-expansion-fixtures.cjs');
const username='beta',password='synthetic-fly-route-map',server=createServer({username,password}),release='a'.repeat(64),code='IPKE';
(async()=>{let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true});
  for(const width of [320,390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username,password}});try{
    const page=await ctx.newPage();page.setDefaultTimeout(60000);const external=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
     const u=new URL(r.request().url());
     if(u.origin===origin&&u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
     if(u.origin===origin&&u.pathname==='/api/incremental-map/v1/current/IPKE')return r.fulfill({json:{schema:1,region:code,release,payload:{unit:32,names:{117:'Ilex Forest',118:'Azalea Town'},groups:{'Ilex Forest':['117'],'Azalea Town':['118']}}}});
     if(u.origin===origin&&/\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/(117|118)$/.test(u.pathname)){const id=u.pathname.split('/').pop();return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:{bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1,image:'terrain'}],complete_terrain:true,markers:[]},images:{terrain:image},sprites:{}}}});}
     if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\//.test(u.href))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><rect width="30" height="30" fill="#888"/></svg>'});
     if(u.origin!==origin&&!u.href.startsWith('blob:'+origin+'/')){external.push(u.href);return r.abort()}return r.continue();
    });
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',null,{timeout:60000});
    a.equal(await page.evaluate(()=>V5FlyNavigation.openSighting({kind:'alpha',species:'Ariados',region:'Johto',area:'Ilex Forest',observedAt:1,expiresAt:2})),true);
    const destination=page.locator('[data-sighting-directions] details[data-fly-map-preview]');
    await destination.waitFor();a.equal(await destination.locator('iframe').count(),0);
    await destination.locator(':scope > summary').click();
    const frame=destination.locator('iframe');await frame.scrollIntoViewIfNeeded();
    a.equal(await frame.getAttribute('src'),'./unova-local-review.html?region=Johto&area=Ilex+Forest&map=1&report=1');
    await destination.frameLocator('iframe').locator('[data-sighting-ready]').waitFor();
    a.equal(await destination.locator('[data-sighting-destination-map]').getAttribute('href'),'./unova-local-review.html?region=Johto&area=Ilex+Forest');
    await destination.locator(':scope > summary').click();await frame.waitFor({state:'detached'});
    const form=page.locator('form[data-fly-approach="plan"]');
    await form.locator('[name="from"]').selectOption(await page.evaluate(()=>V5PathGraph.key('Johto','Azalea Town')));
    await form.getByRole('button',{name:'Compare walking and Fly routes'}).click();
    await page.getByRole('heading',{name:'Approaches to Ilex Forest'}).waitFor();
    const route=page.locator('details[data-fly-map-preview]').filter({has:page.locator('[data-sighting-route-map]')}).first();
    a.equal(await route.locator('iframe').count(),0);await route.locator(':scope > summary').click();
    await route.locator('iframe').scrollIntoViewIfNeeded();
    a.equal(await route.locator('iframe').getAttribute('src'),'./unova-local-review.html?region=Johto&area=Ilex+Forest&map=1&report=1');
    await route.frameLocator('iframe').locator('[data-sighting-ready]').waitFor();
    a.equal(await route.locator('[data-sighting-route-map]').getAttribute('href'),'./unova-local-review.html?region=Johto&area=Ilex+Forest');
    a.ok(await route.evaluate(el=>el.getBoundingClientRect().width>=el.closest('.fly-route-row').clientWidth-2),'Route map occupies the row width');
    a.equal(await page.locator('#content').getByText(/Area-level references only; not exact tile directions/).isVisible(),true);
    a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    // The ordinary planner receives the same native map route affordance, without implying active sighting.
    a.equal(await page.evaluate(()=>V5FlyNavigation.openTarget('Johto','Ilex Forest')),true);
    await form.getByRole('button',{name:'Compare walking and Fly routes'}).click();
    await page.getByRole('heading',{name:'Approaches to Ilex Forest'}).waitFor();a.equal(await page.locator('[data-sighting-directions]').count(),0);
    a.ok(await page.locator('[data-fly-route-map]').count()>0);
    a.equal(await page.locator('details[data-fly-map-preview] iframe').count(),0);
    // Fly landing is separate from the onward walking maps, and requires confirmed access.
    const plan=async(dest,confirmed)=>{
     await page.evaluate(({dest,confirmed})=>{
      V().drafts.atlasRegionalAccessV5={records:[{region:'Johto',ability:'Fly',acquired:true,confirmed:true}],flyMaps:[]};
      const f=V().drafts.flyApproachV5;f.from=V5PathGraph.key('Johto','Goldenrod City');f.to=V5PathGraph.key('Johto',dest);
      f.departure='yes';f.landings=[{areaId:V5PathGraph.key('Johto','Azalea Town'),state:confirmed?'yes':'unknown'}];f.planned=true;rerender();
     },{dest,confirmed});
     await page.getByRole('heading',{name:'Approaches to '+dest}).waitFor();
    };
    await plan('Ilex Forest',false);
    a.equal(await page.locator('[data-fly-landing-map]').count(),0);
    await plan('Ilex Forest',true);
    const landing=page.locator('details[data-fly-map-preview]').filter({has:page.locator('[data-fly-landing-map]')}).first();
    await landing.waitFor({state:'attached'});
    const parent=landing.locator('..');if(!await parent.evaluate(el=>el.open))await parent.locator(':scope > summary').click();
    a.equal(await landing.locator('iframe').count(),0);
    await landing.locator(':scope > summary').click();
    await landing.locator('iframe').scrollIntoViewIfNeeded();
    a.equal(await landing.locator('iframe').getAttribute('src'),'./unova-local-review.html?region=Johto&area=Azalea+Town&map=1&report=1');
    await landing.frameLocator('iframe').locator('[data-sighting-ready]').waitFor();
    a.equal(await landing.locator('[data-fly-landing-map]').getAttribute('href'),'./unova-local-review.html?region=Johto&area=Azalea+Town');
    await landing.locator(':scope > summary').click();await landing.locator('iframe').waitFor({state:'detached'});
    await plan('Azalea Town',true);
    const zero=page.locator('details[data-fly-map-preview]').filter({has:page.locator('[data-fly-landing-map]')}).first();
    await zero.waitFor({state:'attached'});
    a.equal(await zero.locator('iframe').count(),0);
    a.ok(await zero.locator('..').getByText('No further area travel is needed.',{exact:false}).count());
    a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    a.deepEqual(errors,[]);a.deepEqual(external,[]);
    console.log(width+' PASS native on-demand destination, Fly landing and route-step maps; no provider redirect, no extra frame or false walking claim');
   }finally{await ctx.close()}
  }
 }finally{if(browser)await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
