/* Browser regression: loopback only, synthetic device zone and time. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const file=path.join(root,new URL(req.url,'http://127.0.0.1').pathname==='/'?'index.html':new URL(req.url,'http://127.0.0.1').pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true});
  for(const [width,zone,expected] of [[390,'America/Chicago','8:15 AM CST'],[1280,'Asia/Tokyo','11:15 PM GMT+9']]){
   const context=await browser.newContext({timezoneId:zone,viewport:{width,height:850}});
   const page=await context.newPage();
   await page.route('**/*',route=>new URL(route.request().url()).port===String(server.address().port)?route.continue():route.abort());
   await page.clock.setFixedTime(new Date('2026-12-07T14:15:00Z'));
   await page.addInitScript(()=>{
    // Capture only the real shared ticker wake, leaving unrelated timeouts intact.
    // Drive its wall-clock schedule explicitly; fixedTime alone does not advance timers.
    const originalSet=window.setTimeout,originalClear=window.clearTimeout;
    let pending=null,nextId=-1;
    window.setTimeout=function(fn,ms,...args){
     if(typeof fn==='function'&&fn.name==='wake'&&String(fn).includes('lastTime')&&String(fn).includes('dispatch')){
      const id=nextId--;pending={id,fn};return id;
     }
     return originalSet.call(this,fn,ms,...args);
    };
    window.clearTimeout=function(id){
     if(typeof id==='number'&&id<0){if(pending?.id===id)pending=null;return}
     return originalClear.call(this,id);
    };
    window.runSyntheticCountdownTick=()=>{const item=pending;if(item){pending=null;item.fn()}};
    window.hasSyntheticCountdownWake=()=>pending!==null;
   });
   await page.goto('http://127.0.0.1:'+server.address().port);
   const widget=page.locator('#v5AppClock'),local=widget.locator('[data-v5-clock-local]'),game=widget.locator('#gameClock');
   await widget.waitFor();
   assert.equal(await page.evaluate(()=>hasSyntheticCountdownWake()),true,'Production ticker registered its shared wake');
   const original=await widget.elementHandle();
   for(const [module,view] of [['Dashboard','Overview'],['Adventure','Locations'],['Workshop','Hunting resources'],['World','Market'],['Dashboard','Overview']]){
    await page.evaluate(([m,v])=>go(m,v),[module,view]);
    assert.equal(await widget.evaluate((el,initial)=>el===initial&&el.parentElement.firstElementChild===el,original),true);
    assert.equal(await page.locator('#gameClock').count(),1);
    assert.equal(await page.locator('[data-v5-clock-local]').count(),1);
    assert.equal(await local.innerText(),expected);
    assert.equal(await game.innerText(),'9:00 AM');
    assert.equal(await widget.locator('[data-v5-clock-season]').innerText(),'Winter → Spring');
   }
   assert.equal(await widget.getByText('Clock reference',{exact:false}).count(),0);
   assert.equal(await widget.locator('[data-countdown]').count(),1);
   assert.equal(await widget.locator('[data-v5-clock-season-icon]').getAttribute('aria-hidden'),'true');
   const size=await widget.boundingBox();
   assert.ok(size&&size.height<=110,'Compact clock remains within 110 CSS pixels');
   assert.equal(await widget.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().bottom<=document.querySelector('#vsub').getBoundingClientRect().top),true);
   await page.clock.setFixedTime(new Date('2026-12-07T18:00:00Z'));
   await page.evaluate(()=>updateClocks());
   assert.equal(await game.innerText(),'12:00 AM');
   assert.equal(await widget.locator('[data-countdown]').getAttribute('data-countdown'),String(Date.parse('2026-12-08T00:00:00Z')));
   // An expired marker can stay mounted across renders (e.g. completed route/deadline cards).
   // Check the real shared ticker wake at deterministic wall-clock timestamps.
   const start=Date.parse('2026-12-07T18:00:00Z');
   await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.evaluate((t)=>{
    window.syntheticClocks={renders:0,ends:[t+1000,t+82000,t+124000]};
    const fixture=()=>{document.getElementById('fixture-countdowns')?.remove();document.querySelectorAll('#content [data-countdown]').forEach(el=>el.removeAttribute('data-countdown'));const box=document.createElement('div');box.id='fixture-countdowns';box.innerHTML=window.syntheticClocks.ends.map(clockMarkup).join('');document.getElementById('content').append(box)};
    const original=rerender;
    rerender=function(){if(window.syntheticClocks.running)window.syntheticClocks.renders++;original();fixture()};
    fixture();
    window.driveSyntheticClock=fn=>{syntheticClocks.running=true;try{fn();return syntheticClocks.renders}finally{syntheticClocks.running=false}};
   },start);
   const tick=async ms=>{
    await page.clock.setFixedTime(new Date(start+ms));
    return page.evaluate(()=>driveSyntheticClock(runSyntheticCountdownTick));
   };
   const sameSecondWrites=await page.evaluate(()=>{
    const box=document.getElementById('fixture-countdowns'),watcher=new MutationObserver(()=>{});
    runSyntheticCountdownTick();watcher.observe(box,{subtree:true,childList:true,characterData:true});
    runSyntheticCountdownTick();const writes=watcher.takeRecords().length;watcher.disconnect();return writes;
   });
   assert.equal(sameSecondWrites,0,'No DOM writes when countdown text has not changed');
   assert.equal(await tick(1000),1,'First deadline refreshes on crossing');
   for(const ms of [16000,32000,48000,64000,80000])assert.equal(await tick(ms),1,'A lingering zero is not a fresh expiration');
   // Keep synthetic editing controls outside content: unrelated asynchronous
   // reference hydration can replace the real content independently of the ticker.
   await page.evaluate(()=>{const el=document.createElement('input');el.id='clock-edit-fixture';document.body.append(el);el.focus()});
   assert.equal(await tick(83000),1,'Preserve focused input');
   await page.evaluate(()=>{const input=document.getElementById('clock-edit-fixture');input.blur();input.remove()});
   assert.equal(await tick(84000),2,'Refresh queued expiry once after editing');
   await page.evaluate(()=>{const dialog=document.createElement('dialog');dialog.id='clock-dialog-fixture';document.body.append(dialog);dialog.showModal()});
   assert.equal(await tick(125000),2,'Do not refresh through an open Calendar-style dialog');
   await page.evaluate(()=>{const dialog=document.getElementById('clock-dialog-fixture');dialog.close();dialog.remove()});
   await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});
   assert.equal(await page.evaluate(()=>hasSyntheticCountdownWake()),false,'Hidden tab cancels the shared wake');
   assert.equal(await tick(126000),2,'Skip work while hidden');
   assert.equal(await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});return driveSyntheticClock(()=>document.dispatchEvent(new Event('visibilitychange')))}),3,'Returning to the tab catches up once');
   assert.equal(await page.evaluate(()=>hasSyntheticCountdownWake()),true,'Returning to the tab schedules exactly one wake');
   assert.equal(await tick(151000),3,'No follow-up re-render');
   console.log(width+' px '+zone+' top clock passed across tabs and reset ('+size.height.toFixed(1)+' CSS px)');
   await context.close();
  }
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser?.close();server.close()}
})();
