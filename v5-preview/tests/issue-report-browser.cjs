/* Run locally with Playwright Chromium and ffmpeg; creates fictional media only. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');

function readStoredZip(buf){
 let off=0;const entries=new Map();
 while(buf.readUInt32LE(off)===0x04034b50){
  const size=buf.readUInt32LE(off+18),l=buf.readUInt16LE(off+26),x=buf.readUInt16LE(off+28);
  const name=buf.toString('utf8',off+30,off+30+l),start=off+30+l+x;
  entries.set(name,buf.subarray(start,start+size));off=start+size;
 }
 return entries;
}
async function workflow(page,origin,clip){
 const errors=[],away=[];page.on('pageerror',e=>errors.push(e.message));
 const roamerArt=/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/(144|145|146|243|244|245)\.png$/;
 await page.route('**/*',r=>roamerArt.test(r.request().url())?r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><circle cx="18" cy="18" r="12"/></svg>'}):r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'+origin+'/')?r.continue():r.abort());
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin)&&!roamerArt.test(r.url()))away.push(r.url())});
 await page.goto(origin);
 const open=()=>page.evaluate(()=>go('Settings','Beta testing'));
 await open();
 const f=page.locator('#issue-evidence-form'),find=n=>f.locator('[name='+n+']');
 const review=f.getByRole('button',{name:'Review issue report'});
 const download=f.getByRole('button',{name:'Download reviewed report ZIP'});
 const img=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=8;c.height=8;
  const ctx=c.getContext('2d');ctx.fillStyle='steelblue';ctx.fillRect(0,0,8,8);
  return c.toDataURL('image/png').split(',')[1];
 });
 await find('title').fill('Synthetic issue');await find('location').fill('Beta report form');
 await find('description').fill('First step\nWhat happened and what I expected.');
 await find('links').fill('https://example.test/fixture#notes');
 await find('screenshots').setInputFiles({name:'private-name.png',mimeType:'image/png',buffer:Buffer.from(img,'base64')});
 await find('clip').setInputFiles(clip);
 await review.click();
 await f.getByRole('heading',{name:'What the ZIP will contain'}).waitFor();
 await f.getByText('https://example.test/fixture#notes',{exact:true}).waitFor();
 assert.equal(await f.locator('img').count(),1);assert.equal(await f.locator('video').count(),1);
 assert.equal(await download.isDisabled(),true);
 await find('checkedShare').check();
 await find('description').fill('Edited before sending');
 assert.equal(await download.isVisible(),false);
 await review.click();
 await f.getByRole('heading',{name:'What the ZIP will contain'}).waitFor();
 assert.equal(await download.isDisabled(),true);
 await find('checkedShare').check();
 const [event]=await Promise.all([page.waitForEvent('download'),download.click()]);
 const bytes=await fs.readFile(await event.path()),entries=readStoredZip(bytes);
 assert.deepEqual([...entries.keys()],['report.json','screenshot-1.png','clip-1.webm']);
 assert.equal(entries.get('screenshot-1.png').toString('base64'),img);
 assert.deepEqual(entries.get('clip-1.webm'),await fs.readFile(clip));
 const manifest=JSON.parse(entries.get('report.json'));
 assert.equal(manifest.description,'Edited before sending');
 assert.equal(manifest.links[0],'https://example.test/fixture#notes');
 assert.equal(manifest.attachments[1].seconds>0,true);
 assert.doesNotMatch(JSON.stringify(manifest),/private-name|fixture-video/);
 assert.deepEqual(away,[]);
 assert.deepEqual(errors,[]);
 assert.equal(await page.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
 await page.evaluate(()=>go('Adventure','Guide'));await open();
 assert.equal(await find('title').inputValue(),'');
 assert.equal(await find('screenshots').evaluate(el=>el.files.length),0);
 assert.equal(await download.isVisible(),false);
}
(async()=>{
 const server=createServer(),tmp=await fs.mkdtemp(path.join(os.tmpdir(),'v5-report-fixture-')),clip=path.join(tmp,'fixture-video.webm');
 let browser;
 try{
  execFileSync('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','color=c=blue:s=64x64:d=1','-an','-c:v','libvpx','-pix_fmt','yuv420p',clip]);
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  browser=await chromium.launch();
  for(const [width,height] of [[390,844],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height},acceptDownloads:true});page.setDefaultTimeout(10000);
   try{await workflow(page,'http://127.0.0.1:'+server.address().port,clip);console.log(width+'px: screenshot, video, link, notes, reviewed ZIP and draft cleanup passed')}
   finally{await page.close()}
  }
 }finally{await browser?.close();server.close();await fs.rm(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
