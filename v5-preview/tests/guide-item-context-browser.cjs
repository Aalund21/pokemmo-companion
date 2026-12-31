'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{cases}=require('./guide-item-context-fixtures.cjs');
const password='synthetic-guide-item-context-test';
async function check(page,origin,width){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());
 await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
 for(const c of cases){
  await page.evaluate(c=>{
   const route=V5Routes.find(r=>r.id===c.area),item=route.items.find(i=>i.id===c.id);
   if(!item||item.name!==c.name)throw Error('Exact item fixture mismatch '+c.id);
   const d=V().drafts,run=V5Challenge.newRun({id:'item-context-'+c.id,name:'Synthetic test',at:Date.now()-60000,mode:'completion'});
   d.challengeV5={run,area:route.id,quickStart:true};
   d.atlasRegionalAccessV5={enabled:true,region:route.region,records:(c.access||[]).map(ability=>({region:route.region,ability,acquired:true,confirmed:true})),flyMaps:[]};
   d.storyEvidenceV5=c.done?V5StoryEvidence.record([],run,route,V5RouteTools,V5Challenge,{kind:'item-collected',objective:JSON.stringify([route.id,'items',item.id]),confirmed:true,actionCompleted:true,at:Date.now()-30000,evidence:'Synthetic local browser test only'}):[];
   go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
  },c);
  const cont=page.getByRole('button',{name:'Continue',exact:true});if(await cont.count())await cont.click();
  const step=page.getByRole('region',{name:'Current step'}),pages=page.getByRole('navigation',{name:'Walkthrough pages'});await step.waitFor();
  const snapshot=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().drafts.storyEvidenceV5,V().routeChecksV5]));
  const before=await snapshot(),prev=pages.getByRole('button',{name:'Previous',exact:true}),next=pages.getByRole('button',{name:'Next',exact:true});
  if(!await prev.isDisabled())await prev.evaluate(b=>{b.dataset.guidePage='0';b.click()});
  let found=false;
  for(let i=0;i<100;i++){
   if((await step.locator('b').first().textContent())===c.name){
    const t=await step.innerText();const mark=pages.getByRole('button',{name:c.done?'Undo done':'Mark done',exact:true});
    // Identical names can exist on different floors; proof is exact step action.
    const action=await mark.count()?await mark.evaluate(b=>b.dataset.guideConfirm||b.dataset.guideUndo):null;
    if(action?.includes(c.id)){
     found=true;
     if(process.env.BASELINE){for(const x of c.expected.filter(x=>x.startsWith('Listed')))assert(!t.includes(x),t);console.log(width,c.id,'baseline',t);}
     else {for(const x of c.expected)assert.ok(t.includes(x),c.id+' '+t);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);console.log(width,c.id,'PASS',t.replace(/\n/g,' '));}
     break;
    }
   }
   if(await next.isDisabled())break;await next.evaluate(b=>b.click());
  }
  assert(found,'missing exact guide step '+c.id);assert.equal(await snapshot(),before);
  // Without the synthetic observation or confirmed field access, show the
  // context in the existing access-review row, never expose Mark done.
  if(!process.env.BASELINE){
   await page.evaluate(()=>{V().drafts.storyEvidenceV5=[];V().drafts.atlasRegionalAccessV5.records=[];window.v5GuideShowNext();rerender()});
   const pending=await snapshot(),key=JSON.stringify([c.area,'items',c.id]);
   const exact=await page.locator('[data-guide-item-review]').evaluateAll((els,k)=>els.find(x=>x.dataset.guideItemReview===k)?.textContent,key);
   assert(exact,c.id+' missing access review context');
   for(const x of c.expected)assert(exact.includes(x),c.id+' '+exact);
   assert.equal(await page.locator('[data-guide-confirm]').evaluateAll((els,k)=>els.some(e=>JSON.parse(e.dataset.guideConfirm)[3]===k),key),false);
   assert.equal(await snapshot(),pending);
  }
 }
 assert.deepEqual(errors,[]);
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch({headless:true});for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280]){
  const p=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});p.setDefaultTimeout(18000);
  try{await check(p,'http://127.0.0.1:'+server.address().port,width)}finally{await p.close()}
 }}finally{await browser?.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
