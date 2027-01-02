'use strict';
// Actual authenticated Guide with synthetic prior observations only. No real
// game or geometry; missing map release is deliberate and must not imply a route.
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const pack=require('../reference/challenge-reference.json');
const cases=[
 ['unova:striaton-city','unova-gym0',['striaton-cheren'],/Win the Striaton Gym badge/],
 ['unova:castelia-city','castelia-insect-badge',['castelia-plasma'],/Insect Badge/],
 ['unova:nimbasa-city','nimbasa-bolt-badge',['nimbasa-plasma-rescue','nimbasa-bicycle','nimbasa-n'],/Bolt Badge/],
 ['unova:driftveil-city','driftveil-quake-badge',['cold-storage-plasma'],/Quake Badge/],
 ['unova:mistralton-city','mistralton-jet-badge',['celestial-bell'],/Jet Badge/],
 ['unova:icirrus-city','icirrus-freeze-badge',['twist-surf'],/Freeze Badge/],
 ['unova:opelucid-city','opelucid-legend-badge',['opelucid-dialogue'],/Legend Badge/]
];
const password='synthetic-gym-puzzle-browser';
async function check(browser,origin,width,height=844){
 const ctx=await browser.newContext({viewport:{width,height},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin!==origin)return r.abort();
  if(u.pathname.startsWith('/api/unova-map/')&& !u.pathname.endsWith('/npc-references'))return r.fulfill({status:404});
  return r.continue();
 });
 const snapshot=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().drafts.storyEvidenceV5,V().routeChecksV5]));
 try{
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
  for(const [area,id,prior,title] of cases){
   const ref=[...pack.storyReviewCandidates,...pack.gymMilestones].find(x=>x.id===id);
   await page.evaluate(({area,prior})=>{
    const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,refs=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates];
    const run=C.newRun({id:'synthetic-'+area,name:'Synthetic Gym review',mode:'story',at:Date.now()-60000});let h=[],t=run.startedAt;
    for(const key of prior){
     const ref=refs.find(x=>x.id===key),route=V5Routes.find(r=>r.id===ref.areaId);
     const targets=ref.targets.length?ref.targets:[['guide-action',ref.id]];
     for(const target of targets){
      const objective=JSON.stringify([route.id,...target]),kind=target[0]==='trainers'?'trainer-victory':target[0]==='items'?'item-collected':'story-action';
      h=A.record(h,run,route,R,C,{objective,kind,at:++t,confirmed:true,evidence:'Synthetic prior observation',result:kind==='trainer-victory'?'victory':C.guideActionTarget(route,objective)?.result??null,stage:kind==='trainer-victory'?'story':null,actionCompleted:true});
     }
    }
    V().drafts.challengeV5={run,area,quickStart:true};V().drafts.storyEvidenceV5=h;save();
    go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
   },{area,prior});
   const cont=page.getByRole('button',{name:'Continue',exact:true});if(await cont.count())await cont.click();
   const note=page.locator('.guide-step');await note.waitFor();
   // Find the actual pending badge page; do not mark any unrelated step.
   for(let i=0;i<25&&!title.test(await note.innerText());i++){
    const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
   }
   const before=await snapshot(),actual=await note.innerText();
   if(width<=600){
    // A long Gym note previously put Next/Mark done beneath the fixed nav.
    // Keep full instructions available in their card without losing the map.
    await page.waitForFunction(()=>document.querySelector('.guide-play')?.dataset.guideFit==='1');
    const fit=await page.evaluate(async()=>{
     window.scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const map=document.querySelector('.guide-map-frame').getBoundingClientRect(),step=document.querySelector('.guide-step'),pages=document.querySelector('.guide-pages').getBoundingClientRect(),nav=document.querySelector('#nav').getBoundingClientRect();
     const scrollable=step.scrollHeight>step.clientHeight+1;if(scrollable)step.scrollTop=step.scrollHeight;
     return {mapLeft:map.left,mapRight:map.right,mapHeight:map.height,pagesBottom:pages.bottom,navTop:nav.top,scrollable,scrollTop:step.scrollTop,scrollY};
    });
    assert.ok(fit.mapLeft<=1&&fit.mapRight>=width-1,JSON.stringify(fit));
    assert.ok(fit.pagesBottom<=fit.navTop+1,id+' '+JSON.stringify(fit));
    assert.ok(fit.mapHeight>=112,id+' '+JSON.stringify(fit));
    if(height===844)assert.ok(fit.mapHeight>=height*.44,id+' '+JSON.stringify(fit));
    if(fit.scrollable)assert.ok(fit.scrollTop>0&&fit.scrollY<=1,id+' '+JSON.stringify(fit));
   }
   assert.match(actual,title);assert.match(actual,/Historical first visit \(not gameplay verified/);
   for(const step of ref.firstVisitPuzzle.steps)assert.ok(actual.includes(step),id+' missing '+step+' in '+actual);
   const m=await page.evaluate(area=>({html:V5PuzzleReferences.render(area),reference:V5PuzzleReferences.reference(area)}),area);
   assert.deepEqual(m.reference.checkpoint.steps.slice(0,ref.firstVisitPuzzle.steps.length),ref.firstVisitPuzzle.steps);
   assert.equal(m.reference.routable,false);assert.equal(m.reference.checkpoint.gameplayVerified,false);assert.match(m.html,/Not a rematch or badge-bypass route/);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(width===390&&height===844&&id==='opelucid-legend-badge'){
    const frame=await page.locator('.guide-map-frame iframe').elementHandle();
    // Mobile browser chrome can change the available viewport without a
    // new Guide render. Refit the same map and leave progress untouched.
    for(const h of [667,844]){
     await page.setViewportSize({width,height:h});
     await page.waitForFunction(()=>{const g=document.querySelector('.guide-play'),pages=g?.querySelector('.guide-pages'),nav=document.querySelector('#nav');return g?.dataset.guideFit==='1'&&pages.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top+1&&(innerHeight<800||g.querySelector('.guide-map-frame').getBoundingClientRect().height>=innerHeight*.44)});
     assert.equal(await frame.evaluate(e=>e.isConnected&&e===document.querySelector('.guide-map-frame iframe')),true);
    }
   }
   assert.equal(await snapshot(),before);console.log(width,height,id,'Guide page, mobile controls and manual checkpoints passed; no progress change');
  }
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{const engine=process.env.V5_GYM_BROWSER_ENGINE==='webkit'?webkit:chromium;browser=await engine.launch({headless:true,...(engine===webkit&&process.env.WEBKIT_EXECUTABLE?{executablePath:process.env.WEBKIT_EXECUTABLE}:{})});for(const [width,height] of [[390,844],[390,667],[320,568],[1280,844]])await check(browser,'http://127.0.0.1:'+server.address().port,width,height)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
