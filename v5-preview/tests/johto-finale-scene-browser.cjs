'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{cases,directory,league,cave}=require('./johto-finale-scene-fixtures.cjs');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const release='a'.repeat(64),region='IPKE',pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',sprite={src:pixel,w:16,h:16};
// Review-only history fixtures; the final rival and League events are recorded
// via actual buttons, not seeded. No real profile or saved game is accessed.
const prior=['elm-starter','elm-pokegear','cherrygrove-tour','cherrygrove-shoes','johto-cherrygrove-map','route-30-egg','johto-route29-rival','elm-egg-delivery','johto-falkner-win','johto-violet-egg','johto-bugsy-win','johto-jasmine-win','ecruteak-rocket','ecruteak-surf','burned-tower-silver','burned-tower-beasts','johto-morty-win','johto-radio-card','johto-whitney-win','johto-whitney-badge','goldenrod-squirt','route-36-sudowoodo','lighthouse-jasmine','cianwood-medicine','johto-chuck-win','hq-passwords','johto-hq-petrel','johto-hq-ariana','hq-signal','hq-whirlpool','johto-pryce-win','rage-lance','route42-strength',
 ['goldenrod-city','rocket-takeover'],'radio-disguise','johto-radio-first-up-1','johto-radio-first-up-2','johto-radio-first-up-3','johto-radio-first-up-4','radio-petrel','johto-basement-key','johto-tunnel-basement-stairs','johto-tunnel-rival','johto-tunnel-warehouse-door','johto-tunnel-card','johto-radio-return-up-1','johto-radio-return-up-2','johto-radio-return-east','johto-radio-proton','johto-radio-east-up-5','johto-radio-ariana','radio-archer','johto-rainbow-wing','johto-waterfall','johto-ice-first-ladder','johto-ice-boulder-ladder','johto-ice-center-ladder','johto-ice-east-ladder','johto-ice-return-b1','johto-ice-final-ladder','johto-ice-kimono','johto-clair-win','dragon-den-trial','johto-rising-badge','johto-elm-master',['ecruteak-city','kimono-finale'],'johto-kimono-sequence','ecruteak-clear-bell','bell-tower-up-1f','bell-tower-up-2f','bell-tower-up-3f','bell-tower-up-4f','bell-tower-up-5f','bell-tower-up-6f','bell-tower-up-7f','bell-tower-8f-south-panel','bell-tower-9f-west-panel','bell-tower-8f-central-panel','bell-tower-up-9f','bell-tower-up-10f','bell-tower-ho-oh','johto-tohjo-cross','johto-rock-climb'];
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];
 let invalid=null;
 page.on('pageerror',e=>errors.push(e.stack));page.on('dialog',d=>{if(d.type()==='alert')errors.push('Guide alert: '+d.message());return d.accept()});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/api/incremental-map/v1/current/'+region)return r.fulfill({json:{schema:1,region,release,payload:directory}});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/(\d+)$/)?.[1];
  if(id&&directory.names[id]){
   const c=cases.find(x=>x.section===id),actor=c?{...c.actor}:null,trigger=c?.trigger?{...c.trigger}:null;
   if(actor&&invalid==='flag')actor.flag++;
   if(actor&&invalid==='facing')actor.nativeRecordedFacing='east';
   if(trigger&&invalid==='variable')trigger.variable++;
   const markers=[actor,trigger].filter(Boolean);
   if(invalid==='duplicate'&&actor)markers.push({...actor});
   const bounds=id==='179'?[0,0,2,2]:[0,0,1,1],cells=id==='179'?[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}]:[{x:0,z:0}];
   const sprites={[region]:Object.fromEntries(cases.map(v=>[v.actor.graphics,sprite]))};
   const payload={region,sectionId:id,section:{bounds,cells,complete_terrain:invalid!=='partial',markers},images:{},sprites};
   return r.fulfill({json:{schema:1,release,region,sectionId:id,payload}});
  }
  return r.continue();
 });
 const open=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});};
 const resume=async()=>{await page.evaluate(()=>go('Adventure','Playthrough'));const b=page.getByRole('button',{name:'Continue',exact:true});if(await b.count())await b.click();await page.locator('.guide-map-frame iframe').waitFor();};
 const snapshot=()=>page.evaluate(()=>({run:V().drafts.challengeV5.run.id,marks:(V().drafts.storyEvidenceV5||[]).map(x=>x.objective),attempts:V().drafts.leagueAttemptsV5||[]}));
 async function seed(){
  await open();
  await page.evaluate(({prior,cave})=>{
   const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools;
   const refs=new Map([...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates].map(x=>[x.id,x]));
   let run=C.newRun({id:'synthetic-johto-finale',name:'Synthetic Johto finale',mode:'story',progression:'flexible',at:Date.now()-600000}),h=[],t=run.startedAt;
   for(const e of prior){
    if(Array.isArray(e)){const route=V5Routes.find(r=>r.id==='johto:'+e[0]);run=C.recordStoryGuideVisit(run,route,{stage:e[1],at:++t,confirmed:true,evidence:'Synthetic prior visit'});continue;}
    const ref=refs.get(e),route=V5Routes.find(r=>r.id===ref.areaId);
    for(const target of ref.targets.length?ref.targets:[null]){
     const key=target?JSON.stringify([route.id,...target]):JSON.stringify([route.id,'guide-action',e]);
     h=A.record(h,run,route,R,C,{objective:key,at:++t,confirmed:true,evidence:'Synthetic prior observation',kind:target?target[0]==='trainers'?'trainer-victory':'item-collected':'story-action',result:target?.[0]==='trainers'?'victory':C.guideActionTarget(route,key)?.result??null,stage:target?.[0]==='trainers'?'story':null,actionCompleted:true});
    }
   }
   V().drafts.storyEvidenceV5=h;V().drafts.challengeV5={run,area:cave,quickStart:true};save();
  },{prior,cave});await resume();
 }
 async function check(c,expected=c.trigger?'trigger':'landmark'){
  const iframe=page.locator('.guide-map-frame iframe'),parent=page.locator('[data-guide-map-note]');
  // WebKit can finish clicking the confirmation before the parent rerender.
  // Wait for the requested objective, rather than inspecting the old iframe.
  const expectedGoal=JSON.stringify([c.route,'trainers',c.id]);
  await page.waitForFunction(goal=>{const f=document.querySelector('.guide-map-frame iframe');return f&&new URL(f.src).searchParams.get('goal')===goal},expectedGoal,{timeout:15000});
  const q=new URL(await iframe.getAttribute('src'),origin).searchParams;
  assert.equal(q.get('area'),c.area);assert.equal(q.get('region'),'Johto');assert.equal(q.get('goal'),JSON.stringify([c.route,'trainers',c.id]),await page.locator('.guide-next').innerText());
  const frame=page.frameLocator('.guide-map-frame iframe'),band=frame.locator('[data-guide-scene-trigger]'),pin=frame.locator('[data-guide-story-landmark]');
  if(expected!=='room')await frame.getByAltText(c.name+' · original map appearance',{exact:true}).waitFor({timeout:20000});
  await parent.evaluate((e,s)=>new Promise((resolve,reject)=>{if(e.dataset.mapPresentation===s)return resolve();const o=new MutationObserver(()=>{if(e.dataset.mapPresentation===s){clearTimeout(t);o.disconnect();resolve()}});o.observe(e,{attributes:true});const t=setTimeout(()=>{o.disconnect();reject(Error('expected '+s+' got '+e.dataset.mapPresentation+' '+e.textContent))},10000)}),expected);
  assert.equal(await band.count(),expected==='trigger'?1:0);
  assert.equal(await pin.count(),expected==='landmark'?1:0);
  if(expected==='trigger'){assert.equal(Number(await band.getAttribute('x')),c.trigger.x+.1);assert.equal(Number(await band.getAttribute('y')),c.trigger.z+.1);assert.ok(Math.abs(Number(await band.getAttribute('width'))-2.8)<1e-9);}
  if(expected==='landmark'){assert.equal(Number(await pin.getAttribute('cx')),c.actor.x+.5);assert.equal(Number(await pin.getAttribute('cy')),c.actor.z+.5);assert.match(await pin.getAttribute('aria-label'),/current placement and walking path unverified/);}
  assert.equal(await frame.locator('[data-guide-reference-path]').count(),0);
  assert.equal(await frame.locator('[data-guide-objective-pin]').count(),expected==='landmark'?1:0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 async function event(label){
  // Synthetic clicks can be faster than WebKit's reduced clock resolution.
  // Real attempt observations must be strictly chronological.
  await page.waitForFunction(()=>Date.now()>(V().drafts.leagueAttemptsV5?.at(-1)?.events?.at(-1)?.at||0));
  await page.getByRole('button',{name:label,exact:true}).click();
 }
 const reload=async()=>{await open();await resume();};
 async function checkStart(){await page.getByRole('button',{name:'Start attempt',exact:true}).waitFor();await page.waitForFunction(()=>{const f=document.querySelector('.guide-map-frame iframe');return f&&new URL(f.src).searchParams.get('goal')===null},undefined,{timeout:15000});const q=new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(q.get('goal'),null);}
 try{
  await seed();await check(cases[0]);const before=await snapshot();
  if(width===390){invalid='variable';await reload();await check(cases[0],'scene');invalid=null;await reload();await check(cases[0]);assert.deepEqual(await snapshot(),before);}
  await page.locator('[data-guide-confirm]').click();const silver=JSON.stringify([cave,'trainers',cases[0].id]);await page.waitForFunction(key=>(V().drafts.storyEvidenceV5||[]).some(x=>x.objective===key),silver);
  await page.getByRole('button',{name:'Open Indigo Plateau',exact:true}).click();await checkStart();await event('Start attempt');await check(cases[1]);
  if(width===390){for(const [bad,status] of [['flag','room'],['duplicate','room'],['facing','scene']]){invalid=bad;await reload();await check(cases[1],status);}invalid=null;await reload();await check(cases[1]);}
  const baseline=(await snapshot()).marks;
  await event('Mark done');await check(cases[2]);const half=await snapshot();assert.equal(half.attempts.at(-1).wins.length,1);assert.deepEqual(half.marks,baseline);
  await reload();await check(cases[2]);assert.deepEqual(await snapshot(),half);
  await event('Record loss');await checkStart();const failed=await snapshot();assert.equal(failed.attempts.at(-1).status,'failed');assert.deepEqual(failed.marks,baseline);
  await event('Start attempt');await check(cases[1]);assert.equal((await snapshot()).attempts.at(-1).wins.length,0);
  for(const c of cases.slice(1)){
   await check(c);
   if(c.section==='305'){const saved=await snapshot();await reload();await check(c);assert.deepEqual(await snapshot(),saved);}
   await event('Mark done');
  }
  await page.waitForFunction(()=>V().drafts.leagueAttemptsV5?.at(-1)?.status==='complete');
  const after=await snapshot();assert.equal(after.attempts.at(-1).wins.length,5);assert.equal(after.attempts.length,2);
  assert.equal(after.marks.length,baseline.length+6);
  assert.ok(after.marks.includes(JSON.stringify([league,'trainers',cases[5].id])));
  await reload();assert.equal((await snapshot()).attempts.at(-1).status,'complete');
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-johto-finale-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await verify(browser,origin,password,width);console.log(name,width,'PASS Silver, four landmarks, Lance cue, failed/restarted/won consecutive League and reload')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
