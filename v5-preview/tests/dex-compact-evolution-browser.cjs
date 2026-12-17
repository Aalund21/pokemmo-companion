const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port,b=await chromium.launch();
 try{for(const width of [320,390,430,1280]){
  const page=await b.newPage({viewport:{width,height:812},isMobile:width<500,hasTouch:width<500});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const target=r.request().url();
   if(target.startsWith(url+'/'))return r.continue();
   if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\//.test(target))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24"/></svg>'});
   return r.abort();
  });
  await page.goto(url+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>go('Adventure','Find Pokémon'));
  const search=page.locator('[data-starter-dex] [name=query]');
  const result=id=>page.locator('[data-starter-select="'+id+'"]'),row=(card,type)=>card.locator('[data-dex-result-'+type+']');
  await search.fill('bulbasaur');
  const bulb=result(1),rank=bulb.locator('[data-dex-bst-rank]'),tier=bulb.locator('[data-dex-result-tier]');
  a.equal(await rank.innerText(),'BST #492');
  a.match(await rank.getAttribute('aria-label'),/492 of 649 · 318 total/);
  const [tierBox,rankBox]=await Promise.all([tier.boundingBox(),rank.boundingBox()]);
  a.ok(rankBox.x>=tierBox.x+tierBox.width&&Math.abs(rankBox.y-tierBox.y)<3,'rank stays beside tier');
  const header=await rank.evaluate(el=>el.closest('.dex-result-heading').firstElementChild.getBoundingClientRect().right);
  a.ok(rankBox.x+rankBox.width<=header+1,'rank fits within header column at '+width+' '+JSON.stringify({tierBox,rankBox,header}));
  a.match(await row(bulb,'single').innerText(),/Single.*Kanto.*Viridian Forest/s);
  const location=await row(bulb,'single').locator('.dex-result-region').evaluate(el=>({right:el.getBoundingClientRect().right,limit:el.closest('.dex-result-location-value').getBoundingClientRect().right}));
  a.ok(location.right<=location.limit,'full region fits within the row');
  const statColor=await bulb.locator('[data-dex-result-stat="sp_attack"] b').evaluate(el=>getComputedStyle(el).color);
  const evColor=await row(bulb,'ev').locator('[data-dex-stat="sp_attack"]').evaluate(el=>getComputedStyle(el).color);
  a.equal(evColor,statColor);
  const eggFit=await bulb.locator('[data-dex-result-eggs] img').evaluate(img=>{
   const a=img.getBoundingClientRect(),b=img.parentElement.getBoundingClientRect();
   return a.bottom<=b.bottom+.5&&a.top>=b.top-.5&&a.left>=b.left-.5&&a.right<=b.right+.5;
  });
  a.equal(eggFit,true,'egg art stays inside its box');
  await search.fill('charmander');
  const charm=result(4),charmOpen=charm.locator('[data-starter-card-open]');
  a.doesNotMatch(await row(charm,'single').innerText(),/Form #0/i);
  await charmOpen.click();
  const chain=page.locator('[data-dex-evolution-chain]');
  a.deepEqual(await chain.locator('.dex-evolution-stage > span:last-child').allTextContents(),['Charmander','Charmeleon','Charizard']);
  a.equal(await chain.locator('img').count(),3);
  a.deepEqual(await chain.locator('[data-dex-evolution-method="pokemmo-reference"]').allTextContents(),['Level 16','Level 36']);
  a.equal(await chain.locator('[data-from="5"][data-to="6"]').getAttribute('aria-label'),'From Charmeleon: Level 36');
  await chain.getByRole('button',{name:'View Charizard details'}).click();
  await page.getByRole('dialog',{name:'Charizard details'}).waitFor();
  a.equal((await chain.locator('[aria-current=true]').innerText()).trim(),'Charizard');
  await page.getByRole('button',{name:'Close Pokémon details'}).click();
  a.equal(await charmOpen.evaluate(el=>document.activeElement===el),true);
  await search.fill('magnemite');
  const dense=result(81);
  const denseLabels=dense.locator('.dex-match-labels');
  await denseLabels.first().waitFor();
  a.doesNotMatch(await dense.locator('[data-dex-type-matchups]').innerText(),/\d+ types?/);
  a.ok(await denseLabels.evaluateAll(rows=>rows.every(row=>{
   const chips=[...row.querySelectorAll('.dex-type-chip')],bounds=row.getBoundingClientRect();
   return getComputedStyle(row).overflowX==='auto'&&row.tabIndex===0&&chips.every(chip=>{
    const r=chip.getBoundingClientRect();
    return chip.textContent.toLowerCase()===chip.dataset.dexType&&r.top>=bounds.top-.5&&r.bottom<=bounds.bottom+.5;
   });
  })),'every matchup uses full readable names within the row at '+width);
  const overflow=await denseLabels.evaluateAll(rows=>rows.findIndex(row=>row.scrollWidth>row.clientWidth+1));
  if(width<500)a.ok(overflow>=0,'dense cards need horizontal scrolling on phones');
  if(overflow>=0){
   const row=denseLabels.nth(overflow);
   await row.scrollIntoViewIfNeeded();
   a.equal(await row.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   }),true,'card-open overlay must not intercept matchup scrolling');
   await row.focus();
   await row.evaluate(el=>el.scrollLeft=0);
   await row.scrollIntoViewIfNeeded();
   const hit=await row.boundingBox();
   if(width<500){
    // Test an actual Chromium touch swipe on the compact mobile viewport.
    const cdp=await page.context().newCDPSession(page),y=hit.y+hit.height/2;
    const point=(x)=>({x,y,id:1});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(hit.x+hit.width-4)]});
    for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(hit.x+hit.width-4-i*(hit.width-8)/5)]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.detach();
   }else{
    await page.mouse.move(hit.x+hit.width/2,hit.y+hit.height/2);
    await page.mouse.wheel(500,0);
   }
   await page.waitForFunction(el=>el.scrollLeft>0,await row.elementHandle(),{timeout:4000});
   a.equal(await page.locator('#starter-dex-popup').count(),0,'scrolling must not open a detail dialog');
  }
  await search.fill('ivysaur');
  a.deepEqual(await row(result(2),'ev').locator('[data-dex-stat]').allTextContents(),['SpA +1','SpD +1']);
  for(const [name,id] of [['Jigglypuff',39],['Wigglytuff',40]]){
   await search.fill(name);
   const mon=result(id);
   a.deepEqual(await mon.locator('.dex-result-types .dex-type-chip').allTextContents(),['Normal']);
   a.match(await mon.locator('[data-dex-result-eggs]').innerText(),/Fairy/,'Fairy egg group is unrelated and remains');
   for(const [damage,type] of [['2','fighting'],['0','ghost']]){
    a.equal(await mon.locator('[data-dex-damage-multiplier="'+damage+'"] [data-dex-type="'+type+'"]:visible').count(),1);
   }
   a.doesNotMatch(await mon.locator('[data-dex-type-matchups]').innerText(),/Not available/);
   await mon.locator('[data-starter-card-open]').click();
   const dialog=page.getByRole('dialog',{name:name+' details'});
   a.deepEqual(await dialog.locator('[data-dex-species-identity] .dex-type-chip').allTextContents(),['Normal']);
   a.equal(await dialog.locator('[data-dex-damage-multiplier="0"] [data-dex-type="ghost"]').count(),1);
   await dialog.getByRole('button',{name:'Close Pokémon details'}).click();
  }
  const filters=page.locator('.dex-search-filters');
  await filters.locator('summary').first().click();
  const first=filters.locator('select[name=typeFirst]');
  a.equal(await first.locator('option[value="Fairy"]').count(),0);
  await first.selectOption('Normal');
  a.equal(await result(40).count(),1,'PokeMMO typing also drives search');
  await first.selectOption('Fire');
  a.equal(await result(40).count(),0);
  await first.selectOption('');
  await filters.locator('[data-dex-filter-done]').click();
  await search.fill('pidge');
  const pidgey=result(16),pidgeot=result(18),next=row(pidgey,'evolution').getByRole('button',{name:'Pidgeotto',exact:true});
  a.match(await row(pidgey,'single').innerText(),/Single.*Route 1.*50%/s);
  a.match(await row(pidgey,'single').getAttribute('title'),/not a confirmed global best/);
  a.match(await row(pidgey,'multi').innerText(),/Multi.*Kanto.*Route 1.*100%/s);
  a.match(await row(pidgey,'multi').getAttribute('title'),/Autumn.*Sweet Scent.*3×/);
  a.match(await row(result(17),'single').innerText(),/Single.*Five Isle Meadow.*45%/s);
  a.match(await row(result(17),'multi').innerText(),/Multi.*Berry Forest.*5%/s);
  a.match(await row(pidgeot,'evolution').innerText(),/Evolved from.*Pidgeotto/s);
  a.equal(await row(pidgeot,'evolution').getByRole('button',{name:'Pidgeotto',exact:true}).count(),1);
  const popup=page.getByRole('dialog',{name:'Pidgeotto details'});
  if(width<500)await next.tap();else await next.press('Enter');
  await popup.waitFor();
  await popup.getByText('Where to find it',{exact:true}).click();
  const areaRows=(root,region,area)=>root.locator('[data-dex-encounter-row]').filter({has:page.getByRole('cell',{name:region,exact:true})}).filter({has:page.locator('[data-dex-map-place]').filter({hasText:new RegExp('^'+area+'(?:\\s+Map overview)?$')})});
  const berry=areaRows(popup,'Kanto','Berry Forest');
  a.ok(await berry.count()>0);
  const rates=await berry.locator('[data-dex-time]').allTextContents();
  a.equal(Math.max(...rates.filter(x=>/^\d+(?:\.\d+)?%$/.test(x.trim())).map(x=>parseFloat(x))),40);
  a.match(await popup.locator('[data-dex-ranked-results]').innerText(),/Five Isle Meadow/);
  a.equal(await berry.locator('details a[href="https://pikammo.fr/Pokemmo/en/locations/berry-forest"]').count(),2);
  a.equal(await berry.locator('details a[href="https://mmobreeder.com/locations/kanto-berry-forest"]').count(),2);
  const referenced=berry.filter({has:page.locator('details a[href="https://mmobreeder.com/locations/kanto-berry-forest"]')});
  a.ok(await referenced.count()>=2);
  for(const record of await referenced.all()){
   await record.locator('details > summary').click();
   a.equal(await record.getByRole('link',{name:/^Source 1/}).count(),1);
   a.equal(await record.getByRole('link',{name:/^Source 2/}).count(),1);
  }
  await popup.getByRole('button',{name:'Close Pokémon details'}).click();
  a.equal(await search.inputValue(),'pidge');
  a.equal(await next.evaluate(el=>document.activeElement===el),true,'closing returns to the evolution link');
  await row(pidgeot,'evolution').getByRole('button',{name:'Pidgeotto',exact:true}).click();
  await popup.waitFor();await popup.getByRole('button',{name:'Close Pokémon details'}).click();
  await search.fill('eevee');const branches=row(result(133),'evolution').locator('button');
  a.ok(await branches.count()>=5);
  const egg=row(result(133),'multi');
  if(await egg.getAttribute('data-dex-result-egg-odds')!==null)a.match(await egg.getAttribute('title'),/not proof none exists/);
  const sizes=await page.locator('[data-starter-select]').evaluateAll(xs=>xs.map(el=>el.offsetHeight));
  a.equal(new Set(sizes).size,1,'branching evolutions never enlarge a result card');
  await result(133).locator('[data-starter-card-open]').click();
  a.equal(await page.locator('#starter-dex-popup .dex-detail-evolution button').count(),await branches.count());
  a.equal(await chain.locator('.dex-evolution-stage').count(),1+await branches.count());
  a.match(await chain.locator('[data-to="134"]').innerText(),/Water Stone/);
  a.match(await chain.locator('[data-to="197"]').innerText(),/friendship at night/);
  a.match(await chain.locator('[data-to="471"]').innerText(),/Ice Rock/);
  a.ok(await chain.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'long branch method labels fit dialog');
  await page.locator('[data-dex-popup-close]').click();
  await search.fill('tentacool');
  await result(72).locator('[data-starter-card-open]').click();
  a.match(await chain.locator('[data-dex-evolution-method="national-reference"]').innerText(),/Level 30/);
  a.match(await chain.innerText(),/National reference method; confirm in PokeMMO/);
  await page.locator('[data-dex-popup-close]').click();
  await search.fill('rattata');
  a.match(await row(result(19),'single').innerText(),/Sprout Tower.*95%/s);
  await search.fill('basculin');
  const basculin=result(550),multi=row(basculin,'multi');
  a.match(await multi.innerText(),/Multi.*Challenger's Cave/s);
  a.match(await multi.innerText(),/5%/);
  await basculin.locator('[data-starter-card-open]').click();
  const fish=page.getByRole('dialog',{name:'Basculin details'});
  await fish.waitFor();await fish.getByText('Where to find it',{exact:true}).click();
  const ranked=fish.locator('[data-dex-ranked-results]');
  const routeOne=areaRows(ranked,'Unova','Route 1');
  a.ok(await routeOne.count()>0);
  const lead=routeOne.filter({has:page.locator('details a[href="https://pokemmo.shoutwiki.com/wiki/EV_Training"]')});
  a.equal(await lead.count(),1);
  a.deepEqual(await lead.locator('[data-dex-time]').allTextContents(),['—','—','—']);
  await lead.locator('details > summary').click();
  a.match(await lead.innerText(),/Rate and current full pool unverified/);
  a.doesNotMatch(await lead.innerText(),/%/);
  a.equal(await lead.locator('details a[href="https://www.pikammo.fr/Pokemmo/en/locations/unova-route-1"]').count(),1);
  const numeric=routeOne.filter({has:page.locator('details a[href="https://mmobreeder.com/locations/unova-route-1"]')});
  a.equal(await numeric.count(),4);
  a.ok((await numeric.locator('[data-dex-time]').allTextContents()).some(t=>t.trim()==='5%'));
  await fish.getByRole('button',{name:'Close Pokémon details'}).click();
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  a.deepEqual(errors,[]);await page.close();console.log('Compact evolution and sourced rates passed at '+width+'px');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
