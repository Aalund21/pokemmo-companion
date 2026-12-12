/* Synthetic PNG and evidence only; no private source files, network or hosted writes. */
const a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const files=['private-map-review.html','v5-private-review.js','v5-private-review-storage.js','v5-private-review-ui.js'];
const server=http.createServer((req,res)=>{
 const name=req.url.slice(1);if(!files.includes(name)){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',name.endsWith('.html')?'text/html':'text/javascript');res.end(fs.readFileSync(path.join(__dirname,'..',name)));
});
async function run(page,origin){
 const outside=[];await page.context().route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();outside.push(r.request().url());return r.abort()});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url=origin+'/private-map-review.html';await page.goto(url+'#profile=Synthetic-A');
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('No saved review'));
 const panel=await page.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=20;c.height=20;const ctx=c.getContext('2d');ctx.fillStyle='green';ctx.fillRect(0,0,20,20);
  const imageBase64=c.toDataURL('image/png').split(',')[1],bytes=Uint8Array.from(atob(imageBase64),x=>x.charCodeAt(0)),sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  return {region:'Unova',area:'Synthetic',label:'1F',file:'Synthetic.pdf',page:1,object:2,width:20,height:20,sha256,imageBase64,grid:{x:0,y:0,size:10,cols:2,rows:2,labels:['floor','floor','floor','wall']},landmarks:[],sections:[]};
 });
 const upload=(id,value)=>page.locator(id).setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
 await upload('#file',{schemaVersion:1,status:'private-visual-candidates-only',panels:[panel]});
 await page.waitForFunction(()=>document.querySelector('#source').textContent.includes('Synthetic.pdf'));
 const source=Object.fromEntries(['region','area','file','page','object','label','width','height','sha256'].map(k=>[k,panel[k]]));
 await page.getByText('Optional private surface evidence (development review)',{exact:true}).click();
 await upload('#evidence-file',{schema:'private-map-surface-evidence-v1',panels:[{source,tile_verified:false,passages_verified:false,surfaces:[{appearance:'Synthetic floor',collision:'unknown',elevation:'unverified',polygon:[[0,0],[19,0],[19,19]]}],landmarks:[]}]});
 await page.waitForFunction(()=>document.querySelector('#evidence-status').textContent.includes('1 exact source panels'));
 await upload('#evidence-file',{schema:'private-map-surface-evidence-v1',panels:[{source:{...source,sha256:'b'.repeat(64)},tile_verified:false,passages_verified:false,surfaces:[],landmarks:[]}]});
 await page.waitForFunction(()=>document.querySelector('#evidence-status').textContent.includes('Previous overlay retained'));
 await page.getByText('Gameplay calibration worksheet',{exact:true}).click();
 await page.locator('#capture-label').selectOption('floor');await page.locator('#capture-plan').click();
 a.match(await page.locator('#capture-status').innerText(),/3\/3 same-appearance cells connected.*not verified/);
 a.equal(await page.locator('#capture-export').isEnabled(),true);
 await page.getByText('Record observed gameplay movement',{exact:true}).click();
 await page.locator('#movement-alignment').fill('Synthetic clip 0s');await page.locator('#movement-state').fill('Before puzzle');await page.locator('#movement-confirm').check();await page.locator('#movement-dir').selectOption('East');await page.locator('#movement-reference').fill('Synthetic clip 1s');await page.locator('#movement-note').fill('Moved one step');await page.locator('#movement-add').click();
 a.match(await page.locator('#movement-status').innerText(),/1 attempts.*2\/4 cells.*no routing enabled/);
 await page.reload();await page.waitForFunction(()=>document.querySelector('#source').textContent.includes('Synthetic.pdf'));
 a.match(await page.locator('#status').innerText(),/Restored and checked saved local review/);
 a.match(await page.locator('#evidence-status').textContent(),/No surface evidence attached/);
 a.match(await page.locator('#movement-status').textContent(),/No recorded movement observations/);
 await page.goto(url+'#profile=Synthetic-B');await page.reload();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('No saved review'));a.equal(await page.locator('#review').isVisible(),false);
 a.deepEqual(errors,[]);a.deepEqual(outside,[]);
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch();for(const width of [390,1280]){const page=await browser.newPage({viewport:{width,height:850}});await run(page,'http://127.0.0.1:'+server.address().port);await page.close()}console.log('Private review synthetic import, overlay rejection, calibration, directional movement and profile isolation passed.')}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
