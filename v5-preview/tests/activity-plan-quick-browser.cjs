const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port,b=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const page=await b.newPage({viewport:{width,height:740},isMobile:width<500,hasTouch:width<500});
  await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  const errors=[],dialogs=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{dialogs.push(d.message());await d.accept()});
  // Keep the first planned slot in the future regardless of CI wall-clock minute rollover.
  // setFixedTime only fixes Date; browser timers and Playwright interactions keep running.
  await page.clock.setFixedTime(new Date('2026-12-08T16:06:10.000Z'));
  await page.goto(url+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');
  const original=await page.evaluate(()=>{
   const now=Date.now();go('Dashboard','Activity plan');
   V().drafts.activityPlanV5.start=dt(now-86400000);V().drafts.activityPlanV5.hours=5;
   V().tasks.push({id:'synthetic-reserved',name:'Synthetic calendar appointment',at:now+45*60000,minutes:15});rerender();
   return {start:V().drafts.activityPlanV5.start,hours:V().drafts.activityPlanV5.hours,activity:JSON.stringify(V().activity)};
  });
  const content=page.locator('#content'),quick=content.locator('[data-activity-quick]');
  a.equal(await quick.count(),3);a.equal(await content.locator('form input:visible, form select:visible').count(),0);
  await quick.first().click();
  await content.locator('[data-activity-plan-result]').waitFor();
  a.equal(await content.getByText('Synthetic calendar appointment',{exact:true}).count(),1);
  a.equal(await content.locator('[data-activity-save-tasks]').count(),0,'no activity recommendations are invented');
  a.match(await content.innerText(),/No activity estimates saved/);
  a.match(await content.innerText(),/No play hours are saved/);
  a.deepEqual(await page.evaluate(()=>[V().drafts.activityPlanV5.start,V().drafts.activityPlanV5.hours]),[original.start,original.hours]);
  const estimate=content.locator('[data-vdetails="v5activity-estimates"]');
  await estimate.locator('summary').first().click();
  const f=estimate.locator('form[data-activity-plan="estimate"]');
  await f.locator('[name="id"]').selectOption('ditto');
  await f.locator('[name="minutes"]').fill('15');
  await f.locator('[name="reward"]').fill('5000');
  a.equal(await f.locator('[name="bonusPercent"]').isVisible(),false);
  await f.getByRole('button',{name:'Save or replace estimate'}).click();
  await quick.first().click();
  await content.locator('[data-activity-plan-result]').waitFor();
  a.equal(await content.locator('[data-activity-save-tasks]').count(),0,'unconfirmed activity is not suggested');
  await content.locator('[data-vdetails="v5activity-omitted"] > summary').click();
  a.match(await content.innerText(),/Manual availability not confirmed/);
  await page.evaluate(()=>{V().drafts.activityPlanV5.estimates[0].manual=true;rerender()});
  await quick.first().click();
  const add=content.locator('[data-activity-save-tasks]');await add.waitFor();
  a.match(await content.innerText(),/Suggested activities/);
  // Advance past the first planned minute; past appointments must never be exported.
  await page.clock.setFixedTime(new Date('2026-12-08T16:07:01.000Z'));
  await add.click();
  a.equal(await page.evaluate(()=>V().tasks.length),1);
  a.ok(dialogs.some(x=>x.includes('0 appointment blocks added; 1 past')),JSON.stringify(dialogs));
  await quick.first().click();
  await add.waitFor();
  await add.click();
  a.equal(await page.evaluate(()=>V().tasks.length),2);
  a.equal(await page.evaluate(()=>JSON.stringify(V().activity)),original.activity,'planning/export do not log completion or change cooldowns');
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.ok(dialogs.some(x=>x.includes('1 appointment blocks added')),JSON.stringify(dialogs));
  await page.evaluate(()=>{V().drafts.activityPlanV5.reserveForecast=true;delete V().drafts.rotationV5;rerender()});
  await quick.first().click();
  const warning=content.locator('[data-activity-forecast-warning]');
  await warning.waitFor();
  a.match(await warning.innerText(),/Recorded reservations still count/);
  a.equal(await content.getByText('Synthetic calendar appointment',{exact:true}).count(),1);
  a.equal(await page.evaluate(()=>V().drafts.activityPlanV5.reserveForecast),true);

  await page.evaluate(()=>{
   const vec=(n=0)=>[n,0,0,0,0,0,0,0,0,0],drafts=V().drafts;
   drafts.berryScheduleV5={week:Array(7).fill('00:00-24:00'),duration:10,buffer:0};
   drafts.rotationV5={useAvailability:true,startAt:new Date(Date.now()+20*60000).toISOString(),horizonHours:24,plotCapacity:2,
    stock:vec(2),prices:vec(10),tool:5,fee:0,
    crops:[{name:'Synthetic forecast crop',plots:1,hours:4,start:0,recipe:vec(2),berryYield:4,extract:1,seedYield:vec(2),berryPrice:100,care:{water:'1-2',initial:true,maxGap:12,wilt:4}}]};
   rerender();
  });
  await quick.first().click();
  await warning.waitFor({state:'hidden'});
  a.match(await content.innerText(),/Synthetic forecast crop \(forecast\)/);
  a.match(await content.innerText(),/Synthetic calendar appointment/);
  a.equal(await page.evaluate(()=>V().drafts.activityPlanV5.reserveForecast),true);
  await page.evaluate(()=>{V().drafts.rotationV5.horizonHours=-1;rerender()});
  await quick.first().click();
  await warning.waitFor();
  a.equal(await content.getByText('Synthetic calendar appointment',{exact:true}).count(),1);
  // Use existing history controls; no added input fields or profile mutation on rejected travel setting.
  await page.evaluate(()=>{
   const f=V().drafts.activityPlanV5;
   f.useTravel=false;f.estimates=[{id:'ditto',minutes:15,reward:5000,cost:200,manual:true,maxRuns:2,region:'Unova',priority:true,recurrence:{mode:'rolling',hours:4,confirmed:true},eligibleReward:100,bonusPercent:50,boostCost:10}];
   V().drafts.activityEarningsV5=[V5ActivityPlan.record({id:'synthetic-earnings',activityId:'ditto',at:Date.now()-60000,minutes:30,reward:1500,cost:300})];rerender();
  });
  await content.locator('[data-vdetails="v5activity-history"] > summary').click();
  await content.locator('[data-activity-average="ditto"]').click();
  const estimateAfter=await page.evaluate(()=>V().drafts.activityPlanV5.estimates[0]);
  a.equal(estimateAfter.includesHistoricalTravel,true);a.equal(estimateAfter.priority,true);a.equal(estimateAfter.maxRuns,2);a.equal(estimateAfter.recurrence.hours,4);a.equal(estimateAfter.reward,1500);a.equal(estimateAfter.cost,300);a.equal(estimateAfter.bonusPercent,undefined);
  const windowDetails=content.locator('[data-vdetails="v5activity-window"]');
  if(!(await windowDetails.evaluate(el=>el.open)))await windowDetails.locator(':scope > summary').click();
  const travelDetails=content.locator('[data-vdetails="v5activity-window-advanced"]');
  if(!(await travelDetails.evaluate(el=>el.open)))await travelDetails.locator(':scope > summary').click();
  const beforeTravel=await page.evaluate(()=>JSON.stringify(V().drafts.activityPlanV5));
  await travelDetails.locator('[name="useTravel"]').check();
  await windowDetails.locator('form[data-activity-plan="settings"]').evaluate(el=>el.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  a.ok(dialogs.some(x=>x.includes('Historical amounts include travel')),JSON.stringify(dialogs));
  a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.activityPlanV5)),beforeTravel);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.deepEqual(errors,[]);await page.close();console.log('Activity plan passed at '+width+'px');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
