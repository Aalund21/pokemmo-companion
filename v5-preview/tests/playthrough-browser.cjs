/* Browser regression for Issue #5. Uses only a local server and synthetic profiles. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');

// Wait for app initialization rather than incidental image/frame load events.
async function openReady(page,origin){await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>typeof v5ReadState!=='undefined'&&v5ReadState.status==='ready',undefined,{timeout:60000});}
async function reloadReady(page){await page.reload({waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>typeof v5ReadState!=='undefined'&&v5ReadState.status==='ready',undefined,{timeout:60000});}

async function enterRun(page){
 const next=page.getByRole('button',{name:'Continue',exact:true});
 if(await next.count()&&await next.isEnabled())await next.click();
}
async function openNewRun(page){
 await page.getByText('Guide tools',{exact:true}).click();
 await page.getByRole('button',{name:'Advanced run setup',exact:true}).click();
 await page.getByText('More rules and start time',{exact:true}).click();
}
async function openRules(page){
 const form=page.locator('form[data-challenge=rules]');
 if(!await form.isVisible())await page.getByText('Run rules',{exact:true}).click();
}

async function workflow(page,origin){
 const problems=[];
 page.on('pageerror',e=>problems.push(e.message));
 page.on('dialog',async d=>{
  if(d.type()==='prompt'&&d.message()==='Trainer name')await d.accept('Synthetic second character');
  else {problems.push(d.message());await d.dismiss()}
 });
 await openReady(page,origin);
 await page.evaluate(()=>{V().ui['detail:v5-guide-run-tools']=true;V().ui['detail:v5-guide-story-tools']=true});
 const open=tab=>page.evaluate(tab=>go('Adventure',tab),tab);
 const form=key=>page.locator('form[data-challenge="'+key+'"]');
 const submit=key=>form(key).locator('button[type=submit]').click();
 const visible=text=>page.getByText(text,{exact:true}).waitFor();
 const chooseArea=async id=>{
  await form('area').locator('[name=area]').selectOption(id);
  await submit('area');
  assert.equal(await form('area').locator('[name=area]').inputValue(),id);
 };
 await open('Playthrough');
 assert.equal(await form('new').count(),0);
 assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).isEnabled(),false);
 assert.equal(await page.locator('[data-playthrough-timing]').count(),0);
 await openNewRun(page);
 await form('new').locator('[name=catchMode]').selectOption('area');
 await form('new').locator('[name=at]').fill('2025-01-01T00:00');
 await submit('new');
 await chooseArea('kanto:route-1');
 await visible('Encounter progression pending');
 assert.equal(await form('exception').locator('option[value=coverage]').textContent(),'Encounter coverage');

 // The atlas must not fabricate an exit route just because one was requested.
 await page.getByRole('button',{name:'Run menu',exact:true}).click();
 await open('Map atlas');
 const imp=page.locator('form[data-atlas-form="import"]');
 const png=await page.evaluate(()=>{
  const c=document.createElement('canvas');
  c.width=96;c.height=32;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#a8b59c';ctx.fillRect(0,0,c.width,c.height);
  return c.toDataURL('image/png').split(',')[1];
 });
 await imp.locator('[name=title]').fill('Synthetic route test');
 await imp.locator('[name=region]').selectOption('Kanto');
 await imp.locator('[name=source]').fill('Synthetic test; not gameplay geometry');
 await imp.locator('[name=image]').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await imp.locator('button[type=submit]').click();
 const finder=page.locator('form[data-atlas-form="challengeFind"]');
 await finder.evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 // Select the existing exit confirmation explicitly; the new ordering toggle is independent.
 await finder.locator('[name=exitConfirmed]').check();
 await finder.getByRole('button',{name:'Calculate next objective or exit'}).click();
 await visible('Confirm current position on a reviewed grid');
 const preview=page.locator('[data-area-ordered-preview]');
 assert.equal(await preview.count(),0);
 await finder.evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 await finder.locator('[name=ordered]').check();
 const before=await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().routeChecksV5,V().drafts.manualNavigationV5]));
 await finder.getByRole('button',{name:'Calculate next objective or exit'}).click();
 await preview.waitFor();
 assert.match(await preview.textContent(),/reviewed snapshot/);
 assert.match(await preview.textContent(),/Calibrate this map before reviewing walking distances/);
 assert.match(await preview.textContent(),/Preview only/);
 assert.equal(await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().routeChecksV5,V().drafts.manualNavigationV5])),before);
 assert.equal(await page.evaluate(()=>sub),'Map atlas');
 await finder.evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 await finder.locator('[name=ordered]').uncheck();
 await finder.getByRole('button',{name:'Calculate next objective or exit'}).click();
 assert.equal(await preview.count(),0);
 const objectivesLink=page.getByRole('button',{name:'Review challenge objectives',exact:true});
 await objectivesLink.evaluate(b=>{for(let d=b.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 await objectivesLink.click();
 await visible('Area objectives — Route 1');

 await form('exception').locator('[name=key]').selectOption('coverage');
 await form('exception').locator('[name=reason]').fill('Synthetic waiver on Kanto Route 1');
 await form('exception').locator('[name=at]').fill('2025-01-02T00:00');
 await form('exception').getByRole('checkbox').check();
 await submit('exception');
 await visible('Encounter rules satisfied');
 await visible('Exception: coverage · Synthetic waiver on Kanto Route 1');

 await chooseArea('unova:route-1');
 await visible('Encounter progression pending');
 assert.equal(await page.getByText('Exception: coverage · Synthetic waiver on Kanto Route 1',{exact:true}).count(),0);
 await chooseArea('kanto:route-1');
 await openRules(page);
 await form('rules').locator('[name=mode]').selectOption('collector');
 await form('rules').locator('[name=shinyMode]').selectOption('team');
 await submit('rules');
 assert.equal(await form('rules').locator('[name=mode]').inputValue(),'collector');
 await visible('Encounter rules satisfied');

 // Review an entire synthetic party; trade permission is not implied by a shiny flag.
 await page.getByText(/^Party review or eligibility pending/).waitFor();
 const party=form('party');
 await party.locator('[name=species0]').selectOption('25');
 await party.locator('[name=variant0]').selectOption('shiny');
 await party.locator('[name=origin0]').selectOption('trade');
 await party.locator('[name=stage0]').selectOption('original');
 await party.locator('[name=at]').fill('2025-01-03T00:00');
 await party.getByRole('checkbox').check();
 await submit('party');
 await visible('Slot 1 · Pikachu · Does not qualify');
 await form('rules').locator('[name=allowTrade]').check();
 await submit('rules');
 await visible('Slot 1 · Pikachu · Eligible');

 const profile=page.getByRole('combobox',{name:'Character profile'});
 const settings=()=>page.locator('#nav').getByRole('button',{name:/Settings/}).click();
 await settings();
 const original=await profile.inputValue();
 await page.getByRole('button',{name:'+ Trainer',exact:true}).click();
 assert.notEqual(await profile.inputValue(),original);
 await open('Playthrough');
 await page.getByRole('button',{name:'New Game',exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).isEnabled(),false);
 await settings();await profile.selectOption(original);
 await open('Playthrough');
 await enterRun(page);
 await visible('Exception: coverage · Synthetic waiver on Kanto Route 1');
 await openRules(page);
 assert.equal(await form('rules').locator('[name=mode]').inputValue(),'collector');

 await reloadReady(page);
 await open('Playthrough');
 await enterRun(page);
 await visible('Exception: coverage · Synthetic waiver on Kanto Route 1');
 await openRules(page);
 assert.equal(await form('rules').locator('[name=mode]').inputValue(),'collector');
 await visible('Slot 1 · Pikachu · Eligible');
 const snapshot=await page.evaluate(()=>JSON.stringify(V().drafts.challengeV5));
 await page.getByRole('button',{name:'Run menu',exact:true}).click();
 assert.equal(await form('area').count(),0);
 await page.getByRole('button',{name:'New Game',exact:true}).click();
 assert.match(await page.locator('body').innerText(),/Choose your starting region/);
 await page.getByRole('button',{name:'Back',exact:true}).click();
 await enterRun(page);
 assert.equal(await page.evaluate(()=>JSON.stringify(V().drafts.challengeV5)),snapshot);
 // A saved mark for an old original-game item is retained, but the real Wiki
 // deep link must present the source history without a collection/map action.
 const archivedKey=JSON.stringify(['unova:pinwheel-forest','items','ether2']);
 const archivedChecks=await page.evaluate(key=>{V().routeChecksV5[key]=true;window.v5OpenAreaCheckpoint(key);return JSON.stringify(V().routeChecksV5)},archivedKey);
 await visible('Historical collectible · Ether');
 assert.equal(await page.locator('[data-library-entry="ether2"]').count(),0);
 assert.equal(await page.locator('[data-library-map]').evaluateAll((nodes,key)=>nodes.filter(x=>x.dataset.libraryMap===key).length,archivedKey),0);
 await page.getByText('Historical item references (2)',{exact:true}).click();
 await page.getByText(/Previously marked collected/).waitFor();
 assert.match(await page.getByText(/Previously marked collected/).innerText(),/April 2026/);
 assert.equal(await page.evaluate(()=>JSON.stringify(V().routeChecksV5)),archivedChecks);
 assert.deepEqual(problems,[]);
}

// Reuse previously standalone #761 browser QA; each run has a fresh synthetic profile.
async function storyEvidenceScopeWorkflow(page,origin){
 let dialogMode='dismiss', dialogs=[], errors=[];
 page.on('pageerror', e=>errors.push(e.message));
 page.on('dialog',async d=>{dialogs.push(d.message());await d[dialogMode]()});
 await openReady(page,origin);
 await page.evaluate(()=>{V().ui['detail:v5-guide-run-tools']=true;V().ui['detail:v5-guide-story-tools']=true});
 const open=()=>page.evaluate(()=>{
 const r=V5Routes.find(x=>x.id==='unova:dreamyard');r.trainers=r.trainers.filter(t=>t.id!=='npc:unova:dreamyard:grunt-2');
 go('Adventure','Playthrough');
 });
 await open();
 await openNewRun(page);
 const newForm=page.locator('form[data-challenge=new]');
 await newForm.locator('[name=at]').fill('2025-01-01T00:00');
 await newForm.locator('button[type=submit]').click();
 const area=page.locator('form[data-challenge=area]');
 await area.locator('[name=area]').selectOption('unova:dreamyard');
 await area.locator('button[type=submit]').click();
 const form=page.locator('form[data-v5-story-evidence]');
 const opts=await form.locator('[name=objective] option').evaluateAll(ns=>ns.map(n=>[n.value,n.textContent]));
 const optsStory=opts.filter(o=>o[1].startsWith('story ·'));
 assert.equal(optsStory.length,1,JSON.stringify(opts));
 const key=optsStory[0][0];
 async function submit(evidence,at){
 await form.locator('[name=objective]').selectOption(key);
 await form.locator('[name=outcome]').selectOption('story-victory');
 await form.locator('[name=at]').fill(at);
 await form.locator('[name=evidence]').fill(evidence);
 await form.locator('[name=confirmed]').check();
 await form.locator('button[type=submit]').click();
 }
 const history=()=>page.evaluate(()=>V().drafts.storyEvidenceV5);
 await submit('Synthetic grunt victory','2025-01-02T00:00');
 let [initial]=await history(); assert.equal(typeof initial.scope,'string'); assert.deepEqual(dialogs,[]);
 await reloadReady(page); await open();await enterRun(page); assert.deepEqual(await history(),[initial]);
 assert.equal(await form.locator('[name=objective] option').evaluateAll((ns,k)=>ns.some(n=>n.value===k),key),false);
 await page.evaluate(()=>{delete V().drafts.storyEvidenceV5[0].scope;save();rerender()});
 await submit('Synthetic legacy re-review','2025-01-02T00:01');
 assert.match(dialogs.at(-1),/Re-review this exact story action/);assert.equal((await history())[0].scope,undefined);
 dialogMode='accept';await submit('Synthetic accepted re-review','2025-01-02T00:01');
 const h=await history();assert.equal(h.length,1);assert.equal(h[0].scope,initial.scope);assert.match(h[0].evidence,/accepted/);
 await reloadReady(page);await open();await enterRun(page);assert.deepEqual(await history(),h); assert.deepEqual(errors,[]);
 console.log('Dreamyard story evidence save, reload, legacy cancel, confirm, and reload passed at '+page.viewportSize().width+' px');
 
}
async function progressionWorkflow(page,origin){
 const problems=[],species='Synthetic progression species';
 page.on('pageerror',e=>problems.push(e.message));
 page.on('dialog',async d=>{
  if(d.type()==='confirm'&&d.message().startsWith('Import species for '))await d.accept();
  else {problems.push(d.message());await d.dismiss()}
 });
 await openReady(page,origin);
 await page.evaluate(()=>{V().ui['detail:v5-guide-run-tools']=true;V().ui['detail:v5-guide-story-tools']=true});
 const form=key=>page.locator('form[data-challenge="'+key+'"]');
 const submit=async key=>{await form(key).evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});await form(key).locator('button[type=submit]').click()};
 const text=value=>page.getByText(value,{exact:true}).waitFor();
 const time=(key,day)=>form(key).locator('[name=at]').fill('2025-02-0'+day+'T00:00');
 const set=async(key,name,value)=>{await form(key).evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});await form(key).locator('[name='+name+']').selectOption(value)};
 const confirm=key=>form(key).locator('[name=confirmed]').check();
 const queue=page.locator('[data-vdetails="v5challenge-return"]');
 const openQueue=()=>queue.evaluate(d=>{d.open=true});
 const entry=()=>queue.locator('.vrow').filter({hasText:species});
 const recent=(pattern)=>queue.getByText(pattern).waitFor();
 const blocking=()=>text('Encounter progression pending');
 const clear=()=>text('Encounter rules satisfied');
 await page.evaluate(()=>go('Settings','Game exports'));
 await page.locator('#v5File').setInputFiles({
  name:'synthetic-species.json',
  mimeType:'application/json',
  buffer:Buffer.from(JSON.stringify([{
   id:16,name:species,obtainable:true,stats:{},yields:{},moves:[],egg_groups:[],
   locations:[{region_name:'Kanto',location_name:'Route 1',location_name_full:'Route 1',type:'Grass',season:'Winter'}]
  }]))
 });
 await text('Imported: species');
 await page.evaluate(()=>go('Adventure','Playthrough'));
 await openNewRun(page);
 await set('new','progression','return-later');
 await set('new','catchMode','area');
 await time('new',1);
 await submit('new');
 await set('area','area','kanto:route-1');
 await submit('area');
 await blocking();
 await form('coverage').evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 await form('coverage').locator('[name=evidence]').fill('Synthetic complete test table');
 await confirm('coverage');
 await submit('coverage');
 await blocking();

 const availability=async status=>{
  await set('availability','speciesId','16');
  await set('availability','status',status);
  await form('availability').locator('[name=evidence]').fill('Synthetic review: '+status);
  await confirm('availability');
  await submit('availability');
 };
 await availability('deferred');
 await blocking(); // A reviewed condition alone is not a saved deferral.
 await openQueue();
 await set('defer','key','species:16');
 await form('defer').locator('[name=reason]').fill('Synthetic seasonal wait');
 await form('defer').locator('[name=trigger]').fill('When winter is confirmed');
 await time('defer',2);
 await confirm('defer');
 await submit('defer');
 await clear();
 await openQueue();
 await recent(/0 ready for review · 1 waiting/);
 assert.match(await entry().textContent(),/waiting · When winter is confirmed/);

 await set('rules','progression','strict');
 await submit('rules');
 await blocking();
 await openQueue();
 assert.equal(await form('defer').count(),0);
 assert.match(await entry().textContent(),/When winter is confirmed/); // Still in history.
 await set('rules','progression','return-later');
 await submit('rules');
 await clear();

 await availability('available');
 await blocking(); // New availability reactivates the obligation automatically.
 await openQueue();
 await recent(/1 ready for review · 0 waiting/);
 assert.match(await entry().textContent(),/ready · When winter is confirmed/);

 await set('catch','speciesId','16');
 await set('catch','method','Grass');
 await time('catch',3);
 await confirm('catch');
 await submit('catch');
 await clear();
 await openQueue();
 assert.match(await entry().textContent(),/done · When winter is confirmed/);
 assert.deepEqual(problems,[]);
}


async function leagueLossWorkflow(page,origin){
 const problems=[];
 page.on('pageerror',e=>problems.push(e.message));
 page.on('dialog',async d=>{problems.push(d.message());await d.dismiss()});
 await openReady(page,origin);
 await page.evaluate(()=>{V().ui['detail:v5-guide-run-tools']=true;V().ui['detail:v5-guide-story-tools']=true});
 const open=()=>page.evaluate(()=>go('Adventure','Playthrough'));
 await open();
 await openNewRun(page);
 const form=page.locator('form[data-challenge=new]');
 await form.locator('[name=at]').fill('2025-01-01T00:00');
 await form.locator('button[type=submit]').click();
 const area=page.locator('form[data-challenge=area]');
 await area.locator('[name=area]').selectOption('unova:pokemon-league');
 await area.locator('button[type=submit]').click();
 const event=kind=>page.locator('form[data-v5-league-event="'+kind+'"]');
 const state=()=>page.evaluate(()=>({
  attempts:V().drafts.leagueAttemptsV5||[],
  evidence:V().drafts.storyEvidenceV5||[],
  checks:V().routeChecksV5||{}
 }));
 const initial=await state();
 const submit=async(kind,day)=>{
  const f=event(kind);
  await f.evaluate(el=>{for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
  if(kind==='start')await f.locator('[name=rosterConfirmed]').check();
  if(kind==='victory'||kind==='loss'){
   const first=await f.locator('[name=opponent] option').first().getAttribute('value');
   assert.ok(first);
   await f.locator('[name=opponent]').selectOption(first);
  }
  await f.locator('[name=at]').fill('2025-01-'+String(day).padStart(2,'0')+'T00:00');
  await f.locator('[name=note]').fill('Synthetic reviewed '+kind);
  await f.locator('[name=confirmed]').check();
  await f.locator('button[type=submit]').click();
 };
 const credit=async n=>page.getByText(new RegExp(n+'/4 wins credited to current attempt')).waitFor();
 await submit('start',2);
 await submit('victory',3);
 await credit(1);
 assert.deepEqual((await state()).evidence,initial.evidence);
 assert.deepEqual((await state()).checks,initial.checks);
 await submit('loss',4);
 await credit(0);
 await page.getByText('Restart required',{exact:true}).waitFor();
 assert.equal(await event('victory').count(),0);
 await reloadReady(page);await open();await enterRun(page);
 await credit(0);
 assert.equal((await state()).attempts[0].status,'failed');
 assert.equal((await state()).attempts[0].wins.length,1);
 await submit('start',5);
 for(let i=0;i<4;i++)await submit('victory',6+i);
 await credit(4);
 const done=await state();
 assert.deepEqual(done.attempts.map(a=>a.status),['failed','complete']);
 assert.equal(done.evidence.filter(x=>x.source==='reviewed-league-attempt'&&x.kind==='trainer-victory').length,4);
 assert.equal(done.evidence.filter(x=>x.kind==='league-attempt').length,1);
 await page.getByText('Regional finale evidence pending',{exact:true}).waitFor();
 assert.equal(await page.locator('form[data-v5-regional-finale]').count(),0);
 await reloadReady(page);await open();await enterRun(page);
 await credit(4);
 assert.deepEqual(await state(),done);
 assert.deepEqual(problems,[]);
 console.log('Unova League loss, reload, restart, reviewed wins and pending Castle finale passed at '+page.viewportSize().width+' px');
}

// Synthetic reviewed grid, real browser form and actual routing engine. No game data or network.
async function mappedOrderWorkflow(page,origin){
 const errors=[],dialogs=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss()});
 await openReady(page,origin);
 await page.evaluate(()=>{V().ui['detail:v5-guide-run-tools']=true;V().ui['detail:v5-guide-story-tools']=true});
 await page.waitForFunction(()=>v5ReadState.status==='ready');
 await page.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=160;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#a8b59c';ctx.fillRect(0,0,c.width,c.height);
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png')),bytes=await blob.arrayBuffer();
  let grid={...V5TilePath.create(5,3),revision:'synthetic-order-r1'};for(let row=0;row<3;row++)for(let col=0;col<5;col++)grid=V5TilePath.edit(grid,{col,row},'walk');grid=V5TilePath.edit(grid,{col:1,row:0},'blocked');
  const key=id=>JSON.stringify(['kanto:route-1','items',id]);
  const m={id:'synthetic-order-map',owner:state.current,region:'Kanto',title:'Route 1',floor:'',source:'Synthetic fixture only',width:160,height:96,imageBytesV1:bytes,imageMimeV1:'image/png',tileGrid:grid,path:[],markers:[
   {...V5TilePath.center(grid,{col:2,row:0}),kind:'Item',label:'Potion',routeCheckpoint:key('mart-potion')},
   {...V5TilePath.center(grid,{col:0,row:2}),kind:'Item',label:'Synthetic second objective',routeCheckpoint:key('synthetic-order-second')}
  ]};
  await new Promise((resolve,reject)=>{const q=indexedDB.open('mmo-atlas-v5-preview',1);q.onupgradeneeded=()=>{const st=q.result.createObjectStore('maps',{keyPath:'id'});st.createIndex('owner','owner')};q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,tx=d.transaction('maps','readwrite');tx.objectStore('maps').put(m);tx.oncomplete=()=>{d.close();resolve()};tx.onabort=()=>{d.close();reject(tx.error)}}});
  const v=V();v.drafts.challengeV5={run:V5Challenge.newRun({id:'synthetic-order-run',name:'Synthetic order',at:Date.now()-60000,mode:'completion'}),area:'kanto:route-1'};
  v.drafts.manualNavigationV5={position:V5RouteTools.manualNavigationPoint(m,{col:0,row:0},V5TilePath),destination:null};
  v.drafts.atlasRegionalAccessV5={enabled:true,region:'Kanto',records:[],flyMaps:[]};
  v.ui.atlasV5={selected:m.id,layers:{},zoom:100,mode:'none'};save();
 });
 await reloadReady(page);
 await page.evaluate(()=>{
  const r=V5Routes.find(x=>x.id==='kanto:route-1');r.items.push({id:'synthetic-order-second',name:'Synthetic second objective',kind:'item',requires:[]});
  go('Adventure','Map atlas');
 });
 await page.locator('#v5-map-image').waitFor();
 const leg=await page.evaluate(()=>{
  const r=V5Routes.find(x=>x.id==='kanto:route-1'),run=V().drafts.challengeV5.run,key=id=>JSON.stringify([r.id,'items',id]);
  const checks=V5RouteTools.setCompletion(r,'items','synthetic-order-second',{},true);
  return {leg:window.v5GuideReviewedLeg(r,key('mart-potion'),[key('synthetic-order-second')],{run,checks}),
   noStart:window.v5GuideReviewedLeg(r,key('mart-potion'),[],{run,checks}),
   blocked:window.v5GuideReviewedLeg(r,key('mart-potion'),[key('synthetic-order-second')],{run,checks,blockedObjectives:[{key:key('mart-potion')}]})};
 });
 assert.match(leg.leg.note,/Reviewed path from the last completed step/);
 const points=leg.leg.markup.match(/polyline points="([^"]+)"/)[1].split(' ');
 assert.deepEqual([points[0],points.at(-1)],['16,80','80,16']);
 assert.ok(!points.includes('48,16'),'must not draw through blocked tile');
 assert.doesNotMatch(leg.noStart.markup,/polyline/);
 assert.equal(leg.blocked,null);
 const finder=page.locator('form[data-atlas-form="challengeFind"]'),preview=page.locator('[data-area-ordered-preview]');
 const open=()=>finder.evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 const snapshot=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().drafts.storyEvidenceV5,V().routeChecksV5,V().drafts.manualNavigationV5]));
 const before=await snapshot();await open();await finder.locator('[name=ordered]').check();await finder.getByRole('button',{name:'Calculate next objective or exit'}).click();
 await preview.waitFor();
 const body=await preview.textContent();
 assert.match(body,/2 mapped stops · 6 graph steps/);
 assert.match(body,/1\. Synthetic second objective · 2 steps/);
 assert.match(body,/2\. Potion · 4 steps/);
 assert.match(body,/no exit included/);
 assert.equal(await snapshot(),before);
 assert.equal(await page.evaluate(()=>sub),'Map atlas');
 // Opt-out leaves the ordinary next objective available and removes only the preview.
 await open();await finder.locator('[name=ordered]').uncheck();await finder.getByRole('button',{name:'Calculate next objective or exit'}).click();
 assert.equal(await preview.count(),0);assert.equal(await snapshot(),before);
 await open();await finder.locator('[name=ordered]').check();await finder.getByRole('button',{name:'Calculate next objective or exit'}).click();await preview.waitFor();
 // Changes to reviewed run evidence invalidate the old snapshot, without calculating a new path.
 await page.evaluate(()=>{const v=V(),run=v.drafts.challengeV5.run;v.drafts.storyEvidenceV5=[{runId:run.id,areaId:'kanto:route-1',objective:JSON.stringify(['kanto:route-1','items','synthetic-order-second']),kind:'item-collected',name:'Synthetic second objective',at:Date.now(),evidence:'Synthetic reviewed pickup',source:'manual-reviewed-observation'}];save();rerender()});
 assert.equal(await preview.count(),0);
 await page.getByText('Progress or route evidence changed. Confirm your current position again before recalculating.',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(dialogs,[]);
 console.log('Mapped order browser regression passed at '+page.viewportSize().width+' px');
}

async function simpleGameWorkflow(page,origin){
 await openReady(page,origin);
 const guide=page.locator('#vsub').getByRole('button',{name:'Guide',exact:true});
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();
 assert.equal(await guide.getAttribute('aria-current'),'page');
 const newGame=page.getByRole('button',{name:'New Game',exact:true});
 const resume=page.getByRole('button',{name:'Continue',exact:true});
 const main=page.locator('#content');
 assert.equal(await resume.isDisabled(),true);
 assert.equal(await main.locator('input,select').count(),0);
 assert.equal(await main.getByRole('heading',{name:'Full regional walkthrough'}).count(),0);
 assert.equal(await page.locator('#vsub [data-task-children]').count(),0);
 for(const [region,id,name] of [['Kanto','kanto:pallet-town','Pallet Town'],['Johto','johto:new-bark-town','New Bark Town'],['Hoenn','hoenn:littleroot-town','Littleroot Town'],['Sinnoh','sinnoh:twinleaf-town','Twinleaf Town'],['Unova','unova:nuvema-town','Nuvema Town']]){
  await newGame.click();
  assert.equal(await main.locator('input,select').count(),0);
  assert.equal(await main.locator('[data-playthrough-region]').count(),5);
  const button=main.getByRole('button',{name:region,exact:true});
  await button.focus();
  await page.keyboard.press('Enter');
  await main.getByRole('heading',{name:'Current area: '+name,exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>V().drafts.challengeV5.area),id);
  assert.equal(await main.getByRole('combobox',{name:'Area',exact:true}).isVisible(),false);
  await page.getByRole('button',{name:'Run menu',exact:true}).click();
 }
 await resume.click();
 await main.getByRole('heading',{name:'Current area: Nuvema Town',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>Object.keys(state.profiles).length),5);
 const areaMap=main.locator('.guide-map-frame iframe');
 const steps=main.getByRole('navigation',{name:'Walkthrough pages'});
 const status=main.locator('.guide-next');
 await areaMap.waitFor();
 assert.match(await areaMap.getAttribute('src'),/region=Unova&area=Nuvema\+Town&guide=1/);
 const child=page.frameLocator('.guide-map-frame iframe');
 const canvas=child.locator('#hostedAreaViewport canvas');
 const viewport=child.locator('#hostedAreaViewport');
 await canvas.waitFor();
 const clock=await page.locator('#v5AppClock').boundingBox(), mapBox=await areaMap.boundingBox();
 assert.ok(clock&&mapBox.y>=clock.y+clock.height&&mapBox.y-clock.y-clock.height<28,JSON.stringify({clock,mapBox}));
 assert.ok((await page.getByRole('button',{name:'Quick search',exact:true}).boundingBox()).y>mapBox.y+mapBox.height);
 assert.ok((await main.getByText('Report a problem',{exact:true}).boundingBox()).y>mapBox.y+mapBox.height);
 if(page.viewportSize().width<600){
  assert.ok(mapBox.x<=1&&mapBox.x+mapBox.width>=page.viewportSize().width-1,JSON.stringify(mapBox));
  assert.ok(mapBox.height>=page.viewportSize().height*.44,JSON.stringify(mapBox));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),page.viewportSize().width);
 }
 const section=child.getByRole('combobox',{name:'Map section'});
 async function centered(){
  const surface=viewport.locator(':scope[data-interior-fit] > div').first();
  await surface.waitFor();
  const room=await surface.boundingBox(),box=await viewport.boundingBox();
  assert.ok(Math.abs(room.x+room.width/2-box.x-box.width/2)<4,JSON.stringify({room,box}));
  assert.ok(Math.abs(room.y+room.height/2-box.y-box.height/2)<4,JSON.stringify({room,box}));
  assert.ok(room.width<=box.width+1&&room.height<=box.height+1,JSON.stringify({room,box}));
  assert.ok(room.width>=box.width*.85||room.height>=box.height*.85,JSON.stringify({room,box}));
 }
 await centered();
 assert.equal(await section.inputValue(),'1');
 assert.match(await section.locator('option:checked').innerText(),/Player’s room/);
 await child.getByRole('button',{name:'Open Nuvema Town · Section 390',exact:true}).click();
 assert.equal(await section.inputValue(),'0');
 assert.match(await section.locator('option:checked').innerText(),/Home · 1F/);
 await centered();
 await section.selectOption({label:'Section 392'});
 await centered();
 await section.selectOption({label:'Outdoor map'});
 await child.locator('#hostedAreaViewport:not([data-interior-fit]) canvas').waitFor();
 assert.ok((await canvas.boundingBox()).width<(await viewport.boundingBox()).width+1);
 await section.selectOption({label:'Player’s room · 2F'});
 await centered();
 // Knowing the floor is not evidence of either exact route endpoint.
 assert.match(await status.innerText(),/gift box on the upstairs table.*Exact walking path not verified/s);
 assert.match(await main.getByRole('region',{name:'Current step'}).innerText(),/gift box upstairs/i);
 assert.equal(await child.locator('#guideNextMapPin').count(),0);
 assert.equal(await child.locator('main > header').isVisible(),false);
 assert.match(await status.innerText(),/Starter selected/);
 const original=await areaMap.elementHandle(),frame=await original.contentFrame();
 await steps.getByRole('button',{name:'Next',exact:true}).click();
 assert.match(await steps.innerText(),/Step 2/);
 assert.equal(await (await areaMap.elementHandle()).contentFrame(),frame);
 assert.match(await status.innerText(),/Starter selected/);
 await steps.getByRole('button',{name:'Previous',exact:true}).click();
 const footer=await steps.boundingBox();
 assert.ok(footer.y+footer.height<page.viewportSize().height-50,JSON.stringify(footer));
 assert.equal(await main.locator('[data-vdetails="v5-guide-run-tools"]').getAttribute('open'),null);
 await main.locator('[data-guide-step-tap]').click();
 assert.match(await status.innerText(),/Bianca/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.filter(x=>x.kind==='story-action').length),1);
 await reloadReady(page);
 await resume.click();
 assert.match(await status.innerText(),/Bianca/);
 await steps.getByRole('button',{name:'Previous',exact:true}).click();
 const undo=steps.getByRole('button',{name:'Undo done',exact:true});
 await undo.waitFor();
 page.once('dialog',d=>d.dismiss());
 await undo.click();
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.filter(x=>x.kind==='story-action').length),1);
 page.once('dialog',d=>d.accept());
 await undo.click();
 assert.match(await status.innerText(),/Starter selected/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.filter(x=>x.kind==='story-action').length),0);
 await steps.getByRole('button',{name:'Mark done',exact:true}).waitFor();
 await steps.getByRole('button',{name:'Mark done',exact:true}).click();
 assert.match(await status.innerText(),/Bianca/);
 // Area handoffs require actual evidence from this run, not page review or a saved character check.
 const nextArea=name=>steps.getByRole('button',{name:'Open '+name,exact:true});
 const mark=async()=>{
  await steps.getByRole('button',{name:'Mark done',exact:true}).click();
 };
 assert.equal(await nextArea('Route 1').count(),0);
 await mark(); // Bianca
 assert.match(await status.innerText(),/Cheren/);
 await mark(); // Cheren
 assert.match(await status.innerText(),/Xtransceiver/);
 await section.locator('option[value="1"]:checked').waitFor({state:'attached'});
 const staircaseLine=child.getByRole('img',{name:/Reference approach to the downstairs staircase/});
 await staircaseLine.waitFor();
 assert.equal(await staircaseLine.locator('polyline').first().getAttribute('points'),'6.5,5.5 8.5,5.5 8.5,3.5 9.5,3.5 9.5,2.5');
 await child.getByRole('button',{name:'Open Nuvema Town · Section 390',exact:true}).click();
 assert.equal(await section.inputValue(),'0');
 const momLine=child.getByRole('img',{name:/Reference approach from the stairs to Mom/});
 await momLine.waitFor();
 assert.equal(await momLine.locator('polyline').first().getAttribute('points'),'2.5,2.5 2.5,4.5 5.5,4.5 5.5,5.5');
 assert.equal(await child.locator('#guideNextMapLabel').count(),0);
 await centered();
 await mark();
 assert.match(await status.innerText(),/Bianca.*house/);
 const biancaApproach=child.getByRole('img',{name:/Original-map mesh reference walk from the player’s house to Bianca’s house/});
 await biancaApproach.waitFor();
 await child.getByRole('img',{name:'Next building: Bianca’s house',exact:true}).waitFor();
 assert.equal(await section.inputValue(),'3');
 assert.equal(await biancaApproach.locator('polyline').first().getAttribute('points'),'14.5,13.5 13.5,13.5 13.5,14.5 13.5,15.5 13.5,16.5 13.5,17.5 13.5,18.5 13.5,19.5 13.5,20.5 13.5,21.5 13.5,22.5 13.5,23.5 12.5,23.5 11.5,23.5 10.5,23.5 10.5,22.5 9.5,22.5 8.5,22.5');
 await section.selectOption({label:'Section 392'});
 await biancaApproach.waitFor({state:'detached'});
 await section.selectOption({label:'Outdoor map'});
 await biancaApproach.waitFor();
 await mark();
 assert.match(await status.innerText(),/Cheren.*lab/);
 const labApproach=child.getByRole('img',{name:/Reference route from Bianca’s house toward Juniper/});
 await labApproach.waitFor();
 assert.equal(await section.inputValue(),'3');
 await child.getByRole('img',{name:'Next building: Juniper’s lab',exact:true}).waitFor();
 assert.equal(await labApproach.locator('polyline').first().getAttribute('points'),'9.5,23.5 14.5,23.5 14.5,15.5 9.5,15.5 9.5,6.5');
 await mark();
 assert.match(await status.innerText(),/Pokédex/);
 await section.locator('option[value="4"]:checked').waitFor({state:'attached'});
 assert.equal(await section.inputValue(),'4'); // lab interior reference
 await mark();
 assert.match(await status.innerText(),/Town Map/);
 await mark();
 // The exact exit is marked on the outdoor section, not the last indoor floor.
 const departureQuery=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(departureQuery.get('departureGoal'),JSON.stringify(['unova:nuvema-town','items','town-map']));
 const exitPin=child.getByRole('img',{name:'Next exit: Route 1',exact:true});
 await exitPin.waitFor();
 const corridor=child.getByRole('img',{name:/Reference route from outside Juniper/});
 await corridor.waitFor();
 assert.equal(await corridor.locator('polyline').count(),2);
 assert.equal(await child.locator('#guideNextMapLabel').count(),0);
 assert.equal(await child.locator('[data-connection-label]').count(),0);
 assert.equal(await corridor.locator('polyline').first().getAttribute('points'),'9.5,6.5 20.5,6.5 20.5,0.5');
 await status.locator('[data-map-presentation="walk"]').waitFor();
 assert.match(await status.innerText(),/Dashed line: original-map reference walk.*Current walking tiles unverified/s);
 const reportBar=main.locator('[data-v5-report-toolbar]');if(!(await reportBar.evaluate(e=>e.open)))await reportBar.locator('summary').click();
 await page.evaluate(()=>{window.guideReportFrame=document.querySelector('.guide-map-frame iframe')});
 const reportBefore=await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().drafts.contextFeedbackV5]));
 await reportBar.getByRole('button',{name:'Report map problem',exact:true}).click();
 const walkReport=page.locator('dialog[open] [data-v5-context-feedback]');await walkReport.waitFor();
 assert.match(await walkReport.locator('[data-v5-guide-report-preview]').innerText(),/Unova · Nuvema Town[\s\S]+Map section: Outdoor map[\s\S]+Original-map reference line/);
 await walkReport.getByRole('button',{name:'Cancel',exact:true}).click();
 assert.equal(await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().drafts.contextFeedbackV5])),reportBefore);
 assert(await page.evaluate(()=>window.guideReportFrame===document.querySelector('.guide-map-frame iframe')));

 // A top-level imitation and stale query from the current iframe are ignored.
 const rejected=await page.evaluate(()=>{
  const f=document.querySelector('.guide-map-frame iframe'),note=document.querySelector('[data-guide-map-note]');
  const msg={type:'pokemmo:guide-map-presentation-v1',query:new URL(f.src).search,state:'pin'};
  for(const [source,origin,data] of [[window,location.origin,msg],[f.contentWindow,'https://example.invalid',msg],[f.contentWindow,location.origin,{...msg,query:'?guide=1&area=Wrong'}],[f.contentWindow,location.origin,{...msg,state:'arbitrary'}]])window.dispatchEvent(new MessageEvent('message',{source,origin,data}));
  return note.dataset.mapPresentation;
 });
 assert.equal(rejected,'walk');
 assert.equal(await section.inputValue(),'3');
 const pinBox=await exitPin.boundingBox(),outdoorBox=await canvas.boundingBox();
 assert.ok(Math.abs((pinBox.x+pinBox.width/2-outdoorBox.x)/outdoorBox.width-20.5/32)<.01,JSON.stringify({pinBox,outdoorBox}));
 assert.ok(Math.abs((pinBox.y+pinBox.height/2-outdoorBox.y)/outdoorBox.height-.5/32)<.01,JSON.stringify({pinBox,outdoorBox}));
 await section.selectOption({label:'Player’s room · 2F'});
 await exitPin.waitFor({state:'detached'});
 await corridor.waitFor({state:'detached'});
 await status.locator('[data-map-presentation="unavailable"]').waitFor();
 await reportBar.getByRole('button',{name:'Report map problem',exact:true}).click();
 const roomReport=page.locator('dialog[open] [data-v5-context-feedback]');await roomReport.waitFor();
 assert.match(await roomReport.locator('[data-v5-guide-report-preview]').innerText(),/Map section: Player’s room · 2F[\s\S]+No line or marker/);
 await roomReport.getByRole('button',{name:'Cancel',exact:true}).click();
 // A new floor selection synchronously invalidates the preceding reference.
 // Hold the report click in the same event turn before the async map render.
 await page.evaluate(()=>{
  const f=document.querySelector('.guide-map-frame iframe'),s=f.contentDocument.querySelector('[aria-label="Map section"]');
  s.value=[...s.options].find(o=>o.textContent==='Outdoor map').value;
  s.dispatchEvent(new f.contentWindow.Event('change',{bubbles:true}));
  document.querySelector('[data-v5-report-guide]').click();
 });
 const pendingReport=page.locator('dialog[open] [data-v5-context-feedback]');await pendingReport.waitFor();
 assert.match(await pendingReport.locator('[data-v5-guide-report-preview]').innerText(),/Map section: Unknown \(not confirmed\)[\s\S]+Map presentation not confirmed/);
 await pendingReport.getByRole('button',{name:'Cancel',exact:true}).click();
 await exitPin.waitFor();
 await corridor.waitFor();
 await status.locator('[data-map-presentation="walk"]').waitFor();
 await nextArea('Route 1').click();
 await main.getByRole('heading',{name:'Current area: Route 1',exact:true}).waitFor();
 const arrivalQuery=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(arrivalQuery.get('arrivalFrom'),'Nuvema Town');assert.equal(arrivalQuery.get('arrivalGoal'),JSON.stringify(['unova:nuvema-town','exits','handoff:unova:route-1']));assert.equal(arrivalQuery.get('navigationArrival'),'1');
 assert.match(await main.getByRole('region',{name:'Current step'}).innerText(),/Juniper.*Poké Ball|Poké Ball.*Juniper/s);
 await mark();
 assert.match(await status.innerText(),/Bianca.*Route 1/);
 await mark();
 assert.match(await main.getByRole('region',{name:'Current step'}).innerText(),/north|Accumula/);
 // Switch through the real rules form; keep the same Guide run and its prior story evidence.
 const savedRun=await page.evaluate(()=>V().drafts.challengeV5.run.id);
 const runTools=main.locator('[data-vdetails="v5-guide-run-tools"]');
 await runTools.locator('summary').first().click();
 const rulesForm=runTools.locator('form[data-challenge="rules"]');
 await rulesForm.evaluate(el=>{for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 await rulesForm.locator('[name="mode"]').selectOption('completion');
 await rulesForm.getByRole('button',{name:'Save rules without resetting progress'}).click();
 assert.deepEqual(await page.evaluate(()=>[V().drafts.challengeV5.run.id,V().drafts.challengeV5.run.rules.mode]),[savedRun,'completion']);
 const currentStep=main.getByRole('region',{name:'Current step'});
 const findPage=async predicate=>{
  if(await predicate())return;
  const prev=steps.getByRole('button',{name:'Previous',exact:true}),next=steps.getByRole('button',{name:'Next',exact:true});
  for(let i=0;i<80&&await prev.isEnabled();i++)await prev.click();
  for(let i=0;i<80;i++){
   if(await predicate())return;
   if(!(await next.isEnabled()))break;
   await next.click();
  }
  assert.fail('Expected Guide page not found: '+await currentStep.innerText());
 };
 const markStep=async text=>{
  await findPage(async()=>text.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
  await mark();
 };
 const markMappedApproach=async(title,route,kind,id)=>{
  assert.match(await status.innerText(),new RegExp(title));
  const iframe=main.locator('.guide-map-frame iframe');
  assert.equal(await iframe.count(),1);
  const url=new URL(await iframe.getAttribute('src'),origin);
  assert.equal(url.searchParams.get('goal'),JSON.stringify([route,kind,id]));
  await markStep(new RegExp(title));
 };
 const snapshot=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().drafts.storyEvidenceV5,V().routeChecksV5]));
 const openNext=async(name)=>{
  const before=await snapshot();
  await findPage(()=>nextArea(name).isVisible());
  await nextArea(name).click();
  await main.getByRole('heading',{name:'Current area: '+name,exact:true}).waitFor();
  assert.equal(await snapshot(),before);
 };
 // One optional pickup is explicitly completed; another remains pending while the route continues.
 await page.evaluate(()=>{
  V5Routes.find(r=>r.id==='unova:route-1').items.push(
   {id:'test-guide-finished',name:'Synthetic completed pickup',requires:[],location:'At the gate'},
   {id:'test-guide-pending',name:'Synthetic pending pickup',requires:[],location:'By the tree'});
  window.v5GuideShowNext();rerender();
 });
 await markStep(/Synthetic completed pickup/);
 await findPage(async()=>/Synthetic completed pickup/.test(await currentStep.innerText())&&await undo.isVisible());
 const characterChecks=await page.evaluate(()=>JSON.stringify(V().routeChecksV5));
 page.once('dialog',d=>d.accept());
 await undo.click();
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.some(x=>x.objective.includes('test-guide-finished'))),false);
 assert.equal(await page.evaluate(()=>JSON.stringify(V().routeChecksV5)),characterChecks);
 await markStep(/Synthetic completed pickup/);
 await findPage(async()=>/Synthetic pending pickup.*By the tree/s.test(await currentStep.innerText()));
 assert.equal(await nextArea('Accumula Town').count(),0);
 await openNext('Accumula Town');
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.some(x=>x.objective.includes('test-guide-pending'))),false);
 assert.equal(await nextArea('Route 2').count(),0);
 await markStep(/Pokémon Center introduction/);
 await markStep(/^N\b/);
 await openNext('Route 2');
 assert.equal(await nextArea('Striaton City').count(),0);
 await markStep(/Running Shoes/);
 await markStep(/Bianca/);
 await openNext('Striaton City');
 assert.equal(await nextArea('Dreamyard').count(),0);
 await markStep(/Cheren/);
 const badge=steps.getByRole('button',{name:'Confirm badge',exact:true});
 await findPage(()=>badge.isVisible());
 await badge.click();
 assert.equal(await page.evaluate(()=>V().drafts.challengeV5.run.storyGuideVisits?.length??0),1);
 // An explicitly confirmed badge is the latest original Gym reference,
 // not Cheren's earlier encounter and not a measured player coordinate.
 const cutMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(cutMap.get('fromGoal'),JSON.stringify(['unova:striaton-city','trainers','npc:unova:striaton-city:gym-leader-conditional']));assert.equal(cutMap.get('hasPrior'),'1');
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.some(x=>x.objective===JSON.stringify(['unova:striaton-city','trainers','npc:unova:striaton-city:gym-leader-conditional']))),false);
 assert.match(cutMap.get('goal')||'',/striaton-city.*fennel-cut/);
 await markStep(/Cut/i);
 await openNext('Dreamyard');
 assert.equal(await nextArea('Striaton City').count(),0);
 await markStep(/Grunt 1/);
 assert.equal(await nextArea('Striaton City').count(),0);
 await markStep(/Grunt 2/);
 await openNext('Striaton City');
 assert.equal(await nextArea('Dreamyard').count(),0);
 const returnMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(returnMap.get('goal'),JSON.stringify(['unova:striaton-city','items','fennel-cgear']));assert.equal(returnMap.get('arrivalFrom'),'Dreamyard');assert.equal(returnMap.get('hasPrior'),null);
 await findPage(async()=>/Return upstairs to Fennel/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Confirm return',exact:true}).isVisible());
 await steps.getByRole('button',{name:'Confirm return',exact:true}).click();
 assert.equal(await page.evaluate(()=>V().drafts.challengeV5.run.storyGuideVisits.filter(x=>x.stageId==='after-dreamyard').length),1);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.some(x=>x.objective===JSON.stringify(['unova:striaton-city','items','fennel-cgear']))),false);
 // Optional item pickups remain unmarked; the selected handoff must still map the confirmed visit.
 // Exercise the actual Guide paging with two strictly synthetic reviewed-leg
 // render results. A local SVG cannot be retained when the objective changes.
 const localGuideFrame=main.locator('.guide-map-frame');
 await page.evaluate(()=>{
  window.testOriginalGuideLeg=window.v5GuideReviewedLeg;
  window.v5GuideReviewedLeg=(r,t,...rest)=>{
   if(r.id!=='unova:striaton-city')return window.testOriginalGuideLeg(r,t,...rest);
   const exit=typeof t==='object'&&t?.exit==='unova:route-3',kind=exit?'exit':'objective';
   return {note:'Synthetic reviewed '+kind,markup:'<svg data-test-local-guide-leg="'+kind+'" role="img" viewBox="0 0 40 40"><polyline points="'+(exit?'2,2 5,5':'2,2 9,9')+'"/></svg>'};
  };
  rerender();
 });
 await localGuideFrame.locator('[data-test-local-guide-leg="objective"]').waitFor();
 const oldLocalSvg=await localGuideFrame.locator('svg').elementHandle();
 const earlier=steps.getByRole('button',{name:'Previous',exact:true});
 if(await earlier.isEnabled()){
  await earlier.click();
  assert.equal(await oldLocalSvg.evaluate(el=>el.isConnected&&el===document.querySelector('.guide-map-frame svg')),true,'unchanged private leg remains mounted during ordinary paging');
 }
 const privateGuideBefore=await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().drafts.storyEvidenceV5]));
 await findPage(()=>nextArea('Route 3').isVisible());
 assert.equal(await localGuideFrame.locator('[data-test-local-guide-leg="exit"]').count(),1,'paging to the reviewed exit must replace the stale private objective path');
 assert.match(await status.innerText(),/Synthetic reviewed exit/);
 assert.equal(await page.evaluate(()=>JSON.parse(document.querySelector('.guide-play').dataset.guideReportContext).step),'Go to Route 3');
 assert.equal(await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().drafts.storyEvidenceV5])),privateGuideBefore);
 await page.evaluate(()=>{window.v5GuideReviewedLeg=window.testOriginalGuideLeg;delete window.testOriginalGuideLeg;rerender()});
 await findPage(()=>nextArea('Route 3').isVisible());
 const departureMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(departureMap.get('departureGoal'),JSON.stringify(['unova:striaton-city','items','fennel-cgear']));
 await openNext('Route 3');
 await markStep(/Cheren/);
 assert.equal(await nextArea('Nacrene City').count(),0);
 await openNext('Wellspring Cave');
 await markStep(/Wellspring/);
 await openNext('Route 3');
 await openNext('Nacrene City');
 assert.match(await status.innerText(),/Next: N/);
 // Continue on the same Full Completion run through the next two badges.
 assert.equal(await nextArea('Pinwheel Forest').count(),0);
 await markStep(/^N\b/);
 await markStep(/Basic Badge/);
 await findPage(()=>nextArea('Pinwheel Forest').isVisible());
 assert.equal(new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams.get('departureGoal'),JSON.stringify(['unova:nacrene-city','trainers','npc:unova:nacrene-city:gym-leader-lenora']));
 await openNext('Pinwheel Forest');
 assert.equal(await nextArea('Skyarrow Bridge').count(),0);
 await markStep(/Dragon Skull/);
 await findPage(()=>nextArea('Skyarrow Bridge').isVisible());
 assert.equal(new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams.get('departureGoal'),JSON.stringify(['unova:pinwheel-forest','items','skull']));
 await openNext('Skyarrow Bridge');
 await findPage(()=>nextArea('Castelia City').isVisible());
 assert.equal(new URL(await main.locator('iframe[title="Skyarrow Bridge area map"]').getAttribute('src'),origin).searchParams.has('nextExit'),false);
 await openNext('Castelia City');
 const cityArrival=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(cityArrival.get('arrivalFrom'),'Skyarrow Bridge');assert.equal(cityArrival.get('arrivalChain'),'skyarrow-castelia');
 assert.equal(await nextArea('Route 4').count(),0);
 await markStep(/Team Plasma Grunt/);
 await markStep(/Insect Badge/);
 await markStep(/Bianca/);
 const casteliaDeparture=async()=>new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 // Unknown access stays advisory, but after the actual Bianca encounter
 // retain her physical gate and let the map verify only its exit.
 assert.match(await status.innerText(),/Reference map only/);
 const advisoryDeparture=await casteliaDeparture();assert.equal(advisoryDeparture.get('area'),'Castelia Gate');assert.equal(advisoryDeparture.get('nextExit'),'Route 4');assert.equal(advisoryDeparture.get('advisoryGateDeparture'),'1');assert.equal(advisoryDeparture.get('departureArea'),null);assert.equal(advisoryDeparture.get('departureGoal'),JSON.stringify(['unova:castelia-city','trainers','npc:unova:castelia-city:rival-bianca']));
 // Synthetic clear-access edge solely for testing the actual UI's already
 // recorded Bianca prior. Never change the shipped route's unknown gate.
 await page.evaluate(()=>{const edge=V5Routes.find(r=>r.id==='unova:castelia-city').connections.find(e=>e.name==='Route 4');if(edge.requires!==null)throw Error('Expected advisory fixture');edge.requires=[];rerender()});
 const verifiedDeparture=await casteliaDeparture();assert.equal(verifiedDeparture.get('nextExit'),'Route 4');assert.equal(verifiedDeparture.get('departureArea'),'Castelia Gate');assert.equal(verifiedDeparture.get('departureGoal'),JSON.stringify(['unova:castelia-city','trainers','npc:unova:castelia-city:rival-bianca']));
 await page.evaluate(()=>{V5Routes.find(r=>r.id==='unova:castelia-city').connections.find(e=>e.name==='Route 4').requires=null;rerender()});
 assert.equal((await casteliaDeparture()).get('advisoryGateDeparture'),'1');assert.equal((await casteliaDeparture()).get('area'),'Castelia Gate');
 await openNext('Route 4');
 const route4Arrival=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(route4Arrival.get('arrivalFrom'),'Castelia Gate');assert.equal(route4Arrival.get('navigationArrival'),'1');assert.equal(route4Arrival.get('arrivalGoal'),JSON.stringify(['unova:castelia-city','exits','handoff:unova:route-4']));
 assert.equal(await nextArea('Nimbasa City').count(),0);
 await markStep(/Cheren/);
 const northGateDeparture=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(northGateDeparture.get('area'),'Route 4');assert.equal(northGateDeparture.get('advisoryGateDeparture'),'nimbasa');assert.equal(northGateDeparture.get('nextExit'),'Nimbasa City');assert.equal(northGateDeparture.get('departureGoal'),JSON.stringify(['unova:route-4','trainers','npc:unova:route-4:rival-cheren']));
 await openNext('Nimbasa City');
 const northGateArrival=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(northGateArrival.get('arrivalFrom'),'Nimbasa Gate');assert.equal(northGateArrival.get('navigationArrival'),'1');assert.equal(northGateArrival.get('arrivalGoal'),JSON.stringify(['unova:route-4','exits','handoff:unova:nimbasa-city']));
 assert.match(await status.innerText(),/Team Plasma Grunt/);
 await markStep(/^Team Plasma Grunt/);
 await markStep(/^Bicycle/);
 await markStep(/^N\b/);
 assert.equal(await nextArea('Route 5').count(),0);
 await markStep(/Bolt Badge/);
 const westGateDeparture=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(westGateDeparture.get('area'),'Nimbasa City');assert.equal(westGateDeparture.get('nextExit'),'Route 5');assert.equal(westGateDeparture.get('advisoryGateDeparture'),'nimbasa-west');assert.equal(westGateDeparture.get('departureGoal'),JSON.stringify(['unova:nimbasa-city','trainers','npc:unova:nimbasa-city:gym-leader-elesa']));
 await openNext('Route 5');
 const westGateArrival=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(westGateArrival.get('arrivalFrom'),'Nimbasa Gate');assert.equal(westGateArrival.get('navigationArrival'),'1');assert.equal(westGateArrival.get('arrivalGoal'),JSON.stringify(['unova:nimbasa-city','exits','handoff:unova:route-5']));
 await markStep(/^Rival Cheren/);
 assert.equal(await nextArea('Driftveil Drawbridge').count(),0);
 await markStep(/Driftveil Drawbridge lower/);
 await openNext('Driftveil Drawbridge');
 await openNext('Driftveil City');
 assert.equal(await nextArea('Route 6').count(),0);
 await openNext('Cold Storage');
 await markMappedApproach('Cross the warehouse to the shipping container','unova:cold-storage','exits','cold-storage-container-door');
 await markStep(/Cold Storage Plasma/);
 await openNext('Driftveil City');
 assert.equal(await nextArea('Cold Storage').count(),0);
 await markStep(/Quake Badge/);
 await markStep(/^Rival Bianca/);
 await markStep(/^HM - Fly/);
 await openNext('Route 6');
 await markStep(/Chargestone entrance web/);
 await openNext('Chargestone Cave');
 await markStep(/^N\b/);
 await openNext('Mistralton City');
 await openNext('Route 7');
 await openNext('Celestial Tower');
 await markStep(/summit bell/);
 await openNext('Route 7');
 await openNext('Mistralton City');
 await markStep(/Jet Badge/);
 await openNext('Route 7');
 await openNext('Twist Mountain');
 await markStep(/^Rival Cheren/);
 await markStep(/^HM - Surf/);
 await openNext('Icirrus City');
 await markStep(/Freeze Badge/);
 await openNext('Dragonspiral Tower');
 await markMappedApproach("Climb from the tower entrance","unova:dragonspiral-tower","exits","dragonspiral-entry-stair");
 await markMappedApproach("Climb toward the fallen pillars","unova:dragonspiral-tower","exits","dragonspiral-pillar-stair");
 await markMappedApproach("Cross the jumping-platform chamber","unova:dragonspiral-tower","rooms","dragonspiral-jump-room");
 await markMappedApproach('Reach 4F and clear the first Plasma group','unova:dragonspiral-tower','rooms','plasma-4f-room');
 await markMappedApproach("Cross the ring-shaped chamber","unova:dragonspiral-tower","rooms","dragonspiral-ring-room");
 await markMappedApproach('Reach 6F and clear the upper Plasma group','unova:dragonspiral-tower','rooms','plasma-6f-room');
 await markMappedApproach("Climb the rooftop staircase","unova:dragonspiral-tower","exits","dragonspiral-summit-stair");
 await markStep(/summit N scene/);
 await openNext('Icirrus City');
 await findPage(()=>nextArea('Nimbasa City').isVisible());
 assert.match(await currentStep.innerText(),/Fly if usable/);
 const lateTravelMap=main.locator('iframe[title="Icirrus City area map"]');
 if(await lateTravelMap.count())assert.equal(new URL(await lateTravelMap.getAttribute('src'),origin).searchParams.has('nextExit'),false);
 await openNext('Nimbasa City');
 await openNext('Route 4');
 await openNext('Desert Resort');
 await openNext('Relic Castle');
 await markMappedApproach("Descend the western Relic Castle stair","unova:relic-castle","exits","relic-story-west-stair");
 await markMappedApproach('Reach B1F during the Relic Castle story return','unova:relic-castle','rooms','plasma-b1f-room');
 await markMappedApproach('Reach B2F and descend past Plasma','unova:relic-castle','rooms','plasma-b2f-room');
 await markMappedApproach('Reach B3F and descend past Plasma','unova:relic-castle','rooms','plasma-b3f-room');
 await markMappedApproach('Reach B4F and descend to the confrontation','unova:relic-castle','rooms','plasma-b4f-room');
 await markStep(/Relic Castle Alder/);
 await openNext('Desert Resort');
 await openNext('Route 4');
 await openNext('Nimbasa City');
 await openNext('Nacrene City');
 await markStep(/Dark Stone/);
 await findPage(async()=>/Dark Stone/.test(await currentStep.innerText())&&await undo.isVisible());
 page.once('dialog',d=>d.accept());
 await undo.click();
 assert.equal(await page.evaluate(()=>{const r=V5Routes.find(x=>x.id==='unova:nacrene-city'),run=V().drafts.challengeV5.run,plan=V5Challenge.storySequenceEvidence(run,r.region,V5Routes,V().drafts.storyEvidenceV5,null,null);return V5Challenge.guideStoryHandoff(run,r,V5Routes,plan,null)}),null);
 await markStep(/Dark Stone/);
 await openNext('Icirrus City');
 await openNext('Route 8');
 await markStep(/Bianca/);
 await openNext('Tubeline Bridge');
 await openNext('Route 9');
 // Compare all existing run modes on the same confirmed late-story segment.
 // The synthetic allowed trainer demonstrates the distinction without making
 // any source-unresolved Route 9 trainer eligible in production.
 const route9Key=(kind,id)=>JSON.stringify(['unova:route-9',kind,id]),route9Snapshot=await snapshot();
 await page.evaluate(()=>V5Routes.find(r=>r.id==='unova:route-9').trainers.push({id:'test-route9-optional-trainer',name:'Synthetic optional Route 9 trainer',requires:[]}));
 const setRoute9Mode=mode=>page.evaluate(mode=>{const d=V().drafts.challengeV5;d.run=V5Challenge.updateRules(d.run,{mode});window.v5GuideShowNext();save();rerender()},mode);
 const route9Map=main.locator('.guide-map-frame iframe'),query9=async()=>new URL(await route9Map.getAttribute('src'),origin).searchParams;
 for(const mode of ['story','rush']){
  await setRoute9Mode(mode);await findPage(()=>nextArea('Opelucid City').isVisible());
  assert.equal((await query9()).get('goal'),null);assert.equal((await query9()).get('nextExit'),'Opelucid City');
 }
 await setRoute9Mode('collector');
 await findPage(async()=>/TM Fling/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
 assert.equal((await query9()).get('goal'),route9Key('items','baseball-fling'));
 const beforeRead=await snapshot();await route9Map.waitFor();assert.equal(await snapshot(),beforeRead);
 await markStep(/TM Fling/);
 await findPage(async()=>/Lemonade/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
 assert.equal((await query9()).get('goal'),route9Key('items','mall-lemonade'));
 await findPage(async()=>/TM Fling/.test(await currentStep.innerText())&&await undo.isVisible());
 page.once('dialog',d=>d.accept());await undo.click();
 await findPage(async()=>/TM Fling/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
 assert.equal((await query9()).get('goal'),route9Key('items','baseball-fling'));
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.some(x=>x.objective===JSON.stringify(['unova:route-9','items','baseball-fling']))),false);
 const seenCollector=[];const previous9=steps.getByRole('button',{name:'Previous',exact:true}),next9=steps.getByRole('button',{name:'Next',exact:true});
 for(let i=0;i<80&&await previous9.isEnabled();i++)await previous9.click();
 for(let i=0;i<80;i++){seenCollector.push(await currentStep.innerText());if(!(await next9.isEnabled()))break;await next9.click()}
 assert.ok(!seenCollector.some(x=>x.includes('Synthetic optional Route 9 trainer')));
 assert.ok(!seenCollector.some(x=>/^HP Up/.test(x)));
 assert.equal(await nextArea('Opelucid City').isVisible(),true);
 await setRoute9Mode('completion');
 await findPage(async()=>/Synthetic optional Route 9 trainer/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
 assert.equal((await query9()).get('goal'),route9Key('trainers','test-route9-optional-trainer'));
 await markStep(/Synthetic optional Route 9 trainer/);
 await findPage(async()=>/TM Fling/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
 assert.equal((await query9()).get('goal'),route9Key('items','baseball-fling'));
 await findPage(async()=>/Synthetic optional Route 9 trainer/.test(await currentStep.innerText())&&await undo.isVisible());
 page.once('dialog',d=>d.accept());await undo.click();
 assert.equal((await query9()).get('goal'),route9Key('trainers','test-route9-optional-trainer'));
 await page.evaluate(()=>{const r=V5Routes.find(r=>r.id==='unova:route-9');r.trainers=r.trainers.filter(t=>t.id!=='test-route9-optional-trainer');window.v5GuideShowNext();rerender()});
 const [runAfter9,evidenceAfter9,checksAfter9]=JSON.parse(await snapshot()),[runBefore9,evidenceBefore9,checksBefore9]=JSON.parse(route9Snapshot);
 assert.deepEqual(runAfter9,runBefore9,'Mode comparison must preserve run state');
 assert.deepEqual(evidenceAfter9,evidenceBefore9,'Mark and undo must restore run evidence');
 // Run-scoped undo intentionally keeps the independent character checklist history.
 assert.deepEqual(checksAfter9,{...checksBefore9,[route9Key('items','baseball-fling')]:true,[route9Key('trainers','test-route9-optional-trainer')]:true},'Only the two explicitly observed synthetic-test checklist marks persist');
 console.log('Matched Story/Rush, Collector and Full Completion Route 9 pickup & battle selection, mark/undo and handoff at '+page.viewportSize().width+' px');
 await openNext('Opelucid City');
 await markStep(/Drayden house/);
 await markStep(/Legend Badge/);
 await markStep(/Master Ball/);
 await openNext('Route 10');
 await markStep(/Cheren/);
 await openNext('Victory Road');
 for(const [title,id] of [["Climb the first cave staircase","unova-vr-first-stair"],["Climb the staircase in the eastern cave","unova-vr-east-cave-stair"],["Climb toward Ace Trainer Dwayne","unova-vr-dwayne-stair"],["Climb the far-west cave staircase","unova-vr-west-cave-stair"],["Climb to Doctor Logan’s room","unova-vr-doctor-stair"],["Climb above Doctor Logan","unova-vr-fifth-floor"],["Climb to Ace Trainer David’s room","unova-vr-sixth-floor"],["Climb the last staircase to 7F","unova-vr-final-stair"]]){
  assert.equal(await nextArea('Pokémon League').count(),0);
  await markMappedApproach(title,'unova:victory-road','exits',id);
 }
 await markStep(/upper exit/);
 await openNext('Pokémon League');
 const leagueStart=steps.getByRole('button',{name:'Start attempt',exact:true});
 await findPage(()=>leagueStart.isVisible());
 page.once('dialog',d=>d.accept());await leagueStart.click();
 await findPage(async()=>/Shauntal/i.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Record loss',exact:true}).isVisible());
 const leagueMap=main.locator('iframe[title="Pokémon League area map"]');
 assert.deepEqual(JSON.parse(new URL(await leagueMap.getAttribute('src'),origin).searchParams.get('goal')),['unova:pokemon-league','trainers','npc:unova:pokemon-league:elite-four-shauntal-1']);

 page.once('dialog',d=>d.accept());await steps.getByRole('button',{name:'Record loss',exact:true}).click();
 await findPage(()=>leagueStart.isVisible());
 assert.equal(new URL(await leagueMap.getAttribute('src'),origin).searchParams.has('goal'),false);
 page.once('dialog',d=>d.accept());await leagueStart.click();
 let previousUnovaOpponent=null;
 for(const [name,id] of [[/Caitlin/i,'caitlin'],[/Shauntal/i,'shauntal-1'],[/Grimsley/i,'grimsley-3'],[/Marshal/i,'marshal-2']]){
  assert.equal(await nextArea("N's Castle").count(),0);
  await findPage(async()=>name.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Record loss',exact:true}).isVisible());
  const query=new URL(await leagueMap.getAttribute('src'),origin).searchParams;
  assert.deepEqual(JSON.parse(query.get('goal')),['unova:pokemon-league','trainers','npc:unova:pokemon-league:elite-four-'+id]);
  if(previousUnovaOpponent)assert.deepEqual(JSON.parse(query.get('fromGoal')),['unova:pokemon-league','trainers','npc:unova:pokemon-league:elite-four-'+previousUnovaOpponent]);else assert.equal(query.get('leagueEntry'),'1');
  await markStep(name);previousUnovaOpponent=id;
 }
 await openNext("N's Castle");
 // The story-only capture must not create a permanent Pokédex catch.
 const catches=await page.evaluate(()=>V().drafts.challengeV5.run.catches.length);
 await markMappedApproach("Enter the castle main hallway","unova:n-s-castle","exits","castle-main-entrance");
 await markMappedApproach("Climb the first main-hall staircase","unova:n-s-castle","exits","castle-main-stair-1");
 await markMappedApproach("Climb the second main-hall staircase","unova:n-s-castle","exits","castle-main-stair-2");
 await markMappedApproach("Climb the final main-hall staircase","unova:n-s-castle","exits","castle-main-stair-3");
 // The full-completion run is offered the optional sweep before the throne.
 // Reviewing a later page leaves the map on the actual next incomplete pickup,
 // and must not mark or collect anything. Then actually complete the synthetic
 // sweep one item at a time before checking the next active story-map target.
 assert.match(await status.innerText(),/Hyper Potion/);
 const castleBeforeSweep=await snapshot();
 await findPage(async()=>/Enter the throne room/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
 assert.equal(await snapshot(),castleBeforeSweep);
 assert.match(await status.innerText(),/Hyper Potion/);
 await findPage(async()=>/^Hyper Potion/.test(await currentStep.innerText())&&await steps.getByRole('button',{name:'Mark done',exact:true}).isVisible());
 for(const [title,id] of [['Hyper Potion','hyper-potion-2f'],['Max Revive','max-revive-3f'],['Ultra Ball','ultra-ball-3f'],['Rare Candy','rare-candy-4f'],['Hyper Potion','hyper-potion-4f']]){
  assert.match(await status.innerText(),new RegExp('Next: '+title));
  assert.match(await currentStep.innerText(),new RegExp('^'+title));
  const frame=main.locator('.guide-map-frame iframe');
  assert.equal(new URL(await frame.getAttribute('src'),origin).searchParams.get('goal'),JSON.stringify(['unova:n-s-castle','items',id]));
  await mark();
 }
 await markMappedApproach("Enter the throne room","unova:n-s-castle","exits","castle-throne-door");
 await markStep(/Catch Zekrom/);
 assert.equal(await page.evaluate(()=>V().drafts.challengeV5.run.catches.length),catches);
 await markStep(/(^|\n)N(\n| ·)/);
 await markStep(/Ghetsis/);
 await openNext('Nuvema Town');
 assert.equal(await nextArea('Route 1').count(),0);
 const finaleHomeMap=main.locator('iframe[title="Nuvema Town area map"]');
 const finaleHomeQuery=new URL(await finaleHomeMap.getAttribute('src'),origin).searchParams;
 assert.equal(finaleHomeQuery.get('room'),'bedroom');
 assert.equal(finaleHomeQuery.get('approach'),'looker');
 const finaleBefore=await snapshot();
 await child.locator('[data-guide-finale-stair]').waitFor();
 assert.equal(await child.locator('#mapGuideFloor').inputValue(),'1');
 assert.equal(await child.locator('#guideReferenceCorridor,[data-guide-temporary-story-npc]').count(),0);
 await child.locator('[data-connection-pin="391:0"]').click();
 await child.locator('[data-guide-finale-landing]').waitFor();
 assert.equal(await child.locator('#mapGuideFloor').inputValue(),'0');
 assert.equal(await child.locator('#guideReferenceCorridor,[data-guide-temporary-story-npc]').count(),0);
 assert.equal(await snapshot(),finaleBefore);
 console.log('Actual Guide next objective after Ghetsis opens the bedroom and reciprocal stair landing at '+page.viewportSize().width+' px');
 await markStep(/Looker.*Super Rod|Super Rod.*Looker/s);
 assert.ok(!(await finaleHomeMap.count())||!new URL(await finaleHomeMap.getAttribute('src'),origin).searchParams.has('approach'));
 await findPage(async()=>/Unova storyline complete/.test(await currentStep.innerText()));
 await page.evaluate(()=>window.v5OpenRunArea('unova:route-1'));
 await main.getByRole('heading',{name:'Current area: Route 1',exact:true}).waitFor();
 await reloadReady(page);
 await resume.click();
 await main.getByRole('heading',{name:'Current area: Route 1',exact:true}).waitFor();
 // The Guide offers challenge actions from a page, not only in tool forms.
 await page.evaluate(()=>{const d=V().drafts.challengeV5;d.run=V5Challenge.updateRules(d.run,{mode:'collector',catchMode:'area'});window.v5GuideShowNext();save();rerender()});
 const quickEncounter=steps.getByRole('button',{name:'Encounter tools',exact:true});
 for(let i=0;i<60&&!(await quickEncounter.isVisible());i++){
  const next=steps.getByRole('button',{name:'Next',exact:true});
  assert.equal(await next.isEnabled(),true);
  await next.click();
 }
 await quickEncounter.waitFor();
 const beforeCatch=await page.evaluate(()=>V().drafts.challengeV5.run.catches.length);
 await quickEncounter.click();
 await main.getByRole('heading',{name:'Encounter challenge gate',exact:true}).waitFor();
 assert.equal(await main.locator('[data-guide-encounter-review]').evaluate(el=>el===document.activeElement),true);
 assert.equal(await page.evaluate(()=>V().drafts.challengeV5.run.catches.length),beforeCatch);
 // Full-completion mode keeps reviewed optional pickups in the main pages.
 await page.evaluate(()=>{
  const d=V().drafts.challengeV5;
  V5Routes.find(r=>r.id==='unova:route-1').items.push({id:'test-guide-optional',name:'Synthetic optional pickup',requires:[],location:'By the tree'});
  d.run=V5Challenge.updateRules(d.run,{mode:'completion'});
  window.v5GuideShowNext();save();rerender();
 });
 const current=main.getByRole('region',{name:'Current step'});
 for(let i=0;i<60&&!(await current.innerText()).includes('Synthetic optional pickup');i++){
  const next=steps.getByRole('button',{name:'Next',exact:true});
  assert.equal(await next.isEnabled(),true);
  await next.click();
 }
 assert.match(await current.innerText(),/Synthetic optional pickup.*By the tree/s);
 await mark();
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.filter(x=>x.objective.includes('test-guide-optional')).length),1);
 await page.getByRole('button',{name:'Run menu',exact:true}).click();
 await main.getByText('Guide tools',{exact:true}).click();
 await main.getByRole('button',{name:'Trainer 1 · Pallet Town',exact:true}).click();
 await main.getByRole('heading',{name:'Current area: Pallet Town',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>Object.values(state.profiles).find(x=>x.v4?.drafts?.challengeV5?.run?.name==='Unova playthrough').v4.drafts.challengeV5.area),'unova:route-1');
 console.log('Guide New Game, five hometowns, isolated saves and Continue passed at '+page.viewportSize().width+' px');
}

async function kantoCorridorWorkflow(page,origin){
 await openReady(page,origin);
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();
 await page.getByRole('button',{name:'New Game',exact:true}).click();
 await page.locator('#content').getByRole('button',{name:'Kanto',exact:true}).click();
 const main=page.locator('#content'),steps=main.getByRole('navigation',{name:'Walkthrough pages'}),status=main.locator('.guide-next');
 await main.getByRole('heading',{name:'Current area: Pallet Town',exact:true}).waitFor();
 const open=async(name)=>{
  const n=await page.evaluate(()=>V().drafts.storyEvidenceV5.length);
  await steps.getByRole('button',{name:'Open '+name,exact:true}).click();
  await main.getByRole('heading',{name:'Current area: '+name,exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),n,'Opening a map must not record progress');
 };
 const mark=async(pattern)=>{
  assert.match(await status.innerText(),pattern);
  await steps.getByRole('button',{name:'Mark done',exact:true}).click();
 };
 await mark(/Starter selected/);await mark(/Rival Gary/);await open('Route 1');await open('Viridian City');await mark(/Oak's Parcel/);
 await open('Route 1');await open('Pallet Town');assert.match(await status.innerText(),/Return to Oak/);
 await steps.getByRole('button',{name:'Confirm return',exact:true}).click();
 await mark(/Pokédex/);await open('Route 1');await open('Viridian City');await open('Route 2');await open('Viridian Forest');
 await mark(/north exit/);await open('Route 2');await open('Pewter City');await mark(/Brock/);await open('Route 3');await open('Mt. Moon');
 await mark(/Super Nerd Miguel/);assert.match(await status.innerText(),/Choose one fossil/);
 await steps.getByRole('button',{name:'Dome Fossil',exact:true}).click();
 assert.equal(await steps.getByRole('button',{name:'Helix Fossil',exact:true}).count(),0);
 await open('Route 4');await open('Cerulean City');
 await mark(/Misty/);await open('Route 24');
 await mark(/Rival Gary/);
 const bridgePriorMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(bridgePriorMap.get('originArea'),'Cerulean City');assert.equal(bridgePriorMap.get('fromGoal'),JSON.stringify(['kanto:cerulean-city','rooms','route24-rival-scene']));assert.equal(bridgePriorMap.get('hasPrior'),'1');
 for(const name of [/Bug Catcher Cale/,/Lass Ali/,/Youngster Timmy/,/Lass Reli/,/Camper Ethan/,/Team Rocket Grunt/])await mark(name);
 await open('Route 25');const billMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(billMap.get('goal'),JSON.stringify(['kanto:route-25','rooms','bill-ticket']));await mark(/S.S. Ticket/);await open('Route 24');await open('Cerulean City');await mark(/Team Rocket Grunt/);
 await open('Route 5');await open('Underground Route 5-6');await open('Route 6');await open('Vermilion City');
 assert.match(await status.innerText(),/Reference map only/);await open('S.S. Anne');
 await mark(/Rival Gary/);await mark(/Cut/);await open('Vermilion City');await mark(/Lt. Surge/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),21);
 await open('Route 6');await open('Underground Route 5-6');await open('Route 5');await open('Cerulean City');
 await open('Route 9');await open('Route 10');await open('Rock Tunnel');await mark(/Reach Rock Tunnel south exit/);
 await open('Route 10');await open('Lavender Town');await open('Route 8');await open('Underground Route 7-8');await open('Route 7');await open('Celadon City');
 await mark(/Erika/);await mark(/Tea/);await open('Rocket Game Corner');await mark(/Team Rocket Grunt/);
 const posterMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin);
 assert.equal(posterMap.searchParams.get('area'),'Celadon City');assert.equal(posterMap.searchParams.get('goal'),JSON.stringify(['kanto:celadon-city','npcs','interaction:kanto:celadon-city:game-corner-poster']));assert.equal(posterMap.searchParams.get('originArea'),'Rocket Game Corner');assert.equal(posterMap.searchParams.get('fromGoal'),JSON.stringify(['kanto:rocket-game-corner','trainers','npc:kanto:rocket-game-corner:team-rocket-grunt-1']));
 await main.getByRole('heading',{name:'Current area: Rocket Game Corner',exact:true}).waitFor();
 await mark(/Reveal Rocket Hideout stairs/);
 const posterPriorMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(posterPriorMap.get('originArea'),'Celadon City');assert.equal(posterPriorMap.get('fromGoal'),JSON.stringify(['kanto:celadon-city','npcs','interaction:kanto:celadon-city:game-corner-poster']));
 await mark(/Lift Key/);await mark(/Giovanni/);await mark(/Silph Scope/);await open('Celadon City');
 await open('Route 7');await open('Underground Route 7-8');await open('Route 8');await open('Lavender Town');await open('Pokémon Tower');
 await mark(/Rival Gary/);await mark(/Resolve Pokémon Tower Marowak ghost/);
 for(let i=1;i<=3;i++)await mark(new RegExp('Team Rocket Grunt '+i));
 await open('Lavender Town');await mark(/Poké Flute/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),35);
 await open('Route 12');await mark(/Clear Route 12 Snorlax/);await open('Route 13');await open('Route 14');await open('Route 15');await open('Fuchsia City');
 await mark(/Koga/);await open('Safari Zone');await mark(/Gold Teeth/);await mark(/Surf/);await open('Fuchsia City');await mark(/Strength/);
 await open('Route 15');await open('Route 14');await open('Route 13');await open('Route 12');await open('Lavender Town');await open('Route 8');await mark(/Give Tea to Saffron guard/);
 await open('Saffron City');await open('Silph Co.');
 const silphGoal=id=>JSON.stringify(['kanto:silph-co','exits',id]),silphMap=async()=>new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 for(const [title,id,prior] of [['Reach the southern 5F warp panel','silph-card-panel-out',null],['Return to the Card Key corridor','silph-card-panel-back','silph-card-panel-out']]){const q=await silphMap();assert.equal(q.get('goal'),silphGoal(id));assert.equal(q.get('fromGoal'),prior?silphGoal(prior):null);await mark(new RegExp(title));}
 const cardKey=JSON.stringify(['kanto:silph-co','items','5f-card-key']),cardMap=await silphMap();assert.equal(cardMap.get('goal'),cardKey);assert.equal(cardMap.get('fromGoal'),silphGoal('silph-card-panel-back'));await mark(/Card Key/);
 for(const [title,id,prior] of [['Return to the southern panel with the Card Key','silph-card-exit-panel',cardKey],['Return to 5F and use the elevator','silph-card-return-panel',silphGoal('silph-card-exit-panel')],['Use the 3F central-room panel','silph-rival-panel',silphGoal('silph-card-return-panel')]]){const q=await silphMap();assert.equal(q.get('goal'),silphGoal(id));assert.equal(q.get('fromGoal'),prior);await mark(new RegExp(title));}
 await mark(/Rival Gary/);const boardroom=await silphMap();assert.equal(boardroom.get('goal'),silphGoal('silph-boardroom-panel'));await mark(/Use the second 7F panel/);await mark(/Giovanni/);await mark(/Master Ball/);await open('Saffron City');await mark(/Sabrina/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),52);
 await open('Route 8');await open('Lavender Town');await open('Route 12');await open('Route 13');await open('Route 14');await open('Route 15');await open('Fuchsia City');
 await open('Route 19');await open('Route 20');await open('Seafoam Islands');await mark(/Reach Seafoam Cinnabar-side exit/);
 await open('Route 20');await open('Cinnabar Island');await open('Pokémon Mansion');
 const mansionGoal=(kind,id)=>JSON.stringify(['kanto:pokemon-mansion',kind,id]),kantoMap=async()=>new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 for(const [title,id,kind,prior] of [['Climb the mansion entrance staircase','mansion-main-stairs','exits',null],['Climb the northern staircase','mansion-north-stairs','exits',mansionGoal('exits','mansion-main-stairs')],['Use the western balcony drop','mansion-west-drop','rooms',mansionGoal('exits','mansion-north-stairs')],['Descend to the basement','mansion-basement-stairs','exits',mansionGoal('rooms','mansion-west-drop')]]){const q=await kantoMap();assert.equal(q.get('goal'),mansionGoal(kind,id));assert.equal(q.get('fromGoal'),prior);await mark(new RegExp(title));}
 await mark(/Secret Key/);await open('Cinnabar Island');await mark(/Blaine/);
 await open('Route 21');await open('Pallet Town');await open('Route 1');await open('Viridian City');await mark(/Giovanni/);await open('Route 22');await mark(/Rival Gary/);
 await open('Route 23');await open('Victory Road');
 const victoryGoal=(kind,id)=>JSON.stringify(['kanto:victory-road',kind,id]);
 let previousVictory=null;for(const [title,id,kind] of [['Clear the first boulder switch','victory-road-first-ladder','exits'],['Clear the southern switch on 2F','victory-road-second-ladder','exits'],['Open the 3F barrier and drop the boulder','victory-road-boulder-drop','rooms'],['Clear the lower switch and climb back up','victory-road-return-ladder','exits'],['Descend the final ladder','victory-road-final-ladder','exits'],['Reach Victory Road north exit','kanto-victory-road-cross','exits']]){const q=await kantoMap();assert.equal(q.get('goal'),victoryGoal(kind,id));assert.equal(q.get('fromGoal'),previousVictory);await mark(new RegExp(title));previousVictory=victoryGoal(kind,id);}await open('Route 23');await open('Indigo Plateau');
 const start=steps.getByRole('button',{name:'Start attempt',exact:true});
 page.once('dialog',d=>d.accept());await start.click();await mark(/Lorelei/);
 page.once('dialog',d=>d.accept());await steps.getByRole('button',{name:'Record loss',exact:true}).click();
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),67);
 page.once('dialog',d=>d.accept());await start.click();
 const leagueNames=[/Lorelei/,/Bruno/,/Agatha/,/Lance/,/Champion Gary/],leagueIds=["elite-four-lorelei-area", "elite-four-bruno-area", "elite-four-agatha-area", "elite-four-lance-area", "champion-gary-area"];
 for(let i=0;i<leagueNames.length;i++){
  const query=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
  const key=n=>JSON.stringify(['kanto:indigo-plateau','trainers','npc:kanto:indigo-plateau:'+leagueIds[n]]);
  assert.equal(query.get('goal'),key(i));
  assert.equal(query.get('fromGoal'),i?key(i-1):null);
  await mark(leagueNames[i]);
 }
 // The completed attempt appends five victories AND one attempt marker; a failed attempt creates neither.
 const completedEvidence=await page.evaluate(()=>V().drafts.storyEvidenceV5.slice(67));
 assert.equal(completedEvidence.length,6);
 assert.deepEqual(completedEvidence.slice(0,5).map(x=>[x.kind,x.name,x.source]),[
  ['trainer-victory','Elite Four Lorelei','reviewed-league-attempt'],
  ['trainer-victory','Elite Four Bruno','reviewed-league-attempt'],
  ['trainer-victory','Elite Four Agatha','reviewed-league-attempt'],
  ['trainer-victory','Elite Four Lance','reviewed-league-attempt'],
  ['trainer-victory','Champion Gary','reviewed-league-attempt']
 ]);
 const attemptMarker=completedEvidence[5];
 assert.equal(attemptMarker.kind,'league-attempt');
 assert.equal(attemptMarker.areaId,'kanto:indigo-plateau');
 assert.equal(attemptMarker.source,'reviewed-league-attempt');
 assert.ok(completedEvidence.slice(0,5).every(x=>x.runId===attemptMarker.runId&&x.areaId===attemptMarker.areaId&&x.evidence===attemptMarker.evidence));
 assert.deepEqual(JSON.parse(attemptMarker.objective).slice(0,2),['kanto:indigo-plateau','league-attempt']);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),73);
 assert.equal(await page.evaluate(()=>V5RegionalFinale.status(V().drafts.storyEvidenceV5,V().drafts.leagueAttemptsV5,V().drafts.challengeV5.run,V5Routes,'Kanto',V5LeagueAttempts).ready),true);
 assert.equal(await steps.getByRole('button',{name:/Open /}).count(),0);
}

async function hoennOpeningWorkflow(page,origin){
 await openReady(page,origin);
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();
 await page.getByRole('button',{name:'New Game',exact:true}).click();
 await page.locator('#content').getByRole('button',{name:'Hoenn',exact:true}).click();
 const main=page.locator('#content'),steps=main.getByRole('navigation',{name:'Walkthrough pages'}),status=main.locator('.guide-next');
 const mapParams=async()=>new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 const selectedArrival=async(name)=>{const q=await mapParams();assert.equal(q.get('arrivalFrom'),name);assert.equal(q.get('navigationArrival'),'1');};
 await main.getByRole('heading',{name:'Current area: Littleroot Town',exact:true}).waitFor();
 const open=async name=>{
  const n=await page.evaluate(()=>V().drafts.storyEvidenceV5.length);
  await steps.getByRole('button',{name:'Open '+name,exact:true}).click();
  await main.getByRole('heading',{name:'Current area: '+name,exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),n);
 };
 const mark=async pattern=>{
  assert.match(await status.innerText(),pattern);
  await steps.getByRole('button',{name:'Mark done',exact:true}).click();
 };
 await mark(/bedroom clock/);await mark(/neighbor upstairs/);await open('Route 101');await mark(/Starter selected/);
 await open('Oldale Town');await open('Route 103');await mark(/Rival Brendan/);
 await open('Oldale Town');await open('Route 101');await open('Littleroot Town');
 await mark(/Pokédex/);await mark(/Poké Ball/);await mark(/Running Shoes/);
 await open('Route 101');await open('Oldale Town');await open('Route 102');await open('Petalburg City');await mark(/Norman on the first visit/);
 await open('Route 104');await open('Petalburg Woods');await mark(/Team Aqua Grunt/);
 await open('Route 104');await open('Rustboro City');await mark(/Cut/);await mark(/Roxanne/);
 await open('Route 116');await open('Rusturf Tunnel');await mark(/Team Aqua Grunt/);await mark(/Devon Goods/);
 await open('Route 116');await open('Rustboro City');assert.match(await status.innerText(),/Return to Devon/);
 await steps.getByRole('button',{name:'Confirm return',exact:true}).click();
 await mark(/Great Ball/);await mark(/Letter/);await mark(/PokeNav/);await open('Route 104');
 await mark(/boat passage with Briney/);await open('Dewford Town');await mark(/Brawly/);
 await open('Route 106');await open('Granite Cave');await mark(/Flash/);await mark(/Deliver Devon letter/);
 await open('Route 106');await open('Dewford Town');await mark(/Briney’s boat to Slateport/);await open('Route 109');await open('Slateport City');
 await mark(/Dock at the shipyard/);await mark(/Team Aqua Grunt 1/);await mark(/Team Aqua Grunt 2/);await mark(/Deliver goods to Captain Stern/);
 await open('Route 110');await mark(/Route 110 rival/);await mark(/Itemfinder/);await open('Mauville City');
 await mark(/Rock Smash/);await mark(/Wally/);await mark(/Wattson/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),30);
 console.log('Hoenn Guide opening through Wattson passed at '+page.viewportSize().width+' px');
 await open('Route 111');await open('Route 112');await open('Fiery Path');await mark(/north exit of Fiery Path/);
 await open('Route 112');await open('Route 111');await open('Route 113');await open('Fallarbor Town');await open('Route 114');await open('Meteor Falls');await mark(/Meteor Falls encounter/);
 await open('Route 115');await open('Rustboro City');await open('Route 116');await open('Rusturf Tunnel');await mark(/Strength/);
 await open('Verdanturf Town');await open('Route 117');await open('Mauville City');await open('Route 111');await open('Route 112');await mark(/cable car/);await open('Mt. Chimney');
 await mark(/Team Magma Grunt A/);await mark(/Team Magma Grunt B/);await mark(/Tabitha/);await mark(/Maxie/);await mark(/Meteorite/);
 await open('Jagged Pass');await open('Route 112');await open('Lavaridge Town');await mark(/Flannery/);await mark(/Go-Goggles/);
 await open('Route 112');await open('Route 111');await open('Mauville City');await open('Route 117');await open('Verdanturf Town');await open('Rusturf Tunnel');await open('Route 116');await open('Rustboro City');await open('Route 104');await open('Petalburg City');
 await mark(/Norman/);await mark(/Facade/);assert.match(await status.innerText(),/Balance Badge/);await steps.getByRole('button',{name:'Confirm badge',exact:true}).click();
 const surfMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 assert.equal(surfMap.get('fromGoal'),JSON.stringify(['hoenn:petalburg-city','items','norman-facade']));assert.equal(surfMap.get('hasPrior'),'1');
 await mark(/Surf/);await open('Route 102');await open('Oldale Town');await open('Route 103');await open('Route 110');await open('Mauville City');await open('Route 118');await open('Route 119');await open('Weather Institute');
 await mark(/Shelly/);await open('Route 119');await mark(/Rival Brendan/);await mark(/Fly/);await open('Fortree City');await open('Route 120');await mark(/Devon Scope/);await open('Fortree City');await mark(/Fortree Gym approach obstruction/);await mark(/Winona/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),50);
 console.log('Hoenn Guide through Winona passed at '+page.viewportSize().width+' px');
 await open('Route 120');await open('Route 121');await open('Lilycove City');await mark(/Register Lilycove/);await open('Route 121');await open('Route 122');await open('Mt. Pyre');await mark(/Clear the Mt. Pyre summit approach/);await mark(/Magma Emblem/);
 await open('Route 122');await open('Lavaridge Town');await open('Route 112');await selectedArrival('Lavaridge Town');await open('Mt. Chimney');await selectedArrival('Route 112');await open('Jagged Pass');await selectedArrival('Mt. Chimney');await open('Magma Hideout');await selectedArrival('Jagged Pass');for(const [title,id] of [["Reach the first lower chamber", "magma-hideout-first-door"], ["Continue to the next southern chamber", "magma-hideout-second-door"], ["Take the door toward Maxie", "magma-hideout-maxie-door"]]){const q=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(q.get('goal'),JSON.stringify(['hoenn:magma-hideout','exits',id]));await mark(new RegExp(title));}await mark(/Reach Maxie/);await mark(/Maxie/);
 await open('Jagged Pass');await open('Slateport City');await mark(/submarine theft/);await open('Lilycove City');await open('Aqua Hideout');
 const aquaSteps=[["Reach Aqua Hideout B1F", "aqua-hideout-down-1f"], ["Use the left warp panel", "aqua-hideout-left-panel"], ["Take the southeast warp panel", "aqua-hideout-southeast-panel"], ["Descend at the north-central stairs", "aqua-hideout-down-central"], ["Warp across the submarine floor", "aqua-hideout-northeast-panel"], ["Climb the northwest staircase", "aqua-hideout-up-west"], ["Take the next staircase down", "aqua-hideout-down-west"], ["Warp to the submarine dock", "aqua-hideout-dock-panel"]];
 let priorAqua=null;
 for(const [title,id] of aquaSteps){assert.match(await status.innerText(),new RegExp(title));const url=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin);
  assert.equal(url.searchParams.get('goal'),JSON.stringify(['hoenn:aqua-hideout','exits',id]));
  if(priorAqua)assert.equal(url.searchParams.get('fromGoal'),JSON.stringify(['hoenn:aqua-hideout','exits',priorAqua]));
  await mark(new RegExp(title));priorAqua=id;
 }
 await mark(/Reach Matt/);await mark(/Aqua Admin Matt/);
 await open('Lilycove City');await selectedArrival('Aqua Hideout');await open('Route 124');await selectedArrival('Lilycove City');await open('Mossdeep City');await selectedArrival('Route 124');await mark(/Tate and Liza/);assert.equal((await mapParams()).get('fromGoal'),JSON.stringify(['hoenn:mossdeep-city','trainers','npc:hoenn:mossdeep-city:gym-leader-tate-and-liza']));await open('Mossdeep Space Center');{const q=await mapParams();assert.equal(q.get('hoennSpaceArrival'),'1');assert.equal(q.get('originArea'),null);assert.equal(q.get('hasPrior'),null);}await mark(/Space Center battle/);{const q=await mapParams();assert.equal(q.get('goal'),JSON.stringify(['hoenn:mossdeep-city','exits','hoenn-space-center-return']));assert.equal(q.get('fromGoal'),JSON.stringify(['hoenn:mossdeep-city','npcs','interaction:hoenn:mossdeep-city:steven-space-center']));}await open('Mossdeep City');
 assert.match(await status.innerText(),/Return to Mossdeep/);await steps.getByRole('button',{name:'Confirm return',exact:true}).click();await selectedArrival('Mossdeep Space Center');await mark(/Dive/);
 await open('Route 127');await open('Route 128');await open('Seafloor Cavern');
 const seafloorSteps=[["Enter the first Seafloor Cavern chamber", "seafloor-enter-room1"], ["Clear the first rock and boulder puzzle", "seafloor-rock-smash-room1"], ["Take the northwest passage from Room 2", "seafloor-strength-room2"], ["Navigate the water currents in Room 6", "seafloor-current-room6"], ["Reach the final boulder chamber", "seafloor-north-room3"], ["Reach Archie in Seafloor Cavern", "hoenn-seafloor-approach"]];
 let priorSea=null;
 for(const [title,id] of seafloorSteps){
  assert.match(await status.innerText(),new RegExp(title));const url=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin);
  assert.equal(url.searchParams.get('goal'),JSON.stringify(['hoenn:seafloor-cavern','exits',id]));
  if(priorSea)assert.equal(url.searchParams.get('fromGoal'),JSON.stringify(['hoenn:seafloor-cavern','exits',priorSea]));
  await mark(new RegExp(title));priorSea=id;
 }
 await mark(/Archie/);
 await open('Route 128');await open('Route 129');await open('Route 130');await open('Route 131');await open('Pacifidlog Town');await selectedArrival('Route 131');await mark(/Register Pacifidlog/);await open('Mossdeep City');await open('Route 127');await open('Route 126');await open('Sootopolis City');await selectedArrival('Route 126');
 await mark(/Meet Steven/);assert.equal((await mapParams()).get('fromGoal'),JSON.stringify(['hoenn:sootopolis-city','npcs','interaction:hoenn:sootopolis-city:steven-origin']));await open('Cave of Origin');await selectedArrival('Sootopolis City');await mark(/Wallace about Sky Pillar/);assert.equal((await mapParams()).get('fromGoal'),JSON.stringify(['hoenn:cave-of-origin','npcs','interaction:hoenn:cave-of-origin:wallace-sky-pillar']));await open('Sootopolis City');await open('Pacifidlog Town');await open('Route 131');await selectedArrival('Pacifidlog Town');await open('Sky Pillar');await selectedArrival('Route 131');
 const skySteps=[["Follow the entrance cave to the island", "sky-pillar-exit-cave", "exits"], ["Enter the tower after Wallace opens it", "sky-pillar-enter-tower", "exits"], ["Climb Sky Pillar 1F", "sky-pillar-up-1f", "exits"], ["Reach the west staircase on 2F", "sky-pillar-up-2f", "exits"], ["Climb from the main 3F corridor", "sky-pillar-first-up-3f", "exits"], ["Drop through the connecting cracked floor", "sky-pillar-drop-4f", "rooms"], ["Climb the isolated staircase on 3F", "sky-pillar-second-up-3f", "exits"], ["Climb the final staircase on 4F", "sky-pillar-up-4f", "exits"], ["Reach the Sky Pillar rooftop", "sky-pillar-up-5f", "exits"]];
 let priorSky=null;
 for(const [title,id,kind] of skySteps){assert.match(await status.innerText(),new RegExp(title));const url=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin);
  assert.equal(url.searchParams.get('goal'),JSON.stringify(['hoenn:sky-pillar',kind,id]));
  if(priorSky)assert.equal(url.searchParams.get('fromGoal'),JSON.stringify(['hoenn:sky-pillar',priorSky[1],priorSky[0]]));
  await mark(new RegExp(title));priorSky=[id,kind];
 }
 await mark(/Sky Pillar Rayquaza scene/);await open('Route 131');await open('Sootopolis City');await mark(/Sootopolis legendary confrontation/);await mark(/Waterfall/);assert.equal((await mapParams()).get('fromGoal'),JSON.stringify(['hoenn:sootopolis-city','rooms','wallace-waterfall']));await mark(/Juan/);
 await open('Mossdeep City');await open('Route 127');await open('Route 128');await open('Ever Grande City');await selectedArrival('Route 128');await open('Victory Road');await selectedArrival('Ever Grande City');await mark(/Wally/);
 for(const [title,id,kind] of [["Descend Victory Road’s northwest ladder","hoenn-vr-first-ladder","exits"],["Reach the ladder to B2F","hoenn-vr-second-ladder","exits"],["Cross the underground waterfalls","hoenn-vr-waterfall-room","rooms"],["Climb the final ladder to 1F","hoenn-vr-final-ladder","exits"]]){assert.match(await status.innerText(),new RegExp(title));const query=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(query.get('goal'),JSON.stringify(['hoenn:victory-road',kind,id]));
  if(['hoenn-vr-waterfall-room','hoenn-vr-final-ladder'].includes(id)){
   const bar=main.locator('[data-v5-report-toolbar]');if(!(await bar.evaluate(e=>e.open)))await bar.locator('summary').click();
   const snapshot=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5]));
   const before=await snapshot(),n=await page.evaluate(()=>V().drafts.contextFeedbackV5?.length||0);
   // Send a synthetic, correctly scoped viewer message from the active iframe
   // and immediately exercise the parent-side report. No private viewer URL is saved.
   await page.evaluate(state=>{
    const f=document.querySelector('.guide-map-frame iframe');window.guideReportFrame=f;
    const note=document.querySelector('[data-guide-map-note]');
    if(state==='unconfirmed'){delete note.dataset.mapReportStatus;delete note.dataset.mapPresentation;}
    else window.dispatchEvent(new MessageEvent('message',{source:f.contentWindow,origin:location.origin,data:{type:'pokemmo:guide-map-presentation-v1',query:new URL(f.src).search,state}}));
    document.querySelector('[data-v5-report-guide]').click();
   },id==='hoenn-vr-waterfall-room'?'room':'unconfirmed');
   const form=page.locator('dialog[open] [data-v5-context-feedback]');await form.waitFor();
   const preview=await form.locator('[data-v5-guide-report-preview]').innerText();
   assert.match(preview,/Hoenn · Victory Road/);assert.match(preview,new RegExp(title));assert.match(preview,/Map section: Unknown \(not confirmed\)/);assert.match(preview,/Map presentation not confirmed/);
   if(id==='hoenn-vr-waterfall-room'){
    await form.locator('textarea[name="description"]').fill('The ladder is beside the pool.');
    await form.locator('input[name="confirmed"]').check();await form.getByRole('button',{name:'Save report',exact:true}).click();
    await form.waitFor({state:'detached'});
    const result=await page.evaluate(()=>V().drafts.contextFeedbackV5.at(-1));assert.equal(result.target.feature,'guide-map');assert.deepEqual(result.target.guide,{region:'Hoenn',area:'Victory Road',mapArea:'Victory Road',step:title,status:'unconfirmed'});assert.equal(result.description,'The ladder is beside the pool.');assert.equal(await page.evaluate(()=>V().drafts.contextFeedbackV5.length),n+1);
   }else{await form.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await page.evaluate(()=>V().drafts.contextFeedbackV5.length),n);}
   assert.equal(await snapshot(),before);assert(await page.evaluate(()=>window.guideReportFrame===document.querySelector('.guide-map-frame iframe')));
  }
  await mark(new RegExp(title));}
 await mark(/Victory Road north exit/);{const q=await mapParams();assert.equal(q.get('goal'),JSON.stringify(['hoenn:victory-road','exits','handoff:hoenn:pokemon-league']));assert.equal(q.get('fromGoal'),JSON.stringify(['hoenn:victory-road','exits','hoenn-victory-cross']));}await open('Pokémon League');assert.equal((await mapParams()).get('goal'),JSON.stringify(['hoenn:pokemon-league','exits','handoff:hoenn:ever-grande-city']));await open('Ever Grande City');
 const count=await page.evaluate(()=>V().drafts.storyEvidenceV5.length);assert.equal(count,101);
 const start=steps.getByRole('button',{name:'Start attempt',exact:true});
 const leagueMap=async()=>new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
 const leagueTarget=id=>JSON.stringify(['hoenn:ever-grande-city','trainers','npc:hoenn:ever-grande-city:'+id]);
 page.once('dialog',d=>d.accept());await start.click();assert.equal((await leagueMap()).get('fromGoal'),null);assert.equal((await leagueMap()).get('leagueEntry'),'1');
 await mark(/Sidney/);assert.equal((await leagueMap()).get('fromGoal'),leagueTarget('elite-four-sidney'));assert.equal((await leagueMap()).get('goal'),leagueTarget('elite-four-phoebe'));
 page.once('dialog',d=>d.accept());await steps.getByRole('button',{name:'Record loss',exact:true}).click();
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),count);
 page.once('dialog',d=>d.accept());await start.click();assert.equal((await leagueMap()).get('fromGoal'),null);assert.equal((await leagueMap()).get('leagueEntry'),'1');
 const order=[['elite-four-sidney',/Sidney/],['elite-four-phoebe',/Phoebe/],['elite-four-glacia',/Glacia/],['elite-four-drake',/Drake/],['champion-wallace',/Champion Wallace/]];
 for(let i=0;i<order.length;i++){assert.equal((await leagueMap()).get('goal'),leagueTarget(order[i][0]));assert.equal((await leagueMap()).get('fromGoal'),i?leagueTarget(order[i-1][0]):null);await mark(order[i][1]);}
 const completed=await page.evaluate(n=>V().drafts.storyEvidenceV5.slice(n),count);
 assert.deepEqual(completed.slice(0,5).map(x=>x.name),['Elite Four Sidney','Elite Four Phoebe','Elite Four Glacia','Elite Four Drake','Champion Wallace']);
 assert.equal(completed.length,6);assert.equal(completed[5].kind,'league-attempt');
 assert.equal(await page.evaluate(()=>V5RegionalFinale.status(V().drafts.storyEvidenceV5,V().drafts.leagueAttemptsV5,V().drafts.challengeV5.run,V5Routes,'Hoenn',V5LeagueAttempts).ready),true);
 assert.equal(await steps.getByRole('button',{name:/Open /}).count(),0);
 console.log('Hoenn Guide through Champion Wallace passed at '+page.viewportSize().width+' px');
}
async function sinnohStoryWorkflow(page,origin){
 await openReady(page,origin);
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();
 await page.getByRole('button',{name:'New Game',exact:true}).click();
 await page.locator('#content').getByRole('button',{name:'Sinnoh',exact:true}).click();
 const main=page.locator('#content'),steps=main.getByRole('navigation',{name:'Walkthrough pages'}),status=main.locator('.guide-next');
 const ref=require('../reference/challenge-reference.json'),refs=new Map([...ref.objectives,...ref.storyReviewCandidates].map(x=>[x.id,x]));
 await main.getByRole('heading',{name:'Current area: Twinleaf Town',exact:true}).waitFor();
 const count=()=>page.evaluate(()=>V().drafts.storyEvidenceV5.length),reviewedHandoffs=new Set();
 for(const event of require('./sinnoh-guide-scenario.json')){
  const area='sinnoh:'+event.area;
  assert.equal(await page.evaluate(()=>V().drafts.challengeV5.area),area);
  const early=async()=>new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
  if(event.action==='handoff'){
   const routePair=event.area+'>'+event.next,firstHandoff=!reviewedHandoffs.has(routePair);reviewedHandoffs.add(routePair);
   if(['valor-lakefront>route-222','route-222>sunyshore-city','route-223>victory-road'].includes(routePair)){const q=await early(),p={'valor-lakefront>route-222':['Route 214','route-214'],'route-222>sunyshore-city':['Valor Lakefront','valor-lakefront'],'route-223>victory-road':['Sunyshore City','sunyshore-city']}[routePair];assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));assert.equal(q.get('arrivalFrom'),p[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+p[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(['sunyshore-city>route-223','victory-road>pokemon-league'].includes(routePair)){const q=await early(),p=routePair==='sunyshore-city>route-223'?['items','hm-waterfall']:['exits','sinnoh-victory-cross'];assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));assert.equal(q.get('fromGoal'),JSON.stringify([area,...p]));assert.equal(q.get('hasPrior'),'1');}
   if(routePair==='oreburgh-city>route-207'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:route-207']));}
   if(!firstHandoff&&routePair==='route-207>mt-coronet'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:mt-coronet']));assert.equal(q.get('arrivalFrom'),'Oreburgh City');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:oreburgh-city','exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');}
   if(!firstHandoff&&routePair==='veilstone-city>route-214'){const q=await early();assert.equal(q.get('lateVeilstoneReference'),'1');assert.equal(q.get('originArea'),null);assert.equal(q.get('fromGoal'),null);assert.equal(q.get('hasPrior'),null);}
   if(['mt-coronet>spear-pillar','spear-pillar>distortion-world','distortion-world>sendoff-spring','sandgem-town>veilstone-city'].includes(routePair)){const q=await early(),prev={'mt-coronet>spear-pillar':['rooms','sinnoh-coronet-summit'],'spear-pillar>distortion-world':['rooms','spear-commanders-scene'],'distortion-world>sendoff-spring':['rooms','distortion-giratina'],'sandgem-town>veilstone-city':['items','rowan-dex']}[routePair];assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));assert.equal(q.get('fromGoal'),JSON.stringify([area,...prev]));assert.equal(q.get('hasPrior'),'1');}
   if(routePair==='sendoff-spring>sandgem-town'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:sandgem-town']));assert.equal(q.get('arrivalFrom'),'Distortion World');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:distortion-world','exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');}
   if(routePair==='veilstone-city>team-galactic-hq'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:team-galactic-hq']));assert.equal(q.get('arrivalFrom'),'Galactic Warehouse');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:galactic-warehouse','exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(routePair==='team-galactic-hq>veilstone-city'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:veilstone-city']));assert.equal(q.get('fromGoal'),JSON.stringify([area,'npcs','interaction:sinnoh:team-galactic-hq:release-switch']));assert.equal(q.get('hasPrior'),'1');}
   if(routePair==='veilstone-city>galactic-warehouse'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:galactic-warehouse']));assert.equal(q.get('fromGoal'),JSON.stringify([area,'npcs','interaction:sinnoh:veilstone-city:storage-key-grunt']));assert.equal(q.get('hasPrior'),'1');}
   if(routePair==='galactic-warehouse>veilstone-city'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:veilstone-city']));assert.equal(q.get('fromGoal'),JSON.stringify([area,'items','galactic-key']));assert.equal(q.get('hasPrior'),'1');}
   if(firstHandoff&&['eterna-city>route-206','route-206>route-207','route-207>mt-coronet','mt-coronet>route-208','route-208>hearthome-city','hearthome-city>route-209'].includes(routePair)){
    const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    const prev={'eterna-city>route-206':['items','bike'],'hearthome-city>route-209':['trainers','npc:sinnoh:hearthome-city:gym-leader-fantina']}[routePair];
    if(prev){assert.equal(q.get('fromGoal'),JSON.stringify([area,...prev]));assert.equal(q.get('hasPrior'),'1');}
    const arrival={'route-206>route-207':['Eterna City','eterna-city'],'route-207>mt-coronet':['Route 206','route-206'],'mt-coronet>route-208':['Route 207','route-207'],'route-208>hearthome-city':['Mt. Coronet','mt-coronet']}[routePair];
    if(arrival){assert.equal(q.get('arrivalFrom'),arrival[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+arrival[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   }
   if(firstHandoff&&['canalave-city>pastoria-city','valor-lakefront>lake-valor','lake-valor>twinleaf-town','lake-verity>celestic-town','celestic-town>route-211','route-211>mt-coronet','mt-coronet>route-216','route-216>route-217','route-217>acuity-lakefront','acuity-lakefront>snowpoint-city','snowpoint-city>acuity-lakefront','acuity-lakefront>lake-acuity','lake-acuity>veilstone-city'].includes(routePair)){
    const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    const prev={'canalave-city>pastoria-city':['npcs','interaction:sinnoh:canalave-city:rowan'],'lake-valor>twinleaf-town':['trainers','npc:sinnoh:lake-valor:commander-saturn'],'lake-verity>celestic-town':['trainers','npc:sinnoh:lake-verity:commander-mars-area'],'mt-coronet>route-216':['exits','sinnoh-north-coronet-cross'],'route-217>acuity-lakefront':['items','rock-climb'],'snowpoint-city>acuity-lakefront':['trainers','npc:sinnoh:snowpoint-city:gym-leader-candice'],'lake-acuity>veilstone-city':['npcs','interaction:sinnoh:lake-acuity:barry-lake-scene']}[routePair];
    if(prev){assert.equal(q.get('fromGoal'),JSON.stringify([area,...prev]));assert.equal(q.get('hasPrior'),'1');}
    const arrival={'route-211>mt-coronet':['Celestic Town','celestic-town'],'acuity-lakefront>snowpoint-city':['Route 217','route-217'],'acuity-lakefront>lake-acuity':['Snowpoint City','snowpoint-city']}[routePair];
    if(arrival){assert.equal(q.get('arrivalFrom'),arrival[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+arrival[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');}
    if(routePair==='route-216>route-217'){assert.equal(q.get('arrivalFrom'),'Mt. Coronet');assert.ok([JSON.stringify(['sinnoh:mt-coronet','exits','sinnoh-north-coronet-cross']),JSON.stringify(['sinnoh:mt-coronet','exits','handoff:'+area])].includes(q.get('arrivalGoal')));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   }
   if(firstHandoff&&['route-210>celestic-town','celestic-town>jubilife-city','jubilife-city>route-218','route-218>canalave-city','canalave-city>iron-island','iron-island>canalave-city'].includes(routePair)){
    const q=await early(),boat=routePair==='canalave-city>iron-island';assert.equal(q.get('goal'),boat?JSON.stringify([area,'npcs','interaction:sinnoh:canalave-city:eldritch']):JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    const prev={'route-210>celestic-town':['items','charm'],'celestic-town>jubilife-city':['items','hm-surf'],'canalave-city>iron-island':['npcs','interaction:sinnoh:canalave-city:barry-bridge'],'iron-island>canalave-city':['items','riley-hm-strength']}[routePair];
    if(prev){assert.equal(q.get('fromGoal'),JSON.stringify([area,...prev]));assert.equal(q.get('hasPrior'),'1');}
    if(routePair==='route-218>canalave-city'){assert.equal(q.get('arrivalFrom'),'Jubilife City');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:jubilife-city','exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   }
   if(firstHandoff&&routePair==='pastoria-city>route-213'){
    const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:route-213']));assert.equal(q.get('fromGoal'),JSON.stringify([area,'npcs','interaction:sinnoh:pastoria-city:marsh-incident-grunt']));assert.equal(q.get('hasPrior'),'1');
   }
   if(firstHandoff&&['veilstone-city>route-214','route-214>valor-lakefront','valor-lakefront>route-213','route-213>pastoria-city'].includes(routePair)){
    const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    if(routePair==='veilstone-city>route-214'){assert.equal(q.get('originArea'),'Galactic Warehouse');assert.equal(q.get('fromGoal'),JSON.stringify(['sinnoh:galactic-warehouse','items','hm-fly']));assert.equal(q.get('hasPrior'),'1');}
    const arrival={'route-214>valor-lakefront':['Veilstone City','veilstone-city'],'valor-lakefront>route-213':['Route 214','route-214'],'route-213>pastoria-city':['Valor Lakefront','valor-lakefront']}[routePair];
    if(arrival){assert.equal(q.get('arrivalFrom'),arrival[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+arrival[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   }
   if(firstHandoff&&['route-209>solaceon-town','solaceon-town>solaceon-ruins','solaceon-ruins>solaceon-town','solaceon-town>route-210','route-210>route-215','route-215>veilstone-city'].includes(routePair)){
    const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    const prev={'route-209>solaceon-town':['trainers','npc:sinnoh:route-209:rival-barry'],'solaceon-ruins>solaceon-town':['items','hm-defog']}[routePair];
    if(prev){assert.equal(q.get('fromGoal'),JSON.stringify([area,...prev]));assert.equal(q.get('hasPrior'),'1');}
    const arrival={'solaceon-town>solaceon-ruins':['Route 209','route-209'],'solaceon-town>route-210':['Solaceon Ruins','solaceon-ruins'],'route-210>route-215':['Solaceon Town','solaceon-town'],'route-215>veilstone-city':['Route 210','route-210']}[routePair];
    if(arrival){assert.equal(q.get('arrivalFrom'),arrival[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+arrival[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   }
   if(['route-204>ravaged-path','ravaged-path>route-204','route-204>floaroma-town','floaroma-town>floaroma-meadow','floaroma-meadow>floaroma-town','valley-windworks>route-205','route-205>eterna-forest','eterna-forest>route-205','route-205>eterna-city'].includes(routePair)){
    const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    const selected={'route-204>ravaged-path':'Jubilife City','route-204>floaroma-town':'Ravaged Path','floaroma-town>floaroma-meadow':'Route 205','route-205>eterna-forest':'Valley Windworks','route-205>eterna-city':'Eterna Forest'}[routePair];if(selected){assert.equal(q.get('arrivalFrom'),selected,routePair);assert.equal(q.get('navigationArrival'),'1',routePair);if(routePair==='route-205>eterna-city'){assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:eterna-forest','exits','sinnoh-forest-cross']));assert.equal(q.get('hasPrior'),null);}}
    const prior={'ravaged-path>route-204':['exits','sinnoh-ravaged-cross'],'floaroma-meadow>floaroma-town':['rooms','meadow-works-key'],'eterna-forest>route-205':['exits','sinnoh-forest-cross']}[routePair];if(prior){assert.equal(q.get('fromGoal'),JSON.stringify([area,...prior]));assert.equal(q.get('hasPrior'),'1');}
   }
   if(['oreburgh-gate>route-203','route-203>jubilife-city'].includes(event.area+'>'+event.next)){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));assert.equal(q.get('arrivalFrom'),event.area==='oreburgh-gate'?'Oreburgh City':'Oreburgh Gate');assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(['oreburgh-city>oreburgh-mine','oreburgh-mine>oreburgh-city','oreburgh-city>oreburgh-gate'].includes(event.area+'>'+event.next)){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    if(event.next==='oreburgh-mine'){assert.equal(q.get('arrivalFrom'),'Oreburgh Gate');assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
    if(event.area==='oreburgh-mine'){assert.equal(q.get('fromGoal'),JSON.stringify([area,'npcs','interaction:sinnoh:oreburgh-mine:roark-mine-dialogue']));assert.equal(q.get('hasPrior'),'1');}
    if(event.next==='oreburgh-gate'){assert.equal(q.get('fromGoal'),JSON.stringify([area,'trainers','npc:sinnoh:oreburgh-city:gym-leader-roark']));assert.equal(q.get('hasPrior'),'1');}
   }
   if(['twinleaf-town>route-201','route-201>verity-lakefront','route-201>sandgem-town','route-201>twinleaf-town','verity-lakefront>lake-verity','lake-verity>verity-lakefront','verity-lakefront>route-201','sandgem-town>route-201','sandgem-town>route-202'].includes(event.area+'>'+event.next)){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits','handoff:sinnoh:'+event.next]));
    if(event.area==='lake-verity'){assert.equal(q.get('fromGoal'),JSON.stringify([area,'rooms','sinnoh-lake-intro']));assert.equal(q.get('hasPrior'),'1');}
    if(event.area==='verity-lakefront'&&event.next==='route-201'){assert.equal(q.get('arrivalFrom'),'Lake Verity');assert.equal(q.get('navigationArrival'),'1');}
    if(event.area==='sandgem-town'&&event.next==='route-201'){assert.equal(q.get('fromGoal'),JSON.stringify([area,'items','rowan-dex']));}
    if(event.area==='sandgem-town'&&event.next==='route-202'){assert.equal(q.get('arrivalFrom'),'Route 201');assert.equal(q.get('hasPrior'),null);}
    if(event.area==='route-201'&&q.has('arrivalFrom'))assert.equal(q.get('hasPrior'),null);
   }

   const name=await page.evaluate(id=>V5Routes.find(x=>x.id===id)?.name,'sinnoh:'+event.next),n=await count();
   await steps.getByRole('button',{name:'Open '+name,exact:true}).click();
   await main.getByRole('heading',{name:'Current area: '+name,exact:true}).waitFor();
   assert.equal(await count(),n,'Opening an area must not record progress.');
  }else if(event.action==='visit'){
   const n=await count();await steps.getByRole('button',{name:'Confirm return',exact:true}).click();
   assert.equal(await count(),n,'Returning must not record a separate story action.');
   assert.equal(await page.evaluate(()=>V().drafts.challengeV5.run.storyGuideVisits.at(-1).stageId),event.id);
  }else{
   const x=refs.get(event.id),target=x.targets[event.index],key=target?JSON.stringify([area,...target]):JSON.stringify([area,'guide-action',event.id]),button=steps.getByRole('button',{name:'Mark done',exact:true}),n=await count();
   assert.equal(JSON.parse(await button.getAttribute('data-guide-confirm'))[3],key,event.id);
   if(["warehouse-east-stairs","warehouse-up-b1f","warehouse-west-panel","warehouse-next-panel","warehouse-up-1f","warehouse-2f-west-panel","warehouse-down-2f","warehouse-down-to-key","hq-enter-2f","hq-meeting-panel","hq-hall-west-panel","hq-rest-room-stairs","hq-3f-west-panel","hq-cyrus-stairs","hq-lab-panel","hq-control-room-door"].includes(event.id)){const query=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(query.get('goal'),JSON.stringify([area,'exits',event.id]));const prior={"warehouse-up-b1f":"warehouse-east-stairs","warehouse-west-panel":"warehouse-up-b1f","warehouse-next-panel":"warehouse-west-panel","warehouse-up-1f":"warehouse-next-panel","warehouse-2f-west-panel":"warehouse-up-1f","warehouse-down-2f":"warehouse-2f-west-panel","warehouse-down-to-key":"warehouse-down-2f","hq-rest-room-stairs":"hq-hall-west-panel","hq-cyrus-stairs":"hq-3f-west-panel"}[event.id];if(prior)assert.equal(query.get('fromGoal'),JSON.stringify([area,'exits',prior]));}
   if(['sunyshore-lighthouse-volkner','sinnoh-vr-first-stairs','sinnoh-league-barry'].includes(event.id)){const q=await early(),p={'sunyshore-lighthouse-volkner':['Route 222','route-222'],'sinnoh-vr-first-stairs':['Route 223','route-223'],'sinnoh-league-barry':['Victory Road','victory-road']}[event.id];assert.equal(q.get('arrivalFrom'),p[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+p[1],'exits',event.id==='sinnoh-league-barry'?'sinnoh-victory-cross':'handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(event.id==='sinnoh-volkner-win'){const q=await early();assert.equal(q.get('originArea'),'Vista Lighthouse');assert.equal(q.get('fromGoal'),JSON.stringify([area,'npcs','interaction:sinnoh:sunyshore-city:volkner-lighthouse']));assert.equal(q.get('hasPrior'),'1');}
   if(event.id==='sunyshore-waterfall'){const q=await early();assert.equal(q.get('fromGoal'),JSON.stringify([area,'trainers','npc:sinnoh:sunyshore-city:gym-leader-volkner']));assert.equal(q.get('hasPrior'),'1');}
   if(event.id==='sinnoh-rowan-return'){const q=await early();assert.equal(q.get('rowanReturnReference'),'1');assert.equal(q.get('hasPrior'),null);assert.equal(q.get('fromGoal'),null);}
   if(['sinnoh-coronet-summit','sinnoh-distortion-puzzle'].includes(event.id)||event.id==='spear-grunts'&&event.index===0){const q=await early(),p={'sinnoh-coronet-summit':['Route 207','route-207'],'sinnoh-distortion-puzzle':['Spear Pillar','spear-pillar'],'spear-grunts':['Mt. Coronet','mt-coronet']}[event.id];assert.equal(q.get('arrivalFrom'),p[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+p[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(event.id==='hq-enter-2f'){const q=await early();assert.equal(q.get('arrivalFrom'),'Veilstone City');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:veilstone-city','exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(event.id==='warehouse-east-stairs'){const q=await early();assert.equal(q.get('arrivalFrom'),'Veilstone City');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:veilstone-city','exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(event.id.startsWith('sinnoh-vr-')){const query=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(query.get('goal'),JSON.stringify([area,event.id==='sinnoh-vr-basement-room'?'rooms':'exits',event.id]));}
   if(['sinnoh-jupiter-win','eterna-bicycle','sinnoh-fantina-win'].includes(event.id)){
    const q=await early(),prev={'sinnoh-jupiter-win':['Eterna City','T.G. Eterna Building','trainers','npc:sinnoh:eterna-city:gym-leader-gardenia'],'eterna-bicycle':['T.G. Eterna Building','Eterna City','trainers','npc:sinnoh:eterna-city:commander-jupiter'],'sinnoh-fantina-win':['Contest Hall','Hearthome City','npcs','interaction:sinnoh:hearthome-city:fantina-contest']}[event.id];
    assert.equal(q.get('originArea'),prev[0]);assert.equal(q.get('area'),prev[1]);assert.equal(q.get('fromGoal'),JSON.stringify([area,prev[2],prev[3]]));assert.equal(q.get('hasPrior'),'1');
   }
   if(event.id==='veilstone-dex-rescue'){
    const q=await early(),scene=JSON.stringify([area,'rooms','veilstone-dex-grunts-scene']);assert.equal(q.get('goal'),scene);assert.equal(q.get('fromGoal'),event.index===0?JSON.stringify([area,'trainers','npc:sinnoh:veilstone-city:gym-leader-maylene']):scene);assert.equal(q.get('hasPrior'),'1');
   }
   if(event.id==='sinnoh-warehouse-fly'){
    const q=await early();assert.equal(q.get('area'),'Galactic Warehouse');assert.equal(q.get('originArea'),'Veilstone City');assert.equal(q.get('goal'),JSON.stringify(['sinnoh:galactic-warehouse','items','hm-fly']));assert.equal(q.get('fromGoal'),JSON.stringify([area,'rooms','veilstone-dex-grunts-scene']));assert.equal(q.get('hasPrior'),'1');
   }
   if(['valor-saturn','verity-mars','sinnoh-north-coronet-cross','route217-rock-climb','sinnoh-candice-win','acuity-barry'].includes(event.id)){
    const q=await early(),p={'valor-saturn':['Valor Lakefront','valor-lakefront'],'verity-mars':['Verity Lakefront','verity-lakefront'],'sinnoh-north-coronet-cross':['Route 211','route-211'],'route217-rock-climb':['Route 216','route-216'],'sinnoh-candice-win':['Acuity Lakefront','acuity-lakefront'],'acuity-barry':['Acuity Lakefront','acuity-lakefront']}[event.id];assert.equal(q.get('arrivalFrom'),p[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+p[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);
   }
   if(['celestic-grunt','sinnoh-canalave-barry'].includes(event.id)){
    const q=await early(),p=event.id==='celestic-grunt'?['Route 210','route-210']:['Route 218','route-218'];assert.equal(q.get('arrivalFrom'),p[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+p[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);
   }
   if(event.id==='celestic-cyrus'){const q=await early();assert.equal(q.get('fromGoal'),JSON.stringify([area,'trainers','npc:sinnoh:celestic-town:galactic-grunt']));assert.equal(q.get('hasPrior'),'1');}
   if(event.id==='sinnoh-byron-win'){const q=await early();assert.equal(q.get('ironReturnReference'),'1');assert.equal(q.get('fromGoal'),null);assert.equal(q.get('hasPrior'),null);}
   if(['sinnoh-wake-win','sinnoh-marsh-incident'].includes(event.id)){
    const q=await early(),previous=event.id==='sinnoh-wake-win'?'npc:sinnoh:pastoria-city:rival-barry':'npc:sinnoh:pastoria-city:gym-leader-crasher-wake';assert.equal(q.get('fromGoal'),JSON.stringify([area,'trainers',previous]));assert.equal(q.get('hasPrior'),'1');
   }
   if(event.id==='sinnoh-grunt-chase'){
    const q=await early();assert.equal(q.get('arrivalFrom'),'Pastoria City');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:pastoria-city','exits','handoff:sinnoh:route-213']));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);
   }
   if(event.id==='sinnoh-pastoria-barry'){
    const q=await early();assert.equal(q.get('arrivalFrom'),'Route 213');assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:route-213','exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);
   }
   if(['sinnoh-defog','sinnoh-maylene-win'].includes(event.id)){
    const q=await early(),p=event.id==='sinnoh-defog'?['Solaceon Town','solaceon-town']:['Route 215','route-215'];
    assert.equal(q.get('arrivalFrom'),p[0]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+p[1],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);
   }
   if(['sinnoh-hearthome-contest','sinnoh-route209-rival'].includes(event.id)){
    const q=await early(),p=event.id==='sinnoh-hearthome-contest'?['Contest Hall','Route 208','route-208']:['Route 209','Hearthome City','hearthome-city'];
    assert.equal(q.get('area'),p[0]);assert.equal(q.get('arrivalFrom'),p[1]);assert.equal(q.get('arrivalGoal'),JSON.stringify(['sinnoh:'+p[2],'exits','handoff:'+area]));assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);
   }
   if(event.id==='sinnoh-ravaged-cross'||event.id==='sinnoh-forest-cross'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'exits',event.id]));assert.equal(q.get('arrivalFrom'),event.id==='sinnoh-ravaged-cross'?'Route 204':'Route 205');assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(event.id==='floaroma-meadow-grunts'&&event.index===0){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'rooms','meadow-grunt-first']));assert.equal(q.get('arrivalFrom'),'Floaroma Town');assert.equal(q.get('navigationArrival'),'1');}
   if(event.id==='sinnoh-windworks-grunt-2'){const q=await early();assert.equal(q.get('fromGoal'),JSON.stringify([area,'exits','sinnoh-windworks-door']));assert.equal(q.get('hasPrior'),'1');}
   if(event.id==='sinnoh-school-parcel'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'npcs','interaction:sinnoh:jubilife-city:barry-school-parcel']));assert.equal(q.get('arrivalFrom'),'Route 202');assert.equal(q.get('navigationArrival'),'1');}
   if(event.id==='sinnoh-coupon-1'){const q=await early();assert.equal(q.get('goal'),JSON.stringify([area,'rooms','jubilife-coupon-1']));assert.equal(q.get('fromGoal'),JSON.stringify([area,'npcs','interaction:sinnoh:jubilife-city:barry-school-parcel']));assert.equal(q.get('hasPrior'),'1');}
   if(['oreburgh-mine-roark','sinnoh-roark-win'].includes(event.id)){const q=await early();assert.equal(q.get('arrivalFrom'),event.id==='oreburgh-mine-roark'?'Oreburgh City':'Oreburgh Mine');assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   if(['sinnoh-barry-home','sinnoh-starter','sinnoh-running-shoes','sinnoh-lake-intro','rowan-dex','sinnoh-parcel'].includes(event.id)){
    const q=await early();
    if(event.id==='sinnoh-barry-home')assert.equal(q.get('storyScene'),'sinnoh-opening');
    else {const source={'sinnoh-starter':'Twinleaf Town','sinnoh-running-shoes':'Route 201','sinnoh-lake-intro':'Verity Lakefront','rowan-dex':'Route 201','sinnoh-parcel':'Route 201'}[event.id];assert.equal(q.get('arrivalFrom'),source,event.id);assert.equal(q.get('navigationArrival'),'1');assert.equal(q.get('hasPrior'),null);}
   }
   if(event.id==='sinnoh-parcel'){const query=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(query.get('goal'),JSON.stringify([area,'rooms','sinnoh-parcel']));assert.match(await main.locator('.guide-step').innerText(),/Barry’s mother/);}
   await button.click();
   assert.equal(await count(),n+1,event.id);
  }
 }
 const n=await count();assert.equal(n,101);
 const start=steps.getByRole('button',{name:'Start attempt',exact:true}),mark=async pattern=>{assert.match(await status.innerText(),pattern);await steps.getByRole('button',{name:'Mark done',exact:true}).click();};
 page.once('dialog',d=>d.accept());await start.click();await mark(/Aaron/);page.once('dialog',d=>d.accept());await steps.getByRole('button',{name:'Record loss',exact:true}).click();assert.equal(await count(),n);
 page.once('dialog',d=>d.accept());await start.click();
 const leagueNames=[/Aaron/,/Bertha/,/Flint/,/Lucian/,/Champion Cynthia/],leagueIds=["elite-four-aaron", "elite-four-bertha", "elite-four-flint", "elite-four-lucian", "champion-cynthia"];
 for(let i=0;i<leagueNames.length;i++){
  const query=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
  const key=n=>JSON.stringify(['sinnoh:pokemon-league','trainers','npc:sinnoh:pokemon-league:'+leagueIds[n]]);
  assert.equal(query.get('goal'),key(i));
  assert.equal(query.get('fromGoal'),i?key(i-1):null);
  assert.equal(query.get('leagueEntry'),i?null:'1');
  await mark(leagueNames[i]);
 }
 const completed=await page.evaluate(n=>V().drafts.storyEvidenceV5.slice(n),n);
 assert.equal(completed.length,6);assert.equal(completed[5].kind,'league-attempt');
 assert.equal(await page.evaluate(()=>V5RegionalFinale.status(V().drafts.storyEvidenceV5,V().drafts.leagueAttemptsV5,V().drafts.challengeV5.run,V5Routes,'Sinnoh',V5LeagueAttempts).ready),true);
 assert.equal(await steps.getByRole('button',{name:/Open /}).count(),0);
 console.log('Sinnoh Guide through Champion Cynthia passed at '+page.viewportSize().width+' px');
}
async function johtoOpeningWorkflow(page,origin){
 await openReady(page,origin);
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();
 await page.getByRole('button',{name:'New Game',exact:true}).click();
 await page.locator('#content').getByRole('button',{name:'Johto',exact:true}).click();
 const main=page.locator('#content'),steps=main.getByRole('navigation',{name:'Walkthrough pages'}),status=main.locator('.guide-next');
 await main.getByRole('heading',{name:'Current area: New Bark Town',exact:true}).waitFor();
 const open=async(name)=>{
  const n=await page.evaluate(()=>V().drafts.storyEvidenceV5.length);
  await steps.getByRole('button',{name:'Open '+name,exact:true}).click();
  await main.getByRole('heading',{name:'Current area: '+name,exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),n,'Opening a map must not record progress');
 };
 const mark=async(pattern)=>{
  assert.match(await status.innerText(),pattern);
  await steps.getByRole('button',{name:'Mark done',exact:true}).click();
 };
 await mark(/Starter selected/);await mark(/Pokégear/);await open('Route 29');await open('Cherrygrove City');
 await mark(/Guide Gent tour/);await mark(/Running Shoes/);await mark(/Map Card/);await open('Route 30');await mark(/Mystery Egg/);
 await open('Cherrygrove City');await open('Route 29');await mark(/first rival/);await open('New Bark Town');await mark(/Deliver Mystery Egg/);
 await open('Route 29');await open('Cherrygrove City');await open('Route 30');await open('Route 31');await open('Violet City');await open('Sprout Tower');await mark(/Elder Li/);await mark(/Flash/);await open('Violet City');await mark(/Falkner/);await mark(/Mystery Egg/);
 await open('Route 32');await open('Union Cave');await open('Route 33');await open('Azalea Town');await mark(/Kurt/);await open('Slowpoke Well');
 for(const n of [/Team Rocket Grunt 1/,/Team Rocket Grunt 2/,/Team Rocket Grunt 3/,/Proton/])await mark(n);
 await open('Azalea Town');await mark(/Bugsy/);await mark(/Rival Silver/);await open('Ilex Forest');await mark(/Cut/);
 await open('Route 34');await open('Goldenrod City');
 const goldKey=(kind,id)=>JSON.stringify(['johto:goldenrod-city',kind,id]),radio=goldKey('items','radio'),whitney=goldKey('trainers','npc:johto:goldenrod-city:gym-leader-whitney'),squirt=goldKey('items','squirt');
 const goldMap=async(goal,prior)=>{const q=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(q.get('area'),'Goldenrod City');assert.equal(q.get('goal'),goal);assert.equal(q.get('fromGoal'),prior);};
 await goldMap(radio,null);await mark(/Radio Card/);await goldMap(whitney,radio);await mark(/Whitney/);await goldMap(whitney,whitney);await mark(/Plain Badge/);await goldMap(squirt,whitney);await mark(/SquirtBottle/);
 await open('Route 35');await open('National Park');await open('Route 36');await mark(/Sudowoodo/);await open('Route 37');await open('Ecruteak City');await mark(/Rocket Grunt/);await mark(/Surf/);
 await open('Burned Tower');await mark(/Rival Silver/);await mark(/beasts scene/);await open('Ecruteak City');await mark(/Morty/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),30);
 await open('Route 38');await open('Route 39');await open('Olivine City');await open('Glitter Lighthouse');
 await mark(/Jasmine about Ampharos/);await open('Olivine City');await open('Route 40');await open('Route 41');await open('Cianwood City');
 await mark(/SecretPotion/);await mark(/Chuck/);await mark(/Fly/);
 await open('Route 41');await open('Route 40');await open('Olivine City');await open('Glitter Lighthouse');
 assert.match(await status.innerText(),/Return to Jasmine/);
 await steps.getByRole('button',{name:'Confirm return',exact:true}).click();
 await mark(/Deliver medicine to Jasmine/);await open('Olivine City');await mark(/Jasmine/);
 await open('Route 39');await open('Route 38');await open('Ecruteak City');await open('Route 42');await mark(/Strength/);await open('Mahogany Town');await open('Route 43');await open('Lake of Rage');
 await mark(/Red Gyarados story boss/);await mark(/Lake of Rage story and meet Lance/);await open('Route 43');await open('Mahogany Town');await open('Team Rocket HQ');
 await mark(/Rocket HQ passwords/);await mark(/Petrel/);await mark(/Ariana/);await mark(/Shut down Rocket HQ signal/);await mark(/Whirlpool/);
 await open('Mahogany Town');await mark(/Pryce/);
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),45);
 await open('Route 42');await open('Ecruteak City');await open('Route 37');await open('Route 36');await open('National Park');await open('Route 35');await open('Goldenrod City');
 assert.match(await status.innerText(),/Rocket takeover/);await steps.getByRole('button',{name:'Confirm return',exact:true}).click();
 const disguiseMap=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin);
 assert.equal(disguiseMap.searchParams.get('area'),'Goldenrod Tunnel');assert.equal(disguiseMap.searchParams.get('goal'),JSON.stringify(['johto:goldenrod-tunnel','npcs','interaction:johto:goldenrod-tunnel:rocket-uniform-grunt']));assert.equal(disguiseMap.searchParams.get('originArea'),'Goldenrod City');assert.equal(disguiseMap.searchParams.get('fromGoal'),null);
 await main.getByRole('heading',{name:'Current area: Goldenrod City',exact:true}).waitFor();
 const johtoPassages=async rows=>{for(const [title,route,id] of rows){assert.match(await status.innerText(),new RegExp(title));const query=new URL(await main.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;assert.equal(query.get('goal'),JSON.stringify([route,'exits',id]));await mark(new RegExp(title));}};
 await mark(/Rocket disguise/);await open('Goldenrod Radio Tower');await johtoPassages([["Climb the first Radio Tower staircase","johto:goldenrod-radio-tower","johto-radio-first-up-1"],["Climb the western stairs from 2F","johto:goldenrod-radio-tower","johto-radio-first-up-2"],["Take the west-side staircase to 4F","johto:goldenrod-radio-tower","johto-radio-first-up-3"],["Climb to Petrel’s office","johto:goldenrod-radio-tower","johto-radio-first-up-4"]]);await mark(/Petrel/);await mark(/Basement Key/);
 await open('Goldenrod City');await open('Goldenrod Tunnel');await johtoPassages([["Enter the underground basement","johto:goldenrod-tunnel","johto-tunnel-basement-stairs"]]);await mark(/Rival Silver/);await johtoPassages([["Open the switch maze’s warehouse door","johto:goldenrod-tunnel","johto-tunnel-warehouse-door"]]);await mark(/Card Key/);await open('Goldenrod City');await open('Goldenrod Radio Tower');await johtoPassages([["Return to the Radio Tower second floor","johto:goldenrod-radio-tower","johto-radio-return-up-1"],["Return to the Radio Tower third floor","johto:goldenrod-radio-tower","johto-radio-return-up-2"],["Use the Card Key and climb the eastern stairs","johto:goldenrod-radio-tower","johto-radio-return-east"]]);await mark(/Proton/);await johtoPassages([["Climb the east staircase to Ariana","johto:goldenrod-radio-tower","johto-radio-east-up-5"]]);await mark(/Ariana/);await mark(/Archer/);await mark(/Rainbow Wing/);
 await open('Goldenrod City');await open('Route 35');await open('National Park');await open('Route 36');await open('Route 37');await open('Ecruteak City');await open('Route 42');await open('Mahogany Town');await open('Route 44');await open('Ice Path');await mark(/Waterfall/);await johtoPassages([["Descend Ice Path’s northeast ladder","johto:ice-path","johto-ice-first-ladder"],["Prepare the boulder puzzle and descend to B2F","johto:ice-path","johto-ice-boulder-ladder"],["Reach the central ladder on the lower ice","johto:ice-path","johto-ice-center-ladder"],["Climb the eastern ladder from B3F","johto:ice-path","johto-ice-east-ladder"],["Return to the southern side of B1F","johto:ice-path","johto-ice-return-b1"],["Climb to the Blackthorn-side exit level","johto:ice-path","johto-ice-final-ladder"]]);await mark(/Kimono Girl off the ice/);
 await open('Blackthorn City');await mark(/Clair/);await open("Dragon's Den");await mark(/shrine trial/);await mark(/Rising Badge/);await open('Blackthorn City');await open('Route 45');await open('Route 46');await open('Route 29');await open('New Bark Town');await mark(/Master Ball/);
 await open('Route 29');await open('Cherrygrove City');await open('Route 30');await open('Route 31');await open('Violet City');await open('Route 36');await open('Route 37');await open('Ecruteak City');
 assert.match(await status.innerText(),/Kimono Girl challenge/);await steps.getByRole('button',{name:'Confirm return',exact:true}).click();
 await mark(/complete Kimono Girl challenge/);await mark(/Clear Bell/);await open('Bellchime Trail');await open('Bell Tower');
 const bellSteps=[
  ['Climb from Bell Tower 1F','bell-tower-up-1f'],['Climb from Bell Tower 2F','bell-tower-up-2f'],['Cross the ramps on 3F','bell-tower-up-3f'],['Take the northwest ladder on 4F','bell-tower-up-4f'],['Cross the 5F jumping platforms','bell-tower-up-5f'],['Take the southwest ladder on 6F','bell-tower-up-6f'],['Reach the 8F warp-panel maze','bell-tower-up-7f'],['Enter the southern 8F warp panel','bell-tower-8f-south-panel'],['Use the western warp panel on 9F','bell-tower-9f-west-panel'],['Use the north-central warp panel on 8F','bell-tower-8f-central-panel'],['Take the final 9F ladder','bell-tower-up-9f'],['Cross the last bridge to the roof','bell-tower-up-10f']
 ];
 let priorBell=null;
 for(const [title,id] of bellSteps){
  assert.match(await status.innerText(),new RegExp(title));
  const frame=main.locator('.guide-map-frame iframe'),url=new URL(await frame.getAttribute('src'),origin);
  assert.equal(url.searchParams.get('goal'),JSON.stringify(['johto:bell-tower','exits',id]));
  if(priorBell)assert.equal(url.searchParams.get('fromGoal'),JSON.stringify(['johto:bell-tower','exits',priorBell]));
  await mark(new RegExp(title));priorBell=id;
 }
 await mark(/Ho-Oh boss encounter/);
 await open('Bellchime Trail');await open('Ecruteak City');await open('Route 37');await open('Route 36');await open('Violet City');await open('Route 31');await open('Route 30');await open('Cherrygrove City');await open('Route 29');await open('New Bark Town');await open('Route 27');await open('Tohjo Falls');await mark(/Reach Tohjo Falls east exit/);await open('Route 27');await open('Route 26');await open('Pokémon League Reception Gate');await open('Victory Road');await mark(/Rock Climb/);await mark(/Rival Silver/);await open('Indigo Plateau');
 const count=await page.evaluate(()=>V().drafts.storyEvidenceV5.length);
 assert.equal(count,94);
 const start=steps.getByRole('button',{name:'Start attempt',exact:true});
 page.once('dialog',d=>d.accept());await start.click();await mark(/Elite Four Will/);page.once('dialog',d=>d.accept());await steps.getByRole('button',{name:'Record loss',exact:true}).click();
 assert.equal(await page.evaluate(()=>V().drafts.storyEvidenceV5.length),count);
 page.once('dialog',d=>d.accept());await start.click();
 for(const name of [/Will/,/Koga/,/Bruno/,/Karen/,/Champion Lance/])await mark(name);
 const completedEvidence=await page.evaluate(n=>V().drafts.storyEvidenceV5.slice(n),count);
 assert.deepEqual(completedEvidence.slice(0,5).map(x=>x.name),['Elite Four Will','Elite Four Koga','Elite Four Bruno','Elite Four Karen','Champion Lance']);
 assert.equal(completedEvidence.length,6);
 assert.equal(completedEvidence[5].kind,'league-attempt');assert.ok(completedEvidence.every(x=>x.evidence===completedEvidence[5].evidence&&x.source==='reviewed-league-attempt'));
 assert.equal(await page.evaluate(()=>V5RegionalFinale.status(V().drafts.storyEvidenceV5,V().drafts.leagueAttemptsV5,V().drafts.challengeV5.run,V5Routes,'Johto',V5LeagueAttempts).ready),true);
 assert.equal(await steps.getByRole('button',{name:/Open /}).count(),0);
 console.log('Johto opening through Champion Lance passed at '+page.viewportSize().width+' px');
}

// Default local/unsharded operation retains both full playthroughs; CI can
// select one exact viewport on each existing shard without skipping coverage.
const allViewports=[{width:390,height:844},{width:1280,height:900}];
const requestedWidth=process.env.V5_PLAYTHROUGH_WIDTH||'';
const viewports=requestedWidth?allViewports.filter(v=>String(v.width)===requestedWidth):allViewports;
if(!viewports.length)throw Error('V5_PLAYTHROUGH_WIDTH must be 390 or 1280');
const server=createServer(), mapPassword='synthetic-guide-password-123', mapServer=createServer({password:mapPassword});
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 await new Promise((res,rej)=>{mapServer.once('error',rej);mapServer.listen(0,'127.0.0.1',res)});
 const mapOrigin='http://127.0.0.1:'+mapServer.address().port;
 const browser=await chromium.launch({headless:true});
 try {
  for(const viewport of viewports){
   const simple=await browser.newPage({viewport,httpCredentials:{username:'beta',password:mapPassword}});
   simple.setDefaultTimeout(10000);
   try{
    await simple.route('**/*',r=>r.request().url().startsWith(mapOrigin+'/')?r.continue():r.abort());
    const view=(id,zone,label='Section '+zone,markers=[],matrix)=>({label,kind:'native',zone,w:1,h:1,cells:[{id,x:0,y:0,size:1}],markers,matrix});
    const bounds=[[8,8,210,168],[8,8,184,194],[180,20,308,190],[0,0,512,512]];
    const stairs={key:'391:0',type:'warp',x:9.5/32,y:2.5/32,label:'Stairs',arrivalKey:'390:1',destination:{name:'Nuvema Town',zone:390,arrival:[2.5/32,2.5/32]}};
    const upStairs={key:'390:1',type:'warp',x:2.5/32,y:2.5/32,label:'Stairs',arrivalKey:'391:0',destination:{name:'Nuvema Town',zone:391,arrival:[9.5/32,2.5/32]}};
    const mom={key:'390:actor:0',type:'actor',script:2,x:6.5/32,y:5.5/32,label:'Native NPC 0'};
    const route1={name:'Route 1',zone:2,matrix:'0'};
    const north={key:'verified:nuvema-north',type:'adjacent',walkable:true,x:20.5/32,y:.5/32,label:'Path to Route 1',destination:route1};
    const hd=viewport.width===390;
    const homeDoor={key:'389:0',type:'warp',x:14.5/32,y:12.5/32,hitbox:(hd?[12.75,6.75,17.25,13]:[11,9,18,14]).map(n=>n/32),label:'Player home',destination:{name:'Nuvema Town',zone:390}};
    const biancaDoor={key:'389:1',type:'warp',x:8.5/32,y:21.5/32,hitbox:(hd?[6.75,15.75,11.25,22]:[6,18,13,23]).map(n=>n/32),label:'Southwestern house',destination:{name:'Nuvema Town',zone:392}};
    const labDoor={key:'389:3',type:'warp',x:9.5/32,y:4.5/32,hitbox:[5,0,14,5].map(n=>n/32),label:'Juniper lab',destination:{name:'Nuvema Town',zone:396}};
    const outdoor=view(3,389,'Outdoor map',[homeDoor,north,biancaDoor,labDoor],'0');
    outdoor.cells[0].hd=hd;
    const neighbor={key:'unverified-neighbor',type:'adjacent',walkable:false,x:.2,y:.7,label:'Unverified boundary',destination:route1};
    await simple.route('**/api/unova-map/v122/catalog',r=>r.fulfill({json:{version:'v122',regional:[],areas:[{name:'Nuvema Town',views:[view(0,390,undefined,[neighbor,upStairs,mom]),view(1,391,undefined,[stairs]),view(2,392),{...outdoor,markers:[neighbor,...outdoor.markers]},view(2,396)]},{name:'Route 1',views:[view(3,2,'Route 1',[],'0')]}]}}));
    await simple.route(/\/api\/unova-map\/v122\/image\/[0-3]$/,r=>{
     const [x,y,w,h]=bounds[Number(r.request().url().at(-1))];
     return r.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#24312d"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ba8844"/></svg>`});
    });
    await simpleGameWorkflow(simple,mapOrigin);
   }finally{await simple.close()}

   const page=await browser.newPage({viewport});
   page.setDefaultTimeout(10000);
   try{await workflow(page,origin);console.log('Playthrough browser regression passed at '+viewport.width+' × '+viewport.height)}
   finally{await page.close()}
   const orderPage=await browser.newPage({viewport});
   orderPage.setDefaultTimeout(10000);
   try{await orderPage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());await mappedOrderWorkflow(orderPage,origin)}
   finally{await orderPage.close()}
   const kantoPage=await browser.newPage({viewport});
   kantoPage.setDefaultTimeout(10000);
   try{await kantoPage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());await kantoCorridorWorkflow(kantoPage,origin)}
   finally{await kantoPage.close()}
   const johtoPage=await browser.newPage({viewport});
   johtoPage.setDefaultTimeout(10000);
   try{await johtoPage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());await johtoOpeningWorkflow(johtoPage,origin)}
   finally{await johtoPage.close()}
   const hoennPage=await browser.newPage({viewport});
   hoennPage.setDefaultTimeout(10000);
   try{await hoennPage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());await hoennOpeningWorkflow(hoennPage,origin)}
   finally{await hoennPage.close()}
   const sinnohPage=await browser.newPage({viewport});
   sinnohPage.setDefaultTimeout(10000);
   try{await sinnohPage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());await sinnohStoryWorkflow(sinnohPage,origin)}
   finally{await sinnohPage.close()}
   const progressionPage=await browser.newPage({viewport});
   progressionPage.setDefaultTimeout(10000);
   try{await progressionPage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());await progressionWorkflow(progressionPage,origin);console.log('Strict and return-later regression passed at '+viewport.width+' px')}
   finally{await progressionPage.close()}
   const evidencePage=await browser.newPage({viewport});
   evidencePage.setDefaultTimeout(10000);
   try{
    await evidencePage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());
    await storyEvidenceScopeWorkflow(evidencePage,origin);
   }finally{await evidencePage.close()}
   const leaguePage=await browser.newPage({viewport});
   leaguePage.setDefaultTimeout(10000);
   try{
    await leaguePage.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());
    await leagueLossWorkflow(leaguePage,origin);
   }finally{await leaguePage.close()}
  }
 } finally {await browser.close();mapServer.closeAllConnections();mapServer.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
