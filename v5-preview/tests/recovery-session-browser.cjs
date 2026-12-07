/* Local synthetic farming review regression. No client data or external network. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function inspect(browser,origin,width,height){
 const page=await browser.newPage({viewport:{width,height}});
 page.setDefaultTimeout(15000);
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()});
 await page.route('**/*',async r=>{const u=r.request().url();if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/(144|145|146|243|244|245)\.png$/.test(u))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><circle cx="18" cy="18" r="12"/></svg>'});if(!u.startsWith(origin+'/')){external.push(u);await r.abort()}else await r.continue()});
 try{
  await page.goto(origin,{waitUntil:'load'});
  await page.evaluate(()=>{
   const d=V().drafts,now=Date.now(),id=V5PathGraph.key('Hoenn','Route 111');
   d.atlasRegionalAccessV5={records:[{region:'Hoenn',ability:'Rock Smash',acquired:true,confirmed:true}],flyMaps:[]};
   d.rockRevisitV5={records:[{id:'synthetic-rock',areaId:id,rockId:'Synthetic rock',patch:'Synthetic patch',conditions:'Synthetic room',brokenAt:now-2400000,absentAt:now-2040000,readyAt:now-1800000,latestBreakAt:now-900000,sameConditions:true}]};
   const common={region:'Hoenn',origin:id,mode:'none',healers:[],minutesPerTransition:1,horizon:30,planned:false};
   d.recoveryLoopV5={...common,sites:[{id:'synthetic-rock',duration:1,ppCost:2}],maxPP:4,currentPP:4,stock:0,restore:1,itemMinutes:.1};
   d.partyLoopV5={...common,sites:[{id:'synthetic-rock',duration:1,costs:{move:2}}],pools:[{id:'move',member:'Synthetic slot 1',move:'Synthetic move',max:4,current:4}],items:[]};
   save();rerender();
  });
  const cases=[{tab:'Recovery farming loops',form:'recovery-loop',draft:'recoveryLoopV5',result:'2 modeled rock visits'},{tab:'Party PP farming',form:'party-loop',draft:'partyLoopV5',result:'2 modeled visits'}];
  for(const c of cases){
   await page.evaluate(tab=>go('Adventure',tab),c.tab);
   const form=page.locator('form[data-'+c.form+'="plan"]');
   const content=page.locator('#content');
   const simulate=async()=>{
    const checkbox=form.locator('[name="confirmed"]');
    if(await checkbox.count())await checkbox.check();
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(result=>document.querySelector('#content')?.textContent.includes(result),c.result);
   };
   const stale=async()=>{assert.ok((await content.textContent()).includes('Recovery confirmation expired'));assert.ok(!(await content.textContent()).includes(c.result));};
   await simulate();
   await page.evaluate(tab=>{V().drafts.patchReviewV5={...V().drafts.patchReviewV5,currentVersion:'Synthetic changed patch '+tab};save();rerender()},c.tab);
   await stale();await simulate();
   await form.locator('[name="horizon"]').fill('31');
   await page.evaluate(()=>{const original=Date.now;try{const now=original();Date.now=()=>now+301000;updateClocks()}finally{Date.now=original}});
   assert.equal(await form.locator('[name="horizon"]').inputValue(),'31');
   await form.locator('[name="horizon"]').fill('30');
   await stale();await simulate();
   await page.reload();await page.evaluate(tab=>go('Adventure',tab),c.tab);
   await stale();assert.equal(await page.evaluate(k=>V().drafts[k].sites.length,c.draft),1);
   await simulate();
   await page.evaluate(()=>{V().drafts.rockRevisitV5.records[0].latestBreakAt+=1000;save();rerender()});
   await stale();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
   console.log(width+' '+c.tab+' freshness regression passed');
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await page.close()}
}
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch();
 try{for(const [w,h] of [[390,844],[1280,900]])await inspect(browser,origin,w,h)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
