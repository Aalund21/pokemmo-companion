const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
async function check(page,origin){
 const problems=[];page.on('pageerror',e=>problems.push(e.message));
 await page.goto(origin);
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const dialog=page.getByRole('dialog',{name:'Quick reference search'}),query=dialog.getByLabel('Search references'),launch=page.getByRole('button',{name:'Quick search',exact:true});
 await page.keyboard.press('Control+k');await dialog.waitFor();
 assert.match(await dialog.getByRole('status').innerText(),/only loaded references/);
 await query.fill('Kanto Route 6');
 await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
 await page.waitForFunction(()=>V().ui.routeLibraryV5?.id==='kanto:route-6');
 await launch.click();
 await query.fill('Joey Route 30');
 await dialog.getByRole('button',{name:/Youngster Joey/}).click();
 await page.waitForFunction(()=>V().ui.routeLibraryV5?.id==='johto:route-30'&&V().ui.routeLibraryV5?.prepTrainer);
 assert.match(await page.locator('#content').innerText(),/Youngster Joey/);
 await page.evaluate(()=>{
  v5Owner=state.current;
  v5Loaded.species={data:[{id:448,name:'Lucario',types:['Fighting','Steel'],obtainable:true,stats:{},abilities:[],egg_groups:[],moves:[],locations:[]}]};
  v5Loaded.moves={data:[{id:57,name:'Surf',type:'Water',skill_damage_type:'Special'}]};
  v5Loaded.items={data:[{id:9,name:'Surf Tag',desc:'Synthetic item',icon_id:0}]};
 });
 await launch.click();
 await query.fill('Surf');await dialog.getByLabel('Filter by type').selectOption('item');
 assert.equal(await dialog.locator('[data-v5-find-result]').count(),1);
 await dialog.getByRole('button',{name:/Surf Tag/}).click();
 await page.getByRole('heading',{name:'Surf Tag · #9',exact:true}).waitFor();
 await launch.click();await query.fill('448');await query.press('Enter');
 await page.getByRole('heading',{name:'Lucario · #448',exact:true}).waitFor();
 await launch.click();await query.fill('Missing test species');
 assert.match(await dialog.getByRole('status').innerText(),/No matching references/);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 assert.deepEqual(problems,[]);
}
(async()=>{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true});
 try{for(const width of [375,390,430,1280]){
  const p=await b.newPage({viewport:{width,height:900}});p.setDefaultTimeout(10000);
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  try{await check(p,origin);console.log(width+' px quick reference search passed')}finally{await p.close()}
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
