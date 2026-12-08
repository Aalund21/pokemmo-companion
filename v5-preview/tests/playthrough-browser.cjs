/* Browser regression for Issue #5. Uses only a local server and synthetic profiles. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');

async function workflow(page,origin){
 const problems=[];
 page.on('pageerror',e=>problems.push(e.message));
 page.on('dialog',async d=>{
  if(d.type()==='prompt'&&d.message()==='Trainer name')await d.accept('Synthetic second character');
  else {problems.push(d.message());await d.dismiss()}
 });
 await page.goto(origin,{waitUntil:'load'});
 const open=tab=>page.evaluate(tab=>go('Adventure',tab),tab);
 const form=key=>page.locator('form[data-challenge="'+key+'"]');
 const submit=key=>form(key).locator('button[type=submit]').click();
 const visible=text=>page.getByText(text,{exact:true}).waitFor();
 const chooseArea=async id=>{
  await form('area').locator('[name=area]').selectOption(id);
  await submit('area');
  assert.equal(await form('area').locator('[name=area]').inputValue(),id);
 };
 await open('Playthrough');
 await form('new').locator('[name=catchMode]').selectOption('area');
 await form('new').locator('[name=at]').fill('2025-01-01T00:00');
 await submit('new');
 await chooseArea('kanto:route-1');
 await visible('Encounter progression pending');
 assert.equal(await form('exception').locator('option[value=coverage]').textContent(),'Encounter coverage');

 // The atlas must not fabricate an exit route just because one was requested.
 await open('Map atlas');
 const imp=page.locator('form[data-atlas-form="import"]');
 const png=await page.evaluate(()=>{
  const c=document.createElement('canvas');
  c.width=96;c.height=32;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#a8b59c';ctx.fillRect(0,0,c.width,c.height);
  return c.toDataURL('image/png').split(',')[1];
 });
 await imp.locator('[name=title]').fill('Synthetic route test');
 await imp.locator('[name=region]').selectOption('Kanto');
 await imp.locator('[name=source]').fill('Synthetic test; not gameplay geometry');
 await imp.locator('[name=image]').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await imp.locator('button[type=submit]').click();
 const finder=page.locator('form[data-atlas-form="challengeFind"]');
 await finder.evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 await finder.getByRole('checkbox').check();
 await finder.getByRole('button',{name:'Calculate next objective or exit'}).click();
 await visible('Confirm current position on a reviewed grid');
 await open('Playthrough');

 await form('exception').locator('[name=key]').selectOption('coverage');
 await form('exception').locator('[name=reason]').fill('Synthetic waiver on Kanto Route 1');
 await form('exception').locator('[name=at]').fill('2025-01-02T00:00');
 await form('exception').getByRole('checkbox').check();
 await submit('exception');
 await visible('Encounter rules satisfied');
 await visible('Exception: coverage · Synthetic waiver on Kanto Route 1');

 await chooseArea('unova:route-1');
 await visible('Encounter progression pending');
 assert.equal(await page.getByText('Exception: coverage · Synthetic waiver on Kanto Route 1',{exact:true}).count(),0);
 await chooseArea('kanto:route-1');
 await form('rules').locator('[name=mode]').selectOption('collector');
 await form('rules').locator('[name=shinyMode]').selectOption('team');
 await submit('rules');
 assert.equal(await form('rules').locator('[name=mode]').inputValue(),'collector');
 await visible('Encounter rules satisfied');

 // Review an entire synthetic party; trade permission is not implied by a shiny flag.
 await page.getByText(/^Party review or eligibility pending/).waitFor();
 const party=form('party');
 await party.locator('[name=species0]').selectOption('25');
 await party.locator('[name=variant0]').selectOption('shiny');
 await party.locator('[name=origin0]').selectOption('trade');
 await party.locator('[name=stage0]').selectOption('original');
 await party.locator('[name=at]').fill('2025-01-03T00:00');
 await party.getByRole('checkbox').check();
 await submit('party');
 await visible('Slot 1 · Pikachu · Does not qualify');
 await form('rules').locator('[name=allowTrade]').check();
 await submit('rules');
 await visible('Slot 1 · Pikachu · Eligible');

 const profile=page.getByRole('combobox',{name:'Character profile'});
 const settings=()=>page.locator('#nav').getByRole('button',{name:/Settings/}).click();
 await settings();
 const original=await profile.inputValue();
 await page.getByRole('button',{name:'+ Trainer',exact:true}).click();
 assert.notEqual(await profile.inputValue(),original);
 await open('Playthrough');
 await form('new').waitFor();
 await settings();await profile.selectOption(original);
 await open('Playthrough');
 await visible('Exception: coverage · Synthetic waiver on Kanto Route 1');
 assert.equal(await form('rules').locator('[name=mode]').inputValue(),'collector');

 await page.reload();
 await open('Playthrough');
 await visible('Exception: coverage · Synthetic waiver on Kanto Route 1');
 assert.equal(await form('rules').locator('[name=mode]').inputValue(),'collector');
 await visible('Slot 1 · Pikachu · Eligible');
 assert.deepEqual(problems,[]);
}

const server=createServer();
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try {
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const page=await browser.newPage({viewport});
   page.setDefaultTimeout(10000);
   try{await workflow(page,origin);console.log('Playthrough browser regression passed at '+viewport.width+' × '+viewport.height)}
   finally{await page.close()}
  }
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
