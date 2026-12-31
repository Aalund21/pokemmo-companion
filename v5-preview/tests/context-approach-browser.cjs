/* Synthetic reports only. Verify actual hosted sighting cards and acquisition checks. */
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
const areas=routes.filter(r=>r.connections?.some(c=>c.referenceOnly===true));
const password='synthetic-context-approaches-test',username='beta',channel='123456789012345678',webhook='123456789012345679';
const id=i=>String(123456789012345680n+BigInt(i));
const discordConfig={token:'synthetic-only',shareMessageLinks:false,publicPhenomena:false,guild:'123456789012345677',pairs:[{kind:'alpha',channel,webhook}]};
async function discordFetch(url){
 assert.ok(url.includes('/'+channel+'/'),'Only synthetic configured feed');
 const at=Date.now(),expiry=Math.floor((at+3600000)/1000);
 return new Response(JSON.stringify(areas.map((r,i)=>({id:id(i),channel_id:channel,webhook_id:webhook,timestamp:new Date(at-i*60000).toISOString(),embeds:[{title:'Alpha Ariados',description:'**Region:** '+r.region+'\n**Location:** '+r.name+'\n**HMs Required:** None required\n**Despawns approximately:** <t:'+expiry+':R>'}]}))));
}
async function check(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;go('World','Sightings')});
 await page.locator('[data-discord-refresh]').click();
 await page.locator("[data-discord-show-all]").waitFor();await page.locator("[data-discord-show-all]").click();
 for(let i=0;i<areas.length;i++){
  const area=areas[i],item=page.locator('[data-discord-report="'+id(i)+'"]');await item.waitFor();
  const details=item.locator('.discord-report-details');if(await details.getAttribute('open')===null)await details.locator(':scope > summary').click();
  const approach=item.locator('.discord-access'),real=area.connections.filter(c=>c.referenceOnly!==true).slice(0,12);
  assert.equal(await approach.count(),real.length?1:0,area.name);
  if(real.length){
   assert.equal(await approach.locator('summary').innerText(),'Area approaches ('+real.length+')');
   await approach.locator('summary').click();
   const rows=await approach.locator('small').allTextContents();
   for(const c of area.connections.filter(c=>c.referenceOnly===true))assert.ok(!rows.some(t=>t.startsWith(c.name+(c.direction?' · '+c.direction:''))),area.name+' '+c.name);
   for(const c of real)assert.ok(rows.some(t=>t.startsWith(c.name+(c.direction?' · '+c.direction:''))),area.name+' '+c.name);
  }
  assert.equal(await item.locator('[data-discord-hm]').innerText(),'Reported HMs: None required');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),area.name+' fits');
 }
 // A synthetic context gate is never shown as a build-acquisition checkbox,
 // even if a malformed imported record provides a requirement.
 await page.route('**/v5-route-data.js',async route=>{
  const response=await route.fetch();const body=await response.text();
  await route.fulfill({response,body:body+'\nV5Routes.find(r=>r.region==="Hoenn").connections.push({name:"Context fixture",referenceOnly:true,requires:["False gate fixture"]},{name:"Ordinary fixture",requires:["Real gate fixture"]});'});
 });
 await page.goto(origin+'/farm-roles.html',{waitUntil:'load'});
 await page.locator('#acqRegion').selectOption('Hoenn');
 assert.equal(await page.locator('#acqGates input[value="False gate fixture"]').count(),0);
 assert.equal(await page.locator('#acqGates input[value="Real gate fixture"]').count(),1);
 assert.deepEqual(errors,[]);
}
(async()=>{
 const server=createServer({password,username,discordConfig,discordFetch});
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(name==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username,password}});page.setDefaultTimeout(15000);
   try{await check(page,'http://127.0.0.1:'+server.address().port);console.log(name,width+'px: '+areas.length+' actual context-area sighting cards and acquisition gate filtering passed')}finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
