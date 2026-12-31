const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-sevii-connection-review-12345',server=createServer({password});
const chambers=['Monean','Liptoo','Weepth','Dilford','Scufib','Rixy','Viapois'].map(n=>({id:'kanto:'+n.toLowerCase()+'-chamber',name:n+' Chamber'}));
const additions=chambers.flatMap(r=>[['kanto:tanoby-ruins',r.id,r.name],[r.id,'kanto:tanoby-ruins','Tanoby Ruins']]);
async function check(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const progress=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await progress(),root=page.locator('[data-area-browser]'),exits=root.locator('[data-ab-exits]');
 const open=async(id)=>{a.equal(await page.evaluate(id=>window.v5OpenCompactArea(id),id),true);await root.getByRole('button',{name:'Exits & access',exact:true}).click();await exits.waitFor();};
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 for(const [from,to,name] of additions){
  await open(from); const link=exits.locator('[data-ab-action="open"][data-ab-value="'+to+'"]');
  await link.waitFor();a.match(await link.innerText(),/Field requirements unknown/);
  a.match(await link.locator('..').getByRole('link',{name:/^Connection source/}).getAttribute('href'),/^https:\/\//);await fit();
  await link.click();a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),to);await root.getByRole('heading',{name,exact:true}).waitFor();
 }
 // Legacy UI selection/recent migrations retain only the exact canonical chamber.
 const key='["public",201,"Unown"]';
 for(const r of chambers){
  const old='reference:'+r.id.replace('viapois','viapos');
  await page.evaluate(({old,id})=>{Object.assign(V().ui.compactAreasV5,{id:old,recent:[old,id],tab:'pokemon',view:'area'});go('Adventure','Area browser')},{old,id:r.id});
  await root.getByRole('heading',{name:r.name,exact:true}).waitFor();
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),r.id);
  a.deepEqual(await page.evaluate(()=>V().ui.compactAreasV5.recent),[r.id]);
  a.equal(await page.evaluate(({old,key})=>window.v5OpenCompactAreaEncounter(old,key),{old,key}),true);
  await page.waitForFunction(key=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey===key,key);
  a.equal(await root.locator('[data-ab-encounter-key]').count(),1);
  a.match(await root.locator('[data-ab-encounter-key]').innerText(),/Unown.*Public reference · OT not assessed/s);
  a.equal(await page.evaluate(id=>window.v5OpenCompactAreaEncounter(id,'["public",1,"Bulbasaur"]'),r.id),false);
  await fit();
 }
 await page.evaluate(()=>go('Adventure','Find Pokémon'));
 await page.locator('[data-starter-dex] [name=query]').fill('Unown');
 await page.locator('[data-starter-select="201"] [data-starter-card-open]').click();
 const dialog=page.getByRole('dialog',{name:'Unown details',exact:true});
 await dialog.locator('[data-dex-detail-jump="encounters"]').click();
 const viapois=dialog.locator('[data-dex-area-reference="kanto:viapois-chamber"]').first();
 await viapois.waitFor();a.equal(await viapois.getAttribute('data-dex-encounter-key'),key);
 await viapois.click();await dialog.waitFor({state:'hidden'});await page.waitForFunction(key=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey===key,key);
 await root.getByRole('heading',{name:'Viapois Chamber',exact:true}).waitFor();
 await fit();
 // A real imported old spelling preserves exact species identity, not the parent.
 await page.evaluate(()=>{v5Owner=state.current;v5Loaded.species={data:[{id:9201,name:'Unown',locations:[{region_name:'Kanto',location_name:'Viapos Chamber',location_name_full:'Viapos Chamber',type:'Cave'}]}]};});
 const imp='["imported",9201,"Unown"]';
 a.equal(await page.evaluate(key=>window.v5OpenCompactAreaEncounter('reference:kanto:viapos-chamber',key),imp),true);
 await page.waitForFunction(key=>document.activeElement.closest('[data-ab-encounter-key]')?.dataset.abEncounterKey===key,imp);
 a.equal(await root.locator('[data-ab-encounter-key]').count(),1);
 a.match(await root.locator('[data-ab-encounter-key]').innerText(),/Imported Pokédex/);
 a.equal(await progress(),before);a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const b=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.CONNECTION_WIDTH?[Number(process.env.CONNECTION_WIDTH)]:[320,390,1280]){
   const p=await b.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});p.setDefaultTimeout(12000);
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await check(p,origin);console.log(engine,width+'px seven named chambers, fourteen directions and exact Unown handoffs passed')}finally{await p.close()}
  }}finally{await b.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
