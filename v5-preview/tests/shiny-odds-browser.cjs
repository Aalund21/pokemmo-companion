const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function check(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>{
  v5Owner=state.current;V().ui.externalArtworkV5=false;
  v5Loaded.species={data:[{id:448,name:'Lucario',types:['Fighting','Steel'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[]}]};
  V().ui.referenceV5={kind:'species',q:'',page:0,filter:'all',selected:448};
  go('Adventure','Linked reference');
 });
 const reference=page.locator('#content [data-v5-odds-reference]');
 assert.match(await reference.innerText(),/1 in 30,000 per eligible Pokémon/);
 assert.match(await reference.innerText(),/Not a species availability check/);
 await page.evaluate(()=>go('Adventure','Official Dex'));
 assert.match(await page.locator('[data-v5-odds-reference]').innerText(),/Not a species availability check/);
 await page.evaluate(()=>go('Workshop','Hunting resources'));
 const f=page.locator('#content form[data-v5-shiny-odds]'),out=f.locator('[data-v5-shiny-estimate]'),run=()=>f.getByRole('button',{name:'Calculate shiny odds'}).click();
 assert.equal(await f.locator('[name=targets]').isDisabled(),true);
 await run();assert.match(await out.innerText(),/1 in 30,000.*1,000 target checks/s);
 await f.locator('[name=method]').selectOption('sweet');
 assert.equal(await f.locator('[name=targets]').isDisabled(),false);
 await f.locator('[name=targets]').fill('5');
 await run();assert.match(await out.innerText(),/5,000 target checks/);
 await f.locator('[name=variant]').selectOption('secret');
 assert.equal(await out.innerText(),'');
 await run();assert.match(await out.innerText(),/cannot newly roll a Secret Shiny/);
 await f.locator('[name=method]').selectOption('natural');
 await f.locator('[name=boost]').selectOption('both');
 await run();assert.match(await out.innerText(),/About 1 in 384,000/);
 await f.locator('[name=battles]').fill('2000');assert.equal(await out.innerText(),'');
 await run();assert.match(await out.innerText(),/10,000 target checks/);
 await f.locator('[name=boost]').selectOption('other');
 await run();assert.match(await out.innerText(),/not modeled/);
 await f.locator('[name=method]').selectOption('other');assert.equal(await f.locator('[name=targets]').isDisabled(),true);
 await run();assert.match(await out.innerText(),/no verified rate/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const p=await b.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});p.setDefaultTimeout(10000);
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  try{await check(p,origin);console.log(width+' px shiny rates and hunt UX passed')}finally{await p.close()}
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
