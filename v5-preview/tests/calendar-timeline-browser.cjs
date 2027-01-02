/* Synthetic local clock and calendar data; no calls to game services. */
const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-calendar-test-only',server=createServer({password}),engine=process.env.V5_CALENDAR_TEST_ENGINE||'chromium';
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'&&process.env.WEBKIT_EXECUTABLE?{executablePath:process.env.WEBKIT_EXECUTABLE}:{});
 const now=Date.parse('2026-12-08T17:00:00Z');
 async function fits(locator,label){
  a.equal(await locator.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollLeft===0),true,label);
 }
 async function fitsForm(dialog){
  await fits(dialog,'Dialog must not scroll sideways');
  a.deepEqual(await dialog.evaluate(el=>{
   const r=el.getBoundingClientRect(),s=getComputedStyle(el),left=r.left+parseFloat(s.paddingLeft),right=r.right-parseFloat(s.paddingRight);
   return [...el.querySelectorAll('header,form,input,select,summary,button')].filter(x=>x.getClientRects().length).filter(x=>{
    const b=x.getBoundingClientRect();return b.left<left-1||b.right>right+1;
   }).map(x=>x.tagName+':'+(x.name||x.textContent.trim()));
  }),[],'All dialog content must fit between the left and right padding');
 }
 async function tapBackdrop(page,dialog,width){
  const box=await dialog.boundingBox(),x=box.x+box.width/2,y=box.y/2;
  a.ok(y>0,'Expected a visible backdrop above the dialog');
  if(width<500)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  await dialog.waitFor({state:'hidden'});
 }
 try{for(const width of engine==='webkit'?[320,390]:[320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:780},isMobile:width<500,hasTouch:width<500,timezoneId:'America/Chicago',httpCredentials:{username:'beta',password}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.clock.setFixedTime(new Date(now));
  await page.route('**/*',r=>{
   const u=r.request().url();
   if(u===origin+'/api/discord-world-feed')return r.fulfill({json:{enabled:true,status:{alpha:{last:now,supported:true,configured:true},swarm:{last:now},pheno:{last:now}},reports:[
    {id:'123456789012345678',kind:'alpha',title:'Fixture Alpha',species:'Qwilfish',area:'Guidance Chamber',region:'Unova',hm:'Strength, Surf',moves:['Aqua Jet','Poison Jab','Bounce','Swords Dance'],maleRatio:50,eggGroup:'Water B',ability:'Intimidate',shinyTier:'2',hasRouteIllustration:true,nextAlphaWindow:{from:now+3600000,to:now+5*3600000},observedAt:now-600000,expiresAt:now+3600000,messageUrl:'https://discord.com/channels/123456789012345671/123456789012345672/123456789012345678'},
    {id:'123456789012345679',kind:'swarm',title:'Fixture Swarm',species:'Pikachu',region:'Kanto',area:'Pokemon Mansion',observedAt:now-600000,expiresAt:now+3600000},
    {id:'123456789012345680',kind:'pheno',title:'Fixture Dust Cloud',species:'Drilbur',phenomenonType:'Dust',publicReport:true,region:'Unova',area:'Route 4',observedAt:now-500000,expiresAt:now+3600000},
    {id:'123456789012345683',kind:'pheno',title:'Fixture Grass Report',species:'Emolga',phenomenonType:'Grass',publicReport:true,region:'Unova',area:'Lostlorn Forest',observedAt:now-800000,expiresAt:null},
    {id:'123456789012345681',kind:'swarm',title:'Expired fixture',area:'Route 2',region:'Unova',observedAt:now-700000,expiresAt:now-1000},
    {id:'123456789012345682',kind:'rotation',sections:[{name:'Trophy Garden',value:'Happiny'},{name:'Legendary Roamers',value:'Not a timeline entry'}],observedAt:now-300000,expiresAt:null}]}});
   return u.startsWith(origin+'/')?r.continue():r.abort();
  });
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>v5ReadState.status==='ready',null,{timeout:60000});
  await page.evaluate(()=>{
   V().tasks.push({id:'calendar-fixture',name:'Route prep',cat:'Training',at:+new Date('2026-12-08T13:00:00'),minutes:60,done:false});
   V().tasks.push({id:'late-calendar-fixture',name:'Late evening check',cat:'Training',at:+new Date('2026-12-08T23:45:00'),done:false},
    {id:'next-calendar-fixture',name:'Next midnight check',cat:'Training',at:+new Date('2026-12-09T00:00:00'),done:false});
   V().drafts.eventHubV5={raids:[{boss:'Fixture raid',region:'Kanto',area:'Tower',at:Date.now()-86400000,rewardAt:+new Date('2026-12-08T14:00:00')}],reports:[{id:'local',kind:'Phenomenon',label:'Fixture Phenomenon',region:'Unova',area:'Route 2',channel:3,observedAt:Date.now()-60000,expiresAt:Date.now()+60000}]};
   V().drafts.eventHubV5.reports.push({id:'unknown-end',kind:'Alpha',label:'Local Alpha without end',region:'Kanto',area:'Route 2',observedAt:Date.now()-120000,expiresAt:null});
   V().drafts.rotationsObservedV5={rows:[{site:'johto-safari',area:'Savannah',label:'Local Safari fixture',slot:'unknown',at:Date.now()-180000,resetAt:null}],calc:{}};
   V().crops.push({id:'crop-fixture',name:'Leppa',start:+new Date('2026-12-08T09:00:00'),hours:10,water:[3],watered:[],done:false});
   save();go('Dashboard','Calendar');
  });
  const cal=page.getByRole('region',{name:'Calendar'});
  await cal.waitFor();
  a.equal(await page.evaluate(()=>sub),'Overview');
  a.equal(await page.locator('#v5AppClock + #v5OverviewCalendar > [aria-label="Calendar"]').count(),1);
  a.equal(await page.locator('#profile').isVisible(),false);
  a.equal(await cal.getByRole('button',{name:'Weekly',exact:true}).getAttribute('aria-pressed'),'true');
  a.equal(await cal.getByRole('heading',{name:'Roaming legendaries',exact:true}).count(),0);
  a.doesNotMatch(await page.locator('#content').innerText(),/Scheduled events|Next 20 activities|Official event announcements|Monthly roaming legendaries/);
  await cal.getByRole('button',{name:/Fixture Alpha/}).waitFor();
  a.equal(await cal.getByRole('button',{name:/Expired fixture/}).count(),0);
  for(const name of [/Route prep/,/Fixture raid/,/Water Leppa/,/Fixture Phenomenon/])await cal.getByRole('button',{name}).waitFor();
  const scroll=cal.locator('[data-cal-scroll]');
  a.equal(await scroll.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollLeft===0),true);
  const weeklyDays=cal.locator('.calendar-tick button[data-cal-day]');
  a.equal(await weeklyDays.count(),7);
  a.deepEqual(await weeklyDays.evaluateAll(xs=>xs.map(x=>x.dataset.calDay)),[
   '2026-12-06','2026-12-07','2026-12-08','2026-12-09','2026-12-10','2026-12-11','2026-12-12'
  ]);
  a.equal(await scroll.evaluate(el=>{
   const r=el.getBoundingClientRect();
   return [...el.querySelectorAll('.calendar-tick button,.calendar-block')].every(b=>{
    const x=b.getBoundingClientRect();return x.width>0&&x.left>=r.left-1&&x.right<=r.right+1;
   });
  }),true,'All seven date buttons and event blocks must fit without horizontal scrolling');
  a.doesNotMatch(await cal.locator('.calendar-tip').innerText(),/swipe/i);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.deepEqual((await cal.locator('[data-cal-track]').evaluateAll(xs=>xs.map(x=>x.dataset.calTrack))).slice(0,3),['sighting','reset','personal']);
  const dialog=page.getByRole('dialog');
  for(const [event,detail] of [
   [/Fixture Alpha/,/Guidance Chamber[\s\S]*Strength, Surf[\s\S]*Intimidate[\s\S]*Water B[\s\S]*50%[\s\S]*Shiny tier[\s\S]*Aqua Jet[\s\S]*Estimate only/],
   [/Fixture Swarm/,/Pokemon Mansion/],
   [/Fixture Dust Cloud/,/Route 4/],
   [/Fixture Phenomenon/,/Route 2[\s\S]*Channel\s+3/]
  ]){
   const trigger=cal.getByRole('button',{name:event});
   if(width<500)await trigger.tap();else await trigger.click();
   if(event.source==='Fixture Alpha')await dialog.getByText('Report details',{exact:true}).click();
   a.match(await dialog.innerText(),detail);
   a.match(await dialog.innerText(),/Estimated end/);
   a.equal(await dialog.getByRole('button',{name:'Open Sightings'}).count(),0);
   a.equal(await dialog.locator('.cal-sighting-detail').count(),1);
   a.equal(await page.evaluate(()=>sub),'Overview');
   a.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(['Fixture Alpha','Fixture Swarm','Fixture Dust Cloud'].includes(event.source)){
    const href=event.source==='Fixture Alpha'?'./unova-local-review.html?region=Unova&area=Guidance+Chamber':event.source==='Fixture Swarm'?'./unova-local-review.html?region=Kanto&area=Pok%C3%A9mon+Mansion':'./unova-local-review.html?region=Unova&area=Route+4';
    a.equal(await dialog.locator('[data-cal-native-map]').getAttribute('href'),href);
    a.equal(await dialog.locator('[data-cal-inline-map] iframe').getAttribute('src'),href+'&map=1&report=1');
    a.equal(await dialog.getByRole('button',{name:'Directions',exact:true}).count(),1);
   }
   if(event.source==='Fixture Alpha'){
    a.match(await dialog.getByRole('link',{name:'Original Discord report'}).getAttribute('href'),/123456789012345678$/);
    const map=dialog.locator('.cal-sighting-map-section');
    a.equal(await map.getByRole('link',{name:'Alphapedia source'}).getAttribute('href'),'https://alpha.pokemmotools.org/alpha-list?pokemon=Qwilfish&region=Unova&location=Guidance+Chamber');
    a.equal(await map.locator('img').count(),0,'No provider image is loaded in the app');
    a.equal(await map.getByRole('link',{name:'Original illustration'}).isVisible(),true);
   }
   await dialog.locator('.calendar-event-kind').click();
   a.equal(await dialog.isVisible(),true,'Clicks inside details must not dismiss');
   await tapBackdrop(page,dialog,width);
   a.equal(await trigger.evaluate(el=>document.activeElement===el),true);
  }
  for(const [event,detail] of [
   [/Local Alpha without end/,/Route 2[\s\S]*No end time reported/],
   [/Local Safari fixture/,/Safari Zone · Savannah[\s\S]*No end time reported/],
   [/Reported rotations/,/current status unverified[\s\S]*Trophy Garden[\s\S]*Happiny/]
  ]){
   const trigger=cal.getByRole('button',{name:event});
   a.equal(await trigger.locator('.calendar-point').count(),1,'unknown end draws an observation point, not a duration');
   if(width<500)await trigger.tap();else await trigger.click();
   a.match(await dialog.innerText(),detail);a.doesNotMatch(await dialog.innerText(),/Not a timeline entry/);
   await tapBackdrop(page,dialog,width);
  }
  await cal.getByRole('button',{name:/Fixture Phenomenon/}).click();
  a.equal(await dialog.locator('[data-cal-native-map]').getAttribute('href'),'./unova-local-review.html?region=Unova&area=Route+2');
  await dialog.getByRole('button',{name:'Directions',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  const privateDirection=page.locator('[data-sighting-directions]');
  a.match(await privateDirection.innerText(),/Phenomenon · Fixture Phenomenon · Route 2[\s\S]*Your local observation[\s\S]*Channel: 3/);
  a.equal(await privateDirection.locator('a[href^="https://alpha.pokemmotools.org/"]').count(),0);
  await page.evaluate(()=>go('Dashboard','Overview'));
  const grass=cal.getByRole('button',{name:/Fixture Grass Report/});
  a.equal(await grass.locator('.calendar-point').count(),1,'second phenomenon type with unknown expiry remains a point');
  await grass.click();
  a.match(await dialog.innerText(),/Lostlorn Forest[\s\S]*current status unverified/);
  a.equal(await dialog.locator('[data-cal-native-map]').getAttribute('href'),'./unova-local-review.html?region=Unova&area=Lostlorn+Forest');
  await dialog.getByRole('button',{name:'Directions',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  a.match(await page.locator('[data-sighting-directions]').innerText(),/Grass phenomenon · Emolga · Lostlorn Forest[\s\S]*Expiry unknown; check in game/);
  a.equal(await page.locator('form[data-fly-approach="plan"] [name="to"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Unova','Lostlorn Forest')));
  await page.evaluate(()=>go('Dashboard','Overview'));
  await cal.getByRole('button',{name:/Fixture Alpha/}).click();
  await dialog.getByRole('button',{name:'Directions',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  a.equal(await page.evaluate(()=>sub),'Walking & Fly');
  a.equal(await page.locator('[data-sighting-destination-map]').getAttribute('href'),'./unova-local-review.html?region=Unova&area=Guidance+Chamber');
  a.match(await page.locator('[data-sighting-directions]').innerText(),/Strength, Surf/);
  a.match(await page.locator('[data-sighting-directions]').innerText(),/Final chamber access is unverified/);
  a.equal(await page.locator('form[data-fly-approach="plan"] [name="to"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Unova','Mistralton Cave')));
  await page.evaluate(()=>go('Dashboard','Overview'));
  await cal.getByRole('button',{name:'Tuesday, December 8',exact:true}).click();
  a.equal(await cal.getByRole('button',{name:'Daily',exact:true}).getAttribute('aria-pressed'),'true');
  a.equal(await cal.locator('.calendar-tick').count(),8);
  await fits(scroll,'Daily timeline fits without scrolling');
  await cal.getByRole('button',{name:/Route prep/}).click();
  a.match(await dialog.innerText(),/1:00:00 PM|1:00 PM/);
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  const late=cal.getByRole('button',{name:/Late evening check/});
  a.equal(await cal.getByRole('button',{name:/Next midnight check/}).count(),0);
  await late.click();
  a.match(await dialog.innerText(),/11:45:00 PM|11:45 PM/);
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  const terminal=cal.locator('.calendar-day-end span');
  a.match(await terminal.innerText(),/^12\s*AM$/);
  a.match(await terminal.getAttribute('aria-label'),/next day$/);
  a.equal(await terminal.evaluate(el=>{
   const r=el.getBoundingClientRect(),view=el.closest('[data-cal-scroll]').getBoundingClientRect();
   const prior=[...el.closest('.calendar-ticks').querySelectorAll('.calendar-tick span')].filter(x=>x.getClientRects().length).at(-1).getBoundingClientRect();
   return r.left>=view.left&&r.right<=view.right&&prior.right<=r.left;
  }),true,'The last midnight label fits on screen and does not cover the preceding time');
  const add=cal.getByRole('button',{name:'+ Add event',exact:true});
  await add.click();
  await tapBackdrop(page,dialog,width);
  a.equal(await add.evaluate(el=>document.activeElement===el),true);
  await add.click();
  const form=dialog.locator('form[data-cal-add]');
  await fitsForm(dialog);
  await form.locator('[name=start]').focus();
  await fitsForm(dialog);
  a.equal(await form.getByRole('link').count(),0);
  await form.locator('[name=name]').fill('Calendar test appointment');
  await form.locator('[name=start]').fill('2026-12-08T15:30');
  await form.getByRole('button',{name:'Add event',exact:true}).click();
  await cal.getByRole('button',{name:/Calendar test appointment/}).waitFor();
  a.equal(await page.evaluate(()=>V().eventsV5.find(e=>e.name==='Calendar test appointment').start),Date.parse('2026-12-08T21:30:00Z'));
  a.equal(await page.evaluate(()=>V().tasks.some(e=>e.name==='Calendar test appointment')),false);
  await cal.getByRole('button',{name:'Weekly',exact:true}).click();
  await add.click();
  a.equal(await form.locator('[name=count]').isVisible(),false);
  await form.getByText('Category:',{exact:false}).click();
  await fitsForm(dialog);
  await form.getByRole('radio',{name:'Farming',exact:true}).check();
  a.equal(await form.locator('.calendar-category').evaluate(el=>el.open),false);
  a.match(await form.locator('.calendar-category summary').innerText(),/Category: Farming/);
  a.equal(await form.evaluate(el=>{
   const d=el.closest('dialog').getBoundingClientRect(),start=el.elements.start.getBoundingClientRect(),cat=el.querySelector('.calendar-category').getBoundingClientRect();
   return start.right<=d.right&&cat.right<=d.right&&start.bottom<cat.top;
  }),true,'The category picker and date must stay inside the dialog without overlap');
  const repeat=form.getByRole('combobox',{name:'Repeat',exact:true});
  a.deepEqual(await repeat.locator('option').allTextContents(),['Does not repeat','Hourly','Daily','Weekly','Monthly']);
  for(const [unit,name] of [['month','months'],['week','weeks'],['day','days'],['hour','hours']]){
   await repeat.selectOption(unit);
   await form.getByRole('spinbutton',{name:'Every ('+name+')',exact:true}).waitFor();
   await fitsForm(dialog);
  }
  await form.getByText('Stop after a set number',{exact:true}).click();
  await form.getByRole('spinbutton',{name:/Total times/}).waitFor();
  await form.getByText('Stop after a set number',{exact:true}).click();
  a.equal(await form.locator('[name=count]').isVisible(),false);
  await form.locator('[name=repeatEvery]').fill('2');
  await form.locator('[name=name]').fill('Water test crop');
  await form.locator('[name=start]').fill('2026-12-08T12:00');
  await form.getByRole('button',{name:'Add event',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  a.deepEqual(await page.evaluate(()=>{const r=V().eventsV5.find(e=>e.name==='Water test crop');return [r.category,r.repeatUnit,r.repeatEvery,Object.hasOwn(r,'count')];}),['Farming','hour',2,false]);
  const recurring=cal.locator('[data-cal-track="personal"]').getByRole('button',{name:/Water test crop.*12:00/});
  await recurring.first().click();
  a.match(await dialog.innerText(),/6 occurrences that day: 12:00 PM, 2:00 PM, 4:00 PM/);
  await tapBackdrop(page,dialog,width);
  const manage=cal.getByRole('button',{name:'Manage',exact:true}),alpha=cal.getByRole('button',{name:/Fixture Alpha/});
  await alpha.click();
  a.equal(await dialog.getByRole('button',{name:'Delete event',exact:true}).count(),0);
  await dialog.getByRole('button',{name:'Hide from calendar',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  a.equal(await alpha.count(),0);
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>v5ReadState.status==='ready',null,{timeout:60000});
  await page.evaluate(()=>go('Dashboard','Calendar'));
  await cal.getByRole('button',{name:/Fixture Swarm/}).waitFor();
  a.equal(await alpha.count(),0,'Hiding an individual report survives reload');
  await manage.click();
  await dialog.getByRole('button',{name:'Restore',exact:true}).click();
  await alpha.waitFor();
  const showSightings=dialog.getByRole('checkbox',{name:'Reported encounters',exact:true});
  await showSightings.uncheck();
  a.equal(await alpha.count(),0);
  await showSightings.check();
  await alpha.waitFor();
  await tapBackdrop(page,dialog,width);
  const appointment=cal.getByRole('button',{name:/Calendar test appointment/});
  await appointment.click();
  page.once('dialog',box=>box.dismiss());
  await dialog.getByRole('button',{name:'Delete event',exact:true}).click();
  a.equal(await dialog.isVisible(),true,'Cancel leaves the event intact');
  page.once('dialog',box=>box.accept());
  await dialog.getByRole('button',{name:'Delete event',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  a.equal(await appointment.count(),0);
  await manage.click();
  await dialog.getByText('Saved personal events (1)',{exact:true}).click();
  page.once('dialog',box=>box.accept());
  await dialog.getByRole('button',{name:'Delete series',exact:true}).click();
  a.equal(await cal.getByRole('button',{name:/Water test crop/}).count(),0);
  a.equal(await page.evaluate(()=>V().eventsV5.length),0);
  a.deepEqual(await page.evaluate(()=>V().drafts.eventHubV5.reports.map(x=>x.id)),['local','unknown-end'],'Calendar controls do not delete reports');
  await tapBackdrop(page,dialog,width);
  await cal.getByRole('button',{name:'Seasonal dates',exact:true}).click();
  a.match(await dialog.innerText(),/Seasonal dates · 2026/);
  a.match(await dialog.innerText(),/Holiday Special[\s\S]*December 25, 2026 to January 8, 2027/);
  a.equal(await dialog.getByRole('button',{name:'Christmas 2026',exact:true}).count(),1);
  a.doesNotMatch(await dialog.innerText(),/Christmas 2025|Halloween 2024|Anniversary/);
  await fitsForm(dialog);
  await dialog.getByRole('button',{name:'Halloween 2026',exact:true}).click();
  a.equal(await cal.getByRole('button',{name:'Monthly',exact:true}).getAttribute('aria-pressed'),'true');
  a.equal(await cal.locator('.calendar-tick').count(),30);
  await fits(scroll,'Monthly timeline fits without scrolling');
  const monthlyDays=cal.locator('.calendar-tick button:visible');
  a.ok(await monthlyDays.count()>=5,'Date anchors must stay visible');
  a.match(await monthlyDays.first().getAttribute('aria-label'),/November 1$/);
  a.match(await monthlyDays.last().getAttribute('aria-label'),/November 30$/);
  await cal.getByRole('button',{name:/^Halloween 2026 · 2026/}).click();
  a.match(await dialog.getByRole('link',{name:/Official patch notes/}).getAttribute('href'),/201445/);
  await dialog.getByRole('button',{name:'Full event guide in Wiki',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  const halloweenWiki=page.locator('[data-season-edition]').filter({hasText:'Halloween 2026'});
  await halloweenWiki.locator('p').first().waitFor();
  a.match(await halloweenWiki.innerText(),/Pumpking/);
  a.equal(await page.evaluate(()=>currentModule+'|'+sub),'Adventure|Seasonal event archive');
  await page.evaluate(()=>go('Dashboard','Calendar'));
  await cal.getByRole('button',{name:/Halloween 2026 · claim only/}).click();
  a.match(await dialog.innerText(),/Claim only[\s\S]*Event gameplay has ended/);
  a.doesNotMatch(await dialog.innerText(),/Pumpking/);
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await cal.getByRole('button',{name:'Next period',exact:true}).click();
  a.match(await cal.locator('.calendar-navigation').innerText(),/December 2026/);
  const monthlySighting=cal.getByRole('button',{name:/Local Alpha without end/});
  if(width<500)await monthlySighting.tap();else await monthlySighting.click();
  a.match(await dialog.innerText(),/Private observation[\s\S]*No end time reported/);
  await tapBackdrop(page,dialog,width);
  await cal.getByRole('button',{name:'Seasonal dates',exact:true}).click();
  await dialog.getByRole('button',{name:'Past events in Wiki',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  a.equal(await page.evaluate(()=>currentModule+'|'+sub),'Adventure|Seasonal event archive');
  const archive=page.locator('#content');
  await archive.getByText('2025',{exact:true}).click();
  await archive.getByText('Christmas 2025',{exact:true}).click();
  a.match(await archive.getByRole('link',{name:'Official patch notes',exact:false}).filter({visible:true}).first().getAttribute('href'),/194932/);
  await page.evaluate(()=>go('Dashboard','Calendar'));
  await cal.getByRole('button',{name:'Jump to date',exact:true}).click();
  await dialog.locator('input[type=date]').fill('2025-12-24');
  await dialog.getByRole('button',{name:'Go to date',exact:true}).click();
  a.equal(await cal.getByRole('button',{name:/Christmas 2025/}).count(),0);
  await cal.getByRole('button',{name:'Jump to date',exact:true}).click();
  await fitsForm(dialog);
  await dialog.locator('input[type=date]').fill('2027-01-02');
  await dialog.getByRole('button',{name:'Go to date',exact:true}).click();
  a.equal(await cal.getByRole('button',{name:/Zapdos · Kanto|Articuno · Kanto/}).count(),0);
  const xmas=cal.getByRole('button',{name:/^Christmas 2026 · 2026-12-25 to 2027-01-08/});
  await xmas.click();
  a.match(await dialog.innerText(),/15% higher/);
  a.match(await dialog.innerText(),/Holiday Charm timer/);
  a.match(await dialog.innerText(),/Elfbot Dungeon returned on Elfbot Mountain.*Rudolph Stantler.*top-50.*party or PC/s);
  a.match(await dialog.getByRole('link',{name:/December 31 update/}).getAttribute('href'),/202544/);
  a.match(await dialog.innerText(),/Three additional days/);
  a.match(await dialog.getByRole('link',{name:/Official patch notes/}).getAttribute('href'),/202376/);
  await dialog.getByRole('button',{name:'Full event guide in Wiki',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  const earningWiki=page.locator('[data-season-edition]').filter({hasText:'Christmas 2026'});
  await earningWiki.locator('p').first().waitFor();
  a.match(await earningWiki.getByRole('link',{name:/^Community Christmas guide \(work in progress\) ↗$/}).getAttribute('href'),/202257-xmas-2026/);
  a.match(await earningWiki.getByRole('link',{name:/^Official patch notes ↗$/}).getAttribute('href'),/202376/);
  a.match(await earningWiki.innerText(),/Elfbot Dungeon returned on Elfbot Mountain/);
  a.match(await earningWiki.getByRole('link',{name:/^December 31 update ↗$/}).getAttribute('href'),/202544/);
  await page.clock.setFixedTime(new Date('2027-01-02T18:00:00Z'));
  await page.evaluate(()=>go('Dashboard','Calendar'));
  await xmas.waitFor();
  await cal.getByRole('button',{name:'Seasonal dates',exact:true}).click();
  a.equal(await dialog.getByRole('button',{name:'Christmas 2026',exact:true}).count(),1);
  await dialog.getByRole('button',{name:'Close',exact:true}).click();


  const grace=cal.getByRole('button',{name:/^Christmas 2026 · claim only/});
  await grace.waitFor();
  for(const date of ['2027-01-09','2027-01-10','2027-01-11']){
   await page.clock.setFixedTime(new Date(date+'T18:00:00Z'));
   await page.evaluate(()=>go('Dashboard','Calendar'));
   await cal.getByRole('button',{name:'Jump to date',exact:true}).click();
   await dialog.locator('input[type=date]').fill(date);
   await dialog.getByRole('button',{name:'Go to date',exact:true}).click();
   await grace.click();
   a.match(await dialog.innerText(),/Turn-ins only · approximate dates/);
   a.match(await dialog.innerText(),/Event gameplay has ended/);
   a.match(await dialog.innerText(),/remaining Lost Presents and eligible Holiday Swarm catches/);
   a.match(await dialog.innerText(),/Costumed swarm catches are not eligible/);
   a.doesNotMatch(await dialog.innerText(),/15% higher|finish all 12|Hydro Pump|23:59 UTC|Elfbot Dungeon|top-50/);
   a.match(await dialog.getByRole('link',{name:/Official patch notes/}).getAttribute('href'),/202376/);
   await fitsForm(dialog);
   await dialog.getByRole('button',{name:'Close',exact:true}).click();
   a.equal(await xmas.count(),0);
  }
  await cal.getByRole('button',{name:'Seasonal dates',exact:true}).click();
  a.match(await dialog.innerText(),/Turn-ins only · approximate through 2027-01-11/);
  await dialog.getByRole('button',{name:'Christmas 2026',exact:true}).click();
  await grace.click();
  await dialog.getByRole('button',{name:'Full event guide in Wiki',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  const christmasWiki=page.locator('[data-season-edition]').filter({hasText:'Christmas 2026'});
  await christmasWiki.locator('p').first().waitFor();
  a.match(await christmasWiki.innerText(),/Three additional days/);
  a.match(await christmasWiki.getByRole('link',{name:/^Community Christmas guide \(work in progress\) ↗$/}).getAttribute('href'),/202257-xmas-2026/);
  a.match(await christmasWiki.getByRole('link',{name:/^Official patch notes ↗$/}).getAttribute('href'),/202376/);
  await page.clock.setFixedTime(new Date('2027-01-12T18:00:00Z'));
  await page.evaluate(()=>go('Dashboard','Calendar'));
  a.equal(await grace.count(),0);
  await cal.getByRole('button',{name:'Seasonal dates',exact:true}).click();
  a.equal(await dialog.getByRole('button',{name:'Christmas 2026',exact:true}).count(),0);
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.deepEqual(errors,[]);
  await context.close();console.log('Calendar timeline '+engine+' passed '+width+'px');
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
