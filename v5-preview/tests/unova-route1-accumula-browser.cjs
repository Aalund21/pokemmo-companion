'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{fixture}=require('./unova-route1-accumula-fixtures.cjs'),fs=require('node:fs');
const password='synthetic-route1-accumula',source='unova:route-1',dest='unova:accumula-town',key=JSON.stringify([source,'exits','handoff:'+dest]),intro=JSON.stringify([dest,'npcs','interaction:unova:accumula-town:juniper-center-intro']),nGoal=JSON.stringify([dest,'trainers','npc:unova:accumula-n']);
async function check(browser,origin,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});page.setDefaultTimeout(20000);
 const actual=process.env.UNOVA_ROUTE1_CATALOG;let catalog=fixture();
 if(actual)catalog={...catalog,areas:JSON.parse(fs.readFileSync(actual,'utf8'))};
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(['/api/unova-map/current/release','/api/unova-map/current/catalog'].includes(u.pathname))return r.fulfill({status:404});if(u.pathname==='/api/unova-map/v122/catalog')return r.fulfill({json:catalog});if(u.pathname.startsWith('/api/unova-map/v122/image/'))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#709b67"/></svg>'});return r.continue();});
 const m=()=>page.frameLocator('.guide-map-frame iframe'),query=async()=>new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams,progress=()=>page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5||[]));
 try{
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(source=>{
   const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,ref=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates],run=C.newRun({name:'Synthetic Route 1 story review',id:'synthetic-route1-story',mode:'story',at:Date.now()-60000});let history=[],t=run.startedAt;
   for(const id of ['nuvema-starter','nuvema-bianca','nuvema-cheren','nuvema-xtransceiver','nuvema-bianca-house','nuvema-cheren-lab','nuvema-dex','nuvema-town-map','route1-juniper-balls','route1-bianca-check']){
    const row=ref.find(x=>x.id===id),area=V5Routes.find(x=>x.id===row.areaId),guide=C.guideActionTarget(area,JSON.stringify([area.id,'guide-action',id]));
    if(guide)history=A.record(history,run,area,R,C,{objective:guide.key,kind:'story-action',at:++t,confirmed:true,evidence:'Synthetic prior mark',result:guide.result,actionCompleted:true});else for(const target of row.targets)history=A.record(history,run,area,R,C,{objective:JSON.stringify([area.id,...target]),kind:target[0]==='trainers'?'trainer-victory':'item-collected',at:++t,confirmed:true,evidence:'Synthetic prior mark',result:'victory',stage:'story',actionCompleted:true});
   }
   V().drafts.challengeV5={run,area:source,quickStart:true};V().drafts.storyEvidenceV5=history;V().routeChecksV5={};save();go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
  },source);
  const resume=page.getByRole('button',{name:'Continue',exact:true});if(await resume.count())await resume.click();
  await page.getByText(/Next: Go to Accumula Town/).waitFor();const before=await progress(),q=await query();console.log(width,'Route 1 departure',q.toString());
  assert.equal(q.get('nextExit'),'Accumula Town');assert.equal(q.get('departureGoal'),JSON.stringify([source,'npcs','interaction:unova:route-1:bianca-encounter-dialogue']));
  await m().locator('#guideNextMapPin').waitFor({state:'attached'});await m().locator('#guideReferenceCorridor').waitFor({state:'attached'});assert.match(await m().locator('#guideReferenceCorridor').getAttribute('aria-label'),/not verified/);
  await page.locator('[data-playthrough-open-area="'+dest+'"]').click();await page.getByText(/Next: Complete Juniper’s Pokémon Center introduction/).waitFor();
  const after=await query();console.log(width,'Accumula arrival',after.toString());assert.equal(after.get('goal'),intro);assert.equal(after.get('arrivalFrom'),'Route 1');assert.equal(after.get('arrivalGoal'),key);assert.equal(after.get('navigationArrival'),'1');
  await m().locator('[data-guide-doorway-approach]').waitFor({state:'attached'});assert.equal(await m().getByLabel('Map section').inputValue(),'0');await m().locator('[data-guide-accumula-door-landmark]').waitFor({state:'attached'});await m().locator('#guideReferenceCorridor').waitFor({state:'attached'});assert.match(await m().locator('#guideReferenceCorridor').getAttribute('aria-label'),/door|professor/i);assert.equal(await progress(),before);
  await m().locator('[data-connection-pin="397:0"]').click();await m().locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor({state:'attached'});
  assert.equal(await m().getByLabel('Map section').inputValue(),'1');assert.equal(await m().locator('#guideReferenceCorridor').count(),0);assert.equal(await progress(),before);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next:.*N \(first battle\)|Next:.*N/).waitFor();const next=await query(),afterIntro=await progress();console.log(width,'Accumula N return',next.toString());assert.equal(next.get('goal'),nGoal);assert.equal(next.get('fromGoal'),intro);
  await m().locator('[data-guide-doorway-approach]').waitFor({state:'attached'});assert.equal(await m().getByLabel('Map section').inputValue(),'1');assert.equal(await m().locator('#guideReferenceCorridor').count(),0);
  await m().locator('[data-connection-pin="398:0"]').click();await m().locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor({state:'attached'});await m().locator('#guideReferenceCorridor').waitFor({state:'attached'});assert.match(await m().locator('#guideReferenceCorridor').getAttribute('aria-label'),/door-side landmark/);assert.equal(await progress(),afterIntro);
  assert.deepEqual(errors,[]);console.log(width,'source-only Route 1 north, Center entrance, indoor cue, return to N verified');
 }catch(e){console.log('body',await m().locator('body').innerText().catch(()=>''));throw e;}finally{await context.close();}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
