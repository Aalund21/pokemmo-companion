/* Hosted dashboard and Discord feed regression. No external network or credentials. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-world-feed-test-password',username='beta',alphaChannel='123456789012345678',swarmChannel='123456789012345679',alphaWebhook='123456789012345680',swarmWebhook='123456789012345681',alphaId='123456789012345682',swarmId='123456789012345683';
let reads=0;
const discordConfig={token:'synthetic-only',guild:'123456789012345677',pairs:[{kind:'alpha',channel:alphaChannel,webhook:alphaWebhook},{kind:'swarm',channel:swarmChannel,webhook:swarmWebhook}]};
async function discordFetch(url){
 reads++;
 const alpha=url.includes('/'+alphaChannel+'/'),swarm=url.includes('/'+swarmChannel+'/');
 assert.ok(alpha||swarm,'unexpected synthetic provider endpoint');
 const at=Date.now(),expiry=Math.floor((at+3600000)/1000);
 const message={id:alpha?alphaId:swarmId,channel_id:alpha?alphaChannel:swarmChannel,webhook_id:alpha?alphaWebhook:swarmWebhook,timestamp:new Date(at-60000).toISOString(),embeds:[{title:alpha?'Alpha Ariados':'Lucario Swarm',description:alpha?'**Region:** Johto\n**Location:** Ilex Forest (From Goldenrod)\n**HMs Required:** None required\n**Despawns approximately:** <t:'+expiry+':R>':'**Region:** Sinnoh\n**Location:** Iron Island\n**HMs Required:** None required\n**Despawns approximately:** <t:'+expiry+':R>'}]};
 return new Response(JSON.stringify([message]));
}
async function run(page,origin){
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{if(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/(?:master\/sprites\/pokemon\/other\/official-artwork\/(?:shiny\/)?\d+|d7b009d97244ac1454f6ef44ed808ad5b9f8edab\/sprites\/items\/[a-z0-9-]+)\.png$/.test(r.request().url()))return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="475" height="475"><rect width="475" height="475" fill="#999"/></svg>'});const url=r.request().url();if(!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')){external.push(url);return r.abort()}return r.continue()});
 await page.goto(origin+'/',{waitUntil:'load'});
 await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>go('Dashboard','Overview'));
 assert.equal(await page.locator('[data-activity-group="raids"]').count(),1);
 const before=reads;
 // Automatic refresh on entry should populate reports without a manual click.
 const alpha=page.locator('[data-discord-report="'+alphaId+'"]'),swarm=page.locator('[data-discord-report="'+swarmId+'"]');
 await alpha.waitFor();await swarm.waitFor();
 assert.equal(await alpha.locator('[data-art-variant="alpha"]').count(),1);
 assert.equal(await swarm.locator('[data-art-variant="normal"]').count(),1);
 assert.match(await alpha.locator('[data-official-art] img').getAttribute('src'),/\/168\.png$/);
 assert.match(await swarm.locator('[data-official-art] img').getAttribute('src'),/\/448\.png$/);
 assert.match(await alpha.innerText(),/Ilex Forest/);
 assert.match(await alpha.innerText(),/From Goldenrod/);
 assert.match(await swarm.innerText(),/Iron Island/);
 assert.equal(await alpha.locator('[data-countdown]').count(),1);
 assert.equal(await page.locator('[data-activity-group="raids"]').count(),1);
 assert.ok(reads-before<=2,'shared server cache should limit provider reads');
 await page.evaluate(()=>{V().ui.foregroundAlertsV5={enabled:true,world:true,lead:10,categories:[],dismissed:{}};save();rerender()});
 const inbox=page.locator('[data-foreground-alert-inbox]');await inbox.waitFor();
 assert.match(await inbox.innerText(),/Alpha Ariados/);assert.match(await inbox.innerText(),/Lucario Swarm/);
 await inbox.locator('.vrow').filter({hasText:'Alpha Ariados'}).getByRole('button',{name:'Dismiss',exact:true}).click();
 assert.doesNotMatch(await inbox.innerText(),/Alpha Ariados/);assert.match(await inbox.innerText(),/Lucario Swarm/);
 assert.equal(await alpha.locator('[data-countdown]').count(),1);
 await page.evaluate(()=>{delete V().ui.foregroundAlertsV5;save();rerender()});
 assert.equal(await inbox.count(),0);
 await page.evaluate(()=>{V().ui.calendarTimelineV5={mode:'day',day:V5CalendarTimeline.key(new Date(Date.now()+3600000)),hidden:[]};save();go('Dashboard','Calendar')});
 const cal=page.locator('.v5cal');await cal.getByRole('button',{name:/Alpha Ariados/}).waitFor();await cal.getByRole('button',{name:/Lucario Swarm/}).waitFor();
 assert.equal(await cal.locator('.v5cal-point').filter({hasText:'Alpha Ariados'}).count(),1);
 assert.equal(await cal.locator('.v5cal-point').filter({hasText:'Lucario Swarm'}).count(),1);
 await cal.locator('.v5cal-feed summary').click();assert.match(await cal.locator('.v5cal-feed').innerText(),/feeds recently checked/);
 await page.evaluate(()=>go('Dashboard','Overview'));
 await alpha.locator('[data-discord-done]').click();
 assert.equal(await alpha.isVisible(),false);
 await page.getByText('Completed / past estimated window (1)',{exact:true}).click();
 assert.match(await alpha.innerText(),/Completed for this character/);
 assert.equal(await alpha.locator('[data-countdown]').count(),0);
 await page.evaluate(()=>go('Dashboard','Calendar'));await cal.getByRole('button',{name:/Lucario Swarm/}).waitFor();assert.equal(await cal.getByRole('button',{name:/Alpha Ariados/}).count(),0);
 await page.evaluate(()=>go('Dashboard','Overview'));
 await swarm.locator('[data-discord-travel]').click();
 assert.equal(await page.evaluate(()=>sub),'Map connections');
 const form=page.locator('form[data-pathgraph="find"]');
 assert.equal(await form.locator('[name="from"]').inputValue(),'');
 assert.equal(await form.locator('[name="to"]').inputValue(),await page.evaluate(()=>V5PathGraph.key('Sinnoh','Iron Island')));
 await page.reload({waitUntil:'load'});await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>go('Dashboard','Overview'));await page.locator('[data-discord-refresh]').click();
 await swarm.waitFor();
 assert.equal(await alpha.isVisible(),false);
 assert.equal(await page.locator('[data-discord-report]').count(),2);
 await page.evaluate(()=>go('Dashboard','To-do'));
 assert.equal(await page.locator('[data-discord-report],[data-discord-refresh],[data-activity-group],[data-world-activity]').count(),0);
 assert.match(await page.locator('#content').innerText(),/Checklist/);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}
(async()=>{const server=createServer({password,username,discordConfig,discordFetch});let browser;try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(origin+'/api/discord-world-feed')).status,401);
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
 const ctx=await browser.newContext({viewport,httpCredentials:{username,password}});try{await run(await ctx.newPage(),origin);console.log(viewport.width+'px: grouped dashboard, shared feed, exact completion, navigation and reload passed')}finally{await ctx.close()}
 }
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
