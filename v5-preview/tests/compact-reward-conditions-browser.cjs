/* Authenticated synthetic local-only compact reward condition regression. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-reward-conditions-12345',host=createServer({password});
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),root=page.locator('[data-area-browser]');
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 async function item(area,id){
  a.equal(await page.evaluate(k=>window.v5OpenCompactAreaObjective(k),JSON.stringify([area,'items',id])),true);
  const row=root.locator('[data-ab-item-row="'+id+'"]');await row.waitFor();
  const panel=row.locator('[data-ab-reward-conditions]');await panel.waitFor();await panel.locator('summary').click();await fit();return panel;
 }
 let q=await item('johto:new-bark-town','elm-everstone');
 a.match(await q.innerText(),/Show the Togepi from Mystery Egg/);
 const species=q.getByRole('button',{name:'Find Togepi in Pokédex'});
 await species.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify(['elm-everstone','Geodude']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>sub),'Area browser');
 await species.click();await page.waitForFunction(()=>sub==='Find Pokémon');
 a.equal(await page.evaluate(()=>sub),'Find Pokémon');
 q=await item('hoenn:petalburg-city','wally-surf');
 a.match(await q.innerText(),/Gym progression requirement/);a.match(await q.innerText(),/Norman/);
 q=await item('unova:nuvema-town','hidden-power');a.match(await q.innerText(),/115 seen species/);a.match(await q.innerText(),/local National or OT counts are not substituted/);
 q=await item('kanto:route-2','aide-flash');a.match(await q.innerText(),/owned species/);
 q=await item('hoenn:route-111','macho-brace');a.match(await q.innerText(),/4 consecutive listed battle wins/);a.equal(await q.getByRole('button',{name:'Open trainer',exact:true}).count(),4);
 const first=q.getByRole('button',{name:'Open trainer',exact:true}).first();const target=JSON.parse(await first.getAttribute('data-ab-value'))[1];
 await first.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify(['macho-brace','["unova:driftveil-city","trainers","bianca"]']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.view),'area');
 await first.click();await page.waitForFunction(key=>V().ui.compactAreasV5.view==='trainer'&&V().ui.compactAreasV5.trainer===JSON.parse(key)[2],target);
 const reverse=root.locator('[data-ab-trainer-rewards]');await reverse.waitFor();await reverse.locator('summary').click();a.match(await reverse.innerText(),/Macho Brace/);
 const reward=reverse.getByRole('button',{name:'Open reward',exact:true});
 await reward.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify([JSON.parse(old)[0],'["sinnoh:pastoria-city","items","macho-brace"]']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.view),'trainer');
 await reward.click();await page.waitForFunction(()=>V().ui.compactAreasV5.view==='area'&&V().ui.compactAreasV5.tab==='items');
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'hoenn:route-111');
 await root.locator('[data-ab-item-row="macho-brace"]').waitFor();
 await fit();
 a.equal(await page.evaluate(()=>window.v5OpenCompactArea('unova:route-6')),true);
 await root.getByRole('button',{name:'NPCs',exact:true}).click();
 await root.getByRole('searchbox',{name:'Find NPC or service'}).fill('Scientist');
 const npc=root.locator('[data-ab-npc="interaction-derived:unova:route-6:scientist"]');await npc.waitFor();if(await npc.getAttribute('open')===null)await npc.locator('summary').click();
 const clue=npc.locator('[data-ab-unresolved-collectible]');a.match(await clue.innerText(),/Show all seasonal Deerling forms/);a.match(await clue.innerText(),/this request does not confirm a collectible/);a.equal(await clue.locator('[data-ab-action]').count(),0);
 await fit();a.equal(await flags(),before);a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.REWARD_CONDITION_WIDTH?[Number(process.env.REWARD_CONDITION_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: exact Pokémon request, gym and Dex requirements, consecutive trainer links, disputed independent request, no progress changes')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
