/* Synthetic local atlas only. No external requests or game assets. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
async function run(browser,origin,width){
 const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-tile-'));
 try{
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[],dialogs=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{dialogs.push(d.message());void d.accept().catch(()=>{})});page.setDefaultTimeout(10000);
  const form=k=>page.locator('form[data-atlas-form="'+k+'"]'),action=k=>page.locator('[data-atlas-tile-action="'+k+'"]');
  const submit=async k=>form(k).evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true;f.requestSubmit()});
  const open=async k=>form(k).evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
  const rows=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const q=indexedDB.open('mmo-atlas-v5-preview',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,r=d.transaction('maps').objectStore('maps').getAll();r.onsuccess=()=>{const rows=r.result.filter(m=>m.owner===state.current);d.close();resolve(rows.map(({blob,...m})=>m))};r.onerror=()=>{d.close();reject(r.error)}}}));
  const waitRows=async predicate=>{for(let i=0;i<120;i++){const r=await rows();if(predicate(r))return r;await page.waitForTimeout(50)}throw Error('Timed out waiting for local atlas transaction at '+width+'px; dialogs='+JSON.stringify(dialogs)+'; pageErrors='+JSON.stringify(errors))};
  const selectTile=async col=>{await page.waitForFunction(()=>{const im=document.querySelector('#v5-map-image');return im?.complete&&im.naturalWidth>0});await page.evaluate(col=>{const im=document.querySelector('#v5-map-image'),r=im.getBoundingClientRect();im.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width*(col+.5)/3,clientY:r.top+r.height/2}))},col);await page.locator('[data-atlas-selected-tile]').waitFor()};
  await page.goto(origin);await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
  await page.evaluate(()=>go('Adventure','Map atlas'));
  await form('import').waitFor();
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=100;const x=c.getContext('2d');x.fillStyle='#a8b59c';x.fillRect(0,0,300,100);return c.toDataURL('image/png').split(',')[1]});
  await form('import').locator('[name=title]').fill('Synthetic tile test');
  await form('import').locator('[name=region]').selectOption('Kanto');
  const file=path.join(temp,'synthetic.png');fs.writeFileSync(file,Buffer.from(png,'base64'));
  await form('import').locator('[name=source]').fill('Synthetic local test');
  await form('import').locator('[name=image]').setInputFiles(file);
  const input=await form('import').evaluate(f=>({valid:f.checkValidity(),type:f.elements.image.files[0]?.type,size:f.elements.image.files[0]?.size,title:f.elements.title.value,region:f.elements.region.value}));
  assert.ok(input.valid&&input.type==='image/png'&&input.size>0,'Import fixture not ready: '+JSON.stringify(input));
  await form('import').getByRole('button',{name:'Import locally',exact:true}).click();
  const [imported]=await waitRows(r=>r.length===1);
  assert.ok(!('blob' in imported)&&imported.imageMimeV1==='image/png');
  assert.ok(imported.imageBytesV1?.byteLength===Buffer.from(png,'base64').length||await page.evaluate(()=>new Promise((resolve,reject)=>{const q=indexedDB.open('mmo-atlas-v5-preview',1);q.onsuccess=()=>{const d=q.result,r=d.transaction('maps').objectStore('maps').getAll();r.onsuccess=()=>{const row=r.result.find(m=>m.owner===state.current);d.close();resolve(row?.imageBytesV1 instanceof ArrayBuffer&&row.imageBytesV1.byteLength>0)};r.onerror=()=>{d.close();reject(r.error)}};q.onerror=()=>reject(q.error)})));

  await open('tileGrid');await form('tileGrid').locator('[name=cols]').fill('3');await form('tileGrid').locator('[name=rows]').fill('1');await submit('tileGrid');
  await waitRows(r=>r[0]?.tileGrid?.cols===3);
  await action('inspect').click();await selectTile(1);
  const panel=page.locator('[data-atlas-tile-actions]');
  assert.match(await panel.innerText(),/Selected tile: C2 R1/);
  assert.deepEqual((await rows())[0].tileGrid.cells,['unknown','unknown','unknown']);
  assert.equal((await rows())[0].markers.length,0);
  await action('start').click();await waitRows(r=>r[0]?.tileGrid?.start?.col===1);
  await selectTile(2);await action('end').click();await waitRows(r=>r[0]?.tileGrid?.end?.col===2);
  await selectTile(1);await action('problem').click();const report=page.locator('form[data-v5-context-feedback]');
  await report.waitFor();const note=await report.locator('[name=description]').inputValue();assert.match(note,/C2 R1/);assert.ok(!note.includes('Synthetic tile test'));assert.ok(!note.includes((await rows())[0].id));
  await report.locator('[data-v5-report-close]').click();
  await selectTile(1);await open('imageTileNewSighting');
  const sight=form('imageTileNewSighting');
  await sight.locator('[name=species]').fill('Pikachu');
  await sight.locator('[name=confirmed]').check();await submit('imageTileNewSighting');
  const [saved]=await waitRows(r=>r[0]?.markers?.length===1);assert.equal(saved.markers[0].x,.5);
  const record=await page.evaluate(id=>V5Atlas.dashboardSightings(V().sightings,V().drafts.eventHubV5.reports).find(s=>s.id===id),saved.markers[0].sightingId);
  assert.equal(record.species,'Pikachu');assert.equal(record.ends,0);
  assert.deepEqual(saved.tileGrid.cells,['unknown','unknown','unknown']);
  await page.reload({waitUntil:'load'});await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Map atlas'));
  await waitRows(r=>r[0]?.markers?.length===1);
  assert.equal(await page.evaluate(id=>V5Atlas.dashboardSightings(V().sightings,V().drafts.eventHubV5.reports).filter(s=>s.id===id).length,record.id),1);
  await action('inspect').click();await selectTile(0);await form('imageTileSighting').locator('[name=sightingId]').selectOption(record.id);await submit('imageTileSighting');
  const [pinned]=await waitRows(r=>r[0]?.markers?.length===2);assert.equal(pinned.markers[1].sightingId,record.id);assert.equal(pinned.markers[1].x,1/6);
  assert.equal(await page.evaluate(id=>V5Atlas.dashboardSightings(V().sightings,V().drafts.eventHubV5.reports).filter(s=>s.id===id).length,record.id),1);
  assert.deepEqual(pinned.tileGrid.cells,['unknown','unknown','unknown']);
  // Quota failure cannot create a dangling IndexedDB sighting marker.
  await selectTile(2);await open('imageTileNewSighting');
  await form('imageTileNewSighting').locator('[name=species]').fill('Pidgey');
  await form('imageTileNewSighting').locator('[name=confirmed]').check();
  await page.evaluate(()=>{window.__atlasOriginalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='mmo-companion-v5-preview')throw new DOMException('Synthetic quota failure','QuotaExceededError');return window.__atlasOriginalSet.call(this,k,v)}});
  const dialog=page.waitForEvent('dialog');
  await submit('imageTileNewSighting');assert.match((await dialog).message(),/No map pin was saved/);
  assert.equal((await rows())[0].markers.length,2);
  const pending=await page.evaluate(()=>V5Atlas.dashboardSightings(V().sightings,V().drafts.eventHubV5.reports).find(x=>x.species==='Pidgey'));
  assert.ok(pending?.id);
  await page.evaluate(()=>{Storage.prototype.setItem=window.__atlasOriginalSet;delete window.__atlasOriginalSet});
  await selectTile(2);await form('imageTileSighting').locator('[name=sightingId]').selectOption(pending.id);await submit('imageTileSighting');
  const [retried]=await waitRows(r=>r[0]?.markers?.length===3);assert.equal(retried.markers[2].sightingId,pending.id);
  assert.equal(await page.evaluate(id=>V5Atlas.dashboardSightings(V().sightings,V().drafts.eventHubV5.reports).filter(s=>s.id===id).length,pending.id),1);
  // Existing dashboard sighting is pinned by reference, not copied into legacy storage.
  const dashboardId=await page.evaluate(()=>{const d=V().drafts.eventHubV5??={victories:[],reports:[],raids:[]};d.reports=V5Events.addReport(d.reports,{kind:'Alpha',region:'Kanto',area:'Synthetic tile test',label:'Synthetic dashboard Alpha',observedAt:Date.now()-1000,confirmed:true});save();return 'dashboard-report:'+d.reports.find(r=>r.label==='Synthetic dashboard Alpha').id});
  await page.evaluate(()=>rerender());await selectTile(1);
  await form('imageTileSighting').locator('[name=sightingId]').selectOption(dashboardId);await submit('imageTileSighting');
  const [linked]=await waitRows(r=>r[0]?.markers?.length===4);assert.equal(linked.markers[3].sightingId,dashboardId);
  assert.equal(await page.evaluate(()=>V().sightings.length),0);
  assert.equal(await page.evaluate(()=>V().drafts.eventHubV5.reports.length),3);
  await page.reload();await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Map atlas'));
  await waitRows(r=>r[0]?.markers?.length===4);
  assert.equal(await page.evaluate(id=>V5Atlas.dashboardSightings(V().sightings,V().drafts.eventHubV5.reports).filter(s=>s.id===id).length,dashboardId),1);
  // Actual controller dispatch to the extracted marker view; filtering does not complete objectives.
  const beforeChecks=await page.evaluate(()=>JSON.stringify(V().routeChecksV5||{}));
  for(const mode of ['review','remaining','all']){
   const control=page.locator('[data-atlas-objective-mode="'+mode+'"]').first();
   await control.waitFor({state:'attached'});
   await control.evaluate(b=>b.click());
   assert.equal(await page.evaluate(()=>V().ui.atlasV5.objectiveMode),mode);
   assert.equal(await page.locator('[data-atlas-objective-mode="'+mode+'"]').first().getAttribute('aria-pressed'),'true');
  }
  assert.equal(await page.evaluate(()=>JSON.stringify(V().routeChecksV5||{})),beforeChecks);
  assert.deepEqual(errors,[]);
  console.log(width+'px private atlas: selection, endpoints, report privacy, local sighting persistence and pin reuse passed');
 }finally{await ctx.close();fs.rmSync(temp,{recursive:true,force:true})}
}
(async()=>{const server=createServer();try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;for(const [engine,width] of [[chromium,1280],[webkit,390]]){const b=await engine.launch();try{await run(b,origin,width)}finally{await b.close()}}}finally{await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
