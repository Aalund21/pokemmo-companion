'use strict';
// Actual authenticated Guide with synthetic prior observations only. No real
// game or geometry; missing map release is deliberate and must not imply a route.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const pack=require('../reference/challenge-reference.json');
const cases=[
 ['hoenn:rustboro-city','hoenn-roxanne-win',['hoenn-rustboro-cut'],/Roxanne/],
 ['hoenn:dewford-town','hoenn-brawly-win',['briney-transport'],/Brawly/],
 ['hoenn:mauville-city','hoenn-wattson-win',['mauville-rock-smash','hoenn-wally-win'],/Wattson/],
 ['hoenn:lavaridge-town','hoenn-flannery-win',['chimney-meteorite'],/Flannery/],
 ['hoenn:petalburg-city','hoenn-norman-win',['hoenn-petalburg-father','hoenn-roxanne-win','hoenn-brawly-win','hoenn-wattson-win','hoenn-flannery-win','hoenn-go-goggles'],/Norman/],
 ['hoenn:fortree-city','hoenn-winona-win',['route120-scope','fortree-gym-blocker'],/Winona/],
 ['hoenn:mossdeep-city','hoenn-tate-liza',['aqua-matt'],/Tate/],
 ['hoenn:sootopolis-city','hoenn-juan-win',['hoenn-sootopolis-steven','sootopolis-resolution','hoenn-waterfall'],/Juan/]
];
const password='synthetic-gym-puzzle-browser';
async function check(browser,origin,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];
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
    let run=C.newRun({id:'synthetic-'+area,name:'Synthetic Gym review',mode:'story',at:Date.now()-60000});let h=[],t=run.startedAt;
    for(const key of prior){
     const ref=refs.find(x=>x.id===key),route=V5Routes.find(r=>r.id===ref.areaId);
     if(ref.visitStage){
      const v=C.storyGuideVisit(run,route);if(v.next?.id!==ref.visitStage.id)throw Error('Invalid synthetic prior visit');
      run=C.recordStoryGuideVisit(run,route,{stage:v.next.id,at:++t,confirmed:true,evidence:'Synthetic prior return visit'});
     }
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
   for(let i=0;i<25&&!(title.test(await note.innerText())&&(await note.innerText()).includes(ref.firstVisitPuzzle.steps[0]));i++){
    const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
   }
   const before=await snapshot(),actual=await note.innerText();
   assert.match(actual,title);assert.match(actual,/Historical first visit \(not gameplay verified/);
   for(const step of ref.firstVisitPuzzle.steps)assert.ok(actual.includes(step),id+' missing '+step+' in '+actual);
   const m=await page.evaluate(area=>({html:V5PuzzleReferences.render(area),reference:V5PuzzleReferences.reference(area)}),area);
   assert.deepEqual(m.reference.checkpoint.steps.slice(0,ref.firstVisitPuzzle.steps.length),ref.firstVisitPuzzle.steps);
   const badge=m.reference.bypass?.badge;
   if(badge){
    const visit=await page.evaluate(({area,badge})=>V5PuzzleReferences.reference(area,{region:'hoenn',badges:[badge]}),{area,badge});
    assert.equal(visit.bypass.status,'earned');assert.equal(visit.bypass.exactPathVerified,false);assert.deepEqual(visit.checkpoint.steps,m.reference.checkpoint.steps);
   }
   if(id==='hoenn-juan-win')assert.match(m.html,/Optional trainer-floor detour/);
   assert.equal(m.reference.routable,false);assert.equal(m.reference.checkpoint.gameplayVerified,false);assert.match(m.html,/Not a rematch or badge-bypass route/);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(await snapshot(),before);console.log(width,id,'Guide page and manual checkpoints passed; no progress change');
  }
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of [390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
