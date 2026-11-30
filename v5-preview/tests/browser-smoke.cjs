/* Real browser smoke tests. Synthetic local profile only; no game imports or credentials. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');
const server=createServer();
// All terrain below is invented solely for the test, not a PokeMMO map.
async function atlasWorkflow(page){
 const form=k=>page.locator('form[data-atlas-form="'+k+'"]');
 const submit=async(k)=>{await form(k).evaluate(f=>{const d=f.closest('details');if(d)d.open=true;f.requestSubmit()})};
 const rows=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const q=indexedDB.open('mmo-atlas-v5-preview',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('maps'),r=t.objectStore('maps').getAll();r.onsuccess=()=>{const rows=r.result.filter(m=>m.owner===state.current);d.close();resolve(rows.map(({blob,...m})=>m))};r.onerror=()=>{d.close();reject(r.error)}}}));
 const waitRows=async(predicate)=>{for(let i=0;i<100;i++){const m=await rows();if(predicate(m))return m;await page.waitForTimeout(50)}throw Error('Timed out waiting for atlas persistence')};
 const openForm=async(k)=>{await form(k).evaluate(f=>{const d=f.closest('details');if(d)d.open=true})};
 const edit=async(mode,col)=>{
  await openForm('tileEdit');await form('tileEdit').locator('[name="tileMode"]').selectOption(mode);await submit('tileEdit');
  await page.waitForFunction(()=>{const im=document.querySelector('#v5-map-image');return im?.complete&&im.naturalWidth>0});
  await page.evaluate(col=>{const im=document.querySelector('#v5-map-image'),r=im.getBoundingClientRect();im.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width*(col+.5)/3,clientY:r.top+r.height/2}))},col);
  await waitRows(ms=>{const g=ms[0]?.tileGrid;return !!g&&(mode==='start'||mode==='end'?g[mode]?.col===col:g.cells[col]===mode)});
 };
 await page.evaluate(()=>go('Adventure','Map atlas'));
 await form('import').waitFor();
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=100;const x=c.getContext('2d');x.fillStyle='#a8b59c';x.fillRect(0,0,300,100);return c.toDataURL('image/png').split(',')[1]});
 await form('import').locator('[name="title"]').fill('Route 2');
 await form('import').locator('[name="region"]').selectOption('Kanto');
 await form('import').locator('[name="source"]').fill('Synthetic test fixture — not gameplay geometry');
 await form('import').locator('[name="image"]').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await submit('import');
 const [map]=await waitRows(ms=>ms.length===1);
 await openForm('tileGrid');await form('tileGrid').locator('[name="cols"]').fill('3');await form('tileGrid').locator('[name="rows"]').fill('1');await submit('tileGrid');
 await waitRows(ms=>ms[0]?.tileGrid?.cols===3);
 // Review actual synthetic positions before classifying just the selected tile.
 await openForm('movementReview');
 await form('movementReview').locator('[name="session"]').fill('Synthetic movement');
 await form('movementReview').locator('[name="points"]').fill('0, 1, 1\n1, 1, 1');
 await form('movementReview').locator('[name="confirmed"]').check();
 await submit('movementReview');
 await openForm('movementTerrain');
 await form('movementTerrain').locator('[name="pos0"]').check();
 await form('movementTerrain').locator('[name="terrain"]').selectOption('walk');
 await form('movementTerrain').locator('[name="confirmed"]').check();
 await submit('movementTerrain');
 await waitRows(ms=>ms[0]?.tileGrid?.cells[0]==='walk');
 assert.deepEqual((await rows())[0].tileGrid.cells,['walk','unknown','unknown']);
 await page.waitForFunction(()=>!!document.querySelector('#v5-map-canvas svg title')&&document.querySelector('#v5-map-canvas svg').textContent.includes('Reviewed position'));
 await form('layers').locator('[name="Movement evidence"]').uncheck();await submit('layers');
 assert.equal(await page.locator('#v5-map-canvas svg').textContent().then(x=>x.includes('Reviewed position')),false);
 await form('layers').locator('[name="Movement evidence"]').check();await submit('layers');
 await edit('cut-tree',1);await edit('walk',2);await edit('start',0);await edit('end',2);
 await openForm('crossFind');await form('crossFind').locator('[name="from"]').selectOption(map.id);await form('crossFind').locator('[name="to"]').selectOption(map.id);await submit('crossFind');
 await page.waitForFunction(()=>document.querySelector('[data-vdetails="v5atlas-cross"]')?.textContent.includes('No confirmed cross-map path'));
 await openForm('crossFind');await form('crossFind').getByLabel('Cut available',{exact:true}).check();await submit('crossFind');
 await page.waitForFunction(()=>document.querySelector('[data-vdetails="v5atlas-cross"]')?.textContent.includes('Use Cut · East 1 tile'));
 await form('view').locator('[name="mode"]').selectOption('marker');await form('view').locator('[name="kind"]').selectOption('Item');await form('view').locator('[name="label"]').fill('Parlyz Heal');await submit('view');
 await page.waitForFunction(()=>{const im=document.querySelector('#v5-map-image');return im?.complete&&im.naturalWidth>0});
 await page.evaluate(()=>{const im=document.querySelector('#v5-map-image'),r=im.getBoundingClientRect();im.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width*5/6,clientY:r.top+r.height/2}))});
 await waitRows(ms=>ms[0]?.markers.length===1);
 const key=JSON.stringify(['kanto:route-2','items','south-parlyz']);
 await openForm('checkpointLink');await form('checkpointLink').locator('[name="key"]').selectOption(key);await submit('checkpointLink');
 await waitRows(ms=>ms[0]?.markers[0]?.routeCheckpoint===key);
 await page.evaluate(()=>{V().ui.atlasCheckpointV5=JSON.stringify(['kanto:route-2','items','south-parlyz']);rerender()});
 await page.waitForFunction(()=>document.querySelector('#content').textContent.includes('Listed field access met'));
 await page.evaluate(()=>{remember();save()});
 await page.reload({waitUntil:'load'});await page.evaluate(()=>go('Adventure','Map atlas'));
 await page.locator('#v5-map-image').waitFor();
 const saved=await rows();assert.equal(saved[0].markers[0].routeCheckpoint,key);assert.deepEqual(saved[0].tileGrid.cells,['walk','cut-tree','walk']);
 // Creating another profile must not expose this profile's imported map or checklist.
 page.once('dialog',d=>d.accept('Synthetic second trainer'));await page.locator('#newProfile').click();
 await page.evaluate(()=>go('Adventure','Map atlas'));
 await page.waitForFunction(()=>document.querySelector('#content').textContent.includes('None imported.'));
 assert.equal((await rows()).length,0);
 await page.evaluate(()=>go('Adventure','Route library'));await page.locator('[data-library-route="unova:nacrene-city"]').click();
 assert.equal(await page.locator('[data-library-routeid="unova:nacrene-city"][data-library-entry="water"]').isChecked(),false);
 await page.locator('#profile').selectOption('Trainer 1');await page.evaluate(()=>go('Adventure','Map atlas'));
 await page.locator('#v5-map-image').waitFor();assert.equal((await rows()).length,1);
}
async function trainerWorkflow(page){
 await page.evaluate(()=>go('Adventure','Route library'));
 await page.locator('[data-library-route="johto:route-30"]').click();
 await page.locator('[data-library-trainer="npc:johto:route-30:joey"]').click();
 const button=page.locator('[data-library-register-rematch]');
 await button.waitFor();page.once('dialog',d=>d.accept());await button.click();
 const registered=await page.evaluate(()=>({activity:activities().find(x=>x.id==='npc:johto:route-30:joey'),log:V().activity['npc:johto:route-30:joey']||null}));
 assert.equal(registered.activity.hours,6);assert.equal(registered.log,null);
 await page.evaluate(()=>{remember();save()});await page.reload({waitUntil:'load'});
 assert.equal(await page.evaluate(()=>activities().filter(x=>x.id==='npc:johto:route-30:joey').length),1);
}
// Minimal synthetic ZIP with ordinary deflate streams, central directory and CRCs.
function fixtureZip(entries){
 const {deflateRawSync}=require('node:zlib'),local=[],central=[];let offset=0,size=0;
 function crc(data){let n=0xffffffff;for(const b of data){n^=b;for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0)}return (n^0xffffffff)>>>0}
 for(const [name,value] of entries){
  const filename=Buffer.from(name),raw=Buffer.from(JSON.stringify(value)),zip=deflateRawSync(raw),sum=crc(raw),a=Buffer.alloc(30),b=Buffer.alloc(46);
  a.writeUInt32LE(0x04034b50);a.writeUInt16LE(20,4);a.writeUInt16LE(8,8);a.writeUInt32LE(sum,14);a.writeUInt32LE(zip.length,18);a.writeUInt32LE(raw.length,22);a.writeUInt16LE(filename.length,26);
  b.writeUInt32LE(0x02014b50);b.writeUInt16LE(20,4);b.writeUInt16LE(20,6);b.writeUInt16LE(8,10);b.writeUInt32LE(sum,16);b.writeUInt32LE(zip.length,20);b.writeUInt32LE(raw.length,24);b.writeUInt16LE(filename.length,28);b.writeUInt32LE(offset,42);
  local.push(a,filename,zip);central.push(b,filename);offset+=a.length+filename.length+zip.length;size+=b.length+filename.length;
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(size,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...local,...central,end]);
}
async function importWorkflow(page){
 const mon={object_id:'9007199254740993',species_id:9999,species_name:'Synthetic specimen',ivs:'31/0/1/2/3/4',evs:'0/252/0/0/0/252',level:50,moves:[]};
 const owned={pc:[mon],party:[mon],accountPC:[]},items=[{id:9999,name:'Synthetic item',desc:'Test only',icon_id:0}],encounters={test:{total_encounter:7,data:[],history:[]}};
 const zip=fixtureZip([['data/monsters.json',owned],['info/items.json',items],['data/encounter_tracker.json',encounters]]);
 const input=page.locator('#v5File'),status=page.locator('#content [role="status"]');
 await page.evaluate(()=>go('Settings','Game exports'));
 page.once('dialog',d=>d.accept());await input.setInputFiles({name:'synthetic.zip',mimeType:'application/zip',buffer:zip});
 await page.waitForFunction(()=>v5Data('owned')?.records.length===1&&v5Data('items')?.length===1&&v5Data('encounters')?.test.total_encounter===7);
 assert.equal(await page.evaluate(()=>v5Data('owned').records[0].object_id),mon.object_id);
 assert.equal(await page.evaluate(()=>v5Data('owned').records[0].location),'party');
 assert.equal(await page.evaluate(()=>v5Data('owned').duplicates),1);
 // Invalid mixed archive must not replace even the valid portion.
 const invalid=fixtureZip([['info/items.json',[{...items[0],name:'Should not replace'}]],['data/monsters.json',{...owned,party:[{...mon,ivs:'32/0/0/0/0/0'}]}]]);
 await input.setInputFiles({name:'invalid.zip',mimeType:'application/zip',buffer:invalid});
 await page.waitForFunction(()=>document.querySelector('#content [role="status"]')?.textContent.includes('Import failed'));
 assert.equal(await page.evaluate(()=>v5Data('items')[0].name),'Synthetic item');
 assert.equal(await page.evaluate(()=>v5Data('owned').records.length),1);
 // Declining a valid replacement leaves the current snapshot intact.
 page.once('dialog',d=>d.dismiss());await input.setInputFiles({name:'replacement.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...owned,pc:[],party:[]}))});
 await page.waitForFunction(()=>document.querySelector('#content [role="status"]')?.textContent.includes('Import cancelled'));
 assert.equal(await page.evaluate(()=>v5Data('owned').records.length),1);
 await page.evaluate(()=>go('Workshop','Owned Pokémon'));
 assert.ok((await page.locator('#content').innerText()).includes('Synthetic specimen'));
 await page.evaluate(()=>{remember();save()});await page.reload({waitUntil:'load'});
 await page.waitForFunction(()=>v5Data('owned')?.records.length===1);
 await page.locator('#profile').selectOption('Synthetic second trainer');
 await page.waitForFunction(()=>state.current==='Synthetic second trainer'&&v5Data('items')?.length===1);
 assert.equal(await page.evaluate(()=>v5Data('owned')===undefined&&v5Data('encounters')===undefined),true);
 await page.locator('#profile').selectOption('Trainer 1');
 await page.waitForFunction(()=>v5Data('owned')?.records.length===1&&v5Data('encounters')?.test.total_encounter===7);
}
async function farmingWorkflow(page){
 await page.evaluate(()=>go('Workshop','Farming'));
 const submit=async(selector,values)=>page.locator(selector).evaluate((f,values)=>{
  const d=f.closest('details');if(d)d.open=true;
  for(const [name,value] of Object.entries(values)){const el=f.elements.namedItem(name);if(!el)throw Error('Missing form field '+name);if(el.type==='checkbox')el.checked=value;else el.value=String(value)}
  f.requestSubmit(f.querySelector('button[type="submit"]'));
 },values);
 const form='form[data-berry-schedule="plan"]';
 const days=Object.fromEntries(Array.from({length:7},(_,i)=>['day'+i,'']));
 const timing={berry:'Synthetic berry',horizon:1,plantMinutes:10,waterMinutes:5,harvestMinutes:10,buffer:30,growth:20,wilt:8,maxGap:12,water:'8-12',initial:true};
 await submit(form,{...timing,...days});
 await page.waitForFunction(()=>document.querySelector('[data-vdetails="berry-schedule-v5"]')?.textContent.includes('No schedule meets your constraints'));
 assert.equal(await page.locator('[data-berry-plan]').count(),0);
 await submit(form,{...timing,...Object.fromEntries(Object.keys(days).map(k=>[k,'00:00-24:00']))});
 await page.waitForFunction(()=>document.querySelectorAll('[data-berry-plan]').length>0);
 const plan=await page.evaluate(()=>{const f=V().drafts.berryScheduleV5;return V5BerrySchedule.plan({...f,start:Date.now()}).choices[0]});
 assert.ok(plan.harvest>=plan.mature&&plan.harvest<plan.deadline);
 assert.deepEqual(plan.durations,{plant:10,water:5,harvest:10});
 const messages=[];const accept=async d=>{messages.push(d.message());await d.accept()};
 page.on('dialog',accept);
 try{
 await page.locator('[data-berry-plan]').first().evaluate(b=>b.click());
 await page.waitForFunction(()=>V().tasks.filter(t=>t.cat==='Farming'&&t.name.includes('Synthetic berry')).length>=3);
 const tasks=await page.evaluate(()=>V().tasks.filter(t=>t.cat==='Farming'&&t.name.includes('Synthetic berry')));
 assert.ok(tasks.some(t=>t.name.startsWith('Harvest')));
 assert.ok(tasks.every(t=>t.at>Date.now()));
 assert.deepEqual(tasks.map(t=>t.minutes),[10,5,10]);
 assert.equal(await page.locator('[data-berry-plan]').count(),0);
 await submit(form,{...timing,...Object.fromEntries(Object.keys(days).map(k=>[k,'00:00-24:00']))});
 await page.waitForFunction(()=>document.querySelectorAll('[data-berry-plan]').length>0);
 const disjoint=await page.evaluate(()=>{const f=V().drafts.berryScheduleV5,now=Date.now(),blocks=V5BerrySchedule.reservedTasks(V().tasks,{start:now,end:now+9*86400000}),r=V5BerrySchedule.plan({...f,start:now,blocked:blocks.map(b=>[b.start,b.end])});return r.choices.length>0&&r.choices.every(p=>!V5BerrySchedule.conflicts(V5BerrySchedule.visitTasks(p,f.berry),blocks))});assert.equal(disjoint,true);
 assert.equal(await page.evaluate(()=>V().tasks.filter(t=>t.cat==='Farming'&&t.name.includes('Synthetic berry')).length),tasks.length);
 const patch='form[data-plot-review="patch"]';
 const p={region:'Unova',location:'Synthetic farm',patch:'Bed A',rows:2,columns:6,confirmed:true};
 await submit(patch,p);
 assert.equal(await page.evaluate(()=>V().drafts.plotReviewV5.plots.length),12);
 await submit(patch,p);
 assert.equal(await page.evaluate(()=>V().drafts.plotReviewV5.plots.length),12);
 const key=JSON.stringify(['Unova','Synthetic farm','Bed A']),batch='form[data-plot-review="bulkCare"]';
 const times=await page.evaluate(()=>({plant:dt(Date.now()-7200000),water:dt(Date.now()-3600000)}));
 const plant={key,kind:'Plant',cycle:'synthetic-cycle',berry:'Leppa Berry',at:times.plant,session:'synthetic-session',event:'plant',confirmed:true};
 await submit(batch,plant);
 await page.waitForFunction(()=>V().drafts.plotReviewV5.care?.length===12);
 assert.equal(await page.evaluate(()=>V().drafts.plotReviewV5.observations.length),12);
 await submit(batch,plant);
 assert.equal(await page.evaluate(()=>V().drafts.plotReviewV5.care.length),12);
 await submit(batch,{...plant,kind:'Water',at:times.water,event:'water'});
 await page.waitForFunction(()=>V().drafts.plotReviewV5.care.length===24);
 assert.equal(await page.evaluate(()=>new Set(V().drafts.plotReviewV5.care.map(x=>x.plotId)).size),12);
 assert.ok(messages.some(s=>s.includes('Cycle reference already used')));
 await page.evaluate(()=>{remember();save()});await page.reload({waitUntil:'load'});
 await page.evaluate(()=>go('Workshop','Farming'));
 assert.equal(await page.evaluate(()=>V().drafts.plotReviewV5.care.length),24);
 assert.equal(await page.evaluate(()=>V().drafts.plotReviewV5.plots.length),12);
 assert.equal(await page.evaluate(()=>V().tasks.filter(t=>t.cat==='Farming'&&t.name.includes('Synthetic berry')).length),tasks.length);
 }finally{page.off('dialog',accept)}
}
async function pokemonWorkflow(page){
 const species=[{id:9999,name:'Synthetic specimen',obtainable:true,gender_ratio:127,egg_groups:['field'],evolutions:[],types:['WATER'],stats:{hp:80,attack:125,defense:79,sp_attack:60,sp_defense:100,speed:81},yields:{ev_attack:2},moves:[{id:9001,type:'level',level:21}],abilities:[],locations:[],tiers:[]}];
 const moves=[{id:9001,name:'Synthetic Water hit',type:'WATER',skill_damage_type:'Physical',base_power:80,base_accuracy:100}];
 const mon=(id,gender,ivs,evs='0/0/0/0/0/0')=>({object_id:id,species_id:9999,species_name:'Synthetic specimen',form_id:0,gender,ivs,evs,level:50,nature_name:'Hardy',moves:[{move_id:9001,move_name:'Synthetic Water hit'}]});
 const owned={pc:[mon('parent-a',0,'31/0/0/0/0/0'),mon('parent-b',1,'0/31/0/0/0/0')],party:[mon('party-test',0,'31/31/31/31/31/31','0/0/0/0/0/0')],accountPC:[]};
 await page.evaluate(()=>go('Settings','Game exports'));
 page.once('dialog',d=>d.accept());
 await page.locator('#v5File').setInputFiles({name:'synthetic-pokemon.zip',mimeType:'application/zip',buffer:fixtureZip([['info/monsters.json',species],['info/skills.json',moves],['data/monsters.json',owned]])});
 await page.waitForFunction(()=>v5Data('owned')?.records.length===3&&v5Data('species')?.[0]?.id===9999&&v5Data('moves')?.[0]?.id===9001);
 const submit=async(selector,values)=>page.locator(selector).evaluate((f,values)=>{
  const d=f.closest('details');if(d)d.open=true;
  for(const [name,value] of Object.entries(values)){const el=f.elements.namedItem(name);if(!el)throw Error('Missing form field '+name);if(el.type==='checkbox')el.checked=value;else el.value=String(value)}
  f.requestSubmit(f.querySelector('button[type="submit"]'));
 },values);
 await page.evaluate(()=>go('Workshop','Breeding'));
 const opt='form[data-optimize]';
 await submit(opt,{target:9999,generations:2,maxParents:24,selection:'diverse',budget:'',nature:'',brace:10,stone:5,gender:2,parent:1,finalGender:'',finalFee:2,useMarket:false,iv0:true,iv1:true});
 const optimizer=page.locator('[data-vdetails="v5optimizer"]');
 assert.ok((await optimizer.textContent()).includes('Plan 1'));
 assert.ok((await optimizer.textContent()).includes('Already owned'));
 assert.ok((await optimizer.textContent()).includes('party-test'));
 await submit('form[data-planner="v5protect"]',{id:'parent-a'});
 assert.equal(await page.evaluate(()=>V().protectedV5.includes('parent-a')),true);
 assert.ok((await optimizer.textContent()).includes('No guaranteed plan found'));
 await submit('form[data-planner="v5protect"]',{id:'parent-a'});
 assert.ok((await optimizer.textContent()).includes('Plan 1'));
 await page.locator('[data-breed-project-save]').first().evaluate(b=>b.click());
 assert.equal(await page.evaluate(()=>V().drafts.savedBreedingPlansV5.length),1);
 assert.ok((await page.locator('[data-vdetails="v5breed-projects"]').textContent()).includes('0/1 steps recorded'));
 await page.evaluate(()=>go('Workshop','Pokémon'));
 await submit('form[data-planner="v5build"]',{target:9999,role:'Physical attacker'});
 assert.ok((await page.locator('[data-vdetails="v5build-panel"]').textContent()).includes('Synthetic Water hit'));
 await submit('form[data-planner="v5buildCompare"]',{ownedId:'party-test'});
 page.once('dialog',d=>d.accept());
 await page.locator('[data-v5-apply-build]').evaluate(b=>b.click());
 assert.deepEqual(await page.evaluate(()=>{const f=V().drafts.v5train;return [f.id,...Array.from({length:6},(_,i)=>f['t'+i])]}),['party-test',4,252,0,0,0,252]);
 assert.deepEqual(await page.evaluate(()=>v5Data('owned').records.find(p=>p.object_id==='party-test').ev),[0,0,0,0,0,0]);
 await page.locator('[data-evgoal-save]').evaluate(b=>b.click());
 assert.equal(await page.evaluate(()=>V().drafts.evGoalsV5.length),1);
 await submit('form[data-planner="v5buildSave"]',{targetNature:'Adamant',targetIV5:0,targetEV0:252,targetEV1:252,targetEV2:4,targetEV5:0});
 assert.equal(await page.evaluate(()=>V().drafts.buildGoalsV5.length),1);
 assert.equal(await page.evaluate(()=>V().drafts.buildGoalsV5[0].nature),'Adamant');
 assert.deepEqual(await page.evaluate(()=>V().drafts.buildGoalsV5[0].ev),[252,252,4,0,0,0]);
 assert.deepEqual(await page.evaluate(()=>V().drafts.evGoalsV5[0].target),[4,252,0,0,0,252]);
 await page.evaluate(()=>go('Workshop','Team coverage'));
 page.once('dialog',d=>d.accept());await page.locator('[data-team-import="party"]').click();
 assert.deepEqual(await page.evaluate(()=>V().drafts.coverageV5.slots[0]),{speciesId:9999,moveIds:[9001]});
 assert.equal(await page.evaluate(()=>V().drafts.coverageV5.slots.filter(Boolean).length),1);
 await page.evaluate(()=>{remember();save()});await page.reload({waitUntil:'load'});
 await page.waitForFunction(()=>v5Data('owned')?.records.length===3);
 assert.equal(await page.evaluate(()=>V().drafts.v5train.id),'party-test');
 assert.equal(await page.evaluate(()=>V().drafts.evGoalsV5[0].objectId),'party-test');
 assert.equal(await page.evaluate(()=>V().drafts.coverageV5.slots[0].speciesId),9999);
}
(async()=>{
 let browser;
 try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 await require('./sync-browser-workflow.cjs').syncBrowserWorkflow(browser);
 for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
 const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',err=>errors.push(err.message));
 await ctx.route('**/*',route=>{if(!route.request().url().startsWith(origin+'/')&&!route.request().url().startsWith('blob:'+origin+'/')){external.push(route.request().url());return route.abort()}return route.continue()});
 await page.goto(origin+'/',{waitUntil:'load'});
 await page.waitForFunction(()=>typeof V5RouteTools!=='undefined'&&typeof V5Supply!=='undefined');
 const tabs=await page.evaluate(()=>Object.entries(moduleTabs).flatMap(([m,ss])=>ss.map(s=>[m,s])));
 for(const [m,s] of tabs){
 try{
 await page.evaluate(([m,s])=>go(m,s),[m,s]);
 await page.waitForTimeout(100);
 assert.ok(await page.locator('#content').innerText(),'Empty page');
 }catch(err){throw Error(m+' / '+s+': '+err.message)}
 }
 await page.evaluate(()=>go('Adventure','Route library'));
 await page.locator('[data-library-route="unova:nacrene-city"]').click();
 const a=page.locator('[data-library-routeid="unova:nacrene-city"][data-library-entry="seed"]'),b=page.locator('[data-library-routeid="unova:nacrene-city"][data-library-entry="water"]');
 await a.check();
 assert.equal(await a.isChecked(),true);
 page.once('dialog',d=>d.accept());
 await b.click();
 assert.equal(await b.isChecked(),false);
 await page.locator('[data-library-routeid="unova:nacrene-city"][data-library-entry="seed"]').uncheck();
 await b.check();
 assert.equal(await b.isChecked(),true);
 await page.evaluate(()=>{remember();save()});
 await page.reload({waitUntil:'load'});
 assert.equal(await page.evaluate(()=>sub),'Route library');
 await page.evaluate(()=>go('Adventure','Route library'));
 await page.locator('[data-library-route="unova:nacrene-city"]').click();
 assert.equal(await page.locator('[data-library-routeid="unova:nacrene-city"][data-library-entry="water"]').isChecked(),true);
 await page.evaluate(()=>go('Adventure','Map atlas'));
 await page.waitForTimeout(500);
 await atlasWorkflow(page);
 await trainerWorkflow(page);
 await importWorkflow(page);
 await farmingWorkflow(page);
 await pokemonWorkflow(page);
 await page.evaluate(()=>go('Settings','Offline log review'));
 await page.locator('#v5-log-file').setInputFiles({name:'synthetic.log',mimeType:'text/plain',buffer:Buffer.from('Trainer defeated\nwhisper: Alpha private\nBerry watered')});
 await page.waitForFunction(()=>document.querySelector('#v5-log-status')?.textContent.includes('2 keyword candidates'));
 assert.ok(!(await page.locator('#content').innerText()).includes('Alpha private'));
 await page.locator('#v5-log-event [name="label"]').fill('Synthetic reviewed event');
 await page.locator('#v5-log-event [name="at"]').fill('2020-01-01T12:00');
 await page.locator('#v5-log-event button').click();
 assert.equal(await page.evaluate(()=>V().drafts.reviewedLogEventsV5.length),1);
 await page.reload({waitUntil:'load'});
 assert.equal(await page.evaluate(()=>sub),'Offline log review');
 assert.equal(await page.evaluate(()=>V().drafts.reviewedLogEventsV5.length),1);
 assert.ok((await page.locator('#v5-log-status').innerText()).includes('No selected log'));
 await page.evaluate(()=>go('Dashboard','Reviewed events'));
 await page.locator('form[data-event-hub="victory"] [name="id"]').selectOption('gym:Kanto:0');
 await page.locator('form[data-event-hub="victory"] [name="at"]').fill('2020-01-01T12:00');
 await page.locator('form[data-event-hub="victory"] [name="confirmed"]').check();
 await page.locator('form[data-event-hub="victory"] button').click();
 assert.ok(await page.evaluate(()=>V().activity['gym:Kanto:0'].last>0));
 await page.locator('form[data-event-hub="report"] [name="label"]').fill('Synthetic sighting');
 await page.locator('form[data-event-hub="report"] [name="area"]').fill('Synthetic area');
 await page.locator('form[data-event-hub="report"] [name="confirmed"]').check();
 await page.locator('form[data-event-hub="report"] button').click();
 assert.equal(await page.evaluate(()=>V().drafts.eventHubV5.reports[0].expiresAt),null);
 await page.reload({waitUntil:'load'});
 assert.equal(await page.evaluate(()=>sub),'Reviewed events');
 assert.equal(await page.evaluate(()=>V().drafts.eventHubV5.reports.length),1);
 await page.evaluate(()=>go('Dashboard','Reviewed events'));
 await page.locator('form[data-personal-event="dex"] [name="species"]').selectOption('1');
 await page.locator('form[data-personal-event="dex"] [name="confirmed"]').check();
 await page.locator('form[data-personal-event="dex"] button').click();
 assert.equal(await page.evaluate(()=>p().dex[1].seen),true);
 await page.locator('form[data-personal-event="plant"] [name="berry"]').selectOption('Belue');
 await page.locator('form[data-personal-event="plant"] [name="location"]').fill('Synthetic bed 155');
 await page.locator('form[data-personal-event="plant"] [name="plots"]').fill('12');
 await page.locator('form[data-personal-event="plant"] [name="confirmed"]').check();
 await page.locator('form[data-personal-event="plant"] button').click();
 assert.ok(await page.evaluate(()=>V().farmCareV5.some(b=>b.location==='Synthetic bed 155'&&b.growth===42)));
 assert.ok(await page.evaluate(()=>schedules41().some(e=>e.name.includes('Synthetic bed 155')&&e.cat==='Harvest')));
 await page.evaluate(()=>go('Settings','Account and devices'));
 const practice=kind=>page.locator('[data-v5-account-action="'+kind+'"]');await practice('start').click();page.once('dialog',d=>d.accept());await practice('invite').click();page.once('dialog',d=>d.accept());await practice('redeem').click();assert.ok((await page.locator('#content').innerText()).includes('Practice devices: 2'));page.once('dialog',d=>d.accept());await practice('revoke').click();assert.ok((await page.locator('#content').innerText()).includes('Practice devices: 1'));page.once('dialog',d=>d.accept());await practice('prepareRecovery').click();page.once('dialog',d=>d.accept());await practice('recover').click();assert.ok((await page.locator('#content').innerText()).includes('Practice replacement device'));await practice('reset').click();assert.equal(await practice('start').count(),1);
 await page.evaluate(()=>go('Settings','Notification setup'));
 const reminder=page.locator('#v5-reminder-preview label.check').filter({hasText:'Synthetic bed 155'}).first();await reminder.locator('input').check();await page.locator('#v5-reminder-preview [name="consent"]').check();await page.locator('#v5-reminder-preview button').click();await page.waitForFunction(()=>document.querySelector('#v5-reminder-preview-result')?.textContent.includes('1 selected reminder(s)'));assert.ok(!(await page.locator('#v5-reminder-preview-result').innerText()).includes('Synthetic bed 155'));await page.locator('#v5-reminder-preview-clear').click();assert.ok((await page.locator('#v5-reminder-preview-result').innerText()).includes('No preview generated'));
 await page.evaluate(()=>go('Adventure','Rotating encounters'));
 await page.locator('form[data-rotation-evidence="observe"] [name="area"]').fill('Synthetic Area 1');
 await page.locator('form[data-rotation-evidence="observe"] [name="label"]').fill('Synthetic species');
 await page.locator('form[data-rotation-evidence="observe"] [name="confirmed"]').check();
 await page.locator('form[data-rotation-evidence="observe"] button').click();
 assert.equal(await page.evaluate(()=>V().drafts.rotationsObservedV5.rows[0].resetAt),null);
 await page.reload({waitUntil:'load'});
 assert.equal(await page.evaluate(()=>sub),'Rotating encounters');
 assert.equal(await page.evaluate(()=>V().drafts.rotationsObservedV5.rows.length),1);
 await page.evaluate(()=>go('Settings','Import center'));
 page.once('dialog',d=>d.accept());
 await page.locator('#v5-smart-import').setInputFiles({name:'arbitrary-name.zip',mimeType:'application/zip',buffer:fixtureZip([['info/items.json',[{id:777,name:'Smart import item',desc:'Test',icon_id:0}]]])});
 await page.waitForFunction(()=>sub==='Game exports'&&v5Data('items')?.[0]?.name==='Smart import item');
 await page.evaluate(()=>go('Settings','Import center'));
 await page.locator('#v5-smart-import').setInputFiles({name:'mixed.zip',mimeType:'application/zip',buffer:fixtureZip([['info/items.json',[]],['dump_BPE_en.xml',{}]])});
 await page.waitForFunction(()=>document.querySelector('#content [role="status"]')?.textContent.includes('Mixed structured'));
 assert.equal(await page.evaluate(()=>v5Data('items')[0].name),'Smart import item');
 await page.evaluate(()=>go('World','Community callouts'));
 assert.ok((await page.locator('#content textarea').first().inputValue()).includes('Expiry unknown'));
 assert.ok((await page.locator('#content textarea').first().inputValue()).includes('Synthetic sighting'));
 await page.locator('#v5-callout-filter [name="status"]').selectOption('closed');
 await page.locator('#v5-callout-filter button').click();
 assert.equal(await page.locator('#content textarea').count(),0);
 await page.evaluate(()=>go('Settings','Artwork coverage'));
 await page.waitForFunction(()=>document.querySelector('#content')?.textContent.includes('Items with exact icon paths'));
 await page.evaluate(()=>go('World','Raid reference'));
 assert.equal(await page.locator('form[data-raid-reference]').count(),7);
 await page.locator('form[data-raid-reference="mt"] [name="mtSilver"]').check();
 await page.locator('form[data-raid-reference="mt"] button').click();
 assert.equal(await page.evaluate(()=>V().drafts.raidReferencesV5.mtSilver),true);
 await page.evaluate(()=>go('Adventure','Regional travel'));
 await page.locator('#v5-travel-plan [name="firstTravel"]').selectOption('yes');
 await page.locator('#v5-travel-plan [name="badges"]').fill('3');
 await page.locator('#v5-travel-plan [name="portAccess"]').selectOption('yes');
 await page.locator('#v5-travel-plan button').click();
 assert.ok((await page.locator('#content').innerText()).includes('Four badges'));
 await page.locator('#v5-travel-plan [name="badges"]').fill('4');
 await page.locator('#v5-travel-plan button').click();
 assert.ok((await page.locator('#content').innerText()).includes('Speak to the port Captain'));
 await page.evaluate(()=>go(Object.keys(moduleTabs).find(m=>moduleTabs[m].includes('Video review')),'Video review'));
 await page.locator('#v5-recognition-form [name="device"]').selectOption('iPhone');
 await page.locator('#v5-recognition-form [name="weather"]').selectOption('Rain');
 await page.locator('#v5-recognition-form [name="layout"]').fill('Synthetic layout');
 await page.locator('#v5-recognition-form [name="layout"]').press('Tab');
 await page.reload({waitUntil:'load'});
 assert.equal(await page.locator('#v5-recognition-form [name="device"]').inputValue(),'iPhone');
 assert.equal(await page.locator('#v5-recognition-form [name="weather"]').inputValue(),'Rain');
 assert.equal(await page.locator('#v5-recognition-form [name="layout"]').inputValue(),'Synthetic layout');
 assert.equal(await page.locator('#v5-align-batch').count(),1);
 assert.equal(await page.locator('#v5-align-batch-accept').count(),1);
 assert.equal(await page.locator('#v5-align-audit').count(),1);
 assert.equal(await page.locator('#v5-align-audit-export').count(),1);
 assert.deepEqual(errors,[],'Uncaught browser exceptions');
 assert.deepEqual(external,[],'Unexpected external network request');
 console.log(viewport.width+'px: '+tabs.length+' screens, gift selection, persistence, map import, Cut pathing, profile isolation, rematch registration atomic ZIP imports, farming schedule and 12-plot bed care, breeding, build-to-training transfer and party coverage passed');
 await ctx.close();
 }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
