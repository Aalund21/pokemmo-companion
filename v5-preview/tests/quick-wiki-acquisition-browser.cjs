const assert=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-quick-wiki-12345',server=createServer({password});
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const progress=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await progress(), main=page.locator('#content'), title=main.locator('[data-wiki-acquisition-title]');
 const dialog=page.getByRole('dialog',{name:'Quick reference search'}),query=dialog.getByLabel('Search references'),launch=page.getByRole('button',{name:'Quick search',exact:true});
 async function article(name,kind){
  await launch.click();await query.fill(name);await dialog.getByLabel('Filter by type').selectOption(kind);
  await dialog.locator('[data-v5-find-result]').filter({has:page.getByText(name,{exact:true})}).filter({hasText:'Acquisition sources'}).click();
  await title.filter({hasText:name+' · '+kind}).waitFor();
  await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-wiki-acquisition-title'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 }
 await article('HM - Defog','item');assert.match(await main.innerText(),/Officially added/);
 await article('Spore','move');assert.match(await main.innerText(),/Cancel evolution/);
 await article('Toxic Orb','item');assert.match(await main.innerText(),/Wild held item/);
 await article('False Swipe','move');assert.match(await main.innerText(),/Shopping Mall Nine/);
 await article('Rare Candy','item');const pager=main.locator('[data-wiki-acquisition-pager="top"]');
 assert.match(await pager.innerText(),/1–42 of 86/);
 await pager.getByRole('button',{name:'Next',exact:true}).click();
 assert.match(await pager.innerText(),/43–84 of 86/);
 await article('HM - Rock Smash','item');
 const key='["sinnoh:oreburgh-gate","items","rock-smash"]';
 const i=await main.locator('[data-wiki-acquisition-record]').evaluateAll((els,key)=>els.findIndex(el=>el.dataset.wikiAcquisitionRecord===key),key);
 assert.ok(i>=0);await main.locator('[data-wiki-acquisition-record]').nth(i).click();
 await page.locator('[data-ab-item-row="rock-smash"]').waitFor();
 assert.equal(await page.evaluate(()=>window.v5OpenWikiAcquisitionReference('move:spore','item','Spore')),false);
 assert.equal(await page.evaluate(()=>window.v5OpenWikiAcquisitionReference('move:spore','move','False Swipe')),false);
 await page.evaluate(()=>{v5Owner=state.current;v5Loaded.moves={data:[{id:57,name:'Surf',type:'Water',skill_damage_type:'Special'}]};});
 await launch.click();await query.fill('Surf');await dialog.getByLabel('Filter by type').selectOption('move');
 await dialog.getByRole('button',{name:/Surf.*Acquisition sources/s}).waitFor();
 await dialog.getByRole('button',{name:/Surf.*Imported details/s}).click();
 await page.getByRole('heading',{name:'Surf · #57',exact:true}).waitFor();
 assert.equal(await progress(),before,'no progress changed');assert.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const b=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.FINDER_WIDTH?[Number(process.env.FINDER_WIDTH)]:[320,390,1280]){
   const p=await b.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});p.setDefaultTimeout(12000);
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(p,origin);console.log(engine,width+' px quick Wiki acquisition passed')}finally{await p.close()}
  }}finally{await b.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
