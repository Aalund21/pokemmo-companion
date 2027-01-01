'use strict';
if(!process.env.SINNOH_SOURCE_METADATA){console.log('Approved original metadata not supplied; optional Sinnoh browser test skipped.');process.exit(0)}
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),L=require('../beta-map-content-links.cjs');
const release='d'.repeat(64),code='CPUE',password='synthetic-sinnoh-boundary',server=createServer({password});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});try{for(const width of [390,1280]){
 const d=require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE,directory={unit:32,names:d.names,groups:d.groups},sections=structuredClone(d.sections),context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage();
 for(const [id,s] of Object.entries(sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation(code,id,m));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
 if(u.pathname==='/host')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><iframe style="border:0;width:100%;height:750px"></iframe>'});
 if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
 if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:directory}});
 const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/(\d+)$/)?.[1];if(id&&sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:sections[id],images:{},sprites:{}}}});return r.continue()});
 const open=async(area,goal,extra={})=>{await page.goto(origin+'/host');const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams({region:'Sinnoh',area,guide:'1',goal:JSON.stringify(goal),...extra});await page.locator('iframe').evaluate((el,src)=>el.src=src,u.href);return page.frameLocator('iframe')};

 const twin=['sinnoh:twinleaf-town','exits','handoff:sinnoh:route-201'],verity=['sinnoh:route-201','exits','handoff:sinnoh:verity-lakefront'],sandgem=['sinnoh:route-201','exits','handoff:sinnoh:sandgem-town'],north=['sinnoh:route-202','exits','handoff:sinnoh:jubilife-city'];
 const home=await open('Twinleaf Town',twin);await home.locator('[data-guide-sinnoh-boundary]').waitFor();assert.equal(await home.locator('[data-guide-reference-path]').count(),0);
 const lake=await open('Route 201',verity,{arrivalFrom:'Twinleaf Town',arrivalGoal:JSON.stringify(twin),navigationArrival:'1'});await lake.locator('[data-guide-sinnoh-arrival]').waitFor();await lake.getByText(/Multiple original candidate lanes/).waitFor();assert.equal(await lake.locator('[data-guide-sinnoh-candidate]').count(),3);assert.equal(await lake.locator('[data-guide-reference-path]').count(),0);
 const east=await open('Route 201',sandgem,{arrivalFrom:'Twinleaf Town',arrivalGoal:JSON.stringify(twin),navigationArrival:'1'});await east.getByText(/compatible clear seam is unavailable/).waitFor();assert.equal(await east.locator('[data-guide-sinnoh-boundary]').count(),0);
 const jubi=await open('Route 202',north,{arrivalFrom:'Sandgem Town',arrivalGoal:JSON.stringify(['sinnoh:sandgem-town','exits','handoff:sinnoh:route-202']),navigationArrival:'1'});await jubi.locator('[data-guide-sinnoh-arrival]').waitFor();assert.equal(await jubi.locator('[data-guide-reference-path]').count(),0);
 const homeId='sinnoh:twinleaf-town',roadId='sinnoh:route-201',barryGoal=[homeId,'npcs','interaction:sinnoh:twinleaf-town:barry-home'],momGoal=[homeId,'items','running-shoes'],parcelGoal=[homeId,'rooms','sinnoh-parcel'],starterGoal=[roadId,'npcs','interaction:sinnoh:route-201:rowan-starter-briefcase'],returnGoal=[roadId,'exits','handoff:sinnoh:twinleaf-town'];
 const barryView=await open('Twinleaf Town',barryGoal,{storyScene:'sinnoh-opening'});
 const next=async(f,pattern)=>{const control=f.getByRole('button',{name:pattern});await control.waitFor();await control.click();};
 await next(barryView,/Next guide exit: Twinleaf Town · Player.s house 1F/);
 await next(barryView,/Next guide exit: Twinleaf Town$/);
 await next(barryView,/Next guide exit: Twinleaf Town · Rival.s house 1F/);
 await next(barryView,/Next guide exit: Twinleaf Town · Rival.s house 2F/);
 await barryView.getByText(/Find Barry and complete the actual conversation/).waitFor();
 const reverseView=await open('Twinleaf Town',twin,{fromGoal:JSON.stringify(barryGoal),hasPrior:'1'});
 await next(reverseView,/Next guide exit: Twinleaf Town · Rival.s house 1F/);
 await next(reverseView,/Next guide exit: Twinleaf Town$/);
 await reverseView.locator('[data-guide-sinnoh-arrival]').waitFor();await reverseView.locator('[data-guide-sinnoh-boundary]').waitFor();
 for(const goal of [momGoal,parcelGoal]){const giftView=await open('Twinleaf Town',goal,{arrivalFrom:'Route 201',arrivalGoal:JSON.stringify(returnGoal),navigationArrival:'1'});await giftView.locator('[data-guide-sinnoh-arrival]').waitFor();await next(giftView,/Next guide exit: Twinleaf Town · Player.s house 1F/);await giftView.getByText(goal===momGoal?/Speak to Mom and confirm the actual/:/Parcel.*Barry.s mother|Barry.s mother.*Parcel/).waitFor();}
 const starterView=await open('Route 201',starterGoal,{arrivalFrom:'Twinleaf Town',arrivalGoal:JSON.stringify(twin),navigationArrival:'1'});await starterView.locator('[data-guide-sinnoh-arrival]').waitFor();assert.equal(await starterView.locator('[data-guide-reference-path]').count(),0);
 const sandgemId='sinnoh:sandgem-town',rowanGoal=[sandgemId,'items','rowan-dex'],rowanExit=[sandgemId,'exits','handoff:sinnoh:route-201'];
 const rowanView=await open('Sandgem Town',rowanGoal,{arrivalFrom:'Route 201',arrivalGoal:JSON.stringify(sandgem),navigationArrival:'1'});
 await next(rowanView,/Next guide exit: Sandgem Town · Pokémon Research Lab/);await rowanView.getByText(/Speak to Professor Rowan and confirm the actual Pokédex gift/).waitFor();
 const rowanReturn=await open('Sandgem Town',rowanExit,{fromGoal:JSON.stringify(rowanGoal),hasPrior:'1'});
 await next(rowanReturn,/Next guide exit: Sandgem Town$/);await rowanReturn.locator('[data-guide-sinnoh-arrival]').waitFor();assert.equal(await rowanReturn.locator('[data-guide-reference-path]').count(),0);
 console.log(width,'Sandgem original lab doorway and reverse departure passed');
 const lakefrontId='sinnoh:verity-lakefront',lakeId='sinnoh:lake-verity',lakeIn=[lakefrontId,'exits','handoff:sinnoh:lake-verity'],lakeOut=[lakeId,'exits','handoff:sinnoh:verity-lakefront'],lakeScene=[lakeId,'rooms','sinnoh-lake-intro'],lakeRoad=[lakefrontId,'exits','handoff:sinnoh:route-201'];
 const lakeGateView=await open('Verity Lakefront',lakeIn,{arrivalFrom:'Route 201',arrivalGoal:JSON.stringify(verity),navigationArrival:'1'});await lakeGateView.locator('[data-guide-sinnoh-lake-gate]').first().waitFor();assert.equal(await lakeGateView.locator('[data-guide-sinnoh-lake-gate]').count(),2);assert.equal(await lakeGateView.locator('[data-guide-reference-path]').count(),0);
 const lakeSceneView=await open('Lake Verity',lakeScene,{arrivalFrom:'Verity Lakefront',arrivalGoal:JSON.stringify(lakeIn),navigationArrival:'1'});await lakeSceneView.locator('[data-guide-sinnoh-lake-gate]').first().waitFor();assert.equal(await lakeSceneView.locator('[data-guide-sinnoh-lake-gate]').count(),2);await lakeSceneView.getByText(/Original potential arrival tiles shown/).waitFor();
 const lakeExitView=await open('Lake Verity',lakeOut,{fromGoal:JSON.stringify(lakeScene),hasPrior:'1'});await lakeExitView.locator('[data-guide-sinnoh-lake-gate]').first().waitFor();assert.equal(await lakeExitView.locator('[data-guide-sinnoh-lake-gate]').count(),2);assert.equal(await lakeExitView.locator('[data-guide-reference-path]').count(),0);
 const lakeBackView=await open('Verity Lakefront',lakeRoad,{arrivalFrom:'Lake Verity',arrivalGoal:JSON.stringify(lakeOut),navigationArrival:'1'});await lakeBackView.locator('[data-guide-sinnoh-lake-gate]').first().waitFor();assert.equal(await lakeBackView.locator('[data-guide-sinnoh-lake-gate]').count(),2);assert.equal(await lakeBackView.locator('[data-guide-reference-path]').count(),0);
 console.log(width,'Lake Verity candidate entry and first-scene return maps passed');
 console.log(width,'Twinleaf original bedroom, rival house, reverse doorways and return gifts passed');
 console.log(width,'Sinnoh actual original seam, selected arrival and ambiguous/unavailable lane safeguards passed');await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
