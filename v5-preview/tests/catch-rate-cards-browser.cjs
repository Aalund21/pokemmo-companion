const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function check(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);
 await page.evaluate(()=>{
  v5Owner=state.current;
  v5Loaded.species={data:[{id:273,name:'Seedot',types:['Grass'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[],catch_rate:255}]};
  V().ui.referenceV5={kind:'species',q:'',page:0,filter:'all',selected:273};
  go('Adventure','Linked reference');
 });
 const get=()=>page.locator('[data-v5-catch-rate]'),out=()=>get().locator('[data-v5-catch-results]'),calc=()=>get().getByRole('button',{name:'Compare basic balls'}).click();
 await get().locator('summary').click();
 a.match(await get().locator('[data-v5-catch-base]').innerText(),/255 \/ 255/);
 await get().locator('[name=encounter]').selectOption('wild');await calc();
 a.match(await out().innerText(),/Poké Ball\s+33\.3%.*Great Ball\s+49\.8%.*Ultra Ball\s+66\.7%/s);
 await get().locator('[name=hp]').fill('1');await get().locator('[name=status]').selectOption('sleep');
 a.doesNotMatch(await out().innerText(),/33\.3%/);
 await calc();a.match(await out().innerText(),/Model ceiling · not guaranteed/);
 await get().locator('[name=encounter]').selectOption('special');await calc();a.match(await out().innerText(),/not modeled/);
 await page.evaluate(()=>go('Adventure','Official Dex'));
 a.match(await get().locator('summary').innerText(),/255 \/ 255/);
 a.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const p=await b.newPage({viewport:{width,height:880}});p.setDefaultTimeout(10000);
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  try{await check(p,origin);console.log(width+' px Pokémon catch rate UI passed')}finally{await p.close()}
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
