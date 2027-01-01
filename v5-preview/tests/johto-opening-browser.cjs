'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),{fixture,sourceFixture,key,code,region,area,release}=require('./johto-opening-fixtures.cjs');
const password='synthetic-johto-opening',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(30000);
  const fresh=()=>process.env.JOHTO_OPENING_METADATA?sourceFixture(process.env.JOHTO_OPENING_METADATA):fixture();let f=fresh();
  try{
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
    if(u.pathname==='/johto-opening-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
    if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
    if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
    const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/(\d+)$/)?.[1];
    if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:id==='86'?{[code]:{222:{src:require('./regional-room-appearance-fixtures.cjs').image,w:16,h:16}}}:{}}}});
    return r.continue();
   });
   const progress=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5||[],V().routeChecksV5||{}]));
   const pin=map=>map.locator('[data-guide-objective-pin]'),path=map=>map.locator('[data-guide-reference-path]');
   // A horizontal SVG group can have zero-height geometry even while its
   // nonzero-width dashed stroke renders. Check the actual stroked polyline.
   const drawnLine=async(map)=>{
    const line=path(map).locator('polyline[stroke="#85f7cc"]');await line.waitFor({state:'attached'});
    assert.ok(await line.evaluate(p=>{const css=getComputedStyle(p);return p.getTotalLength()>0&&css.visibility==='visible'&&css.display!=='none'&&css.stroke!=='none'&&parseFloat(css.strokeWidth)>0&&p.getAttribute('stroke-dasharray')==='6 4';}));
   };

   const descend=async(map)=>{
    await pin(map).waitFor();assert.match(await pin(map).getAttribute('aria-label'),/1F/);assert.equal(await path(map).count(),0);
    await map.getByRole('button',{name:/Next guide stair: .*1F/}).press('Enter');
    await map.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).waitFor();assert.equal(await path(map).count(),0);
   };
   const leave=async(map,expectPath=true)=>{
    await map.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).press('Enter');
    await map.getByRole('button',{name:/Next guide exit: .*Professor Elm/}).waitFor();
    if(expectPath)await path(map).waitFor();else assert.equal(await path(map).count(),0);
   };
   const lab=async(map)=>{
    await map.getByRole('button',{name:/Next guide exit: .*Professor Elm/}).press('Enter');
    await map.getByText(/Speak to Professor Elm, then use the marked starter selection machine/).waitFor();await pin(map).waitFor();assert.equal(await path(map).count(),0);
   };
   await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();await page.getByRole('button',{name:'New Game',exact:true}).click();
   await page.locator('#content').getByRole('button',{name:region,exact:true}).click();
   await page.locator('#content').getByRole('heading',{name:'Current area: New Bark Town',exact:true}).waitFor();
   const iframe=page.locator('.guide-map-frame iframe');await iframe.waitFor();
   const q=new URL(await iframe.getAttribute('src'),origin).searchParams;assert.equal(q.get('goal'),key);assert.equal(q.get('storyScene'),'johto-opening');
   const before=await progress(),map=page.frameLocator('.guide-map-frame iframe');
   await descend(map);await leave(map);await lab(map);assert.equal(await progress(),before);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.getByRole('navigation',{name:'Walkthrough pages'}).getByRole('button',{name:'Mark done',exact:true}).click();
   await page.waitForFunction(()=>!new URL(document.querySelector('.guide-map-frame iframe').src).searchParams.has('storyScene'));
   assert.match(await page.locator('.guide-next').innerText(),/Pokégear/i);
   const afterStarter=await progress(),momMap=page.frameLocator('.guide-map-frame iframe'),momQ=new URL(await iframe.getAttribute('src'),origin).searchParams;
   assert.equal(momQ.get('fromGoal'),key);assert.equal(momQ.get('goal'),JSON.stringify(['johto:new-bark-town','items','mom-pokegear']));
   await momMap.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).waitFor();
   assert.equal(await path(momMap).count(),0);await momMap.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).press('Enter');
   await momMap.getByRole('button',{name:/Next guide exit: .*Player’s house 1F/}).waitFor();await path(momMap).waitFor();
   await momMap.getByRole('button',{name:/Next guide exit: .*Player’s house 1F/}).press('Enter');await momMap.getByText(/Talk to Mother for the Pokégear/).waitFor();await pin(momMap).waitFor();assert.equal(await path(momMap).count(),0);assert.equal(await progress(),afterStarter);
   console.log(width,'starter-to-Mother reverse lab doorway and town walk; no automatic Pokégear collection');

   console.log(width,'actual New Game, original stairs, house exit, town path and lab machine reference; map browsing did not mark progress');
   const mark=()=>page.locator('[data-guide-step-tap]').click(),next=async(id)=>{await page.locator('[data-playthrough-open-area="'+id+'"]').click();await page.locator('.guide-map-frame iframe').waitFor();};
   const query=async()=>new URL(await iframe.getAttribute('src'),origin).searchParams;
   await mark();await page.locator('[data-playthrough-open-area="johto:route-29"]').waitFor();
   assert.equal((await query()).get('goal'),JSON.stringify(['johto:new-bark-town','exits','handoff:johto:route-29']));
   const dep=page.frameLocator('.guide-map-frame iframe');await dep.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).waitFor();
   const afterMom=await progress();await dep.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).press('Enter');
   await dep.getByText(/Continue west toward Route 29/).waitFor();await dep.locator('[data-guide-navigation-arrival]').waitFor();assert.equal(await path(dep).count(),0);assert.equal(await progress(),afterMom);
   await next('johto:route-29');await next('johto:cherrygrove-city');
   for(let i=0;i<3;i++){await page.locator('[data-guide-step-tap]').waitFor();await mark();}
   await next('johto:route-30');
   const egg=page.frameLocator('.guide-map-frame iframe');assert.equal((await query()).get('goal'),JSON.stringify(['johto:route-30','items','mystery-egg']));
   await egg.getByRole('button',{name:/Next guide exit: .*Mr. Pokémon/}).waitFor();assert.equal(await path(egg).count(),0);const beforeEgg=await progress();
   await egg.getByRole('button',{name:/Next guide exit: .*Mr. Pokémon/}).press('Enter');await egg.getByText(/Speak to Mr. Pokémon to receive the Mystery Egg/).waitFor();await pin(egg).waitFor();assert.equal(await progress(),beforeEgg);assert.equal(await path(egg).count(),0);
   await mark();await page.locator('[data-playthrough-open-area="johto:cherrygrove-city"]').waitFor();
   const ret=page.frameLocator('.guide-map-frame iframe');assert.equal((await query()).get('goal'),JSON.stringify(['johto:route-30','exits','handoff:johto:cherrygrove-city']));
   await ret.getByRole('button',{name:'Next guide exit: Route 30',exact:true}).waitFor();const afterEgg=await progress();await ret.getByRole('button',{name:'Next guide exit: Route 30',exact:true}).press('Enter');
   await ret.getByText(/Continue south toward Cherrygrove City/).waitFor();await ret.locator('[data-guide-navigation-arrival]').waitFor();assert.equal(await path(ret).count(),0);assert.equal(await progress(),afterEgg);
   console.log(width,'Mother exit, Route 29/Cherrygrove handoffs, three explicit city actions, Mystery Egg exterior/house and manual original return door passed');
   await next('johto:cherrygrove-city');await next('johto:route-29');await mark();await next('johto:new-bark-town');
   const elm=page.frameLocator('.guide-map-frame iframe');assert.equal((await query()).get('goal'),JSON.stringify(['johto:new-bark-town','npcs','interaction:johto:new-bark-town:elm']));
   await elm.getByRole('button',{name:/Next guide exit: .*Professor Elm/}).waitFor();const beforeDelivery=await progress();
   await elm.getByRole('button',{name:/Next guide exit: .*Professor Elm/}).press('Enter');await elm.getByText(/Deliver the Mystery Egg to Professor Elm/).waitFor();await pin(elm).waitFor();assert.equal(await path(elm).count(),0);assert.equal(await progress(),beforeDelivery);
   await mark();await page.locator('[data-playthrough-open-area="johto:route-29"]').waitFor();const elmExit=page.frameLocator('.guide-map-frame iframe');await elmExit.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).waitFor();
   await elmExit.getByRole('button',{name:'Next guide exit: New Bark Town',exact:true}).press('Enter');await elmExit.getByText(/Continue west toward Route 29/).waitFor();await elmExit.locator('[data-guide-navigation-arrival]').waitFor();
   await next('johto:route-29');await next('johto:cherrygrove-city');await next('johto:route-30');await next('johto:route-31');
   const violet=page.frameLocator('.guide-map-frame iframe');assert.equal((await query()).get('goal'),JSON.stringify(['johto:route-31','exits','handoff:johto:violet-city']));
   await violet.getByRole('button',{name:/Next guide exit: .*Violet gatehouse/}).waitFor();assert.equal(await path(violet).count(),0);
   await violet.getByRole('button',{name:/Next guide exit: .*Violet gatehouse/}).press('Enter');await violet.getByRole('button',{name:'Next guide exit: Violet City',exact:true}).waitFor();assert.equal(await path(violet).count(),0);
   const beforeViolet=await progress();await violet.getByRole('button',{name:'Next guide exit: Violet City',exact:true}).press('Enter');await violet.getByText(/Original Violet City gate landing/).waitFor();assert.equal(await progress(),beforeViolet);
   await next('johto:violet-city');const tower=page.frameLocator('.guide-map-frame iframe');await pin(tower).waitFor();assert.match(await pin(tower).getAttribute('aria-label'),/Sprout Tower/);await tower.locator('[data-guide-navigation-arrival]').waitFor();assert.equal(await path(tower).count(),0);
   console.log(width,'rival, Elm delivery/exit, return north, Route 31 gatehouse, Violet arrival and Sprout entrance reference passed');
   await next('johto:sprout-tower');const sprout=page.frameLocator('.guide-map-frame iframe'),sproutBefore=await progress();
   for(const label of ['2F','1F','2F','3F']){
    const stair=sprout.getByRole('button',{name:new RegExp('Next guide stair: .*'+label)});await stair.waitFor();await path(sprout).waitFor();await stair.press('Enter');
   }
   await pin(sprout).waitFor();assert.equal(await path(sprout).count(),0);assert.equal(await progress(),sproutBefore);
   await mark();await page.getByText(/Next:.*Flash/i).waitFor();await mark();await page.locator('[data-playthrough-open-area="johto:violet-city"]').waitFor();
   const down=page.frameLocator('.guide-map-frame iframe'),beforeDown=await progress();
   for(const [idx,label] of ['2F','1F','2F','1F'].entries()){
    const stair=down.getByRole('button',{name:new RegExp('Next guide stair: .*'+label)});await stair.waitFor();if(idx)await path(down).waitFor();else assert.equal(await path(down).count(),0);await stair.press('Enter');
   }
   await down.getByRole('button',{name:'Next guide exit: Violet City',exact:true}).waitFor();await path(down).waitFor();await down.getByRole('button',{name:'Next guide exit: Violet City',exact:true}).press('Enter');
   await down.getByText(/Original Sprout Tower doorway in Violet City/).waitFor();await down.locator('[data-guide-navigation-arrival]').waitFor();assert.equal(await progress(),beforeDown);
   await next('johto:violet-city');const gym=page.frameLocator('.guide-map-frame iframe');await gym.getByRole('button',{name:/Next guide exit: .*Gym/}).waitFor();assert.equal(await path(gym).count(),0);
   const beforeGym=await progress();await gym.getByRole('button',{name:/Next guide exit: .*Gym/}).press('Enter');await gym.getByText(/Challenge Falkner after Sprout Tower/).waitFor();await pin(gym).waitFor();assert.equal(await path(gym).count(),0);assert.equal(await progress(),beforeGym);
   console.log(width,'Sprout all four native stair passages, Elder/Flash separate manual marks, reversed repeated floors, Violet Gym doorway and Falkner reference passed');
   if(process.env.JOHTO_OPENING_METADATA){
    await mark();await page.getByText(/Next:.*Egg/i).waitFor();const mart=page.frameLocator('.guide-map-frame iframe');
    assert.equal((await query()).get('goal'),JSON.stringify(['johto:violet-city','items','mart-egg']));assert.equal((await query()).get('fromGoal'),JSON.stringify(['johto:violet-city','trainers','npc:johto:violet-city:gym-leader-falkner']));
    await pin(mart).waitFor();assert.equal(await path(mart).count(),0);let beforeMart=await progress();await mart.getByRole('button',{name:'Open Violet City',exact:true}).press('Enter');
    await mart.getByRole('button',{name:/Open Violet City · Poké Mart/}).waitFor();await drawnLine(mart);await mart.getByRole('button',{name:/Open Violet City · Poké Mart/}).press('Enter');
    await pin(mart).waitFor();await drawnLine(mart);assert.equal(await progress(),beforeMart);
    await mark();await page.locator('[data-playthrough-open-area="johto:route-32"]').waitFor();const exit=page.frameLocator('.guide-map-frame iframe');await exit.getByRole('button',{name:'Next guide exit: Violet City',exact:true}).waitFor();await drawnLine(exit);
    const afterMart=await progress();await exit.getByRole('button',{name:'Next guide exit: Violet City',exact:true}).press('Enter');await exit.getByText(/Continue south toward Route 32/).waitFor();await exit.locator('[data-guide-navigation-arrival]').waitFor();assert.equal(await progress(),afterMart);
    console.log(width,'Falkner completed, source Gym-to-Mart street path and assistant approach, separate Egg mark, exact Mart exit with source indoor walk passed');
    await next('johto:route-32');const road=page.frameLocator('.guide-map-frame iframe');await pin(road).waitFor();assert.match(await pin(road).getAttribute('aria-label'),/Union Cave/);
    await next('johto:union-cave');const cave=page.frameLocator('.guide-map-frame iframe');await pin(cave).waitFor();assert.match(await pin(cave).getAttribute('aria-label'),/Route 33/);await cave.locator('[data-guide-navigation-arrival]').waitFor();assert.equal(await path(cave).count(),0);
    await next('johto:route-33');await next('johto:azalea-town');const kurt=page.frameLocator('.guide-map-frame iframe');assert.equal((await query()).get('goal'),JSON.stringify(['johto:azalea-town','npcs','interaction:johto:azalea-town:kurt']));
    await kurt.getByRole('button',{name:/Next guide exit: .*Kurt’s house/}).waitFor();const beforeKurt=await progress();await kurt.getByRole('button',{name:/Next guide exit: .*Kurt’s house/}).press('Enter');await kurt.getByText(/Speak to Kurt about the Slowpoke Well/).waitFor();await pin(kurt).waitFor();assert.equal(await progress(),beforeKurt);
    await mark();await page.locator('[data-playthrough-open-area="johto:slowpoke-well"]').waitFor();const well=page.frameLocator('.guide-map-frame iframe');await well.getByRole('button',{name:'Next guide exit: Azalea Town',exact:true}).waitFor();const afterKurt=await progress();
    await well.getByRole('button',{name:'Next guide exit: Azalea Town',exact:true}).press('Enter');await well.getByRole('button',{name:/Next guide exit: .*Slowpoke Well/}).waitFor();assert.equal(await path(well).count(),0);
    await well.getByRole('button',{name:/Next guide exit: .*Slowpoke Well/}).press('Enter');await well.getByText(/Original entrance to Slowpoke Well/).waitFor();assert.equal(await progress(),afterKurt);
    console.log(width,'Route 32/Union Cave distinct doors, Route 33, Kurt story (not Fast Ball), reciprocal home exit and original Slowpoke Well entrance passed');
    await next('johto:slowpoke-well');const rescue=page.frameLocator('.guide-map-frame iframe');await rescue.getByRole('button',{name:/Next guide stair: .*B1F/}).waitFor();await drawnLine(rescue);
    const beforeRocket=await progress();await rescue.getByRole('button',{name:/Next guide stair: .*B1F/}).press('Enter');await rescue.getByText(/After speaking with Kurt, defeat the Team Rocket group/).waitFor();assert.equal(await progress(),beforeRocket);
    for(let i=0;i<3;i++){await page.locator('[data-guide-step-tap]').waitFor();await mark();}
    await page.getByText(/Next:.*Proton/i).waitFor();await pin(rescue).waitFor();await mark();
    await page.locator('[data-playthrough-open-area="johto:azalea-town"]').waitFor();const wellReturn=page.frameLocator('.guide-map-frame iframe');
    await wellReturn.getByRole('button',{name:/Next guide stair: .*Entrance/}).waitFor();assert.equal(await path(wellReturn).count(),0);const afterRocket=await progress();
    await wellReturn.getByRole('button',{name:/Next guide stair: .*Entrance/}).press('Enter');await wellReturn.getByRole('button',{name:'Next guide exit: Azalea Town',exact:true}).waitFor();await drawnLine(wellReturn);
    await wellReturn.getByRole('button',{name:'Next guide exit: Azalea Town',exact:true}).press('Enter');await wellReturn.getByText(/Original Slowpoke Well doorway in Azalea Town/).waitFor();assert.equal(await progress(),afterRocket);
    console.log(width,'Well stair from original entrance, three distinct Rocket marks plus Proton, exact reverse stairs and original Azalea landing passed');
    await next('johto:azalea-town');const bug=page.frameLocator('.guide-map-frame iframe');assert.equal((await query()).get('goal'),JSON.stringify(['johto:azalea-town','trainers','npc:johto:azalea-town:gym-leader-bugsy']));
    await bug.getByRole('button',{name:/Next guide exit: .*Gym entrance/}).waitFor();const beforeBugsy=await progress();assert.equal(await path(bug).count(),0);
    await bug.getByRole('button',{name:/Next guide exit: .*Gym entrance/}).press('Enter');await bug.getByRole('button',{name:'Next guide exit: Azalea Town · Gym',exact:true}).waitFor();assert.equal(await path(bug).count(),0);
    await bug.getByRole('button',{name:'Next guide exit: Azalea Town · Gym',exact:true}).press('Enter');await bug.getByText(/Challenge Bugsy after navigating the Gym puzzle/).waitFor();await pin(bug).waitFor();assert.equal(await path(bug).count(),0);assert.equal(await progress(),beforeBugsy);
    await mark();await page.getByText(/Next:.*Silver/i).waitFor();
    console.log(width,'Bugsy town entrance and two separately marked native Gym rooms, explicit leader victory and next Silver objective passed, no fake puzzle path');
    const silver=page.frameLocator('.guide-map-frame iframe');await silver.getByRole('button',{name:/Next guide exit: .*Gym entrance/}).waitFor();const beforeSilver=await progress();assert.equal(await path(silver).count(),0);
    await silver.getByRole('button',{name:/Next guide exit: .*Gym entrance/}).press('Enter');await silver.getByRole('button',{name:'Next guide exit: Azalea Town',exact:true}).waitFor();
    await silver.getByRole('button',{name:'Next guide exit: Azalea Town',exact:true}).press('Enter');await silver.getByText(/Look for the red-haired Rival Silver/).waitFor();await pin(silver).waitFor();assert.equal(await path(silver).count(),0);assert.equal(await progress(),beforeSilver);
    await mark();await page.locator('[data-playthrough-open-area="johto:ilex-forest"]').waitFor();const forest=page.frameLocator('.guide-map-frame iframe');
    await forest.getByRole('button',{name:/Next guide exit: .*Ilex Forest gatehouse/}).waitFor();const afterSilver=await progress();assert.equal(await path(forest).count(),0);
    await forest.getByRole('button',{name:/Next guide exit: .*Ilex Forest gatehouse/}).press('Enter');await forest.getByRole('button',{name:/Next guide exit: .*Ilex Forest/}).waitFor();await drawnLine(forest);
    await forest.getByRole('button',{name:/Next guide exit: .*Ilex Forest/}).press('Enter');await forest.getByText(/Original Ilex Forest entrance/).waitFor();assert.equal(await progress(),afterSilver);
    console.log(width,'Bugsy reverse Gym doors, Silver moving reference without guessed path, exact original Ilex gate and gatehouse walk passed');
    await next('johto:ilex-forest');const birds=page.frameLocator('.guide-map-frame iframe');
    assert.equal((await query()).get('goal'),JSON.stringify(['johto:ilex-forest','items','cut']));
    await birds.getByText(/Recover both Farfetch’d using the guide’s puzzle instructions/).waitFor();
    await birds.locator('[data-guide-navigation-arrival]').waitFor();await pin(birds).waitFor();assert.equal(await path(birds).count(),0);
    await mark();await page.locator('[data-playthrough-open-area="johto:route-34"]').waitFor();const north=page.frameLocator('.guide-map-frame iframe');
    await north.getByRole('button',{name:/Next guide exit: .*Route 34 · Ilex Forest gatehouse/}).waitFor();await north.getByText(/use a permitted field Cut action/).waitFor();assert.equal(await path(north).count(),0);const afterCut=await progress();
    await north.getByRole('button',{name:/Next guide exit: .*Route 34 · Ilex Forest gatehouse/}).press('Enter');await north.getByRole('button',{name:'Next guide exit: Route 34',exact:true}).waitFor();await drawnLine(north);
    await north.getByRole('button',{name:'Next guide exit: Route 34',exact:true}).press('Enter');await north.getByText(/Original Route 34 gatehouse landing/).waitFor();assert.equal(await progress(),afterCut);
    console.log(width,'Ilex original arrival and post-puzzle gift cue, no guessed Farfetch’d route, explicit Cut mark and independent north gatehouse path passed');
    await next('johto:route-34');await next('johto:goldenrod-city');const radio=page.frameLocator('.guide-map-frame iframe');
    assert.equal((await query()).get('goal'),JSON.stringify(['johto:goldenrod-city','items','radio']));
    await pin(radio).waitFor();await radio.getByRole('button',{name:/Open Radio Tower · 1F/}).waitFor();const beforeRadio=await progress();await radio.getByRole('button',{name:/Open Radio Tower · 1F/}).press('Enter');await pin(radio).waitFor();assert.equal(await progress(),beforeRadio);
    await mark();await page.getByText(/Next:.*Whitney/i).waitFor();const whitney=page.frameLocator('.guide-map-frame iframe');await whitney.getByRole('button',{name:'Open Goldenrod City',exact:true}).waitFor();
    await whitney.getByRole('button',{name:'Open Goldenrod City',exact:true}).press('Enter');await whitney.getByRole('button',{name:/Open Goldenrod City · Gym/}).waitFor();await whitney.getByRole('button',{name:/Open Goldenrod City · Gym/}).press('Enter');await pin(whitney).waitFor();
    await mark();await page.getByText(/Next:.*badge/i).waitFor();await mark();await page.getByText(/Next:.*SquirtBottle/i).waitFor();
    const flower=page.frameLocator('.guide-map-frame iframe');await flower.getByRole('button',{name:'Open Goldenrod City',exact:true}).waitFor();await flower.getByRole('button',{name:'Open Goldenrod City',exact:true}).press('Enter');await flower.getByRole('button',{name:/Open .*Flower Shop/}).waitFor();await flower.getByRole('button',{name:/Open .*Flower Shop/}).press('Enter');await pin(flower).waitFor();await mark();
    await page.locator('[data-playthrough-open-area="johto:route-35"]').waitFor();const parkRoad=page.frameLocator('.guide-map-frame iframe');const afterSquirt=await progress();
    await parkRoad.getByRole('button',{name:'Next guide exit: Goldenrod City',exact:true}).waitFor();await parkRoad.getByRole('button',{name:'Next guide exit: Goldenrod City',exact:true}).press('Enter');
    await parkRoad.getByRole('button',{name:/Next guide exit: .*Route 35.*gatehouse/}).waitFor();await parkRoad.getByRole('button',{name:/Next guide exit: .*Route 35.*gatehouse/}).press('Enter');
    await parkRoad.getByRole('button',{name:'Next guide exit: Route 35',exact:true}).waitFor();await drawnLine(parkRoad);await parkRoad.getByRole('button',{name:'Next guide exit: Route 35',exact:true}).press('Enter');await parkRoad.getByText(/Original Goldenrod City north gate landing/).waitFor();assert.equal(await progress(),afterSquirt);
    await next('johto:route-35');const park=page.frameLocator('.guide-map-frame iframe');await park.getByRole('button',{name:/Next guide exit: .*National Park.*gatehouse/}).waitFor();await park.getByRole('button',{name:/Next guide exit: .*National Park.*gatehouse/}).press('Enter');
    await park.getByRole('button',{name:/Next guide exit: .*National Park.*Regular park/}).waitFor();await drawnLine(park);await park.getByRole('button',{name:/Next guide exit: .*National Park.*Regular park/}).press('Enter');await park.getByText(/Original National Park southern gate landing/).waitFor();
    await next('johto:national-park');const east=page.frameLocator('.guide-map-frame iframe');await east.getByRole('button',{name:/Next guide exit: .*Route 36.*National Park gatehouse/}).waitFor();await east.getByRole('button',{name:/Next guide exit: .*Route 36.*National Park gatehouse/}).press('Enter');
    await east.getByRole('button',{name:'Next guide exit: Route 36',exact:true}).waitFor();await drawnLine(east);await east.getByRole('button',{name:'Next guide exit: Route 36',exact:true}).press('Enter');await east.getByText(/Original Route 36 west gate landing/).waitFor();const evidenceOnly=s=>{const [challenge,history,checks]=JSON.parse(s);return JSON.stringify([challenge.run,history,checks]);};assert.equal(evidenceOnly(await progress()),evidenceOnly(afterSquirt),'explicit area selection must not record completions');
    assert.ok(await page.locator('[data-playthrough-open-area="johto:route-36"]').getAttribute('data-guide-arrival'));await next('johto:route-36');assert.equal((await query()).get('arrivalFrom'),'National Park');assert.equal((await query()).get('navigationArrival'),'1');assert.equal((await query()).get('goal'),JSON.stringify(['johto:route-36','npcs','interaction:johto:route-36:sudowoodo-roadblock']));
    console.log(width,'Goldenrod radio, Whitney victory and separate badge, SquirtBottle gift, three original north/park gate corridors, and Sudowoodo objective passed');
    const tree=page.frameLocator('.guide-map-frame iframe');await tree.locator('[data-guide-navigation-arrival]').waitFor();await pin(tree).waitFor();assert.equal(await path(tree).count(),0);
    await mark();await next('johto:route-37');await next('johto:ecruteak-city');const theater=page.frameLocator('.guide-map-frame iframe');
    await theater.getByRole('button',{name:/Open .*Dance Theater/}).waitFor();const beforeRocketTheater=await progress();
    await theater.getByRole('button',{name:/Open .*Dance Theater/}).press('Enter');await theater.getByText(/Enter the Dance Theater and confront the Rocket Grunt/).waitFor();await theater.locator('[data-guide-scene-appearance]').waitFor();assert.equal(await theater.locator('[data-guide-temporary-story-npc]').count(),0,'original Rocket and another scripted actor share a source tile; show appearance preview, never an overlapping staging pin');assert.equal(await path(theater).count(),0);assert.equal(await progress(),beforeRocketTheater);
    await mark();await page.getByText(/Next:.*Surf/i).waitFor();const surf=page.frameLocator('.guide-map-frame iframe');await pin(surf).waitFor();assert.equal(await path(surf).count(),0);await mark();
    await page.locator('[data-playthrough-open-area="johto:burned-tower"]').waitFor();const burned=page.frameLocator('.guide-map-frame iframe');const beforeBurned=await progress();
    await burned.getByRole('button',{name:'Next guide exit: Ecruteak City',exact:true}).waitFor();await burned.getByRole('button',{name:'Next guide exit: Ecruteak City',exact:true}).press('Enter');await burned.getByRole('button',{name:/Next guide exit: .*Burned Tower · 1F/}).waitFor();assert.equal(await path(burned).count(),0);
    await burned.getByRole('button',{name:/Next guide exit: .*Burned Tower · 1F/}).press('Enter');await burned.getByText(/Original Burned Tower entrance landing/).waitFor();assert.equal(await progress(),beforeBurned);
    await next('johto:burned-tower');const rivalTower=page.frameLocator('.guide-map-frame iframe');await rivalTower.locator('[data-guide-navigation-arrival]').waitFor();await pin(rivalTower).waitFor();assert.equal(await path(rivalTower).count(),0);
    console.log(width,'Sudowoodo map reference, Ecruteak theater entrance, separate Rocket and Surf marks, exact Burned Tower arrival and moving Silver cue passed');
    await mark();const beasts=page.frameLocator('.guide-map-frame iframe');await beasts.getByRole('button',{name:/Next guide stair: .*B1F/}).waitFor();const afterTowerSilver=await progress();
    await beasts.getByRole('button',{name:/Next guide stair: .*B1F/}).press('Enter');await beasts.getByText(/Approach the three legendary beasts/).waitFor();await pin(beasts).waitFor();assert.equal(await path(beasts).count(),0);assert.equal(await progress(),afterTowerSilver);
    await mark();const towerReturn=page.frameLocator('.guide-map-frame iframe');await towerReturn.getByRole('button',{name:/Next guide stair: .*1F/}).waitFor();const afterBeasts=await progress();
    await towerReturn.getByRole('button',{name:/Next guide stair: .*1F/}).press('Enter');await towerReturn.getByRole('button',{name:'Next guide exit: Ecruteak City',exact:true}).waitFor();await towerReturn.getByRole('button',{name:'Next guide exit: Ecruteak City',exact:true}).press('Enter');await towerReturn.getByText(/Original Burned Tower doorway in Ecruteak/).waitFor();assert.equal(await progress(),afterBeasts);
    await next('johto:ecruteak-city');const morty=page.frameLocator('.guide-map-frame iframe');await morty.getByRole('button',{name:/Next guide exit: .*Gym/}).waitFor();await morty.getByRole('button',{name:/Next guide exit: .*Gym/}).press('Enter');await morty.getByText(/Challenge Morty after following the Gym puzzle instructions/).waitFor();await pin(morty).waitFor();assert.equal(await path(morty).count(),0);
    console.log(width,'Silver, separate original beast group scene and tower return through stairs, door and Morty Gym approach passed without recording travel');
    await mark();const west=page.frameLocator('.guide-map-frame iframe');await west.getByRole('button',{name:'Next guide exit: Ecruteak City',exact:true}).waitFor();const afterMorty=await progress();
    await west.getByRole('button',{name:'Next guide exit: Ecruteak City',exact:true}).press('Enter');await west.getByRole('button',{name:/Next guide exit: .*Route 38/}).waitFor();await west.getByRole('button',{name:/Next guide exit: .*Route 38/}).press('Enter');await west.getByRole('button',{name:'Next guide exit: Route 38',exact:true}).waitFor();await drawnLine(west);
    await west.getByRole('button',{name:'Next guide exit: Route 38',exact:true}).press('Enter');await west.getByText(/Original Route 38 east gate landing/).waitFor();assert.equal(await progress(),afterMorty);
    console.log(width,'Morty victory and original Gym exit, west gatehouse and nine-tile gate interior walk toward Olivine passed');









   }




   const open=async(mutate,params={region,area,guide:'1',goal:key,storyScene:'johto-opening'})=>{
    f=fresh();mutate?.(f);const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams(params);
    await page.goto(origin+'/johto-opening-host.html');await page.locator('iframe').evaluate((el,src)=>el.src=src,u.href);return page.frameLocator('iframe');
   };
   const stale=await open(f=>f.sections['64'].markers.find(x=>x.key==='w0').target_warp=99);await stale.getByText(/Start upstairs in your home/).waitFor();assert.equal(await pin(stale).count(),0);assert.equal(await path(stale).count(),0);
   const bad=await open(f=>f.sections['63'].markers.find(x=>x.key==='w0').arrival=[695,395]);await pin(bad).waitFor();await bad.getByRole('button',{name:/Next guide stair: .*1F/}).press('Enter');await bad.getByText(/The next original connection is unavailable/).waitFor();assert.equal(await pin(bad).count(),0);
   const noGrid=await open(f=>delete f.sections['60'].walkGrid);await descend(noGrid);await leave(noGrid,false);await lab(noGrid);
   const badActor=await open(f=>f.sections['61'].markers.find(x=>x.key==='b9').script=99);await descend(badActor);await leave(badActor);await badActor.getByRole('button',{name:/Next guide exit: .*Professor Elm/}).press('Enter');await badActor.getByText(/The next original connection is unavailable/).waitFor();assert.equal(await pin(badActor).count(),0);
   const prior=await open(null,{region,area,guide:'1',goal:key,storyScene:'johto-opening',hasPrior:'1'});await prior.locator('svg rect[fill="#354550"]').first().waitFor();assert.equal(await prior.getByText(/Go downstairs using the marked staircase/).count(),0);
   assert.deepEqual(errors,[]);console.log(width,'stale door/marker, absent grid and prior progress guard passed');
  }finally{await context.close()}
 }}finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
