/* Local Route Library form regression using only bundled data and synthetic progress. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
async function workflow(page,origin){
 const errors=[],dialogs=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss()});
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await page.goto(origin+'/');
 await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>go('Adventure','Route library'));
 const field=page.locator('[data-library-itemaccess]'),travel=page.locator('[data-library-travel]');
 const open=f=>f.evaluate(x=>{for(let d=x.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 const submit=async f=>{await open(f);await f.locator('button[type=submit]').click();await open(f)};
 const result=f=>f.locator('xpath=following-sibling::p[1]').innerText();
 await open(field);
 await field.locator('[name=region]').selectOption('Unova');
 await field.locator('[name=query]').fill('Route 18');
 await field.locator('[name=evaluate]').check();
 await field.locator('[name=filter]').selectOption('missing');
 await submit(field);
 const revive=field.locator('xpath=ancestor::details[1]').locator('.vrow').filter({hasText:'Max Revive · Unova · Route 18'});
 assert.match(await revive.innerText(),/Listed field access missing.*Strength/);
 await field.getByRole('checkbox',{name:'Strength',exact:true}).check();
 await field.locator('[name=filter]').selectOption('met');await submit(field);
 assert.match(await revive.innerText(),/Listed field access met.*Strength/);
 assert.deepEqual(await page.evaluate(()=>V().ui.routeLibraryV5.itemAccess.available),['Strength']);
 await open(travel);
 await travel.locator('[name=from]').selectOption('johto:blackthorn-city');
 await travel.locator('[name=to]').selectOption('johto:dragon-s-den');
 await travel.locator('[name=strict]').check();
 await travel.getByRole('checkbox',{name:'Surf',exact:true}).check();
 await submit(travel);assert.match(await result(travel),/^No sourced chain/);
 const refresh=done=>page.evaluate(done=>{
  const k=JSON.stringify(['johto:blackthorn-city','trainers','npc:johto:blackthorn-city:gym-leader-clair']);
  V().routeChecksV5[k]=done;rerender();
 },done);
 await refresh(true);await open(travel);
 assert.match(await result(travel),/^Source-listed chain/);
 assert.equal(await travel.getByRole('checkbox',{name:'Clair defeated (recorded trainer completion)',exact:true}).isDisabled(),true);
 await submit(travel);
 assert.deepEqual(await page.evaluate(()=>V().ui.routeLibraryV5.travel.available),['Surf']);
 await refresh(false);await open(travel);
 assert.match(await result(travel),/^No sourced chain/);
 await travel.locator('[name=to]').evaluate(el=>{el.add(new Option('Unknown area','synthetic:missing'));el.value='synthetic:missing'});
 await travel.locator('button[type=submit]').click();
 assert.equal(dialogs.length,1);
 assert.equal(await page.evaluate(()=>V().ui.routeLibraryV5.travel.to),'johto:dragon-s-den');
 assert.deepEqual(errors,[]);
}
const server=createServer();
(async()=>{
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [390,1280]){
   const page=await browser.newPage({viewport:{width,height:844}});page.setDefaultTimeout(10000);
   try{await workflow(page,'http://127.0.0.1:'+server.address().port);console.log('Route Library form regression passed at '+width+'px')}finally{await page.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
