/* Real browser smoke tests. Synthetic local profile only; no game imports or credentials. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const server=http.createServer(async(req,res)=>{
 try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
 const content=await fs.readFile(file);res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':file.endsWith('.png')?'image/png':'application/octet-stream'});res.end(content)
 }catch{res.writeHead(404).end()}
});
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
 await edit('walk',0);await edit('cut-tree',1);await edit('walk',2);await edit('start',0);await edit('end',2);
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
(async()=>{
 let browser;
 try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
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
 await page.evaluate(()=>go('Adventure','Route library'));
 await page.locator('[data-library-route="unova:nacrene-city"]').click();
 assert.equal(await page.locator('[data-library-routeid="unova:nacrene-city"][data-library-entry="water"]').isChecked(),true);
 await page.evaluate(()=>go('Adventure','Map atlas'));
 await page.waitForTimeout(500);
 await atlasWorkflow(page);
 await trainerWorkflow(page);
 assert.deepEqual(errors,[],'Uncaught browser exceptions');
 assert.deepEqual(external,[],'Unexpected external network request');
 console.log(viewport.width+'px: '+tabs.length+' screens, gift selection, persistence, map import, Cut pathing, profile isolation and rematch registration passed');
 await ctx.close();
 }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
