/* Actual embedded Guide renderer; synthetic artwork, approved original scene metadata only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),Q=require('../v5-map-npc-card.js'),U=require('./unova-room-appearance-fixtures.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
const base='http://127.0.0.1:9875',release=R.release,L=require('../beta-map-content-links.cjs');
function directFixture(index){
 const area='Nuvema Town',ref=R.read(area,'Unova'),ids=['392:actor:2','389:actor:4'],markers=ids.map(key=>{const n=L.records.find(r=>r.area===area&&r.key===key);return {key:n.key,type:n.type,script:n.script,x:(n.anchor[2]+.5)/32,y:(n.anchor[3]+.5)/32,sprite:n.sprite,sw:16,sh:24,conditional:true,...L.markerAnnotation(n.area,n.key,n.type,{kind:n.type,script:n.script,sprite:n.sprite,anchor:n.anchor})}});
 const views=markers.map((m,i)=>({kind:'native',zone:Number(ids[i].split(':')[0]),w:1,h:1,label:i?'Outdoor map':'Bianca’s house',...(i?{matrix:'0'}:{}),cells:[{x:0,y:0,size:1,id:0}],markers:[m]}));
 const id=L.records.find(r=>r.area===area&&r.key===ids[index]).id;return {area,ref,key:JSON.stringify([ref.routeId,'npcs',id]),view:views[index],other:views[1-index],expected:[markers[index]],direct:true};
}
function namedStoryFixture(route='kanto:route-25',room='bill-ticket'){
 const r=R.routes.get(route),ref=R.read(r.name,r.region),key=JSON.stringify([r.id,'rooms',room]),goal=Q.guideObjectiveDescriptor(ref,key);
 const id=goal.section,unit=['Kanto','Hoenn'].includes(r.region)?1:32,code={Kanto:'BPRE',Johto:'IPKE',Hoenn:'BPEE',Sinnoh:'CPUE'}[r.region],markers=[{type:'object',key:goal.appearanceKey,script:goal.appearanceScript,graphics:goal.appearanceGraphics,x:goal.appearanceX,z:goal.appearanceZ,movement:goal.appearanceMovement,flag:goal.appearanceFlag},{type:'object',key:goal.alternateKey,script:goal.alternateScript,graphics:goal.alternateGraphics,x:goal.alternateX,z:goal.alternateZ}],directory={unit,names:{[id]:goal.label,other:goal.group+' · Other floor'},groups:{[goal.group]:[id,'other']}},sprites=Object.fromEntries(markers.map(m=>[m.graphics,{src:R.image,w:16,h:24}]));
 return {r,region:r.region,ref,key,goal,id,code,unit,markers,directory,sprites,s:R.sectionFor(markers,unit)};
}
function psyduckFixture(){
 const area='Route 210',region='Sinnoh',r=R.routes.get('sinnoh:route-210'),ref=R.read(area,region),npc='interaction:sinnoh:route-210:psyduck-roadblock',key=JSON.stringify([r.id,'npcs',npc]),goal=Q.guideObjectiveDescriptor(ref,key),id='362',code='CPUE',unit=32;
 const rows=[...L.regionalActorRecords.filter(m=>m.npcId===npc),L.regionalActorRecords.find(m=>m.code===code&&m.section===id&&m.key==='o20')],markers=rows.map(m=>L.regionalMarkerAnnotation(code,id,m)),directory={unit,names:{[id]:area,other:area+' · Other floor'},groups:{[area]:[id,'other']}},sprites=Object.fromEntries(markers.map(m=>[m.graphics,{src:R.image,w:16,h:24}]));
 return {r,region,ref,key,goal,id,code,unit,markers,directory,sprites,s:R.sectionFor(markers,unit)};
}
function regionalDirectGroupFixture(route,suffix){
 const r=R.routes.get(route),region=r.region,area=r.name,ref=R.read(area,region),npc='interaction:'+route+':'+suffix,key=JSON.stringify([r.id,'npcs',npc]),goal=Q.guideObjectiveDescriptor(ref,key),id=goal.section,code=region==='Hoenn'?'BPEE':'IPKE',unit=region==='Hoenn'?1:32;
 const markers=L.regionalActorRecords.filter(m=>m.npcId===npc).map(m=>L.regionalMarkerAnnotation(code,id,m)),directory={unit,names:{[id]:area,other:area+' · Other floor'},groups:{[area]:[id,'other']}},sprites=Object.fromEntries(markers.map(m=>[m.graphics,{src:R.image,w:16,h:24}]));
 return {r,region,ref,key,goal,id,code,unit,markers,directory,sprites,s:R.sectionFor(markers,unit)};
}
function openingFixture(){
 const area='Nuvema Town',ref=R.read(area,'Unova'),ids=['391:actor:0','391:actor:1'],markers=ids.map(key=>{const n=L.records.find(r=>r.area===area&&r.key===key);return {key:n.key,type:n.type,script:n.script,x:(n.anchor[2]+.5)/32,y:(n.anchor[3]+.5)/32,sprite:n.sprite,sw:16,sh:24,conditional:true,...L.markerAnnotation(n.area,n.key,n.type,{kind:n.type,script:n.script,sprite:n.sprite,anchor:n.anchor})}});
 const v=(zone,markers)=>({zone,kind:'native',w:1,h:1,label:'Section '+zone,cells:[{x:0,y:0,size:1,id:0}],markers});
 return {area,ref,opening:true,view:v(391,markers),other:v(390,[]),expected:markers};
}
(async()=>{
 const browser=await chromium.launch();
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];let current,bad=false;page.on('pageerror',e=>errors.push(e.message));
  await page.route(base+'/**',r=>{const u=new URL(r.request().url());
   if(u.pathname==='/host')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><iframe style="width:100%;height:700px;border:0"></iframe>'});
   if(u.pathname==='/api/unova-map/v122/npc-references'||u.pathname==='/api/map-npc-references')return r.fulfill({json:current.ref});
   if(/\/api\/unova-map\/(current|v122)\/catalog$/.test(u.pathname)){
    const v=bad?{...current.view,markers:[...current.view.markers,current.expected[0]]}:current.view;
    return r.fulfill({json:{version:'v122',release,areas:[{name:current.area,views:[current.other,v]}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:current.area}],labels:[{name:current.area,x:5.5,y:5.5}],access:[]}]}});
   }
   if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
   if(/\/api\/unova-map\/(current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(R.image.split(',')[1],'base64')});
   if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['BPRE','IPKE','BPEE','CPUE']}});
   if(u.pathname==='/api/incremental-map/v1/current/'+current.code)return r.fulfill({json:{schema:1,region:current.code,release,payload:current.directory}});
   const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([A-Za-z0-9_]+)$/);
   if(m&&m[1]===current.code){
    const sectionId=m[2],selected=sectionId===current.id,section=selected?(bad?{...current.s,markers:[...current.s.markers,current.markers[0]]}:current.s):{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0,image:'terrain'}],markers:[]};
    return r.fulfill({json:{schema:1,region:current.code,release,sectionId,payload:{region:current.code,sectionId,section,images:{terrain:R.image},sprites:{[current.code]:selected?current.sprites:{}}}}});
   }
   if(/^\/(?:unova-local-review\.html|[\w.-]+\.js)$/.test(u.pathname)){const f=path.join(__dirname,'..',u.pathname.slice(1));if(fs.existsSync(f))return r.fulfill({contentType:u.pathname.endsWith('.js')?'text/javascript':'text/html',body:fs.readFileSync(f)});}
   return r.fulfill({status:404,body:'not found'});
  });
  async function open(guide=true,continued=false,priorOverride=null){
   await page.goto(base+'/host');const q={region:current.region||'Unova',area:current.area||current.r.name,...(guide?(current.opening?{guide:'1',storyScene:'nuvema-opening',room:'bedroom'}:{guide:'1',goal:current.key,...(priorOverride||continued?{fromGoal:priorOverride||current.key,hasPrior:'1'}:{})}):{})};
   await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams(q));return page.frameLocator('iframe');
  }
  async function show(expected){
   const f=await open(),npc=f.locator('[data-guide-temporary-story-npc]');await npc.first().waitFor({state:'attached'});
   assert.equal(await npc.count(),expected);
   assert.match(await npc.first().getAttribute('aria-label'),/temporary original scene reference; current position unverified/);
   assert.equal(await npc.first().locator('image').count(),1);
   assert.equal(await f.locator('[data-guide-objective-pin],#guideReferenceCorridor,[data-guide-reference-path]').count(),0);
   assert.ok(await npc.first().evaluate(e=>getComputedStyle(e).pointerEvents==='none'));
   return f;
  }
  for(const row of [U.groups[0],U.groups[3]]){
   current=U.fixture(row);const scene=Q.unovaRoomAppearanceActors(current.goal,current.proof,[current.other,current.view],current.view,'v122'),expected=Q.temporaryStoryActorPlacements(scene,current.view,'Unova').length;assert(expected>0);
   let f=await show(expected);
   await f.getByLabel('Map section').selectOption('0');await f.locator('[data-guide-temporary-story-npc]').first().waitFor({state:'detached'});
   await f.getByLabel('Map section').selectOption('1');await f.locator('[data-guide-temporary-story-npc]').first().waitFor({state:'attached'});
   f=await open(true,true);await f.locator('[data-guide-scene-appearance]').first().waitFor();assert.equal(await f.locator('[data-guide-temporary-story-npc]').count(),0);
   f=await open(false);await f.locator('#hostedMapCanvas').waitFor();await f.getByLabel('Map section').selectOption('1');await f.getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-temporary-story-npc]').count(),0);
   console.log(width,current.area,current.room,expected,'temporary sprites; disappear off-scene and outside Guide');
  }
  const cases=[R.cases[0],R.cases[2],R.cases[3],R.cases[4]];
  for(const row of cases){
   current=R.fixture(row);const actors=Q.regionalRoomAppearanceActors(current.goal,current.proof,current.id,current.s,current.unit),expected=Q.temporaryStoryActorPlacements(actors,current.s,current.region,current.unit).length;assert(expected>0);
   const f=await show(expected);
   await f.getByLabel('Browse sections in this area').selectOption('other');await f.locator('[data-guide-temporary-story-npc]').first().waitFor({state:'detached'});
   await f.getByLabel('Browse sections in this area').selectOption(current.id);await f.locator('[data-guide-temporary-story-npc]').first().waitFor({state:'attached'});
   const continued=await open(true,true);await continued.locator('[data-guide-scene-appearance]').first().waitFor();assert.equal(await continued.locator('[data-guide-temporary-story-npc]').count(),0);
   console.log(width,current.region,current.goal.id,expected,'temporary sprites; cleared on floor change');
  }
  current=namedStoryFixture();const bill=await show(1);
  assert.match(await bill.locator('[data-guide-temporary-story-npc]').first().getAttribute('aria-label'),/Clefairy/);
  assert.equal(await bill.locator('[data-guide-scene-appearance]').count(),2);
  console.log(width,'Bill primary story form shown on map; alternate form remains appearance-only');
  // Exact named joint scenes can show both participants. Mutually exclusive
  // alternates above (Bill) continue to show only the active primary.
  for(const [route,room] of [['sinnoh:jubilife-city','jubilife-galactic-scene'],['sinnoh:spear-pillar','spear-grunts-scene'],['sinnoh:spear-pillar','spear-commanders-scene'],['sinnoh:veilstone-city','veilstone-dex-grunts-scene'],['hoenn:mt-chimney','chimney-grunts-scene'],['johto:team-rocket-hq','hq-ariana-scene']]){
   current=namedStoryFixture(route,room);const f=await show(2);const labels=await f.locator('[data-guide-temporary-story-npc]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
   for(const name of [current.goal.appearanceName,current.goal.alternateName])assert(labels.some(l=>l.startsWith(name+' ·')));
   const continued=await open(true,true);await continued.locator('[data-guide-scene-appearance]').first().waitFor();assert.equal(await continued.locator('[data-guide-temporary-story-npc]').count(),0);
   console.log(width,room,'both named story actors shown together');
  }
  // A different active scene on the same floor must not display the
  // original staging sprites from an inactive event. Regular Map still
  // exposes those original references and the selected coupon stays visible.
  current=namedStoryFixture('sinnoh:jubilife-city','jubilife-galactic-scene');
  current.markers[0].role='Original staging actor A';current.markers[1].role='Original staging actor B';
  const couponKey=JSON.stringify([current.r.id,'rooms','jubilife-coupon-1']),coupon=Q.guideObjectiveDescriptor(current.ref,couponKey);
  const clown={type:'object',key:coupon.appearanceKey,script:coupon.appearanceScript,graphics:coupon.appearanceGraphics,x:coupon.appearanceX,z:coupon.appearanceZ,movement:coupon.appearanceMovement,flag:coupon.appearanceFlag,role:'Permanent quiz reference'};
  current.markers.push(clown);current.s=R.sectionFor(current.markers,current.unit);current.sprites[clown.graphics]={src:R.image,w:16,h:24};current.key=couponKey;current.goal=coupon;
  let distinct=await show(1);
  const groupButtons=frame=>frame.getByRole('button',{name:'Inspect Galactic Grunts · shared encounter',exact:true});
  assert.equal(await groupButtons(distinct).count(),0,'inactive original scene actors must not appear as native markers');
  distinct=await open(false);await groupButtons(distinct).first().waitFor({state:'attached'});assert.equal(await groupButtons(distinct).count(),2);
  await distinct.getByRole('button',{name:'Inspect Permanent quiz reference',exact:true}).waitFor({state:'attached'});
  assert.equal(await distinct.locator('[data-guide-temporary-story-npc]').count(),0);
  console.log(width,'inactive Jubilife actors suppressed only in Guide; ordinary Map retains references');
  current=psyduckFixture();const groupKey=current.key;
  const psyduckButtons=frame=>frame.getByRole('button',{name:'Inspect Psyduck (group obstruction)',exact:true});
  const cynthiaButton=frame=>frame.getByRole('button',{name:'Inspect Cynthia',exact:true});
  let phase=await open(),rings=phase.locator('[data-guide-temporary-story-npc]');await rings.first().waitFor({state:'attached'});
  assert.equal(await rings.count(),4);assert.equal(await rings.locator('image').count(),0);assert.equal(await psyduckButtons(phase).count(),4);assert.equal(await cynthiaButton(phase).count(),0);
  assert.equal(await phase.locator('[data-guide-reference-path]').count(),0);
  // A missing or duplicated group member must not create an active group or hide Cynthia.
  const original=current.s;
  current.s={...original,markers:original.markers.filter(m=>m.key!=='o28')};phase=await open();await cynthiaButton(phase).waitFor({state:'attached'});assert.equal(await phase.locator('[data-guide-temporary-story-npc]').count(),0);assert.equal(await phase.locator('[data-guide-objective-pin]').count(),0);current.s=original;
  bad=true;phase=await open();await cynthiaButton(phase).waitFor({state:'attached'});assert.equal(await phase.locator('[data-guide-temporary-story-npc]').count(),0);assert.equal(await phase.locator('[data-guide-objective-pin]').count(),0);bad=false;
  // A competing tile keeps the entire group as ordinary source references,
  // even when canonical group identity remains intact.
  current.s={...original,markers:[...original.markers,{...original.markers.find(m=>m.key==='o19'),key:'conflicting-original-actor',referenceCandidate:false}]};
  phase=await open();await cynthiaButton(phase).waitFor({state:'attached'});assert.equal(await phase.locator('[data-guide-temporary-story-npc]').count(),0);assert.equal(await phase.locator('[data-guide-reference-path]').count(),0);current.s=original;
  current.key=JSON.stringify([current.r.id,'items','charm']);current.goal=Q.guideObjectiveDescriptor(current.ref,current.key);
  phase=await open(true,false,groupKey);rings=phase.locator('[data-guide-temporary-story-npc]');await rings.first().waitFor({state:'attached'});assert.equal(await rings.count(),1);
  assert.match(await rings.getAttribute('aria-label'),/Cynthia/);assert.equal(await psyduckButtons(phase).count(),0);assert.equal(await cynthiaButton(phase).count(),1);assert.equal(await phase.locator('[data-guide-reference-path]').count(),0);
  // Without the actual completed prior recorded in Guide, retain the group.
  phase=await open();await psyduckButtons(phase).first().waitFor({state:'attached'});assert.equal(await psyduckButtons(phase).count(),4);
  phase=await open(false);await psyduckButtons(phase).first().waitFor({state:'attached'});assert.equal(await psyduckButtons(phase).count(),4);assert.equal(await cynthiaButton(phase).count(),1);assert.equal(await phase.locator('[data-guide-temporary-story-npc]').count(),0);
  console.log(width,'Route 210 four-actor obstruction to Cynthia handoff, missing group fail-closed and normal Map preserved');
  for(const [route,suffix,count] of [['johto:burned-tower','beasts-scene',3],['johto:team-rocket-hq','electrode-signal',3],['johto:team-rocket-hq','password-grunts',2],['hoenn:mt-pyre','aqua-summit-approach',4]]){
   current=regionalDirectGroupFixture(route,suffix);assert.equal(current.markers.length,count);
   let f=await open(),rings=f.locator('[data-guide-temporary-story-npc]');await rings.first().waitFor({state:'attached'});assert.equal(await rings.count(),count,suffix);assert.equal(await rings.locator('image').count(),0);assert.equal(await f.locator('[data-guide-reference-path]').count(),0);
   assert.equal(await f.getByRole('button',{name:/^Inspect /}).count(),count);
   f=await open(false);await f.getByRole('button',{name:/^Inspect /}).first().waitFor({state:'attached'});assert.equal(await f.getByRole('button',{name:/^Inspect /}).count(),count);assert.equal(await f.locator('[data-guide-temporary-story-npc]').count(),0);
   bad=true;f=await open();await f.getByRole('button',{name:/^Inspect /}).first().waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-temporary-story-npc],[data-guide-objective-pin],[data-guide-reference-path]').count(),0);bad=false;
   console.log(width,suffix,count,'same-scene group members shown together; stale source fails closed');
  }
  current=openingFixture();let opening=await open();const starting=opening.locator('[data-guide-temporary-story-npc]');await starting.first().waitFor({state:'attached'});assert.equal(await starting.count(),2);
  assert.equal(await opening.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
  assert.equal(await opening.getByLabel('Map section').inputValue(),'1');await opening.getByLabel('Map section').selectOption('0');await starting.first().waitFor({state:'detached'});console.log(width,'Nuvema starter room shows its original story rivals, with no guessed starter target');
  for(const i of [0,1]){
   current=directFixture(i);const f=await open(),npc=f.locator('[data-guide-temporary-story-npc]');await npc.waitFor({state:'attached'});
   assert.equal(await npc.count(),1);assert.match(await npc.getAttribute('aria-label'),i?/Cheren/:/Bianca/);
   // Direct target retains its useful existing sprite/card; the temporary
   // ring must not draw a duplicate or expose the other story scene.
   assert.equal(await npc.locator('image').count(),0);
   await f.getByLabel('Map section').selectOption('0');await npc.waitFor({state:'detached'});
   console.log(width,i?'Cheren at the lab approach':'Bianca at home','temporary active story figure only');
  }
  // Inconsistent present source record suppresses all temporary placement.
  current=U.fixture(U.groups[0]);bad=true;const f=await open();await f.locator('#mapGuideFloor').selectOption('1');await f.getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-temporary-story-npc]').count(),0);bad=false;
  assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
