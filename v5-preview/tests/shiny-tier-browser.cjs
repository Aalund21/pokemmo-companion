/* Local synthetic browser regression. Run with playwright installed. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function verify(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);
 await page.evaluate(()=>{
  v5Owner=state.current;
  v5Loaded.species={data:[{id:448,name:'Lucario',types:['Fighting','Steel'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[]}]};
  V().ui.referenceV5={kind:'species',q:'',page:0,filter:'all',selected:448};
  go('Adventure','Linked reference');
 });
 const badge=page.locator('[data-v5-shiny-tier="0"]');
 assert.equal(await badge.innerText(),'Shiny tier 0 · 2026');
 await page.evaluate(()=>go('Adventure','Official Dex'));
 assert.equal(await badge.innerText(),'Shiny tier 0 · 2026');
 await page.evaluate(()=>go('Workshop','Hunting resources'));
 await page.getByLabel('Pokémon name',{exact:true}).fill('Shedinja');
 assert.equal(await badge.innerText(),'Shiny tier 0 · 2026');
 await page.getByLabel('Pokémon name',{exact:true}).fill('Mewtwo');
 assert.match(await page.locator('#v5-shiny-tier-result').innerText(),/tier not listed/);
 await page.evaluate(()=>{
  V().drafts.eventHubV5={victories:[],raids:[],reports:[
   {id:'synthetic-alpha',kind:'Alpha',label:'Ariados',region:'Johto',area:'Synthetic area',channel:null,observedAt:Date.now(),spawnAt:null,durationMinutes:null,expiresAt:null,endedAt:null,source:'local player report'},
   {id:'synthetic-swarm',kind:'Swarm',label:'Lucario',region:'Sinnoh',area:'Synthetic area',channel:null,observedAt:Date.now(),spawnAt:null,durationMinutes:null,expiresAt:null,endedAt:null,source:'local player report'}
  ]};
  go('World','Community callouts');
 });
 assert.equal(await page.locator('[data-v5-shiny-tier="4"]').innerText(),'Species tier 4 · 2026');
 assert.equal(await badge.innerText(),'Shiny tier 0 · 2026');
 assert.match(await page.locator('#content textarea').first().inputValue(),/Expiry unknown/);
 assert.doesNotMatch(await page.locator('#content textarea').first().inputValue(),/Shiny tier/);
 await page.evaluate(()=>go('Dashboard','Reviewed events'));
 assert.equal(await page.locator('[data-v5-shiny-tier="4"]').innerText(),'Species tier 4 · 2026');
 assert.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(10000);
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  try{await verify(page,origin);console.log(width+' px shiny tier cards, hunts and callouts passed')}finally{await page.close()}
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
