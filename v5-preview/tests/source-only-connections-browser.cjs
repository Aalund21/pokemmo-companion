const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-source-only-connections-12345',server=createServer({password});
const additions=[['johto:violet-city','johto:sprout-tower','Sprout Tower'],['johto:goldenrod-city','johto:goldenrod-radio-tower','Goldenrod Radio Tower'],['johto:goldenrod-city','johto:goldenrod-tunnel','Goldenrod Tunnel'],['johto:goldenrod-city','johto:global-terminal','Global Terminal'],['johto:route-39','johto:moomoo-farm','Moomoo Farm'],['johto:ecruteak-city','johto:bellchime-trail','Bellchime Trail'],['hoenn:route-110','hoenn:new-mauville','New Mauville']];
const legacy=[['hoenn:route-105','Island Cave'],['hoenn:route-111','Desert Ruins'],['hoenn:route-120','Ancient Tomb'],['sinnoh:route-224','Seabreak Path'],['sinnoh:route-228','Rock Peak Ruins']];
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
  a.match(await link.locator('..').getByRole('link',{name:/^Connection source/}).getAttribute('href'),/^https:\/\/forums\.pokemmo\.com\//);await fit();
  await link.click();a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),to);await root.getByRole('heading',{name,exact:true}).waitFor();
 }
 for(const [from,name] of legacy){
  await open(from);
  const details=root.locator('[data-ab-source-only-landmarks]');await details.locator('summary').click();
  const entry=details.locator('[data-ab-source-only]');a.match(await entry.innerText(),new RegExp(name));a.match(await entry.innerText(),/Source-only landmark; access unverified/);
  a.equal(await entry.locator('[data-ab-action],button').count(),0);a.equal(await entry.getByRole('link',{name:/^Source/}).count(),1);
  a.equal(await exits.getByText(name,{exact:true}).count(),0);await fit();
 }
 const destinations=await page.evaluate(()=>V5Routes.find(r=>r.id==='hoenn:underwater').connections.map(c=>[c.referenceTargetId,c.name]));
 a.equal(destinations.length,9);
 for(const [to,name] of destinations){
  await open('hoenn:underwater');
  a.equal(await exits.locator('[data-ab-action="open"]').count(),0);
  const context=root.locator('[data-ab-contextual-areas]');
  await context.locator('summary').click();
  a.equal(await context.locator('[data-ab-action="open"]').count(),9);
  const link=context.locator('[data-ab-action="open"][data-ab-value="'+to+'"]');
  a.match(await link.innerText(),/Area context only; not a travel route/);
  await fit();await link.click();a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),to);
  await root.getByRole('heading',{name,exact:true}).waitFor();
 }
 for(const [from,to,name] of [['johto:battle-frontier','johto:route-40','Route 40'],['hoenn:lavaridge-town','hoenn:jagged-pass','Jagged Pass']]){
  await open(from);a.equal(await exits.locator('[data-ab-action="open"][data-ab-value="'+to+'"]').count(),0);
  const context=root.locator('[data-ab-contextual-areas]');await context.locator('summary').click();
  const link=context.locator('[data-ab-action="open"][data-ab-value="'+to+'"]');
  a.match(await link.innerText(),/Area context only; not a travel route/);await fit();await link.click();
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),to);await root.getByRole('heading',{name,exact:true}).waitFor();
 }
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
   try{await check(p,origin);console.log(engine,width+'px seven explicit approaches, five non-travel source landmarks and eleven context links passed')}finally{await p.close()}
  }}finally{await b.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
