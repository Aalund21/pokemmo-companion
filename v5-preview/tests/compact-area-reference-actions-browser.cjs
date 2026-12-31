/* Authenticated local-only run/coverage current item reference regression. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-compact-source-review-12345',host=createServer({password});
const key=(area,id)=>JSON.stringify([area,'items',id]);
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().drafts.challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const root=page.locator('[data-area-browser]'),fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 async function buttonFor(scope,action,k){
  const buttons=scope.locator('[data-ab-action="'+action+'"]'),index=await buttons.evaluateAll((els,k)=>els.findIndex(b=>b.dataset.abValue===k),k);
  a.ok(index>=0,k);return buttons.nth(index);
 }
 async function openArea(id,name){
  a.equal(await page.evaluate(id=>window.v5OpenCompactArea(id),id),true);await root.getByRole('heading',{name,exact:true}).waitFor();
 }
 async function exact(area,id,name){
  const card=root.locator('[data-ab-item-row="'+id+'"]');await card.waitFor();
  await page.waitForFunction(id=>document.activeElement.dataset.abItemRow===id,id);
  a.equal(await page.evaluate(()=>sub),'Area browser');a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),area);
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.tab),'items');
  a.equal(await root.getByRole('searchbox',{name:'Find item or gift'}).inputValue(),name);
  a.deepEqual(JSON.parse(new URL(await card.getByRole('link',{name:'Find on map',exact:true}).getAttribute('href'),origin).searchParams.get('goal')),JSON.parse(key(area,id)));await fit();
 }
 const before=await flags();
 // Existing coverage audit item flag is source evidence, not a legacy collection view.
 await openArea('hoenn:abandoned-ship','Abandoned Ship');
 await root.getByRole('button',{name:'Reference review',exact:true}).click();
 const items=root.locator('[data-ab-coverage-kind="items"]');await items.locator('summary').click();
 const pearlKey=key('hoenn:abandoned-ship','1f-pearl-string-1'),pearl=await buttonFor(items,'coverage-reference',pearlKey);
 a.equal(await pearl.innerText(),'Open reference');
 await pearl.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue='["sinnoh:solaceon-ruins","items","hm-defog"]';el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.tab),'coverage');
 await pearl.click();await exact('hoenn:abandoned-ship','1f-pearl-string-1','Pearl String');a.equal(await flags(),before);
 // Unknown-identity source-review action stays explicitly marked as advanced,
 // not an exact collectible card or a guessed map location.
 await openArea('hoenn:shoal-cave','Shoal Cave');await root.getByRole('button',{name:'Reference review',exact:true}).click();
 const unknown=root.locator('[data-ab-coverage-kind="items"]');await unknown.locator('summary').click();
 const bad=await buttonFor(unknown,'coverage-reference',key('hoenn:shoal-cave','tm-snowscape'));
 a.equal(await bad.innerText(),'Review source details');
 a.equal(await page.evaluate(k=>window.v5OpenCompactAreaObjective(k),key('hoenn:shoal-cave','tm-snowscape')),false);
 a.equal(await flags(),before);
 // Synthetic completion run: opening the required reference is navigation ONLY,
 // not run advancement or a manual collected flag.
 await page.evaluate(()=>{V().drafts.challengeV5={run:V5Challenge.newRun({id:'compact-current-reference-fixture',name:'Synthetic run',at:Date.now()-60000,mode:'completion'}),area:''};save()});
 await openArea('sinnoh:solaceon-ruins','Solaceon Ruins');
 const run=root.locator('[data-ab-run-panel]');await run.waitFor();
 if(await run.getAttribute('open')===null)await run.locator(':scope > summary').click();
 const runBefore=await flags(),defogKey=key('sinnoh:solaceon-ruins','hm-defog');
 const defog=await buttonFor(run,'run-reference',defogKey);
 a.equal(await defog.innerText(),'Open reference');
 await defog.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue='["hoenn:abandoned-ship","items","1f-pearl-string-1"]';el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'sinnoh:solaceon-ruins');
 await defog.click();await exact('sinnoh:solaceon-ruins','hm-defog','HM - Defog');
 a.equal(await flags(),runBefore);
 a.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.COMPACT_SOURCE_WIDTH?[Number(process.env.COMPACT_SOURCE_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: exact coverage/run item cards, explicit unresolved review, stale actions rejected and no progress mutation')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
