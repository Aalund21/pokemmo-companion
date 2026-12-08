/* Hosted dashboard and Discord feed regression. No external network or credentials. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-world-feed-test-password',username='beta',alphaChannel='123456789012345678',swarmChannel='123456789012345679',alphaWebhook='123456789012345680',swarmWebhook='123456789012345681',alphaId='123456789012345682',swarmId='123456789012345683';
const secondAlphaId='123456789012345686';
const secondSwarmId='123456789012345684',pastSwarmId='123456789012345685';
let reads=0;
const discordConfig={token:'synthetic-only',shareMessageLinks:true,guild:'123456789012345677',pairs:[{kind:'alpha',channel:alphaChannel,webhook:alphaWebhook},{kind:'swarm',channel:swarmChannel,webhook:swarmWebhook}]};
async function discordFetch(url){
 reads++;
 const alpha=url.includes('/'+alphaChannel+'/'),swarm=url.includes('/'+swarmChannel+'/');
 assert.ok(alpha||swarm,'unexpected synthetic provider endpoint');
 const at=Date.now(),expiry=Math.floor((at+3600000)/1000);
 const message={id:alpha?alphaId:swarmId,channel_id:alpha?alphaChannel:swarmChannel,webhook_id:alpha?alphaWebhook:swarmWebhook,timestamp:new Date(at-60000).toISOString(),embeds:[{title:alpha?'Alpha Ariados':'Lucario Swarm',description:alpha?'**Region:** Johto\n**Location:** Ilex Forest (From Goldenrod)\n**HMs Required:** None required\n**Despawns approximately:** <t:'+expiry+':R>':'**Region:** Sinnoh\n**Location:** Iron Island\n**HMs Required:** None required\n**Despawns approximately:** <t:'+expiry+':R>'}]};
 // Exercise the format observed in production, not the old embed-only fixture.
 const {title,description}=message.embeds[0];
 message.embeds=[];message.flags=32768;
 message.components=[{type:17,components:[{type:10,content:'# **'+title+'**'},{type:9,components:[{type:10,content:description}]},...(alpha?[]:[{type:12,items:[{media:{url:'https://example.invalid/not-shared.png'}}]}])]}];
 const otherSwarm=(id,region,area,expires)=>({...message,id,components:[{type:17,components:[
  {type:10,content:'# **Lucario Swarm**'},
  {type:10,content:'**Region:** '+region+'\n**Location:** '+area+'\n**Despawns approximately:** <t:'+expires+':R>'}
 ]}]});
 const rows=alpha?[message,{...message,id:secondAlphaId,timestamp:new Date(at-120000).toISOString()}]:[message,otherSwarm(secondSwarmId,'Johto','Dragon’s Den',expiry),
  otherSwarm(pastSwarmId,'Hoenn','Route 104',Math.floor((at-30000)/1000))];
 return new Response(JSON.stringify(rows));
}
async function run(page,origin){
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/(?:master\/sprites\/pokemon\/other\/official-artwork\/(?:shiny\/)?\d+|d7b009d97244ac1454f6ef44ed808ad5b9f8edab\/sprites\/items\/[a-z0-9-]+)\.png$/.test(r.request().url()))return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="475" height="475"><rect width="475" height="475" fill="#999"/></svg>'});const url=r.request().url();if(!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')){external.push(url);return r.abort()}return r.continue()});
 await page.goto(origin+'/',{waitUntil:'load'});
 await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>go('Dashboard','To-do'));
 assert.deepEqual(await page.locator('[data-world-activity]').evaluateAll(xs=>xs.map(x=>x.dataset.worldActivity)),['Alpha','Swarm','Phenomenon']);
 const before=reads;
 // Automatic refresh on entry should populate reports without a manual click.
 const alpha=page.locator('[data-discord-report="'+alphaId+'"]'),swarm=page.locator('[data-discord-report="'+swarmId+'"]');
 await alpha.waitFor();await swarm.waitFor();
 const secondAlpha=page.locator('[data-discord-report="'+secondAlphaId+'"]');await secondAlpha.waitFor();
 const alphaOrder=()=>page.locator('[data-discord-report]').evaluateAll(xs=>xs.map(x=>x.dataset.discordReport)).then(ids=>ids.filter(id=>[alphaId,secondAlphaId].includes(id)));
 assert.deepEqual(await alphaOrder(),[alphaId,secondAlphaId]);
 const coverage=page.locator('[data-discord-swarm-coverage]');
 const secondSwarm=page.locator('[data-discord-report="'+secondSwarmId+'"]');
 const pastSwarm=page.locator('[data-discord-report="'+pastSwarmId+'"]');
 await secondSwarm.waitFor();
 assert.match(await secondSwarm.innerText(),/Johto · Dragon’s Den/);
 assert.match(await coverage.textContent(),/2 open estimated windows · 0 uncertain or stale · 1 past or completed/);
 assert.match(await coverage.textContent(),/latest 20 notifications.*not every swarm/i);
 assert.equal(await pastSwarm.count(),1);
 assert.equal(await pastSwarm.isVisible(),false);

 assert.equal(await alpha.locator('[data-art-variant="alpha"]').count(),1);
 assert.equal(await swarm.locator('[data-art-variant="normal"]').count(),1);
 assert.match(await alpha.locator('[data-official-art] img').getAttribute('src'),/\/168\.png$/);
 assert.match(await swarm.locator('[data-official-art] img').getAttribute('src'),/\/448\.png$/);
 assert.match(await alpha.innerText(),/Ilex Forest/);
 assert.match(await alpha.locator('[data-discord-spot]').innerText(),/From Goldenrod/);
 assert.match(await alpha.locator('[data-discord-hm]').innerText(),/Reported HMs: None required/);
 assert.match(await swarm.locator('[data-discord-hm]').innerText(),/Reported HMs: None required/);
 const ironAccess=swarm.locator('.discord-access');
 assert.match(await ironAccess.textContent(),/Canalave City · ship transport/);
 assert.match(await ironAccess.textContent(),/exact unlock unknown/i);
 assert.equal(await ironAccess.locator('a').isVisible(),false);
 assert.match(await ironAccess.locator('a').getAttribute('href'),/Iron_Island$/);
 assert.match(await secondSwarm.locator('[data-discord-hm]').innerText(),/Not reported/);
 assert.match(await swarm.innerText(),/Iron Island/);
 assert.equal(await alpha.locator('[data-countdown]').count(),1);
 assert.equal(await page.locator('[data-activity-group="raids"]').count(),1);
 assert.ok(reads-before<=2,'shared server cache should limit provider reads');
 assert.equal(await coverage.isVisible(),false,'Long coverage text stays behind its disclosure');
 assert.equal(await swarm.getByText(/© The Pokémon Company/).isVisible(),false);
 const spot=swarm.locator('[data-discord-spot="area-only"]');
 assert.match(await spot.innerText(),/Iron Island[\s\S]*Exact spot not verified/);
 assert.match(await spot.getByRole('link',{name:/Original illustration/}).getAttribute('href'),new RegExp('/'+swarmId+'$'));
 assert.equal(await secondSwarm.getByRole('link',{name:/Original illustration/}).count(),0);
 await spot.getByRole('button',{name:'Area map',exact:true}).click();
 await page.locator('[data-atlas-area-return="sinnoh:iron-island"]').waitFor();
 assert.equal(await page.evaluate(()=>sub),'Map atlas');
 await page.evaluate(()=>go('Dashboard','To-do'));
 await alpha.getByRole('button',{name:'Mark done',exact:true}).click();
 assert.equal(await alpha.isVisible(),true);
 assert.equal(await alpha.locator('.discord-completed').innerText(),'✓ Completed');
 assert.equal(await alpha.locator('[data-countdown]').count(),0);
 assert.deepEqual(await alphaOrder(),[secondAlphaId,alphaId]);
 assert.equal(await secondAlpha.locator('.discord-completed').count(),0);
 await alpha.getByRole('button',{name:'Undo completion',exact:true}).click();
 assert.equal(await alpha.locator('.discord-completed').count(),0);
 assert.deepEqual(await alphaOrder(),[alphaId,secondAlphaId]);
 assert.equal(await alpha.locator('[data-countdown]').count(),1);
 await alpha.getByRole('button',{name:'Mark done',exact:true}).click();
 await swarm.locator('[data-discord-hunt]').click();
 assert.equal(await page.evaluate(()=>sub),'Hunting');
 assert.match(await page.locator('#content').innerText(),/Reported alert spot/);
 assert.match(await page.locator('#content').innerText(),/Sinnoh · Iron Island/);
 assert.equal(await page.locator('[data-hunting-task-search] [name=species]').inputValue(),'Lucario');
 assert.equal(await page.locator('[data-hunting-task-search] [name=region]').inputValue(),'Sinnoh');
 await page.evaluate(()=>go('Dashboard','To-do'));
 await swarm.locator('[data-discord-travel]').click();
 assert.equal(await page.evaluate(()=>sub),'Map connections');
 const form=page.locator('form[data-pathgraph="find"]');
 assert.equal(await form.locator('[name="from"]').inputValue(),'');
 assert.equal(await form.locator('[name="to"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Sinnoh','Iron Island')));
 await page.reload({waitUntil:'load'});await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>go('Dashboard','To-do'));await page.locator('[data-discord-refresh]').click();
 await swarm.waitFor();
 assert.equal(await alpha.isVisible(),true);
 assert.equal(await alpha.locator('.discord-completed').innerText(),'✓ Completed');
 assert.equal(await page.locator('[data-discord-report]').count(),5);
 assert.deepEqual(await alphaOrder(),[secondAlphaId,alphaId]);
 await alpha.getByRole('button',{name:'Undo completion',exact:true}).click();
 await alpha.getByRole('button',{name:'Mark done',exact:true}).waitFor();
 assert.match(await coverage.textContent(),/2 open estimated windows/);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}
(async()=>{const server=createServer({password,username,discordConfig,discordFetch});let browser;try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(origin+'/api/discord-world-feed')).status,401);
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
 const ctx=await browser.newContext({viewport,httpCredentials:{username,password}});try{await run(await ctx.newPage(),origin);console.log(viewport.width+'px: grouped dashboard, shared feed, exact completion, navigation and reload passed')}finally{await ctx.close()}
 }
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
