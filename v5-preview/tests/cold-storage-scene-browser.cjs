'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright'),L=require('../beta-map-content-links.cjs');
const password='synthetic-cold-storage-scene',release='f'.repeat(64),pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
const keys=[3,14,0,1,5,6,7,8,9,10,15].map(n=>'193:actor:'+n);
const marker=key=>{const raw=L.records.find(x=>x.key===key);return {key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:(raw.anchor[2]+.5)/32,y:(raw.anchor[3]+.5)/32,conditional:key!=='193:actor:15',sw:16,sh:24,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})}};
const server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage();let invalid=null,mapArea='Cold Storage';page.setDefaultTimeout(90000);page.setDefaultNavigationTimeout(90000);
 try{
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/cold-storage-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
  if(/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname)){
   const storage=keys.map(marker),relic=[0,1,2].map(n=>marker('165:actor:'+n)),markers=mapArea==='Cold Storage'?storage:relic;
   const index=mapArea==='Cold Storage'?3:1;
   if(invalid==='stale')markers[index].sprite=999;
   if(invalid==='ambiguous')markers.push({...markers[index]});
   if(invalid==='stale-origin')relic[0].script=0;
   if(invalid==='ambiguous-origin')relic.push({...relic[0]});
   const view=(zone,markers)=>({kind:'native',zone,label:'Section '+zone,matrix:null,w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers});
   // Synthetic exit floor and border: only the original source actor metadata
   // is real; no cross-floor connection is asserted by this fixture.
   const exit={type:'warp',key:'159:0',x:4.5/32,y:7.5/32,conditional:false,destination:{name:'Desert Resort',zone:500}};
   const areas=[{name:'Cold Storage',views:[view(193,storage)]},{name:'Relic Castle',views:[view(159,[exit]),view(165,relic)]},{name:'Desert Resort',views:[view(500,[])]}];
   return r.fulfill({json:{version:'v122',release,areas,regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Cold Storage'},{x:6,y:5,id:0,size:1,name:'Relic Castle'}],labels:[{name:'Cold Storage',x:5.5,y:5.5},{name:'Relic Castle',x:6.5,y:5.5}],access:[]}]}})}
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:pixel});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:90000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 const before=await profile();
 const guide=async(kind,id,embedded=true,extra={})=>{const u=new URL('/unova-local-review.html',origin);for(const [k,v] of Object.entries({region:'Unova',area:mapArea,...(embedded?{guide:'1',goal:JSON.stringify(['unova:'+mapArea.toLowerCase().replace(' ','-'),kind,id]),...extra}:{map:'1'})}))u.searchParams.set(k,v);
 await page.goto(origin+'/cold-storage-host.html');await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);const f=page.frameLocator('iframe');
 try{await f.getByText(/rendered pixels/).waitFor({state:'attached',timeout:30000});}catch(error){console.error('Map render failed',mapArea,kind,id,embedded,await f.locator('body').innerText());throw error;}return f;};
 const cherenId='interaction:unova:cold-storage:cheren-container',clayId='interaction:unova:cold-storage:clay-container';
 const f=await guide('npcs',cherenId);
 await f.locator('[data-guide-temporary-story-npc][aria-label*="Cheren"]').waitFor();
 assert.equal(await f.locator('[data-guide-temporary-story-npc]').count(),9);
 assert.equal(await f.locator('[data-guide-temporary-story-npc][aria-label*="Clay"]').count(),0);
 assert.match(await f.locator('[data-guide-scene-group-preview]').innerText(),/four required Grunt battles; Clay arrives afterward/);
 assert.equal(await f.locator('#guideReferenceCorridor').count(),0);
 const battle=await guide('trainers','npc:unova:cold-storage:grunt-1');
 await battle.locator('[data-guide-temporary-story-npc][aria-label*="Cheren"]').waitFor();assert.equal(await battle.locator('[data-guide-temporary-story-npc]').count(),9);
 const clay=await guide('npcs',clayId);
 await clay.locator('[data-guide-temporary-story-npc][aria-label*="Clay"]').waitFor();assert.equal(await clay.locator('[data-guide-temporary-story-npc]').count(),1);
 const item=await guide('items','never');assert.equal(await item.locator('[data-guide-temporary-story-npc]').count(),0);
 for(const mode of ['stale','ambiguous']){invalid=mode;const stale=await guide('npcs',cherenId);assert.equal(await stale.locator('[data-guide-temporary-story-npc][aria-label*="Team Plasma"]').count(),0);}
 invalid=null;const normal=await guide(null,null,false);assert.equal(await normal.locator('[data-guide-temporary-story-npc]').count(),0);
 console.log(width,'PASS Cold Storage rescue, four-battle group, Clay custody, item phase and stale rejection');
 mapArea='Relic Castle';
 const ghetsis='interaction:unova:relic-castle:ghetsis-story-clue';
 const encounter=await guide('npcs',ghetsis);
 assert.equal(await encounter.locator('[data-guide-temporary-story-npc]').count(),3);
 for(const who of ['Ghetsis','Alder','Cheren'])assert.equal(await encounter.locator('[data-guide-temporary-story-npc][aria-label*="'+who+'"]').count(),1);
 assert.match(await encounter.locator('[data-guide-scene-group-preview]').innerText(),/dialogue scene; no battle here/);
 assert.equal(await encounter.locator('#guideReferenceCorridor').count(),0);
 for(const mode of ['stale','ambiguous']){invalid=mode;const stale=await guide('npcs',ghetsis);assert.equal(await stale.locator('[data-guide-temporary-story-npc][aria-label*="Alder"],[data-guide-temporary-story-npc][aria-label*="Cheren"]').count(),0);}
 invalid=null;const relicNormal=await guide(null,null,false);assert.equal(await relicNormal.locator('[data-guide-temporary-story-npc]').count(),0);
 const departure=async()=>{const u=new URL('/unova-local-review.html',origin);u.search=new URLSearchParams({region:'Unova',area:'Relic Castle',guide:'1',nextExit:'Desert Resort',hasPrior:'1',departureGoal:JSON.stringify(['unova:relic-castle','npcs',ghetsis])});
 await page.goto(origin+'/cold-storage-host.html');await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);const f=page.frameLocator('iframe');await f.getByText(/rendered pixels/).waitFor({state:'attached',timeout:30000});return f;};
 const retained=await departure();await retained.locator('[data-guide-departure-origin]').waitFor();
 assert.equal(await retained.locator('#mapGuideFloor').inputValue(),'1');
 assert.equal(await retained.locator('[data-guide-temporary-story-npc],#guideReferenceCorridor').count(),0);
 await retained.locator('#mapGuideFloor').selectOption('0');await retained.locator('#guideNextMapPin').waitFor();
 assert.match(await retained.locator('#guideNextMapPin').getAttribute('aria-label'),/Next exit: Desert Resort/);
 assert.equal(await retained.locator('[data-guide-departure-origin],#guideReferenceCorridor').count(),0);
 for(const mode of ['stale-origin','ambiguous-origin']){invalid=mode;const bad=await departure();assert.equal(await bad.locator('[data-guide-departure-origin],#guideReferenceCorridor').count(),0);}
 invalid=null;
 assert.equal(await profile(),before);console.log(width,'PASS Relic Castle three-person dialogue, stale rejection, ordinary Map and unchanged profile');
 }finally{await ctx.close()}}}
 finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
