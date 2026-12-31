'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright');
const password='synthetic-guide-special-taps',server=createServer({password});
const visits=[
 ['kanto:pallet-town',['pallet-starter','pallet-first-rival','viridian-parcel'],'parcel-return','Confirm return'],
 ['unova:striaton-city',['striaton-cheren'],'after-gym','Confirm badge'],
 ['hoenn:rustboro-city',['rusturf-aqua-grunt','rusturf-devon-goods'],'devon-return','Confirm return'],
 ['sinnoh:twinleaf-town',['rowan-dex'],'after-rowan','Confirm return'],
 ['johto:glitter-lighthouse',['lighthouse-jasmine','cianwood-medicine','johto-chuck-win'],'medicine-return','Confirm return']
];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),dialogs=[],errors=[];let accepted='';
 page.on('dialog',async d=>{dialogs.push(d.message());if(accepted&&d.message().startsWith(accepted))await d.accept();else await d.dismiss()});page.on('pageerror',e=>errors.push(e.message));
 try{await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:60000});
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();await page.getByRole('button',{name:'New Game',exact:true}).click();await page.locator('#content').getByRole('button',{name:'Kanto',exact:true}).click();
 const exact=async(area,ids)=>{await page.evaluate(({area,ids})=>{
  const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,ref=V5ChallengeReference,run=C.newRun({id:'tap-fixture-'+area,name:'Synthetic local fixture',mode:'story',at:Date.now()-60000}),refs=new Map([...ref.objectives,...ref.storyReviewCandidates].map(x=>[x.id,x]));let h=[];
  for(const id of ids){const x=refs.get(id),r=V5Routes.find(y=>y.id===x?.areaId);if(!x||!r)throw Error('Fixture objective missing '+id);
   if(!x.targets.length){const q=C.guideActionTarget(r,JSON.stringify([r.id,'guide-action',id]));if(!q)throw Error('Fixture action missing '+id);h=A.record(h,run,r,R,C,{objective:q.key,at:run.startedAt+h.length+1,confirmed:true,evidence:'Synthetic observed action',kind:'story-action',result:q.result,actionCompleted:true});}
   else for(const [kind,item] of x.targets){h=A.record(h,run,r,R,C,{objective:JSON.stringify([r.id,kind,item]),at:run.startedAt+h.length+1,confirmed:true,evidence:'Synthetic observed objective',kind:kind==='trainers'?'trainer-victory':'item-collected',result:kind==='trainers'?'victory':null,stage:kind==='trainers'?'story':null,actionCompleted:true});if(x.kind==='choose-one')break;}
  }
  V().drafts.challengeV5.run=run;V().drafts.storyEvidenceV5=h;V().drafts.leagueAttemptsV5=[];V().routeChecksV5={};window.v5OpenRunArea(area);window.v5GuideShowNext();save();rerender();
 },{area,ids});};
 const main=page.locator('#content'),pages=main.getByRole('navigation',{name:'Walkthrough pages'}),card=main.locator('[data-guide-step-tap]');
 const find=async(name)=>{for(let i=0;i<40;i++){const b=pages.getByRole('button',{name,exact:true});if(await b.isVisible())return b;const next=pages.getByRole('button',{name:'Next',exact:true});if(!await next.isEnabled())break;await next.click()}assert.fail('Missing step button '+name+': '+await main.getByRole('region',{name:'Current step'}).innerText());};
 for(const [area,ids,visit,name] of visits){await exact(area,ids);await find(name);assert.equal(await card.count(),1,area);const n=dialogs.length, before=await page.evaluate(()=>V().drafts.storyEvidenceV5.length);await card.click();assert.equal(dialogs.length,n,area);assert.equal(await page.evaluate(()=>V().drafts.challengeV5.run.storyGuideVisits.at(-1).stageId),visit);assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),before);console.log(width,area,'visit tap passed');}
 await exact('kanto:mt-moon',['kanto-mtmoon-fossil-nerd']);await find('Dome Fossil');assert.equal(await card.count(),0,'choice must not pick automatically');const n=dialogs.length;await pages.getByRole('button',{name:'Dome Fossil',exact:true}).click();assert.equal(dialogs.length,n);assert.ok(await page.evaluate(()=>V().drafts.storyEvidenceV5.some(x=>x.objective===JSON.stringify(['kanto:mt-moon','items','dome']))));assert.ok(!await page.evaluate(()=>V().drafts.storyEvidenceV5.some(x=>x.objective===JSON.stringify(['kanto:mt-moon','items','helix']))));console.log(width,'explicit fossil choice passed');
 await exact('unova:pokemon-league',[]);const start=await find('Start attempt');assert.equal(await card.count(),0);accepted='Start a first-story';await start.click();accepted='';assert.ok(dialogs.at(-1).startsWith('Start a first-story'));const afterStart=dialogs.length;assert.equal(await card.count(),1);await card.click();assert.equal(dialogs.length,afterStart,'League victory must not confirm twice');assert.equal(await page.evaluate(()=>V().drafts.leagueAttemptsV5.at(-1).wins.length),1);assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),0);accepted='Confirm you lost';await pages.getByRole('button',{name:'Record loss',exact:true}).click();accepted='';assert.ok(dialogs.at(-1).startsWith('Confirm you lost'));assert.equal(await page.evaluate(()=>V().drafts.leagueAttemptsV5.at(-1).status),'failed');assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),0);assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log(width,'league victory tap, explicit start/loss, no premature credit passed');
 }finally{await ctx.close()}}}finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
