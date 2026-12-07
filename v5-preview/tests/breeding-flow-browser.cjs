const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);
  await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>go('Workshop','Breeding'));
  const flow=page.locator('[data-guided-breed-flow]');
  const picker=flow.getByRole('combobox',{name:'Jump to breeding step'});
  await flow.getByText('Step 1 / 31',{exact:true}).waitFor();
  a.equal(await page.getByRole('button',{name:'View',exact:true}).count(),0);
  a.equal(await flow.locator('[data-v5-option-search]').count(),0,'The step picker needs no second search box');
  a.equal(await flow.locator('[data-breed-parent]').count(),2);
  a.equal(await flow.locator('[data-breed-offspring]').count(),1);
  a.equal(await flow.locator('[data-breed-stat]').count(),18);
  const colors=await flow.evaluate(root=>[
   root.querySelector('[data-breed-parent="A"] [data-breed-stat="0"]').style.getPropertyValue('--breed-ink'),
   root.querySelector('[data-breed-parent="A"] .breed-flow-held').style.getPropertyValue('--breed-ink'),
   root.querySelector('[data-breed-parent="B"] [data-breed-stat="0"]').style.getPropertyValue('--breed-ink'),
   root.querySelector('[data-breed-parent="B"] .breed-flow-held').style.getPropertyValue('--breed-ink')]);
  a.deepEqual(colors,['#465365','#087c91','#147d52','#147d52'],'Everstone is cyan; HP Power Weight matches the HP cell');
  const last=await picker.locator('option').count(),node=await picker.elementHandle();
  a.equal(last,31);
  await picker.selectOption(String(last-1));
  await flow.getByText('Step 31 / 31',{exact:true}).waitFor();
  a.equal(await node.evaluate(el=>el.isConnected),true);
  a.equal(await page.evaluate(()=>sub),'Breeding');
  a.match(await flow.innerText(),/Keep the final offspring/);
  a.equal(await flow.getByRole('button',{name:'Next',exact:true}).isDisabled(),true);
  await flow.getByRole('button',{name:/Use offspring from Step/}).first().click();
  a.notEqual(await picker.inputValue(),String(last-1));
  a.equal(await page.evaluate(()=>sub),'Breeding');
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const target=page.getByText('Edit target & costs',{exact:true});
  await target.click();
  const f=page.locator('form[data-vform="breed"]');
  await f.locator('[name="family"]').selectOption('special');
  await f.getByRole('button',{name:'Generate pairing plan',exact:true}).click();
  a.equal(await flow.count(),0);
  a.match(await page.locator('#content').innerText(),/Special breeding case/);
  a.deepEqual(errors,[]);
  console.log('Breeding flow passed '+width+'px');
  await page.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
