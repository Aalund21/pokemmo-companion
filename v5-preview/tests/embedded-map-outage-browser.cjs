/* Actual focused map hosts, synthetic service outages and source metadata only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
async function testEmbeddedOutage(browser){
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),base='http://127.0.0.1:9876',release='a'.repeat(64),calls=[],errors=[];
  let outage=503,finishTimeout=null;
  await page.clock.install();
  await page.addInitScript(()=>{if(new URL(location.href).searchParams.get('offline')==='1')Object.defineProperty(navigator,'onLine',{configurable:true,value:false})});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(base+'/**',async r=>{
   const u=new URL(r.request().url()),p=u.pathname;calls.push(p+u.search);
   if(p==='/fixture'){
    const region=u.searchParams.get('region'),mode=u.searchParams.get('mode');
    return r.fulfill({contentType:'text/html',body:'<!doctype html><iframe style="width:100%;height:420px" src="/unova-local-review.html?region='+region+'&amp;area=Fixture+Town&amp;'+(mode==='guide'?'guide=1':'map=1&amp;report=1')+(u.searchParams.get('offline')==='1'?'&amp;offline=1':'')+'"></iframe>'});
   }
   if(p==='/unova-local-review.html')return r.fulfill({contentType:'text/html',body:read('unova-local-review.html')});
   if(/^\/v5-[a-z-]+\.js$/.test(p)&&fs.existsSync(path.join(__dirname,'..',p.slice(1))))return r.fulfill({contentType:'text/javascript',body:read(p.slice(1))});
   if(p==='/api/map-npc-references')return r.fulfill({json:{}});
   if(outage&&(p.startsWith('/api/incremental-map/')||p.startsWith('/api/unova-map/'))){
    if(outage==='offline')return r.abort('internetdisconnected');
    if(outage==='online-error')return r.abort('failed');
    if(outage==='timeout'){await new Promise(resolve=>{finishTimeout=resolve});return r.abort().catch(()=>{})}
    return r.fulfill({status:outage,json:{}});
   }
   if(p==='/api/incremental-map/v1/current/BPRE')return r.fulfill({json:{schema:1,release,region:'BPRE',payload:{unit:1,names:{'1':'Fixture Town','2':'Unrelated Town'},groups:{}}}});
   if(p==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['BPRE','BPEE','CPUE','IPKE']}});
   if(p==='/api/incremental-map/v1/regions/BPRE/sections/1')return r.fulfill({json:{schema:1,release,region:'BPRE',sectionId:'1',payload:{region:'BPRE',sectionId:'1',section:{bounds:[0,0,10,10],cells:[],markers:[]},images:{}}}});
   if(p==='/api/unova-map/current/release')return r.fulfill({json:{release}});
   if(p==='/api/unova-map/current/catalog')return r.fulfill({json:{version:'v122',release,areas:[{name:'Fixture Town',views:[{label:'Outdoor',kind:'native',zone:1,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]}]}],regional:[]}});
   if(p==='/api/unova-map/current/image/0')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="green"/></svg>'});
   return r.fulfill({status:503,json:{}});
  });
  const count=()=>calls.filter(p=>p.startsWith('/api/incremental-map/')||p.startsWith('/api/unova-map/')).length;
  // Standalone direct area links must offer a retry for that same area,
  // not make the player return to the region overview and find it again.
  for(const failed of [503,'online-error']){
   outage=failed;await page.goto(base+'/unova-local-review.html?region=Unova&area=Fixture+Town');
   const retry=page.getByRole('button',{name:'Retry Fixture Town',exact:true});
   await retry.waitFor({timeout:10000});const before=count();
   await page.clock.runFor(31000);assert.equal(count(),before,'standalone recovery waits for an explicit retry');
   outage=0;await retry.click();
   await page.locator('#hostedAreaViewport').waitFor({timeout:10000});
   await page.getByRole('heading',{name:'Fixture Town',exact:true}).waitFor();
   assert.ok(count()>before);assert.equal(await retry.count(),0);
  }
  outage=503;await page.goto(base+'/unova-local-review.html?region=Unova&area=Fixture+Town');
  await page.getByRole('button',{name:'Retry Fixture Town',exact:true}).waitFor();
  await page.locator('#mapOptions').evaluate(e=>e.open=true);
  await page.getByRole('button',{name:'Open hosted map',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Retry Fixture Town',exact:true}).count(),0,'leaving the requested map clears the retry');
  outage=403;await page.goto(base+'/unova-local-review.html?region=Unova&area=Fixture+Town');
  await page.getByText(/Unova map access is limited/).waitFor({timeout:10000});
  assert.equal(await page.getByRole('button',{name:'Retry Fixture Town',exact:true}).count(),0);
  for(const [region,mode] of [['Unova','guide'],['Kanto','guide'],['Unova','report'],['Kanto','report']]){
   outage=503;const before=calls.length;
   await page.goto(base+'/fixture?region='+region+'&mode='+mode);
   const inner=page.frameLocator('iframe'),status=inner.locator('#status');
   await inner.getByText(/Area map unavailable|Native area preview unavailable/i).waitFor();
   assert.equal(await inner.locator('[data-guide-reference-path],[data-guide-objective-pin],#hostedAreaViewport,[data-sighting-ready]').count(),0);
   assert.equal(await inner.locator('#worldMapStage').count(),0);
   const initial=count();
   // A hidden focused map must not poll. When visible again, one
   // unsuccessful retry keeps the panel empty until the source returns.
   await inner.locator('body').evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,value:true}));
   await page.clock.runFor(31000);assert.equal(count(),initial);
   // The first unavailable message is already visible. Wake the pending
   // map immediately on return to the app, then wait for the second attempt
   // to replace the prior message before restoring the source.
   await status.evaluate(el=>{window.previousOutageText=el.firstChild});
   await inner.locator('body').evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));document.dispatchEvent(new Event('visibilitychange'))});
   await page.waitForFunction(()=>{const win=document.querySelector('iframe')?.contentWindow;return win?.previousOutageText&&!win.previousOutageText.isConnected&&/Area map unavailable|Native area preview unavailable/i.test(win.document.getElementById('status')?.textContent)});
   await inner.getByText(/Area map unavailable|Native area preview unavailable/i).waitFor();
   assert.ok(count()>initial);assert.equal(await inner.locator('#worldMapStage').count(),0);
   outage=0;await page.clock.runFor(31000);
   if(region==='Unova')await inner.locator('#hostedAreaViewport').waitFor({timeout:10000});
   else await inner.getByRole('heading',{name:'Fixture Town · 1',includeHidden:true}).waitFor({state:'attached',timeout:10000}).catch(async e=>{console.error(region,mode,await status.innerText(),await inner.locator('body').innerText(),calls.slice(before));throw e});
   assert.ok(count()>initial);
   if(region==='Kanto')assert.equal(calls.slice(before).some(p=>p.startsWith('/api/private-region-pack/')),false,'focused outage must not download the whole regional pack');
   assert.equal(calls.slice(before).some(p=>p.includes('/sections/2')),false);
   await page.locator('iframe').evaluate(f=>f.remove());
   const disposed=count();await page.clock.runFor(61000);assert.equal(count(),disposed,'removed embeds stop retrying');
  }
  for(const [region,mode,outageKind] of [['Unova','guide','offline'],['Kanto','report','offline'],['Kanto','guide','timeout'],['Unova','report','timeout']]){
   outage=outageKind;const before=count();
   await page.goto(base+'/fixture?region='+region+'&mode='+mode+(outageKind==='offline'?'&offline=1':''));
   const inner=page.frameLocator('iframe');
   if(outageKind==='timeout'){
    for(let i=0;i<1000&&!finishTimeout;i++)await new Promise(resolve=>setTimeout(resolve,10));assert.ok(finishTimeout,'timed-out fixture received initial request');
    await page.clock.runFor(31000);finishTimeout();finishTimeout=null;
   }
   await inner.getByText(/Area map unavailable|Native area preview unavailable/i).waitFor({timeout:10000});
   const failed=count();assert.ok(failed>before);
   if(outageKind==='offline'){
    await page.clock.runFor(61000);assert.equal(count(),failed,'no requests while the device remains offline');
    outage=0;
    await inner.locator('body').evaluate(()=>{Object.defineProperty(navigator,'onLine',{configurable:true,value:true});window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('online'))});
   }else{outage=0;await page.clock.runFor(31000);}
   if(region==='Unova')await inner.locator('#hostedAreaViewport').waitFor({timeout:10000});
   else await inner.getByRole('heading',{name:'Fixture Town · 1',includeHidden:true}).waitFor({state:'attached',timeout:10000});
   assert.ok(count()>failed,'offline or timed-out focused source recovers when available');
   await page.locator('iframe').evaluate(f=>f.remove());
  }
  // Unmount a pending retry, not merely a successful map watcher.
  outage=503;await page.goto(base+'/fixture?region=Kanto&mode=guide');
  await page.frameLocator('iframe').getByText(/Area map unavailable/i).waitFor();
  await page.locator('iframe').evaluate(f=>f.remove());
  const pendingDisposed=count();await page.clock.runFor(61000);assert.equal(count(),pendingDisposed);
  for(const [region,code] of [['Kanto',403],['Unova',403],['Kanto',429],['Unova',401],['Kanto','online-error'],['Unova','online-error']]){
   outage=code;await page.goto(base+'/fixture?region='+region+'&mode=guide');
   const inner=page.frameLocator('iframe');
   await inner.getByText(/Area map unavailable|Map access is limited/i).waitFor();
   const before=count();outage=0;
   await inner.locator('body').evaluate(()=>{window.dispatchEvent(new Event('online'));document.dispatchEvent(new Event('visibilitychange'))});
   await page.clock.runFor(61000);
   assert.equal(count(),before,'permission and unclassified online errors must not be automatically retried');
  }
  assert.deepEqual(errors,[]);await page.close();console.log('Focused Guide/report service, offline and timeout recovery and permission safeguards passed at '+width+'px');
 }
}
module.exports=testEmbeddedOutage;
if(require.main===module)(async()=>{const browser=await chromium.launch();try{await testEmbeddedOutage(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
