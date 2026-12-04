'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.env.V5_TEST_ROOT||path.join(__dirname,'..'));
const server=http.createServer(async(req,res)=>{
 const name=new URL(req.url,'http://127.0.0.1').pathname.replace(/^\//,'')||'index.html';
 if(!/^[a-zA-Z0-9.-]+$/.test(name)){res.writeHead(404).end();return;}
 try{
  const data=await fs.readFile(path.join(root,name));
  res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':'text/html','Cache-Control':'no-store'}).end(data);
 }catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const page=await browser.newPage({viewport});page.setDefaultTimeout(10000);
   try{
    await page.goto(origin);
    await page.evaluate(()=>go('Adventure','Map connections'));
    const form=page.locator('form[data-pathgraph="find"]');
    await form.locator('[name=from]').selectOption({label:'Unova · Route 8'});
    await form.locator('[name=to]').selectOption({label:'Unova · Tubeline Bridge'});
    await form.getByRole('button',{name:'Find connected areas'}).click();
    for(let i=0;i<2;i++){
     await page.getByRole('heading',{name:'Available options (0)',exact:true}).waitFor();
     assert.match(await page.locator('#content').innerText(),/Locked \/ unconfirmed options \([1-9]/);
     assert.match(await page.locator('#content').innerText(),/Connection requirements not reviewed/);
     assert.equal(await form.locator('[name=from] option:checked').textContent(),'Unova · Route 8');
     assert.equal(await form.locator('[name=to] option:checked').textContent(),'Unova · Tubeline Bridge');
     if(!i)await page.reload();
    }
    console.log(viewport.width+'px: Route 8 unreviewed access and selected areas retained after reload');
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());
