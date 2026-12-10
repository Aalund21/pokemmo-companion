/* Local Chromium regression for region-specific encounter observations. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');

async function verify(page,origin){
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(origin);
 await page.evaluate(()=>{
  const at=Date.now()-60000;
  V().drafts.rotationsObservedV5={
   rows:[{site:'altering-cave',area:'Historical fixture',label:'Synthetic prior type',
    slot:'unknown',at,resetAt:Date.now()+1800000},{site:'great-marsh',area:'Great Marsh (Area 1)',label:'Synthetic previous Safari',slot:'1',at:at-1000,resetAt:null},{site:'great-marsh',area:'Great Marsh (Area 1)',label:'Synthetic replacement Safari',slot:'1',at,resetAt:null}],
   calc:{base:'',bonus:30,encounters:1000}
  };
  go('Adventure','Rotating encounters');
 });
 await page.getByText('Add rotation sighting',{exact:true}).click();
 await page.getByText('Rotation history & reference',{exact:true}).click();
 const form=page.locator('form[data-rotation-evidence="observe"]');
 const choose=form.locator('[name=site]');
 assert.equal(await choose.locator('option[value="altering-cave"]').count(),0);
 await page.getByText('Altering Cave (region not recorded) · Historical fixture',{exact:true}).waitFor();
 const history=page.getByText('Region not recorded — historical only',{exact:true});
 await history.waitFor();
 for(const region of ['kanto','hoenn']){
  await choose.selectOption(region+'-altering-cave');
  await form.locator('[name=area]').fill('Synthetic area');
  await form.locator('[name=label]').fill('Synthetic type');
  await form.locator('[name=confirmed]').check();
  await form.getByRole('button',{name:'Save observation'}).click();
 }
 for(const region of ['Kanto','Hoenn'])
  await page.getByText('Altering Cave · '+region+' · Synthetic area',{exact:true}).waitFor();
 await page.getByRole('link',{name:/Official Shiny Wars 2026 encounter update/}).waitFor();
 await page.getByText('Safari historical candidates',{exact:true}).click();
 await page.getByText('Great Marsh · Sinnoh · Great Marsh (Area 1) — 2 historical candidates',{exact:true}).click();
 await page.getByText('Synthetic previous Safari',{exact:true}).waitFor();
 await page.getByText('Synthetic replacement Safari',{exact:true}).last().waitFor();
 assert.match(await page.getByText(/semi-random daily spawns/).textContent(),/Sky Pillar 2F and 4F/);
 assert.equal(await page.evaluate(()=>schedules41().filter(r=>r.id.startsWith('rotation:')).length),0);
 await page.reload();
 await page.getByText('Altering Cave · Kanto · Synthetic area',{exact:true}).waitFor();
 await page.getByText('Altering Cave · Hoenn · Synthetic area',{exact:true}).waitFor();
 await history.waitFor();
 assert.deepEqual(errors,[]);
}
(async()=>{
 const server=createServer();
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 let browser;
 try {
  browser=await chromium.launch();
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const page=await browser.newPage({viewport});
   page.setDefaultTimeout(10000);
   try{await verify(page,'http://127.0.0.1:'+server.address().port);console.log(viewport.width+'px: both regions persist, historical note creates no reminder')}
   finally{await page.close()}
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
