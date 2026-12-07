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
   await page.clock.setFixedTime(new Date('2026-12-07T14:15:00Z'));
   await page.goto('http://127.0.0.1:'+server.address().port);
   const widget=page.locator('#v5AppClock'),local=widget.locator('[data-v5-clock-local]'),game=widget.locator('#gameClock');
   await widget.waitFor();
   const original=await widget.elementHandle();
   for(const [module,view] of [['Dashboard','Overview'],['Adventure','Locations'],['Workshop','Hunting resources'],['World','Sightings'],['Dashboard','Overview']]){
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
   console.log(width+' px '+zone+' top clock passed across tabs and reset ('+size.height.toFixed(1)+' CSS px)');
   await context.close();
  }
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser?.close();server.close()}
})();
