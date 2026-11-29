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
(async()=>{
 let browser;
 try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
 const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',err=>errors.push(err.message));
 await ctx.route('**/*',route=>{if(!route.request().url().startsWith(origin+'/')){external.push(route.request().url());return route.abort()}return route.continue()});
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
 assert.deepEqual(errors,[],'Uncaught browser exceptions');
 assert.deepEqual(external,[],'Unexpected external network request');
 console.log(viewport.width+'px: '+tabs.length+' screens, gift selection, persistence and empty atlas passed');
 await ctx.close();
 }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
