/* Local-only contextual report regression. Intercept GitHub draft navigation; never create an issue. */
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-guide-report-password',server=createServer({password}),destination='https://github.com/Aalund21/pokemmo-companion/issues/new';
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port,engine=process.env.V5_REPORT_ENGINE==='webkit'?webkit:chromium,browser=await engine.launch();
 try{for(const width of engine===webkit?[390]:[320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,httpCredentials:{username:'beta',password}}),requests=[],errors=[];
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{const url=r.request().url();if(url.startsWith(destination)){requests.push([r.request().method(),url]);return r.fulfill({body:'Synthetic GitHub draft'})}
   return url.startsWith(origin+'/')?r.continue():r.abort()});
  await page.goto(origin);
  await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>go('Workshop','Breeding'));
  await page.locator('[data-v5-report-toolbar] summary').click();
  await page.getByRole('button',{name:'Report page',exact:true}).click();
  const d=page.getByRole('dialog'),privateNotes='Private original notes: private-name and private@example.test';
  await d.locator('[name=description]').fill(privateNotes);
  await d.getByRole('checkbox').check();
  await d.getByRole('button',{name:'Save & prepare GitHub issue',exact:true}).click();
  await d.getByRole('heading',{name:'Prepare GitHub issue'}).waitFor();
  assert.equal(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.equal(requests.length,0);
  const title=d.getByRole('textbox',{name:'GitHub issue title'}),summary=d.getByRole('textbox',{name:'Description for GitHub'}),preview=d.getByRole('textbox',{name:'Exact GitHub body preview'}),confirm=d.getByRole('checkbox'),open=d.getByRole('button',{name:'Open GitHub issue draft'});
  assert.equal(await summary.inputValue(),'');
  await title.fill('Show applicable Egg Moves');
  await summary.fill('Selected a Pokémon. Expected the Egg Move picker to list its eligible moves.');
  assert.equal(await open.isDisabled(),true);
  await confirm.check();
  await summary.fill('Selected a Pokémon. Expected its Egg Moves in the picker.');
  assert.equal(await open.isDisabled(),true,'Editing invalidates the previous approval');
  await confirm.check();
  const text=await preview.inputValue();assert.ok(!text.includes(privateNotes));
  const popupPromise=page.waitForEvent('popup');await open.click();const popup=await popupPromise;await popup.waitForLoadState();
  assert.equal(requests.length,1);assert.equal(requests[0][0],'GET');
  assert.equal(new URL(requests[0][1]).searchParams.get('title'),'Show applicable Egg Moves');
  assert.equal(new URL(requests[0][1]).searchParams.get('body'),text);
  await popup.close();
  assert.equal(await page.evaluate(()=>V().drafts.contextFeedbackV5.length),1);
  await d.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>go('Settings','Problem reports'));
  await page.getByRole('button',{name:'Prepare GitHub issue',exact:true}).click();
  await d.getByRole('heading',{name:'Prepare GitHub issue'}).waitFor();
  await title.fill('Long synthetic report');await summary.fill('🧪'.repeat(550));
  await confirm.check();
  await d.getByRole('button',{name:'Copy issue body',exact:true}).waitFor();
  const fallbackPopup=page.waitForEvent('popup');await open.click();await (await fallbackPopup).waitForLoadState();
  assert.deepEqual(requests[1],['GET',destination],'A long report opens a blank issue without silently shortening or sharing text');
  // Real Guide entry after a synthetic, manually reviewed Fly mark. The
  // catalog uses only synthetic terrain; report context must follow the
  // selected public view, not the static destination or player progress.
  await d.getByRole('button',{name:'Close',exact:true}).click();
  const view=(zone,label)=>({zone,label,kind:'native',matrix:'0',w:1,h:1,cells:[{id:0,x:0,y:0,size:1}],markers:[]});
  const catalog={version:'v122',regional:[],areas:[{name:'Route 6',views:[view(331,'Eastern road')]},{name:'Chargestone Cave',views:[view(194,'Cave entrance')]}]};
  await context.route('**/api/unova-map/current/**',r=>r.fulfill({status:404}));
  await context.route('**/api/unova-map/v122/catalog',r=>r.fulfill({json:catalog}));
  await context.route('**/api/unova-map/v122/image/0',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#a9c1a0"/></svg>'}));
  await page.evaluate(()=>{
   const C=V5Challenge,city=V5Routes.find(r=>r.id==='unova:driftveil-city'),road=V5Routes.find(r=>r.id==='unova:route-6');
   const at=Date.now()-60000,run=C.newRun({name:'Synthetic report guide',id:'report-guide-run',mode:'story',at});
   const history=V5StoryEvidence.record([],run,city,V5RouteTools,C,{objective:JSON.stringify([city.id,'items','fly']),kind:'item-collected',actionCompleted:true,at:at+1000,confirmed:true,evidence:'Synthetic prior Fly observation'});
   const hint=C.guideDriftveilRoadHint(run,city,road,V5Routes,history,null,JSON.stringify([city.id,'exits','handoff:'+road.id]),at+2000);
   if(!hint)throw Error('Synthetic arrival hint invalid');
   V().drafts.challengeV5={run,area:road.id,quickStart:true};V().drafts.storyEvidenceV5=history;V().routeChecksV5={};save();
   sessionStorage.setItem('mmo-companion-guide-arrival-v1',JSON.stringify({profile:state.current,startedAt:run.startedAt,hint}));
  });
  await page.reload();await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>{go('Adventure','Playthrough');window.v5GuideShowNext();rerender()});
  const resume=page.getByRole('button',{name:'Continue',exact:true});if(await resume.count())await resume.click();
  const toggle=page.getByRole('button',{name:'View Chargestone entrance'});await toggle.waitFor();
  const frame=page.frameLocator('.guide-map-frame iframe'),bar=page.locator('[data-v5-report-toolbar]');
  if(!(await bar.evaluate(e=>e.open)))await bar.locator('summary').click();
  const before=await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5]));
  const objective=await page.locator('.guide-next b').innerText();
  const readReport=async(expected,section)=>{
   await bar.getByRole('button',{name:'Report map problem',exact:true}).click();
   const form=d.locator('[data-v5-context-feedback]');await form.waitFor();
   const p=await form.locator('[data-v5-guide-report-preview]').innerText();
   assert.ok(p.includes(expected),p);if(expected==='Unova · Route 6')assert.doesNotMatch(p,/Map: Chargestone Cave/);assert.ok(p.includes('Map section: '+section),p);assert.ok(p.includes('Guide objective: '+objective.replace(/^Next: /,'')),p);
   return form;
  };
  await frame.locator('[data-guide-report-area="Route 6"][data-guide-report-section]').waitFor();
  let report=await readReport('Unova · Route 6','Eastern road');
  await report.getByRole('button',{name:'Cancel',exact:true}).click();
  // Immediately after changing src the earlier frame is still visible on
  // some engines. The pending map is explicit and the section is unknown.
  await page.evaluate(()=>{document.querySelector('[data-guide-cave-reference]').click();document.querySelector('[data-v5-report-guide]').click()});
  report=d.locator('[data-v5-context-feedback]');await report.waitFor();
  const pending=await report.locator('[data-v5-guide-report-preview]').innerText();assert.match(pending,/Map: Chargestone Cave/);assert.match(pending,/Map section: Unknown \(not confirmed\)/);assert.match(pending,/Map presentation not confirmed/);
  await report.getByRole('button',{name:'Cancel',exact:true}).click();
  await frame.locator('[data-guide-report-area="Chargestone Cave"][data-guide-report-section]').waitFor();
  report=await readReport('Map: Chargestone Cave','Cave entrance');
  await report.locator('[name=description]').fill('Synthetic cave doorway mismatch.');
  await report.getByRole('checkbox').check();
  await report.getByRole('button',{name:'Save & prepare GitHub issue',exact:true}).click();
  await d.getByRole('heading',{name:'Prepare GitHub issue'}).waitFor();
  const saved=await page.evaluate(()=>V().drafts.contextFeedbackV5.at(-1).target.guide);
  assert.equal(saved.area,'Route 6');assert.equal(saved.mapArea,'Chargestone Cave');assert.match(saved.mapSection,/Cave entrance/);
  await title.fill('Synthetic map report');await summary.fill('The doorway is misplaced.');
  const body=await preview.inputValue();assert.match(body,/Map area: Chargestone Cave/);assert.match(body,/Map section: Cave entrance/);assert.doesNotMatch(body,/unova-local-review|report-guide-run/);
  await d.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Back to Route 6 map'}).click();
  await frame.locator('[data-guide-report-area="Route 6"][data-guide-report-section]').waitFor();
  report=await readReport('Unova · Route 6','Eastern road');await report.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5])),before);
  assert.equal(requests.length,2,'Only the prior synthetic draft navigations occurred');
  assert.deepEqual(errors,[]);
  await context.close();console.log('Context report GitHub draft passed '+width+'px');
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
