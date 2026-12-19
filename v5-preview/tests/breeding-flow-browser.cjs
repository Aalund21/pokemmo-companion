const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),engine=process.env.V5_BREEDING_TEST_ENGINE||'chromium';
async function assertPairRows(root){
 const aligned=await root.locator('[data-breed-parent]').evaluateAll(parents=>
  parents.length===2&&[0,1,2,3].every(i=>Math.abs(parents[0].children[i].getBoundingClientRect().top-parents[1].children[i].getBoundingClientRect().top)<1));
 a.ok(aligned,'parent headings, descriptions, IVs and item rows align');
}
async function assertOutcomesFit(stock){
 const issues=await stock.locator('[data-breed-stock-outcome]').evaluateAll(rows=>rows.map(el=>{
  const row=el.parentElement, label=el.previousElementSibling;
  return {text:el.textContent,clipped:el.scrollWidth>el.clientWidth+1,
   wrapped:el.offsetHeight>parseFloat(getComputedStyle(el).lineHeight)+1,
   extraHeight:row.clientHeight>label.offsetHeight+9};
 }).filter(x=>x.clipped||x.wrapped||x.extraHeight));
 a.deepEqual(issues,[],'summary fits without growing the step header');
}
async function assertFits(chart){
 const fit=await chart.evaluate(d=>{
  const bounds=d.getBoundingClientRect(),detail=d.querySelector('.breed-chart-detail'),board=d.querySelector('.breed-chart-board');
  const visible=el=>{const b=el.getBoundingClientRect();return b.x>=bounds.x-1&&b.y>=bounds.y-1&&b.right<=bounds.right+1&&b.bottom<=bounds.bottom+1};
  return {inViewport:bounds.right<=innerWidth+.5&&bounds.bottom<=innerHeight+.5&&bounds.y>=-1,
    noOverflow:[d,detail,board].every(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1),
    metrics:[d,detail,board].map(el=>[el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]),clipped:[...d.querySelectorAll('.breed-chart-tile,.breed-chart-note,.breed-chart-board button')].filter(el=>!visible(el)).map(el=>({tag:el.tagName,label:(el.getAttribute('aria-label')||el.textContent).slice(0,80),bounds:el.getBoundingClientRect().toJSON()})),visible:[...d.querySelectorAll('.breed-chart-tile,.breed-chart-note,.breed-chart-board button')].every(visible)};
 });
 const {metrics,clipped,...checks}=fit;a.deepEqual(checks,{inViewport:true,noOverflow:true,visible:true},JSON.stringify({metrics,clipped}));
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 a.ok(['chromium','webkit'].includes(engine));
 const browser=await (engine==='webkit'?webkit:chromium).launch();
 try{for(const width of engine==='webkit'?[320,390]:[320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:width===320?568:width===390?650:844},isMobile:width<500,hasTouch:width<500});
  await page.route('**/*',r=>{
   const u=r.request().url();
   if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/(?:shiny\/)?\d+\.png$/.test(u))
    return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><circle cx="17" cy="17" r="16"/></svg>'});
   return u.startsWith(origin+'/')?r.continue():r.abort();
  });
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);
  await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>go('Workshop','Breeding'));
  const setup=page.locator('form[data-vform="breed"]'),setupToggle=page.getByText('Edit target & costs',{exact:true});
  await setupToggle.click();
  const targetInput=setup.getByLabel('Pokémon family / target',{exact:true});
  const suggestions=setup.locator('.v5-lookup-results');
  a.equal(await targetInput.evaluate(el=>el.list?.options.length),649,'native suggestions contain the full catalog');
  a.ok(await targetInput.evaluate(el=>Array.from(el.list.options,o=>o.value).includes('Breloom')),'native suggestions include the desired species');
  a.ok(await targetInput.evaluate(el=>!Array.from(el.list.options,o=>o.value).includes('Breolom')),'typo is not a native catalog value');
  await targetInput.fill('Breolom');
  const match=suggestions.getByRole('button',{name:'Breloom',exact:true});
  await match.waitFor();
  a.equal(await targetInput.inputValue(),'Breolom','Typing a misspelling never commits a correction');
  if(width<500)await match.tap();else await match.click();
  a.equal(await targetInput.inputValue(),'Breloom');
  a.equal(await suggestions.isVisible(),false);
  a.equal(await page.evaluate(()=>V().breeds.length),0,'Selecting a suggestion does not save a plan');
  const nature=setup.getByRole('combobox',{name:'Desired nature'});
  a.equal(await setup.getByRole('searchbox',{name:'Search Desired nature'}).count(),0);
  a.equal(await nature.locator('option[value="Adamant"]').textContent(),'Adamant (+10% Attack, −10% Sp. Atk)');
  a.match(await nature.locator('option[value="Hardy"]').textContent(),/Neutral|No stat change/i);
  await nature.selectOption('Adamant');
  await setup.getByRole('button',{name:'Generate pairing plan',exact:true}).click();
  a.equal(await page.evaluate(()=>V().drafts.breed.species),'Breloom');
  a.equal(await page.evaluate(()=>V().drafts.breed.nature),'Adamant');
  const breeding=page.locator('[data-guided-breed-flow]');
  a.match(await breeding.locator('[data-breed-parent="A"]').innerText(),/Breloom family/);
  a.match(await breeding.locator('[data-breed-parent="B"]').innerText(),/Compatible male/);
  a.match(await breeding.locator('[data-breed-offspring]').innerText(),/Shroomish family/);
  a.equal(await breeding.locator('[data-breed-parent] .breed-card-step').count(),0);
  a.equal(await breeding.locator('[data-breed-offspring] .breed-card-step').count(),1);
  const assertPortraits=async(root,min)=>a.ok(await root.locator('[data-breed-image-slot]').evaluateAll((elements,min)=>elements.length===3&&elements.every(el=>{
   const {width,height}=el.getBoundingClientRect(),s=getComputedStyle(el);
   return width>=min&&height>=min&&s.borderTopWidth==='0px'&&s.borderLeftWidth==='0px';
  }),min),'all three sprite slots are larger and frameless');
  await assertPortraits(breeding,40);
  await assertPairRows(breeding);
  a.equal(await breeding.locator('[data-breed-parent="B"] [data-breed-art-kind]').getAttribute('data-breed-art-kind'),'example');
  await breeding.locator('[data-breed-offspring] [data-breed-image-slot]').scrollIntoViewIfNeeded();
  await breeding.locator('[data-breed-offspring] img[src$="/285.png"]').waitFor();

  const shopTrigger=breeding.getByRole('button',{name:'Entire flowchart'});
  await page.evaluate(()=>{
   const makePlan=guidedBreedPlan;window.guidedBreedPlanBuilds=0;
   guidedBreedPlan=(...args)=>{window.guidedBreedPlanBuilds++;return makePlan(...args)};
  });
  await shopTrigger.click();
  const shop=page.locator('dialog.breed-chart-dialog');
  const itemsButton=shop.getByRole('button',{name:'Item shopping list'});
  const parentsButton=shop.getByRole('button',{name:'Starting parent shopping list'});
  const requirements=shop.getByRole('region',{name:'Shopping requirements'});
  const planBuilds=()=>page.evaluate(()=>window.guidedBreedPlanBuilds);
  a.equal(await planBuilds(),1,'opening the chart builds the plan once');
  const nextStep=shop.locator('button[data-breed-chart-step="1"]');
  await nextStep.evaluate(button=>button.click());
  a.match(await shop.locator('.breed-chart-detail h3').textContent(),/Step 2/);
  a.equal(await planBuilds(),1,'changing chart steps reuses the pairing plan');
  await shop.locator('button[data-breed-chart-step="0"]').evaluate(button=>button.click());
  await itemsButton.click();
  await shop.getByRole('heading',{name:'Item shopping list'}).waitFor();
  a.match(await requirements.innerText(),/62 items required · Total incomplete/);
  a.match(await requirements.getByRole('listitem').filter({hasText:'Everstone'}).innerText(),/Set a unit price[\s\S]*×5/);
  await parentsButton.click();
  a.match(await requirements.innerText(),/32 Pokémon to buy or farm · Budget incomplete/);
  a.match(await requirements.textContent(),/Female Breloom family/);
  a.match(await requirements.textContent(),/Male Compatible breeder(?:Fairy or Grass|Grass or Fairy)/);
  a.match(await requirements.innerText(),/Adamant/);
  const parentRows=await requirements.getByRole('listitem').allTextContents();
  a.equal(parentRows.reduce((n,row)=>n+Number(row.match(/×(\d+)$/)[1]),0),32);
  a.ok(parentRows.length<32,'Group duplicate requirements without collapsing distinct IVs or genders');
  const compactParents=async()=>requirements.evaluate(panel=>{
   const list=panel.querySelector('ul'),cards=[...list.children],columns=getComputedStyle(list).gridTemplateColumns;
   const statColors=['rgb(57, 238, 152)','rgb(255, 100, 111)','rgb(255, 154, 73)','rgb(203, 148, 255)','rgb(255, 223, 80)','rgb(89, 187, 255)'];
   const chips=[...list.querySelectorAll('[data-breed-parent-iv]')],p=panel.getBoundingClientRect(),d=panel.closest('dialog').getBoundingClientRect();
   return {twoColumns:columns.split(' ').length===2&&cards[0].getBoundingClientRect().top===cards[1].getBoundingClientRect().top,
    visible:p.bottom<=d.bottom&&cards.every(c=>c.getBoundingClientRect().bottom<=p.bottom+.5),
    noScroll:panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1,
    colored:chips.length>0&&chips.every(el=>/^31 (HP|Atk|Def|SpA|SpD|Spe) IV$/.test(el.textContent)&&getComputedStyle(el).color===statColors[Number(el.dataset.breedParentIv)])};
  });
  a.deepEqual(await compactParents(),{twoColumns:true,visible:true,noScroll:true,colored:true});
  await shop.getByRole('button',{name:'Back to chart'}).click();
  await shop.getByRole('heading',{name:'Entire breeding flowchart'}).waitFor();
  a.equal(await parentsButton.evaluate(el=>el===document.activeElement),true);
  await assertFits(shop);
  await shop.getByRole('button',{name:'Close',exact:true}).click();
  await shop.waitFor({state:'hidden'});
  a.equal(await shopTrigger.evaluate(el=>el===document.activeElement),true);
  // Rates come from the plan, not the example screenshot or a live service.
  await page.evaluate(()=>{Object.assign(V().drafts.breed,{stoneCost:5000,parentCost:7000,genderCost:2500});rerender()});
  await shopTrigger.click();await itemsButton.click();
  a.match(await requirements.innerText(),/Est\. ¥595,000/);
  a.match(await requirements.getByRole('listitem').filter({hasText:'Everstone'}).innerText(),/¥5,000 each · ¥25,000 subtotal/);
  await parentsButton.click();
  a.match(await requirements.innerText(),/Est\. ¥224,000 if buying/);
  a.match(await requirements.innerText(),/¥7,000 each · ¥[\d,]+/);
  a.deepEqual(await compactParents(),{twoColumns:true,visible:true,noScroll:true,colored:true});
  await shop.getByRole('button',{name:'Close',exact:true}).click();
  a.equal(await page.evaluate(()=>V().breeds.length),0,'Reading shopping lists never saves the plan');
  // Reproduce the screenshot's priced Eevee example using a disposable draft.
  await page.evaluate(()=>{Object.assign(V().drafts.breed,{species:'Eevee',nature:'Modest',parentCost:200});rerender()});
  await shopTrigger.click();await parentsButton.click();
  a.match(await requirements.textContent(),/Female Eevee family/);
  a.match(await requirements.innerText(),/32 Pokémon to buy or farm · Est. ¥6,400 if buying/);
  a.deepEqual(await compactParents(),{twoColumns:true,visible:true,noScroll:true,colored:true});
  await shop.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>{Object.assign(V().drafts.breed,{species:'Breloom',nature:'Adamant'});rerender()});
  await page.evaluate(()=>{Object.assign(V().drafts.breed,{stoneCost:0,parentCost:0,genderCost:0});rerender()});
  const stock=page.locator('[data-breed-starting-list]');
  a.equal(await stock.locator('.breed-flow-stock').count(),32);
  a.equal(await stock.locator('[data-breed-reference-step="1"]').count(),1);
  a.equal(await stock.locator('[data-breed-reference-step="1"] .breed-flow-stock').count(),2);
  a.equal(await stock.locator('.breed-chart-iv-pips').count(),0);
  await page.getByText('Starting parents (32)',{exact:true}).click();
  const outcome=stock.locator('[data-breed-reference-step="1"] [data-breed-stock-outcome]');
  a.equal(await outcome.innerText(),'Offspring: Adamant · 31 HP IV');
  a.equal(await outcome.getAttribute('title'),'Expected offspring: Adamant · 31 HP IV');
  await assertOutcomesFit(stock);
  const compact=await stock.locator('.breed-stock-pair-parents').evaluateAll(groups=>groups.map(g=>{
   const children=[...g.children],r=g.getBoundingClientRect(),bounds=children.map(c=>c.getBoundingClientRect());
   return {count:children.length,columns:getComputedStyle(g).gridTemplateColumns.split(' ').length,
    fit:children.every(c=>c.scrollWidth<=c.clientWidth+1&&[...c.querySelectorAll('.breed-flow-stats>span')].every(n=>n.scrollWidth<=n.clientWidth+1)),
    sideBySide:children.length!==2||Math.abs(bounds[0].top-bounds[1].top)<1&&bounds[1].left>bounds[0].left&&bounds.every(b=>b.width<r.width*.55),
    colored:children.every(c=>[...c.querySelectorAll('[data-breed-stat]')].length===6&&[...c.querySelectorAll('[data-breed-stat]')].every(n=>n.style.getPropertyValue('--breed-ink')&&n.querySelector('b').textContent.trim()!==''))};
  }));
  a.ok(compact.length>0&&compact.some(x=>x.count===2));
  a.ok(compact.every(x=>x.columns===2&&x.fit&&x.sideBySide&&x.colored),JSON.stringify(compact));
  const allOutcomes=await stock.locator('[data-breed-stock-outcome]').evaluateAll(rows=>rows.map(el=>el.title));
  a.ok(allOutcomes.some(t=>t.includes('31 IVs in')&&!t.includes('Adamant')),'ordinary pairings do not claim the target nature');
  a.equal(allOutcomes.length,new Set(await stock.locator('[data-breed-reference-step]').evaluateAll(items=>items.map(x=>x.dataset.breedReferenceStep))).size);
  a.equal(await stock.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await page.getByText('Starting parents (32)',{exact:true}).click();
  a.match(await stock.locator('.breed-flow-stock').first().textContent(),/Parent A[\s\S]*Breloom family[\s\S]*Everstone/);
  a.match(await stock.locator('.breed-flow-stock').nth(1).textContent(),/Parent B[\s\S]*Power Weight/);
  a.doesNotMatch(await breeding.innerText(),/\bB\d+\b/);
  // Restore the original default fixture before exercising the rest of the chart suite.
  await page.evaluate(()=>{V().drafts.breed.species='Garchomp';V().drafts.breed.nature='Jolly';V().ui['detail:compact-breed-setup']=false;rerender()});
  const flow=page.locator('[data-guided-breed-flow]');
  const picker=flow.getByRole('button',{name:'Jump to breeding step'});
  await flow.getByText('Step 1 / 31',{exact:true}).waitFor();
  a.equal(await page.getByRole('button',{name:'View',exact:true}).count(),0);
  a.equal(await flow.locator('[data-v5-option-search]').count(),0,'The step picker needs no second search box');
  a.equal(await flow.locator('[data-breed-parent]').count(),2);
  a.equal(await flow.locator('[data-breed-offspring]').count(),1);
  a.equal(await flow.locator('[data-breed-stat]').count(),18);
  const colors=await flow.evaluate(root=>[
   root.querySelector('[data-breed-parent="A"] [data-breed-stat="0"]').style.getPropertyValue('--breed-ink'),
   root.querySelector('[data-breed-parent="A"] .breed-flow-held').style.getPropertyValue('--breed-ink'),
   root.querySelector('[data-breed-parent="B"] [data-breed-stat="0"]').style.getPropertyValue('--breed-ink'),
   root.querySelector('[data-breed-parent="B"] .breed-flow-held').style.getPropertyValue('--breed-ink')]);
  a.deepEqual(colors,['#465365','#087c91','#147d52','#147d52'],'Everstone is cyan; HP Power Weight matches the HP cell');
  const node=await picker.elementHandle();
  if(width<500)await picker.tap();else await picker.click();
  const chooser=page.getByRole('dialog',{name:'Jump to breeding step'});
  const picks=chooser.locator('[data-breed-pick-step]'),last=await picks.count();
  a.equal(last,31);
  a.equal(await picks.first().getAttribute('aria-current'),'step');
  a.equal(await chooser.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth),true);
  const visualTokens=el=>[...el.querySelectorAll('.breed-chart-number,.breed-chart-iv-pips i[data-perfect],.breed-chart-next-item')].map(n=>
   [n.textContent,n.dataset.breedChartIv||'',n.dataset.breedChartHeld||'',getComputedStyle(n).backgroundColor]);
  const choiceTiles=await Promise.all(await picks.all().then(items=>items.map(item=>item.evaluate(visualTokens))));
  if(width<500)await picks.last().tap();else{await picks.first().press('End');await page.keyboard.press('Enter');}
  await chooser.waitFor({state:'hidden'});
  a.equal(await picker.evaluate(x=>document.activeElement===x),true);
  await flow.getByText('Step 31 / 31',{exact:true}).waitFor();
  a.equal(await node.evaluate(el=>el.isConnected),true);
  a.equal(await page.evaluate(()=>sub),'Breeding');
  a.match(await flow.innerText(),/Keep the final offspring/);
  a.equal(await flow.getByRole('button',{name:'Next',exact:true}).isDisabled(),true);
  await flow.getByRole('button',{name:/Use offspring from Step/}).first().click();
  a.notEqual(await flow.getAttribute('data-guided-breed-flow'),String(last-1));
  a.equal(await page.evaluate(()=>sub),'Breeding');
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const underlying=await flow.getAttribute('data-guided-breed-flow'),trigger=flow.getByRole('button',{name:'Entire flowchart'});
  await trigger.click();
  const chart=page.getByRole('dialog',{name:'Entire breeding flowchart'}),magnified=chart.getByRole('region',{name:'Selected step'});
  const lastNode=chart.getByRole('button',{name:'Step 31, final pairing',exact:true});
  await chart.waitFor();
  a.equal(await chart.locator('.breed-chart-board button').count(),31);
  const chartTiles=await Promise.all(await chart.locator('.breed-chart-board button').all().then(items=>items.map(item=>item.evaluate(visualTokens))));
  a.deepEqual(choiceTiles,chartTiles,'The picker uses the same numbered chart tiles, IV colors and held-item chips');
  const miniatures=await magnified.locator('[data-breed-reference-step]').all();
  a.equal(miniatures.length,1);
  a.equal(await magnified.locator('[data-breed-parent] .breed-card-step').count(),0);
  a.equal(await magnified.locator('[data-breed-offspring] .breed-card-step').count(),1);
  await assertPortraits(magnified,27);
  await assertPairRows(magnified);
  for(const tile of miniatures){
   const step=Number(await tile.getAttribute('data-breed-reference-step'));
   a.deepEqual(await tile.evaluate(visualTokens),chartTiles[step-1]);
  }
  a.equal(await chart.locator('.breed-chart-board path').count(),30);
  a.equal(await chart.getByRole('combobox').count(),0);
  a.equal(await chart.locator('[data-breed-image-slot]').count(),3);
  await assertFits(chart);
  const lastHeading=magnified.getByRole('heading',{name:'Step 31 / 31',exact:true});
  if(width>=500)await lastNode.hover();
  else {
   const hold={pointerType:'touch',pointerId:1,isPrimary:true,clientX:16,clientY:16,bubbles:true};
   await lastNode.dispatchEvent('pointerdown',hold);
   await page.waitForTimeout(465);
   await lastNode.dispatchEvent('pointercancel',hold);
  }
  a.equal(await lastHeading.count(),0,'Hover and hold no longer select a step');
  if(width<500)await lastNode.tap();else await lastNode.click();
  await lastHeading.waitFor();
  a.equal(await magnified.locator('[data-breed-stat]').count(),18);
  a.match(await magnified.innerText(),/Keep the final offspring/);
  a.equal(await lastNode.locator('[data-breed-chart-held]').count(),0,'Final offspring is not held for another pairing');
  await chart.getByRole('button',{name:'Previous step',exact:true}).click();
  await magnified.getByRole('heading',{name:'Step 30 / 31',exact:true}).waitFor();
  const firstStep=chart.getByRole('button',{name:'Step 1',exact:true});
  await firstStep.focus();
  await firstStep.press('ArrowRight');
  await magnified.getByRole('heading',{name:'Step 30 / 31',exact:true}).waitFor();
  await page.keyboard.press('Enter');
  await magnified.getByRole('heading',{name:'Step 2 / 31',exact:true}).waitFor();
  for(const step of [6,31]){
   const node=chart.getByRole('button',{name:step===31?'Step 31, final pairing':'Step '+step,exact:true});
   await node.click();
   const expected=await magnified.locator('[data-breed-offspring] [data-breed-stat]').evaluateAll(xs=>xs.filter(x=>x.querySelector('b').textContent==='31').map(x=>x.querySelector('small').textContent));
   const pips=node.locator('[data-breed-chart-iv][data-perfect]');
   a.deepEqual(await pips.evaluateAll(xs=>xs.map(x=>x.dataset.breedChartIv)),expected);
   for(const theme of ['dark','light']){
    const result=await pips.evaluateAll((xs,theme)=>{
     const root=document.documentElement,before=root.dataset.theme;root.dataset.theme=theme;
     const luminance=c=>c.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
     const rows=xs.map(x=>{
      const dot=getComputedStyle(x).backgroundColor,w=x.getBoundingClientRect();
      const ratio=color=>{const [low,high]=[luminance(dot),luminance(color)].sort((a,b)=>a-b);return (high+.05)/(low+.05)};
      return {dot,height:w.height,width:w.width,contrast:ratio(getComputedStyle(x.closest('button')).backgroundColor)};
     });
     if(before===undefined)delete root.dataset.theme;else root.dataset.theme=before;
     return rows;
    },theme);
    a.ok(result.every(x=>x.height>=4&&x.width>0&&x.contrast>=(theme==='dark'?4.5:3)),JSON.stringify({theme,result}));
    a.equal(new Set(result.map(x=>x.dot)).size,result.length);
   }
   if(step===6){
    const held=node.locator('[data-breed-chart-held]');
    const outgoing=magnified.locator('[data-breed-offspring] .breed-flow-held');
    a.equal(await held.getAttribute('data-breed-chart-held'),await outgoing.textContent());
    a.equal(await held.evaluate(x=>getComputedStyle(x).backgroundColor),await outgoing.evaluate(x=>getComputedStyle(x).backgroundColor));
   }
  }
  await assertFits(chart);
  a.equal(await chart.evaluate(d=>d.getBoundingClientRect().right<=innerWidth),true);
  const box=await chart.boundingBox(),x=box.x+box.width/2,y=box.y-3;
  a.ok(y>=0);
  if(width<500)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await chart.waitFor({state:'hidden'});
  a.equal(await trigger.evaluate(el=>document.activeElement===el),true);
  a.equal(await flow.getAttribute('data-guided-breed-flow'),underlying);
  a.equal(await page.evaluate(()=>sub),'Breeding');
  if(width===1280){
   await trigger.click();await chart.waitFor();await page.keyboard.press('Escape');await chart.waitFor({state:'hidden'});
  }
  if(width===320){
   await page.evaluate(()=>{
    const d=V().drafts.breed;Object.assign(d,{species:'Unfezant long-name fixture',nature:'Adamant',family:'same'});for(let i=0;i<6;i++)d['iv'+i]=true;rerender();
   });
   await assertPairRows(flow);
   await page.getByText('Starting parents (64)',{exact:true}).click();
   await assertOutcomesFit(stock);
   await page.getByText('Starting parents (64)',{exact:true}).click();
   await trigger.click();
   await chart.waitFor();
   a.equal(await chart.locator('.breed-chart-board button').count(),63);
   await chart.getByRole('button',{name:'Step 63, final pairing',exact:true}).click();
   await magnified.getByRole('heading',{name:'Step 63 / 63',exact:true}).waitFor();
   await assertFits(chart);
   await page.setViewportSize({width:740,height:360});
   await assertFits(chart);
   await chart.getByRole('button',{name:'Close',exact:true}).click();
   await page.setViewportSize({width,height:568});
  }
  const target=page.getByText('Edit target & costs',{exact:true});
  await target.click();
  const f=page.locator('form[data-vform="breed"]');
  await f.locator('[name="family"]').selectOption('special');
  await f.getByRole('button',{name:'Generate pairing plan',exact:true}).click();
  a.equal(await flow.count(),0);
  a.match(await page.locator('#content').innerText(),/Special breeding case/);
  if(width===390){
   await page.evaluate(()=>{
    const ref=[{id:1,name:'Fixture Bulbasaur',gender_ratio:127,egg_groups:['field'],evolutions:[],moves:[],obtainable:true}];
    const mon=(id,gender,iv)=>({object_id:id,species_id:1,species_name:'Fixture Bulbasaur',gender,iv,form_id:0,nature_name:'Jolly',location:'pc',moves:[]});
    v5Owner=state.current;v5Loaded.species={data:ref};v5Loaded.owned={data:{records:[mon('a',1,[31,0,0,0,0,0]),mon('b',0,[0,31,0,0,0,0])]}};
    V().drafts.optimizerV5={target:'1',iv0:true,iv1:true,brace:10000,stone:7500,parent:0,maleGender:5000,femaleGender:5000,generations:'2'};
    rerender();
   });
   await page.locator('summary').getByText('Multi-generation breeding search',{exact:true}).click();
   await page.locator('summary').filter({hasText:/^Plan 1 ·/}).click();
   const inventory=page.locator('[data-compact-breed-chart]').first();
   await inventory.click();
   await chart.waitFor();
   a.equal(await chart.locator('.breed-chart-board button').count(),1);
   a.deepEqual(await chart.locator('.breed-chart-board [data-breed-chart-iv][data-perfect]').evaluateAll(xs=>xs.map(x=>x.dataset.breedChartIv)),['HP','Atk']);
   a.equal(await magnified.locator('[data-breed-offspring] .breed-card-step').count(),1);
   a.match(await magnified.innerText(),/Expected offspring Fixture Bulbasaur/);
   a.equal(await magnified.locator('[data-breed-image-slot]').count(),3);
   await assertFits(chart);
   await chart.getByRole('button',{name:'Close',exact:true}).click();
   await chart.waitFor({state:'hidden'});
  }
  if(width===1280){
   await page.evaluate(()=>{
    const f=V().drafts.breed;Object.assign(f,{species:'Breloom',nature:'Adamant',family:'same'});
    V().inventory.push({id:'matched-for-art',species:'Breloom',nickname:'Synthetic assigned parent',gender:'Female',nature:'Adamant'});
    v5Owner=state.current;
    v5Loaded.owned={data:{records:[{object_id:'matched-for-art',species_id:286,species_name:'Breloom',form_id:0,shiny:true}]}};
    rerender();
   });
   const assigned=flow.locator('[data-breed-parent="A"]');
   a.match(await assigned.innerText(),/Synthetic assigned parent/);
   await assigned.locator('[data-breed-image-slot]').scrollIntoViewIfNeeded();
   await assigned.locator('img[src$="/shiny/286.png"]').waitFor();
   a.equal(await flow.locator('[data-breed-parent="B"] [data-art-variant="shiny"]').count(),0);
   await trigger.click();await chart.waitFor();
   a.match(await magnified.locator('[data-breed-parent="A"]').innerText(),/Synthetic assigned parent/);
   await magnified.locator('[data-breed-parent="A"] img[src$="/shiny/286.png"]').waitFor();
   await chart.getByRole('button',{name:'Close',exact:true}).click();
   await page.evaluate(()=>{V().ui.externalArtworkV5=false;rerender()});
   a.equal(await assigned.locator('[data-art-variant="shiny"]').count(),0);
  }
  a.deepEqual(errors,[]);
  console.log('Breeding flow '+engine+' passed '+width+'px');
  await page.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
