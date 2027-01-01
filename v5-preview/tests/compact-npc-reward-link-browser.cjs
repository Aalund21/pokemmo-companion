/* Authenticated local-only exact NPC reward / prerequisite handoff regression. */
'use strict';
const a=require('node:assert/strict'),pw=require('playwright'),{createServer}=require('../beta-server.cjs');
const password='synthetic-npc-reward-link-12345',host=createServer({password});
const key=(area,id)=>JSON.stringify([area,'items',id]);
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false;});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),root=page.locator('[data-area-browser]');
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page fits');
 async function openNpc(area,areaName,npcId,name){
  a.equal(await page.evaluate(id=>window.v5OpenCompactArea(id),area),true);
  await root.getByRole('heading',{name:areaName,exact:true}).waitFor();
  await root.getByRole('button',{name:'NPCs',exact:true}).click();
  await root.getByRole('searchbox',{name:'Find NPC or service'}).fill(name);
  const npc=root.locator('[data-ab-npc="'+npcId+'"]');await npc.waitFor();
  if(await npc.getAttribute('open')===null)await npc.locator('summary').click();
  return npc;
 }
 async function exact(area,id,name){
  const card=root.locator('[data-ab-item-row="'+id+'"]');await card.waitFor();
  await page.waitForFunction(id=>document.activeElement.dataset.abItemRow===id,id);
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),area);
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.tab),'items');
  a.equal(await page.evaluate(()=>sub),'Area browser');
  a.equal(await root.getByRole('searchbox',{name:'Find item or gift'}).inputValue(),name);
  a.deepEqual(JSON.parse(new URL(await card.getByRole('link',{name:'Find on map',exact:true}).getAttribute('href'),origin).searchParams.get('goal')),JSON.parse(key(area,id)));
  await fit();return card;
 }
 async function openItem(area,id,name){
  a.equal(await page.evaluate(k=>window.v5OpenCompactAreaObjective(k),key(area,id)),true);
  return exact(area,id,name);
 }
 const reward=(npc,name)=>npc.locator('.ab-reward-link').filter({has:page.getByText(name,{exact:true})}).first();
 async function prerequisite(card,name){
  const p=card.locator('[data-ab-reward-prereqs]');await p.waitFor();
  if(await p.getAttribute('open')===null)await p.locator('summary').click();
  return p.locator('.ab-reward-link').filter({has:page.getByText(name,{exact:true})}).getByRole('button',{name:'Open prerequisite',exact:true});
 }
 async function rewardUse(card,name){
  const p=card.locator('[data-ab-reward-uses]');await p.waitFor();
  if(await p.getAttribute('open')===null)await p.locator('summary').click();
  return p.locator('.ab-reward-link').filter({has:page.getByText(name,{exact:true})}).getByRole('button',{name:'Open reward',exact:true});
 }
 // Exact source NPC reward, not legacy Route library, even with stale item filters.
 const hikerId='interaction:sinnoh:oreburgh-gate:hiker';
 const hiker=await openNpc('sinnoh:oreburgh-gate','Oreburgh Gate',hikerId,'Hiker');
 const hm=reward(hiker,'HM - Rock Smash').getByRole('button',{name:'Open collectible',exact:true});
 a.deepEqual(JSON.parse(await hm.getAttribute('data-ab-value')),[hikerId,'rock-smash']);
 await page.evaluate(()=>Object.assign(V().ui.compactAreasV5,{itemQuery:'unrelated',itemStatus:'done',itemClass:'required',itemFloor:'B1F'}));
 // Tampering with a valid item ID from a different actor/area doesn't navigate.
 await hm.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify(['interaction:sinnoh:oreburgh-gate:hiker','not-linked']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.tab),'npcs');await hm.waitFor();
 await hm.click();const hmCard=await exact('sinnoh:oreburgh-gate','rock-smash','HM - Rock Smash');
 a.match(await hmCard.innerText(),/west entrance on 1F/);
 a.equal(await root.getByLabel('Collection status',{exact:true}).inputValue(),'all');
 // Same-area story prerequisite selects the exact item.
 let card=await openItem('unova:nuvema-town','town-map','Town Map');
 let button=await prerequisite(card,'Pokédex');
 await button.click();card=await exact('unova:nuvema-town','dex','Pokédex');
 await (await rewardUse(card,'Town Map')).click();await exact('unova:nuvema-town','town-map','Town Map');
 // Multiple equally named types of rewards from one NPC remain distinct.
 const mr=await openNpc('johto:route-30','Route 30','interaction:johto:route-30:mr-pokemon','Mr. Pokémon');
 await reward(mr,'Exp. Share').getByRole('button',{name:'Open collectible',exact:true}).click();
 card=await exact('johto:route-30','exp-share','Exp. Share');
 button=await prerequisite(card,'Red Scale');await button.waitFor();
 await button.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify(['exp-share','["hoenn:rusturf-tunnel","items","goods"]']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'johto:route-30');
 await button.click();card=await exact('johto:lake-of-rage','red-scale','Red Scale');
 const backReward=await rewardUse(card,'Exp. Share');
 await backReward.evaluate(el=>{const old=el.dataset.abValue;el.dataset.abValue=JSON.stringify(['red-scale','["hoenn:rustboro-city","items","devon-ball"]']);el.click();el.dataset.abValue=old});
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'johto:lake-of-rage');
 await backReward.click();await exact('johto:route-30','exp-share','Exp. Share');
 card=await openItem('hoenn:rustboro-city','devon-ball','Great Ball');
 await (await prerequisite(card,'Devon Goods')).click();card=await exact('hoenn:rusturf-tunnel','goods','Devon Goods');
 const repeat=await rewardUse(card,'Repeat Ball');await repeat.click();await exact('hoenn:route-116','repeat-ball','Repeat Ball');
 // All newly reviewed source-listed gift roles remain exact navigation-only links.
 const fs=require('node:fs'),A=require('../v5-route-npc-leads.js');
 const rows=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
 const reviewed=rows.flatMap(r=>A.sourceListedGiftNpcReferences(r).map(n=>[r,n]));
 a.equal(reviewed.length,18);
 for(const [r,n] of reviewed){
  const item=r.items.find(i=>i.id===n.itemIds[0]);a.ok(item);
  const npc=await openNpc(r.id,r.name,n.id,n.name);
  a.match(await npc.innerText(),/current gameplay, access and exact tile unverified/i);
  const link=reward(npc,item.name).getByRole('button',{name:'Open collectible',exact:true});
  a.deepEqual(JSON.parse(await link.getAttribute('data-ab-value')),[n.id,item.id]);
  await link.click();const gift=await exact(r.id,item.id,item.name);
  a.ok((await gift.innerText()).includes(item.location),'exact source-listed acquisition location');
 }
 // Disputed identity stays a source clue, never an exact collectible action.
 const scientistId='interaction-derived:unova:route-6:scientist';
 const scientist=await openNpc('unova:route-6','Route 6',scientistId,'Scientist');
 const unresolved=reward(scientist,'Leaf Stone');
 a.match(await scientist.innerText(),/individual NPC identity not verified/);
 a.match(await unresolved.innerText(),/Item identity unresolved; source reference only/);
 a.match(await unresolved.innerText(),/Availability disputed/);
 a.equal(await unresolved.locator('[data-ab-action="npc-item"]').count(),0);
 // Even a stale or injected button can't open the unresolved item.
 await unresolved.evaluate((el,id)=>{const b=document.createElement('button');b.dataset.abAction='npc-item';b.dataset.abValue=JSON.stringify([id,'leaf-reward']);el.append(b);b.click();b.remove()},scientistId);
 a.equal(await page.evaluate(()=>V().ui.compactAreasV5.tab),'npcs');a.equal(await page.evaluate(()=>sub),'Area browser');
 await fit();a.equal(await flags(),before,'all links are navigation only');a.deepEqual(errors,[]);
}
(async()=>{
 await new Promise((res,rej)=>{host.once('error',rej);host.listen(0,'127.0.0.1',res)});
 const origin='http://127.0.0.1:'+host.address().port;
 try{for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(engine==='WebKit'&&!exe)continue;
  const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.NPC_REWARD_WIDTH?[Number(process.env.NPC_REWARD_WIDTH)]:[320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   try{await flow(page,origin);console.log(engine,width+'px: exact NPC gifts and same/cross-area prerequisites/reverse rewards, source-only unresolved, no legacy route or progress changes')}
   finally{await page.close()}
  }}finally{await browser.close()}
 }}finally{host.closeAllConnections();await new Promise(r=>host.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
