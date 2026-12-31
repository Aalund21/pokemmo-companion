'use strict';
// Real authenticated Map and Guide viewer, native release protocol simulated
// from independent factual original-event fixtures. Real canonical card API;
// no real game/client, source sprites, or user profile accessed.
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),R=require('../beta-map-content-links.cjs'),{cases,directory}=require('./johto-finale-scene-fixtures.cjs');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const release='a'.repeat(64),region='IPKE',pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',sprite={src:pixel,w:16,h:16};
const alias={...directory,names:Object.fromEntries(Object.entries(directory.names).map(([k,v])=>[k,v.replace('Pokémon League','Indigo Plateau')])),groups:{'Victory Road':directory.groups['Victory Road'],'Indigo Plateau':directory.groups['Pokémon League']}};
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[],requested=[];
 let dir=directory,invalid=null;
 page.on('pageerror',e=>errors.push(e.stack));page.on('dialog',d=>{errors.push('Unexpected dialog: '+d.message());return d.accept()});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-johto-card-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:80vh;border:0}</style><main></main>'});
  if(u.pathname==='/api/map-npc-references'){requested.push([u.searchParams.get('region'),u.searchParams.get('area')]);return r.continue();}
  if(u.pathname==='/api/incremental-map/v1/current/'+region)return r.fulfill({json:{schema:1,region,release,payload:dir}});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/(\d+)$/)?.[1];
  if(id&&dir.names[id]){
   const c=cases.find(x=>x.section===id),raw=c?{...c.actor,role:'Native object — role unverified'}:null;
   if(raw&&invalid==='flag')raw.flag++;
   let actor=raw?R.regionalMarkerAnnotation(region,id,raw):null;
   // Deliberately stale annotated payload must fail again in the viewer.
   if(actor&&invalid==='stale')actor={...actor,movement:actor.movement+1};
   const markers=[actor,c?.trigger].filter(Boolean);
   if(invalid==='duplicate'&&actor)markers.push({...actor});
   const bounds=id==='179'?[0,0,2,2]:[0,0,1,1],cells=id==='179'?[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}]:[{x:0,z:0}];
   const sprites={[region]:Object.fromEntries(cases.map(v=>[v.actor.graphics,sprite]))};
   const payload={region,sectionId:id,section:{bounds,cells,complete_terrain:true,markers},images:{},sprites};
   return r.fulfill({json:{schema:1,release,region,sectionId:id,payload}});
  }
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 function url(c,extra={}){const u=new URL('/unova-local-review.html',origin);for(const [k,v] of Object.entries({region:'Johto',area:dir.names[c.section],...extra}))u.searchParams.set(k,v);return u.href;}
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
 async function card(scope,c,buttonName){
  const before=requested.length;const b=scope.getByRole('button',{name:buttonName,exact:true});await b.first().waitFor({timeout:20000});await b.first().click({timeout:15000});
  const d=scope.getByRole('dialog',{name:'NPC card'});
  await d.getByText('Interaction reference matched to this native marker. Current placement and behavior are unverified.',{exact:true}).waitFor({timeout:15000});
  assert.match(await d.innerText(),new RegExp(c.name));
  assert.match(await d.innerText(),/Original source-linked trainer reference only/);
  assert.equal(await d.getByText(/What happens here hasn’t been verified yet/).count(),0);
  if(requested.length>before)assert.deepEqual(requested.at(-1),['Johto',c.area]);
  await d.getByRole('button',{name:'Close NPC card'}).click();
 }
 async function reject(c,mode,wrongDir=false){
  invalid=mode;dir=wrongDir?{...alias,names:{...alias.names,302:'Wrong original room'}}:alias;
  await open(c);
  assert.equal(await page.getByRole('button',{name:'Inspect '+c.name,exact:true}).count(),0,mode);
  const generic=page.getByRole('button',{name:'Inspect Native object — role unverified',exact:true});assert.ok(await generic.count(),mode);
  await generic.first().focus();await generic.first().press('Enter');
  const d=page.getByRole('dialog',{name:'NPC card'});
  await d.getByText('What happens here hasn’t been verified yet.',{exact:true}).waitFor({timeout:15000});
  assert.equal(await d.getByText(/Interaction reference matched to this native marker/).count(),0);
  await d.getByRole('button',{name:'Close NPC card'}).click();
 }
 try{
  const before=await profile();
  for(const variant of width===390?[directory,alias]:[width===320?directory:alias]){
   dir=variant;invalid=null;
   for(const c of cases){await open(c);await card(page,c,'Inspect '+c.name);assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger]').count(),0);}
  }
  if(width===390){for(const bad of ['flag','stale','duplicate'])await reject(cases[1],bad);await reject(cases[1],null,true);}
  // Guide reuses existing original landmark and the same card, not another
  // completion button. Its original moving encounter stage stays unpinned.
  invalid=null;dir=alias;const c=cases[1];
  await page.goto(origin+'/synthetic-johto-card-host.html');
  const u=url(c,{area:c.area,guide:'1',goal:JSON.stringify([c.route,'trainers',c.id])});
  await page.evaluate(src=>{const f=document.createElement('iframe');f.src=src;document.querySelector('main').append(f)},u);
  const f=page.frameLocator('iframe');await f.locator('[data-guide-story-landmark]').waitFor({timeout:20000});
  await card(f,c,'Inspect '+c.name+' (original reference)');
  assert.equal(await f.locator('[data-guide-objective-pin]').count(),1);assert.equal(await f.locator('[data-guide-reference-path]').count(),0);
  if(width===390){
   for(const moving of [cases[0],cases.at(-1)]){
    const src=url(moving,{area:moving.area,guide:'1',goal:JSON.stringify([moving.route,'trainers',moving.id])});
    await page.evaluate(src=>{const f=document.createElement('iframe');f.src=src;document.querySelector('main').replaceChildren(f)},src);
    const mf=page.frameLocator('iframe');await mf.locator('[data-guide-scene-trigger]').waitFor({timeout:20000});
    await card(mf,moving,'Inspect '+moving.name+' (original appearance)');
    assert.equal(await mf.locator('[data-guide-scene-trigger]').count(),1);
    assert.equal(await mf.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
   }
  }
  assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-johto-map-card-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await verify(browser,origin,password,width);console.log(name,width,'PASS six exact Johto trainer map cards and Guide landmark, no progress mutation')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
