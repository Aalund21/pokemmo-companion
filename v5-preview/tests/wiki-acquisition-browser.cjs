/* Authenticated local-only Chromium and optional WebKit regression. */
const assert=require('node:assert/strict');
const pw=require('playwright');
const password='synthetic-wiki-acquisition-12345';
const {createServer}=require('../beta-server.cjs');
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const progress=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await progress();
 await page.evaluate(()=>go('Adventure','Find items & moves'));
 const f=page.locator('form[data-wiki-acquisition-search]'),main=page.locator('#content');
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 const pager=main.locator('[data-wiki-acquisition-pager="top"]'),bottom=main.locator('[data-wiki-acquisition-pager="bottom"]');
 const visibleRows=main.locator('[data-wiki-acquisition-row]');
 async function checkPage(start,end,total){
  assert.equal(await pager.getByRole('status').innerText(),(start+1)+'–'+end+' of '+total);
  const rows=await visibleRows.evaluateAll(els=>els.map(el=>Number(el.dataset.wikiAcquisitionRow)));
  assert.deepEqual(rows,Array.from({length:end-start},(_,i)=>start+i));
  assert.equal(await pager.getByRole('button',{name:'Previous',exact:true}).isDisabled(),start===0);
  assert.equal(await pager.getByRole('button',{name:'Next',exact:true}).isDisabled(),end===total);
  assert.equal(await bottom.getByRole('button',{name:'Next',exact:true}).isDisabled(),end===total);
  await fit();return rows;
 }
 const next=()=>pager.getByRole('button',{name:'Next',exact:true}).click();
 const previous=()=>pager.getByRole('button',{name:'Previous',exact:true}).click();

 await f.locator('[name=query]').fill('false swipe');await f.locator('[name=kind]').selectOption('move');
 await f.getByRole('button',{name:'Search',exact:true}).click();
 const move=main.getByRole('button',{name:'False Swipe',exact:true});
 await move.focus();await page.keyboard.press('Enter');
 await main.getByText('False Swipe · move',{exact:true}).waitFor();
 assert.equal(await main.locator('[data-wiki-acquisition-title]').evaluate(x=>x===document.activeElement),true);
 await main.getByRole('button',{name:'TM - False Swipe',exact:true}).click();
 await main.getByText('TM - False Swipe · item',{exact:true}).waitFor();
 await main.getByRole('button',{name:'Unova · Shopping Mall Nine',exact:true}).click();
 await main.getByText('Shopping Mall Nine · Unova',{exact:true}).waitFor();
 await main.getByRole('button',{name:'TM - False Swipe',exact:true}).waitFor();
 const ordinals=await checkPage(0,42,315);
 assert.equal(await visibleRows.first().locator('[data-wiki-acquisition-open]').innerText(),'TM - False Swipe');
 // Stale and forged page controls cannot update another article, page or profile.
 const nextButton=pager.getByRole('button',{name:'Next',exact:true});
 for(const [field,value] of [['wikiAcquisitionArticle','item:rare candy'],['wikiAcquisitionFrom','2'],['wikiAcquisitionPage','7'],['wikiAcquisitionPage','Infinity'],['wikiAcquisitionPage','01']]){
  await nextButton.evaluate((el,[f,v])=>{const old=el.dataset[f];el.dataset[f]=v;el.click();el.dataset[f]=old},[field,value]);
  await checkPage(0,42,315);
 }
 await nextButton.evaluate(el=>{const owner=state.current;try{state.current='synthetic-stale-owner';el.click()}finally{state.current=owner}});
 await checkPage(0,42,315);
 // Bottom paging works when scrolling through a whole page.
 await bottom.getByRole('button',{name:'Next',exact:true}).click();
 ordinals.push(...await checkPage(42,84,315));
 for(let start=84;start<315;start+=42){await next();ordinals.push(...await checkPage(start,Math.min(start+42,315),315));}
 assert.deepEqual(ordinals,Array.from({length:315},(_,i)=>i));
 const later=visibleRows.last().locator('[data-wiki-acquisition-open]'),laterId=await later.getAttribute('data-wiki-acquisition-open'),laterName=await later.innerText();
 await later.click();await main.getByText(laterName+' · item',{exact:true}).waitFor();
 await main.getByRole('button',{name:'Back to previous entry',exact:true}).click();
 await checkPage(294,315,315);
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.wikiAcquisitionOpen),laterId);
 await page.reload({waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});await main.getByText('Shopping Mall Nine · Unova',{exact:true}).waitFor();
 await checkPage(294,315,315);
 await main.getByRole('button',{name:'Open area reference',exact:true}).click();
 await main.getByRole('heading',{name:'Shopping Mall Nine',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'unova:shopping-mall-nine');
 await page.evaluate(()=>go('Adventure','Find items & moves'));
 await main.getByText('Shopping Mall Nine · Unova',{exact:true}).waitFor();await checkPage(294,315,315);
 for(let i=0;i<2;i++)await main.getByRole('button',{name:'Back to previous entry',exact:true}).click();
 await main.getByRole('button',{name:'Back to search results',exact:true}).click();
 assert.equal(await f.locator('[name=query]').inputValue(),'false swipe');
 assert.equal(await f.locator('[name=kind]').inputValue(),'move');
 assert.equal(await move.evaluate(x=>x===document.activeElement),true);
 await f.locator('[name=query]').fill('does not exist');await f.getByRole('button',{name:'Search',exact:true}).click();
 await main.getByText('No local matches. This does not mean the item or move is unavailable.',{exact:true}).waitFor();

 await fit();
 async function article(name,kind='item'){
  await page.evaluate(()=>go('Adventure','Find items & moves'));
  while(await main.locator('[data-wiki-acquisition-back]').count())await main.locator('[data-wiki-acquisition-back]').click();
  await f.locator('[name=query]').fill(name);await f.locator('[name=kind]').selectOption(kind);
  await f.getByRole('button',{name:'Search',exact:true}).click();
  await main.getByRole('button',{name,exact:true}).click();
  await main.getByText(name+' · '+kind,{exact:true}).waitFor();await fit();
 }
 // Use exact attribute matching without CSS escaping embedded JSON quotes.
 const target=key=>main.locator('[data-wiki-acquisition-record]').evaluateAll((els,k)=>els.findIndex(el=>el.dataset.wikiAcquisitionRecord===k),key);
 async function exact(key){
  const i=await target(key);assert.ok(i>=0,key);return main.locator('[data-wiki-acquisition-record]').nth(i);
 }
 const hmKey='["sinnoh:oreburgh-gate","items","rock-smash"]',pondKey='["hoenn:route-104","items","pond-potion"]',berryKey='["unova:pinwheel-forest","items","pecha-miguel"]';
 await article('HM - Rock Smash');
 const hm=await exact(hmKey),hmRow=hm.locator('xpath=ancestor::div[contains(@class,"vrow")]');
 assert.match(await hmRow.innerText(),/west entrance on 1F/);assert.match(await hmRow.innerText(),/Coal Badge is required for field use rather than receipt/);
 assert.equal(await hmRow.locator('[data-wiki-nav],[data-wiki-map]').count(),0);
 // A forged, otherwise valid canonical key from a different article cannot jump.
 await hm.evaluate((el,key)=>{const old=el.dataset.wikiAcquisitionRecord;el.dataset.wikiAcquisitionRecord=key;el.click();el.dataset.wikiAcquisitionRecord=old},pondKey);
 await main.getByText('HM - Rock Smash · item',{exact:true}).waitFor();
 await hm.click();
 const root=page.locator('[data-area-browser]'),hmCard=root.locator('[data-ab-item-row="rock-smash"]');
 await hmCard.waitFor();await page.waitForFunction(()=>document.activeElement.dataset.abItemRow==='rock-smash');
 assert.deepEqual(JSON.parse(new URL(await hmCard.getByRole('link',{name:'Find on map',exact:true}).getAttribute('href'),origin).searchParams.get('goal')),JSON.parse(hmKey));
 await fit();
 await article('Potion');const pond=await exact(pondKey);
 assert.match(await pond.locator('xpath=ancestor::div[contains(@class,"vrow")]').innerText(),/Listed field access: Cut OR Surf/);
 await pond.click();await root.locator('[data-ab-item-row="pond-potion"]').waitFor();
 assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'hoenn:route-104');await fit();
 await article('Pecha Berry');const berry=await exact(berryKey);
 const berryRow=berry.locator('xpath=ancestor::div[contains(@class,"vrow")]');
 assert.match(await berryRow.innerText(),/Availability disputed/);assert.match(await berryRow.innerText(),/Current availability unresolved/);
 const availability=berryRow.getByRole('link',{name:'Availability review ↗',exact:true});await availability.waitFor();assert.match(await availability.getAttribute('href'),/^https:\/\/forums\.pokemmo\.com\//);
 assert.ok(await target('["unova:pinwheel-forest","items","pecha-irene"]')>=0);
 await berry.click();await root.locator('[data-ab-item-row="pecha-miguel"]').waitFor();await page.waitForFunction(()=>document.activeElement.dataset.abItemRow==='pecha-miguel');await fit();
 await article('Ether');assert.equal(await target('["unova:pinwheel-forest","items","ether2"]'),-1);
 assert.ok(!((await main.innerText()).includes('Flowers by SE stones')));
 assert.ok(await target('["unova:pinwheel-forest","items","ether1"]')>=0);await fit();
 assert.equal(await pager.count(),0,'short articles have no paging controls');
 await article('Rare Candy');
 const rareRows=await checkPage(0,42,86);
 const lastKey='["kanto:lost-cave","items","rare-candy"]';
 assert.equal(await target(lastKey),-1);
 const firstKey=main.locator('[data-wiki-acquisition-record]').first();
 await firstKey.evaluate((el,k)=>{const old=el.dataset.wikiAcquisitionRecord;el.dataset.wikiAcquisitionRecord=k;el.click();el.dataset.wikiAcquisitionRecord=old},lastKey);
 await checkPage(0,42,86);
 await next();rareRows.push(...await checkPage(42,84,86));
 await next();rareRows.push(...await checkPage(84,86,86));
 assert.deepEqual(rareRows,Array.from({length:86},(_,i)=>i));
 await previous();await checkPage(42,84,86);await next();await checkPage(84,86,86);
 const lastCandy=await exact(lastKey);await lastCandy.click();
 await root.locator('[data-ab-item-row="rare-candy"]').waitFor();
 assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'kanto:lost-cave');
 await page.evaluate(()=>go('Adventure','Find items & moves'));await checkPage(84,86,86);
 await main.getByRole('button',{name:'Back to search results',exact:true}).click();
 assert.equal(await f.locator('[name=query]').inputValue(),'Rare Candy');
 assert.equal(await f.locator('[name=kind]').inputValue(),'item');
 assert.equal(await main.getByRole('button',{name:'Rare Candy',exact:true}).evaluate(el=>el===document.activeElement),true);
 assert.equal(await progress(),before,'no story, collection, dex, inventory or profile mutations');
 assert.deepEqual(errors,[]);
}
(async()=>{
 const server=createServer({password});await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.ACQUISITION_WIDTH?[Number(process.env.ACQUISITION_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: 315 mall and 86 Rare Candy entries, page/reload/back focus, exact cards, stale/tampered controls rejected, no progress mutations')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
