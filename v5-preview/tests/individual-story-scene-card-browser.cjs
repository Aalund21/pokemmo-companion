'use strict';
// Authenticated local Map and embedded Guide. Real canonical reference API;
// independent synthetic original actor metadata and mock 1px sprites, no game.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),R=require('../beta-map-content-links.cjs'),{cases,rawActor,directory}=require('./individual-story-scene-card-fixtures.cjs');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const release='a'.repeat(64),pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',sprite={src:pixel,w:16,h:16};
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[],requested=[];
 let invalid=null;
 page.on('pageerror',e=>errors.push(e.stack));page.on('dialog',d=>{errors.push('Unexpected dialog: '+d.message());return d.accept()});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-story-card-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:80vh;border:0}</style><main></main>'});
  if(u.pathname==='/api/map-npc-references'){requested.push([u.searchParams.get('region'),u.searchParams.get('area')]);return r.continue();}
  const code=u.pathname.match(/^\/api\/incremental-map\/v1\/current\/(\w+)$/)?.[1],row=cases.find(c=>c.code===code);
  if(row){
   let dir=directory(row);
   if(invalid==='wrongDirectory'&&code==='BPRE')dir={...dir,groups:{...dir.groups,Wrong:['3_3']}};
   return r.fulfill({json:{schema:1,region:code,release,payload:dir}});
  }
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const found=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/(\w+)\/sections\/([\d_]+)$/);
  if(found){
   const [,code,id]=found,relevant=cases.filter(x=>x.code===code&&x.section===id);
   if(relevant.length){
    let markers=relevant.map(c=>R.regionalMarkerAnnotation(code,id,rawActor(c)));
    if(id==='3_3'&&invalid==='flag')markers[0]={...markers[0],flag:61};
    if(id==='3_3'&&invalid==='duplicate')markers.push({...markers[0]});
    if(id==='175'&&invalid==='stale')markers[0]={...markers[0],referenceSource:'https://example.test'};
    if(id==='256')markers.push({type:'coordinate',key:'c0',script:2,variable:16617,value:0,x:12,z:48,width:2,length:1});
    if(id==='9_8')markers.push({type:'object',key:'object0',script:'unresolved',graphics:46,x:13,z:6,role:'Native object — role unverified'});
    const gba=relevant[0].unit===1,bounds=gba?[0,0,32,48]:[0,0,2,2],cells=gba?[{x:0,z:0,w:32,h:48}]:[{x:0,z:0},{x:0,z:1},{x:1,z:0},{x:1,z:1}];
    const sprites=invalid==='noSprite'?{}:{[code]:Object.fromEntries(markers.filter(m=>m.type==='object').map(m=>[m.graphics,sprite]))};
    return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds,cells,complete_terrain:true,markers},images:{},sprites}}});
   }
  }
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 function url(c,extra={}){const u=new URL('/unova-local-review.html',origin);for(const [k,v] of Object.entries({region:c.region,area:c.label,...extra}))u.searchParams.set(k,v);return u.href;}
 async function open(c){
  await page.goto(url(c),{waitUntil:'domcontentloaded'});
  await page.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({timeout:20000});
  const h=page.getByRole('heading',{name:new RegExp('· '+c.section+'$')});
  if(!(await h.count())){
   const picker=page.getByLabel('Choose section',{exact:true});if(!await picker.isVisible())await page.getByRole('button',{name:'Find',exact:true}).click();
   await page.getByLabel('Find area or floor').fill('');await picker.selectOption(c.section);await page.getByRole('button',{name:'Open area',exact:true}).click();
  }
  await h.waitFor({timeout:20000});
 }
 async function guide(c){
  await page.goto(origin+'/synthetic-story-card-host.html');
  const src=url(c,{area:c.area,guide:'1',goal:JSON.stringify([c.route,'rooms',c.room])});
  await page.evaluate(src=>{const f=document.createElement('iframe');f.src=src;document.querySelector('main').replaceChildren(f)},src);
  const f=page.frameLocator('iframe');await f.locator('[data-guide-room-reference]').waitFor({timeout:20000});return f;
 }
 async function card(scope,c,button){
  const before=requested.length;await button.waitFor({timeout:20000});await button.focus();await button.press('Enter');
  const d=scope.getByRole('dialog',{name:'NPC card'});
  await d.getByText('Original story encounter reference. Current placement, roster and battle state are unverified.',{exact:true}).waitFor({timeout:15000});
  assert.equal(await d.getByRole('heading',{name:c.cardName,exact:true}).count(),1,c.room);
  assert.deepEqual(await d.getByText(/^Lv \d+$/).allTextContents(),c.levels.map(x=>'Lv '+x));
  if(c.area!==c.cardArea)await d.getByText(/source-listed battle and progress remain in Route 24/).waitFor();
  if(c.starters){
   const sel=d.getByLabel('NPC battle stage');
   for(let i=0;i<c.starters.length;i++){
    await sel.selectOption(String(i+1));assert.match(await sel.locator('option:checked').innerText(),new RegExp(c.starters[i]));
    assert.equal(await d.getByText(c.finalSpecies[i],{exact:true}).count(),1,c.starters[i]);
   }
  }else assert.equal(await d.getByRole('heading',{name:'Battle',exact:true}).count(),1);
  if(requested.length>before)assert.deepEqual(requested.at(-1),[c.region,c.cardArea]);
  await d.getByRole('button',{name:'Close NPC card'}).click();
 }
 try{
  const before=await profile(),gary=cases[0];
  await open(gary);await card(page,gary,page.getByRole('button',{name:'Inspect Rival Gary',exact:true}));
  if(width===390){
   for(const bad of ['flag','duplicate','wrongDirectory']){
    invalid=bad;await open(gary);assert.equal(await page.getByRole('button',{name:'Inspect Rival Gary',exact:true}).count(),0,bad);
    const generic=page.getByRole('button',{name:'Inspect Native object — role unverified',exact:true}).first();
    const start=requested.length;await generic.waitFor();await generic.focus();await generic.press('Enter');
    const d=page.getByRole('dialog',{name:'NPC card'});await d.getByText('What happens here hasn’t been verified yet.',{exact:true}).waitFor();
    assert.ok(!requested.slice(start).some(x=>x[1]==='Route 24'));await d.getByRole('button',{name:'Close NPC card'}).click();
   }
  }
  invalid=null;
  for(const c of cases){
   const f=await guide(c),btn=f.getByRole('button',{name:/^Inspect .+ \(original appearance\)$/});
   assert.equal(await btn.count(),1,c.room);const directions=await f.locator('[data-guide-room-reference]').innerText();
   await card(f,c,btn.first());
   assert.equal(await f.locator('[data-guide-room-reference]').innerText(),directions);
   assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
   if(c.room==='meadow-grunt-first')assert.equal(await f.locator('[data-guide-scene-trigger]').count(),1);
   else assert.equal(await f.locator('[data-guide-scene-trigger]').count(),0);
  }
  if(width===390){
   invalid='stale';let f=await guide(cases[2]);assert.equal(await f.getByRole('button',{name:/^Inspect .+ \(original appearance\)$/}).count(),0);
   invalid='noSprite';f=await guide(gary);await card(f,gary,f.getByRole('button',{name:'View trainer card',exact:true}));assert.equal(await f.locator('[data-guide-scene-appearance]').count(),0);
  }
  assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-individual-story-card-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await verify(browser,origin,password,width);console.log(name,width,'PASS nine individual encounter previews and Route 24 map card')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}}
)().catch(e=>{console.error(e);process.exitCode=1});
