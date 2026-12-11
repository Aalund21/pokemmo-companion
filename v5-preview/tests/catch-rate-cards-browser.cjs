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
 a.equal(await page.locator('[data-v5-shiny-tier="7"]').innerText(),'Shiny tier 7 · 2026');
 a.match(await page.locator('[data-v5-odds-reference]').innerText(),/1 in 30,000 per eligible Pokémon/);
 const get=()=>page.locator('[data-v5-catch-rate]'),out=()=>get().locator('[data-v5-catch-results]'),calc=()=>get().getByRole('button',{name:'Compare balls'}).click();
 await get().locator(':scope > summary').click();
 a.match(await get().locator('[data-v5-catch-base]').innerText(),/255 \/ 255/);
 const guide=get().locator('[data-v5-catch-guidance]');
 a.equal(await guide.evaluate(el=>el.open),false);
 await guide.locator(':scope > summary').click();
 a.match(await guide.innerText(),/Dive Ball:.*surfing, diving or fishing/s);
 a.match(await guide.innerText(),/Net Ball requires a Water- or Bug-type target; the listed types do not match/);
 a.match(await guide.innerText(),/Safari or catching contest/);
 a.equal(await get().locator('form[data-v5-catch-calc]').count(),1);
 await guide.locator(':scope > summary').click();
 await get().locator('[name=encounter]').selectOption('wild');await calc();
 const rows=()=>out().locator('[data-v5-catch-ball]');
 a.match(await out().innerText(),/Estimated chance per throw · turn 1/);
 a.match(await rows().first().innerText(),/Ultra Ball.*66\.7%/s);
 a.match(await rows().last().innerText(),/Timer Ball.*33\.3%/s);
 a.match(await out().innerText(),/Quick Ball has an opening-turn bonus.*not ranked/);
 const turns=out().locator('[data-v5-catch-milestones]');
 await turns.getByText('Compare turns',{exact:true}).click();
 a.match(await turns.innerText(),/Turn 1 · Ultra Ball\s+66\.7%.*Turn 5 · Timer Ball\s+73\.3%.*Turn 11 · Timer Ball\s+Model ceiling/s);
 await get().getByLabel('Throw on turn').fill('5');
 a.equal(await rows().count(),0);
 await calc();
 a.match(await rows().first().innerText(),/Timer Ball.*73\.3%/s);
 a.match(await out().innerText(),/Estimated chance per throw · turn 5/);
 await get().getByLabel('Throw on turn').fill('11');
 await calc();
 a.match(await rows().first().innerText(),/Timer Ball.*×4.*Model ceiling/s);
 a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await get().locator('[name=hp]').fill('1');await get().locator('[name=status]').selectOption('sleep');
 a.doesNotMatch(await out().innerText(),/33\.3%/);
 await calc();a.match(await out().innerText(),/Model ceiling · not guaranteed/);
 await get().locator('[name=encounter]').selectOption('special');await calc();a.match(await out().innerText(),/not modeled/);a.equal(await rows().count(),0);
 await page.evaluate(()=>go('Adventure','Official Dex'));
 a.match(await get().locator(':scope > summary').innerText(),/255 \/ 255/);
 await page.evaluate(()=>go('Workshop','Hunting resources'));
 const huntGuide=page.locator('[data-v5-catch-guidance]');
 a.equal(await huntGuide.count(),1);
 await huntGuide.locator(':scope > summary').click();
 a.match(await huntGuide.innerText(),/Timer Ball:.*turn 5.*turn 11/s);
 a.match(await huntGuide.innerText(),/Safari or catching contest/);
 a.equal(await huntGuide.locator('form,input,select').count(),0);
 a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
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
