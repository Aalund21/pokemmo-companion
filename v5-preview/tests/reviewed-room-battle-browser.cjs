'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{cases,directory,villa}=require('./reviewed-room-battle-fixtures.cjs');
const pw=require('playwright');
const release='d'.repeat(64),pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];let invalid=null;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-room-battle-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:90vh;border:0}</style><main><iframe></iframe></main>'});
  const code=u.pathname.match(/^\/api\/incremental-map\/v1\/current\/(\w+)$/)?.[1],row=cases.find(c=>c.code===code);
  if(row){let dir=directory(row);if(invalid==='directory')dir={...dir,names:{...dir.names,[cases[0].section]:'Wrong'}};return r.fulfill({json:{schema:1,region:code,release,payload:dir}})}
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const found=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/(\w+)\/sections\/([\d_]+)$/);
  if(found){const [,code,id]=found,c=cases.find(x=>x.code===code&&x.section===id);if(c){const gba=c.region==='Kanto',bounds=gba?[0,0,150,150]:[0,0,32,32],cells=gba?[{x:0,z:0,w:150,h:150}]:[{x:0,z:0}];return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds,cells,complete_terrain:invalid!=='incomplete',markers:[]},images:{},sprites:{}}}})}}
  if(/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname)){
   const views=villa();if(invalid==='villa')views[1].markers=views[1].markers.slice(1);
   return r.fulfill({json:{version:'v122',release,areas:[{name:'Undella Town',views}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Undella Town'}],labels:[{name:'Undella Town',x:5.5,y:5.5}],access:[]}]}});
  }
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(pixel.split(',')[1],'base64')});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 async function guide(c,raw,room=true,guide=true){
  const u=new URL('/unova-local-review.html',origin);for(const [k,v] of Object.entries({region:c.region,area:c.area,...(guide?{guide:'1',goal:raw}:{})}))u.searchParams.set(k,v);
  await page.goto(origin+'/synthetic-room-battle-host.html',{waitUntil:'domcontentloaded'});
  await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);const f=page.frameLocator('iframe');
  if(room)await f.locator('[data-guide-room-reference]').waitFor({timeout:25000});else if(c.region==='Unova')await f.locator('#hostedMapCanvas').waitFor({timeout:25000});else await f.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({state:'attached',timeout:25000});
  return f;
 }
 async function inspect(f,c,i){
  const button=f.locator('[data-guide-room-battle-card]');await button.waitFor({timeout:15000});await button.focus();await button.press('Enter');
  const d=f.getByRole('dialog',{name:'NPC card'});
  await d.getByText('Source-listed battle context. Current availability, individual position and walking path are unverified.',{exact:true}).waitFor({timeout:15000});
  const idx=i===null?c.ids.map((_,i)=>i):[i];
  assert.deepEqual(await d.getByText(/^Lv \d+$/).allTextContents(),idx.flatMap(n=>c.levels[n].map(l=>'Lv '+l)));
  if(i!==null)assert.equal(await d.getByRole('heading',{name:c.names[i],exact:true}).count(),1);
  else if(c.ids.length>1)for(const n of idx)assert.equal(await d.getByRole('heading',{name:'Listed reference '+(n+1)+' · '+c.names[n],exact:true}).count(),1,c.area);
  if(c.region==='Kanto')assert.equal(await d.getByText('Unknown Pokémon',{exact:true}).count(),idx.flatMap(n=>c.levels[n]).length);
  if(c.region==='Sinnoh')assert.equal(await d.getByRole('combobox',{name:'NPC battle stage'}).first().inputValue(),'1');
  if(c.region==='Unova'){assert.equal(await d.getByText(/Draco|Relic item buyer/).count(),0);assert.match(await d.innerText(),/reported the next-day sequence not unlocking/);}
  await d.getByRole('button',{name:'Close NPC card'}).click();
  assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger],#guideReferenceCorridor').count(),0);
 }
 try{
  const before=await profile();
  for(const c of cases){
   for(const [i,id] of c.ids.entries()){const f=await guide(c,JSON.stringify([c.route,'trainers',id]));await inspect(f,c,i);console.log(width,c.region,id,'PASS');}
   const f=await guide(c,JSON.stringify([c.route,'rooms',c.room]));await inspect(f,c,null);console.log(width,c.area,'room list PASS');
  }
  // Non-Guide browsing must not expose context actions.
  let c=cases.at(-1);const ordinary=new URL('/unova-local-review.html',origin);ordinary.searchParams.set('region','Unova');ordinary.searchParams.set('area',c.area);await page.goto(ordinary.href);
  await page.getByLabel('Map section',{exact:true}).selectOption('1');await page.getByText(/rendered pixels/).waitFor({timeout:20000});
  assert.equal(await page.locator('[data-guide-room-battle-card]').count(),0);
  c=cases[0];let f;
  for(const bad of ['directory','incomplete']){
   invalid=bad;f=await guide(c,JSON.stringify([c.route,'trainers',c.ids[0]]),false);
   assert.equal(await f.locator('[data-guide-room-battle-card]').count(),0,bad);
  }
  invalid='villa';c=cases.at(-1);f=await guide(c,JSON.stringify([c.route,'trainers',c.ids[0]]),false);
  await f.getByLabel('Map section',{exact:true}).selectOption('1');
  await f.getByText(/rendered pixels/).waitFor({state:'attached',timeout:20000});
  assert.equal(await f.locator('[data-guide-room-battle-card]').count(),0);
  invalid=null;f=await guide(c,JSON.stringify([c.route,'trainers',c.ids[0]]));await f.locator('[data-guide-room-battle-card]').waitFor();
  await f.getByLabel('Map section',{exact:true}).selectOption('0');
  await f.locator('[data-guide-room-battle-card]').waitFor({state:'detached'});
  await f.getByLabel('Map section',{exact:true}).selectOption('1');await inspect(f,c,0);
  assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-room-battle-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{const browser=await pw.chromium.launch({headless:true});try{for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280]){await verify(browser,origin,password,width);console.log('Chromium',width,'PASS 10 individual and 4 room contexts, ordinary browsing, invalid rooms and unchanged progress')}}finally{await browser.close()}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
