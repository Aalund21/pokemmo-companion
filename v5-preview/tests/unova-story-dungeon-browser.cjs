'use strict';
// Actual authenticated Guide with synthetic prior observations only. No real
// game or geometry; missing map release is deliberate and must not imply a route.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const pack=require('../reference/challenge-reference.json');
const openingCaves=['wellspring-rescue','pinwheel-skull','chargestone-n'];
const cases=[
 ['unova:wellspring-cave','wellspring-rescue',['route3-cheren'],/Plasma rescue/i],
 ['unova:pinwheel-forest','pinwheel-skull',['nacrene-n','nacrene-basic-badge'],/Dragon Skull/],
 ['unova:chargestone-cave','chargestone-n',['driftveil-quake-badge','route6-clay-clearance'],/N/],
 ['unova:dragonspiral-tower','dragonspiral-jump-room',['icirrus-freeze-badge','dragonspiral-entry-stair','dragonspiral-pillar-stair'],/Cross the jumping-platform chamber/],
 ['unova:dragonspiral-tower','dragonspiral-ring-room',['icirrus-freeze-badge','dragonspiral-entry-stair','dragonspiral-pillar-stair','dragonspiral-jump-room','dragonspiral-plasma-4f'],/Cross the ring-shaped chamber/],
 ...['b1f','b2f','b3f','b4f'].map((floor,i)=>['unova:relic-castle','relic-plasma-'+floor,['dragonspiral-n','relic-story-west-stair',...['b1f','b2f','b3f','b4f'].slice(0,i).map(x=>'relic-plasma-'+x)],new RegExp('Reach '+floor.toUpperCase())]),
 ['unova:twist-mountain','twist-surf',['twist-cheren'],/HM - Surf/]
];
const password='synthetic-story-dungeon-browser';
async function check(browser,origin,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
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
   const ref=[...pack.objectives,...pack.storyReviewCandidates,...pack.gymMilestones].find(x=>x.id===id);
   await page.evaluate(({area,prior})=>{
    const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,refs=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates];
    const run=C.newRun({id:'synthetic-'+area,name:'Synthetic dungeon review',mode:'story',at:Date.now()-60000});let h=[],t=run.startedAt;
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
   for(let i=0;i<25&&!(title.test(await note.innerText())&&(await note.innerText()).includes(ref.storyRouteDirections.phase));i++){
    const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
   }
   const before=await snapshot(),actual=await note.innerText();
   assert.match(actual,title);assert.match(actual,/Historical community directions, not gameplay verified/);
   for(const step of ref.storyRouteDirections.steps)assert.ok(actual.includes(step),id+' missing '+step+' in '+actual);
   const m=await page.evaluate(area=>({html:V5PuzzleReferences.render(area),reference:V5PuzzleReferences.reference(area)}),area);
   for(const step of ref.storyRouteDirections.steps)assert(m.reference.checkpoint.steps.some(x=>x.includes(step)),step);
   assert.equal(m.reference.routable,false);assert.equal(m.reference.checkpoint.gameplayVerified,false);assert.match(m.html,/not gameplay verified/);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(await snapshot(),before);
   if(openingCaves.includes(id)){
    const old=JSON.parse(before)[1];await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    assert.equal(after.at(-1).objective,JSON.stringify([area,...(ref.targets[0]||['guide-action',id])]));
    const optional=id==='wellspring-rescue'?['items','tm-detect']:id==='pinwheel-skull'?['items','moon']:['items','nugget'];
    assert.ok(!after.some(e=>e.objective===JSON.stringify([area,...optional])));
    const [target,dest]=id==='wellspring-rescue'?['unova:route-3',/Go to Route 3/]:id==='pinwheel-skull'?['unova:skyarrow-bridge',/Go to Skyarrow Bridge/]:['unova:mistralton-city',/Go to Mistralton City/];
    for(let i=0;i<25&&!dest.test(await note.innerText());i++){
      const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),dest);
    await page.locator('[data-playthrough-open-area="'+target+'"]').click();
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
   }
   if(id==='twist-surf'){
    assert.equal(m.reference.checkpoint.unordered,true);
    await page.locator('[data-guide-confirm]').click();
    for(let i=0;i<25&&!/Go to Icirrus City/.test(await note.innerText());i++){
      const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
    }
    const handoffText=await note.innerText(),after=await snapshot();
    assert.match(handoffText,/Go to Icirrus City/);
    for(const step of ref.storyRouteDirections.steps)assert(handoffText.includes(step),step);
    assert.equal(JSON.parse(after)[1].length,JSON.parse(before)[1].length+1);
    assert.equal(await snapshot(),after);
   }
   console.log(width,id,'Guide page and manual checkpoints passed; no progress change except explicit manual mark');
  }
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of [390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
