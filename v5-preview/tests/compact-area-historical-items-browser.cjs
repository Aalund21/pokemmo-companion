/* Authenticated local-only compact item-card evidence and historical mark regression. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-historical-item-12345',host=createServer({password});
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 const area='unova:pinwheel-forest',oldKey=JSON.stringify([area,'items','ether2']),currentKey=JSON.stringify([area,'items','ether1']);
 await page.evaluate(([oldKey,currentKey])=>{V().ui.externalArtworkV5=false;V().routeChecksV5={...(V().routeChecksV5||{}),[oldKey]:true,[currentKey]:true};save()},[oldKey,currentKey]);
 const flags=()=>page.evaluate(()=>({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),root=page.locator('[data-area-browser]');
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 const openArea=async(id,name)=>{
  a.equal(await page.evaluate(id=>window.v5OpenCompactArea(id),id),true);
  await root.getByRole('heading',{name,exact:true}).waitFor();
  await root.getByRole('button',{name:'Items & gifts',exact:true}).click();
 };
 await openArea(area,'Pinwheel Forest');
 const search=root.getByRole('searchbox',{name:'Find item or gift'}),status=root.getByLabel('Collection status',{exact:true});
 const currentCount=await page.evaluate(id=>V5Routes.find(r=>r.id===id).items.filter(i=>i.reportedUnavailable!==true).length,area);
 a.equal(await root.locator('[data-ab-item-row]').count(),currentCount);
 a.equal(await root.locator('[data-ab-item-row="ether2"],[data-ab-item-row="candy"]').count(),0);
 const history=root.locator('[data-ab-historical-items]'),old=history.locator('[data-ab-historical-row="ether2"]'),itemProgress=root.locator('[data-ab-progress-kind="items"] progress');
 a.equal(await history.getAttribute('open'),null);
 a.match(await history.locator('summary').innerText(),/Historical item references \(2\)/);
 const progressValue=await itemProgress.getAttribute('value');
 await history.locator('summary').click();await old.waitFor();a.match(await old.innerText(),/Prior mark recorded/);
 a.match(await old.innerText(),/historical reference only/);a.equal(await old.locator('[data-ab-map-objective]').count(),0);
 a.match(await old.getByRole('link',{name:'Availability review ↗',exact:true}).getAttribute('href'),/^https:\/\//);
 const candy=history.locator('[data-ab-historical-row="candy"]');
 a.match(await candy.innerText(),/Reported unavailable/);a.equal(await candy.locator('[data-ab-item],[data-ab-map-objective]').count(),0);
 a.deepEqual(await flags(),before,'opening history does not remove old marks');
 await old.getByRole('button',{name:'Undo old mark: Ether',exact:true}).click();
 a.match(await old.innerText(),/Reported unavailable/);a.equal(await history.getAttribute('open'),'');
 a.equal(await old.locator('[data-ab-item]').count(),0);
 const after=await flags();a.deepEqual(after,{...before,checks:{...before.checks,[oldKey]:false}});
 a.equal(await itemProgress.getAttribute('value'),progressValue,'historical mark does not count toward current items');
 await search.fill('Ether');await status.selectOption('review');
 a.equal(await root.locator('[data-ab-item-row]').count(),0);a.equal(await history.locator('[data-ab-historical-row]').count(),1);
 a.match(await history.innerText(),/Reported unavailable/);a.ok(!(await history.innerText()).includes('Other choice selected'));await fit();
 // Current disputed rewards keep their source evidence but no false availability claim.
 const disputed=JSON.stringify([area,'items','pecha-miguel']);
 a.equal(await page.evaluate(k=>window.v5OpenCompactAreaObjective(k),disputed),true);
 const berry=root.locator('[data-ab-item-row="pecha-miguel"]');await berry.waitFor();
 a.match(await berry.innerText(),/Availability disputed/);a.match(await berry.innerText(),/Current availability unresolved/);
 a.match(await berry.getByRole('link',{name:'Availability review ↗',exact:true}).getAttribute('href'),/^https:\/\//);
 a.deepEqual(JSON.parse(new URL(await berry.getByRole('link',{name:'Find on map',exact:true}).getAttribute('href'),origin).searchParams.get('goal')),JSON.parse(disputed));await fit();
 const pondKey=JSON.stringify(['hoenn:route-104','items','pond-potion']);
 a.equal(await page.evaluate(k=>window.v5OpenCompactAreaObjective(k),pondKey),true);
 const pond=root.locator('[data-ab-item-row="pond-potion"]');await pond.waitFor();
 a.match(await pond.innerText(),/Listed field access: Cut OR Surf/);a.match(await pond.innerText(),/×1/);
 await fit();
 const unknownKey=JSON.stringify(['hoenn:shoal-cave','items','tm-snowscape']);
 a.equal(await page.evaluate(k=>window.v5OpenCompactAreaObjective(k),unknownKey),false);
 await openArea('hoenn:shoal-cave','Shoal Cave');await root.getByRole('searchbox',{name:'Find item or gift'}).fill('Snowscape');
 const unknown=root.locator('[data-ab-item-row="tm-snowscape"]');await unknown.waitFor();
 a.match(await unknown.innerText(),/Item identity unresolved/);a.match(await unknown.innerText(),/Availability disputed/);
 a.equal(await unknown.locator('[data-ab-map-objective]').count(),0);await fit();
 a.deepEqual(await flags(),after,'only the expressly undone historical mark changed');
 a.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.HISTORICAL_ITEMS_WIDTH?[Number(process.env.HISTORICAL_ITEMS_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: separate historical items, explicit old-mark undo, disputed/alternative evidence, unresolved map rejection, no other progress changes')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
