'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{createServer}=require('../beta-server.cjs'),{cases,directory,views}=require('./mmo-room-battle-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),pw=require('playwright');
const release='e'.repeat(64),pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
async function verify(browser,origin,password,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[],api=[];let current,invalid=null;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-mmo-room-battle-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:90vh;border:0}</style><main><iframe></iframe></main>'});
  if(['/api/unova-map/v122/npc-references','/api/map-npc-references'].includes(u.pathname)){api.push([u.searchParams.get('region')||'Unova',u.searchParams.get('area')]);return r.continue();}
  const code=u.pathname.match(/^\/api\/incremental-map\/v1\/current\/(\w+)$/)?.[1],row=cases.find(c=>c.code===code);
  if(row){let dir=directory(row);
    if(code==='CPUE'){
     for(const [id,group,label] of [['220','Spear Pillar','Spear Pillar · section 220'],['308','Galactic HQ','Galactic HQ · 4F'],['581','Distortion World','Distortion World · B7F']]){
      dir.names[id]=label;dir.groups[group]=[id];
     }
    }
    if(current.dropSpec&&code==='BPRE'){
     const d=current.dropSpec;dir.names[d.id]=d.label;dir.names[d.target]=d.targetLabel;
     if(d.returnGoal)dir.names[d.returnGoal.target]=d.returnGoal.exitName;
     dir.groups[d.area]=[...new Set([...(dir.groups[d.area]||[]),d.id,d.target,...(d.returnGoal?[d.returnGoal.target]:[])])];
    }
    if(invalid==='directory')dir={...dir,names:{...dir.names,[current.section]:'Wrong'}};return r.fulfill({json:{schema:1,region:code,release,payload:dir}})}
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const found=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/(\w+)\/sections\/([\d_]+)$/);
  if(found){const [,code,id]=found;
   if(code==='BPRE'&&current.dropSpec?.id===id){
    const d=current.dropSpec,markers=d.warps.map(([key,x,z,target_warp,ax,az])=>({key,type:'warp',status:'linked',x,z,target:d.target,target_warp,arrival:[ax,az]}));
    if(d.boulder)markers.push(d.boulder);if(invalid==='drop-marker')markers[0].target_warp++;
    if(d.returnGoal?.target===id)markers.push({...d.returnGoal.reciprocal,reciprocal:true});
    return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds:[0,0,60,50],complete_terrain:true,cells:[{x:0,z:0,w:60,h:50}],markers},images:{},sprites:{}}}});
   }

   if(code==='BPRE'&&current.dropSpec?.returnGoal){
    const d=current.dropSpec,g=d.returnGoal,markers=[];
    if(id===d.target){
     const rows=d.room==='mansion-west-drop'?[['w7',19,22,3,18,18],['w8',20,22,4,19,18]]:[['w8',34,19,4,34,18]];
     markers.push(...rows.map(([key,x,z,target_warp,ax,az])=>({key,type:'warp',status:'linked',x,z,target:d.id,target_warp,arrival:[ax,az]})));
     if(invalid==='drop-arrival')markers[0].arrival=[0,0];markers.push({...g.goal,reciprocal:true});
    }else if(id===g.target)markers.push({...g.reciprocal,reciprocal:true});
    if(markers.length)return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds:[0,0,60,50],cells:[{x:0,z:0,w:60,h:50}],complete_terrain:true,markers},images:{},sprites:{}}}});
   }
   if(code==='CPUE'&&['220','308'].includes(id)){
    const L=require('../beta-map-content-links.cjs'),raw=L.regionalActorRecords.find(x=>x.code===code&&x.section===id&&x.key===(id==='220'?'o4':'o0'));
    const m=L.regionalMarkerAnnotation(code,id,{key:raw.key,type:raw.type,script:raw.script,role:raw.role,graphics:raw.graphics,x:raw.x,z:raw.z});
    if(invalid==='regional-appearance')m.graphics+=1;
    const cells=[{x:Math.floor(raw.x/32),z:Math.floor(raw.z/32)}];
    return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds:[0,0,2,2],cells,complete_terrain:true,markers:[m]},images:{},sprites:{[code]:{[raw.graphics]:{src:pixel,w:16,h:24}}}}}});
   }
   if(code==='CPUE'&&id==='581')return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds:[0,0,1,1],cells:[{x:0,z:0}],complete_terrain:true,markers:[]},images:{},sprites:{}}}});
   const c=cases.find(x=>x.code===code&&x.section===id);if(c){const gba=['BPRE','BPEE'].includes(c.code),bounds=gba?[0,0,150,150]:[0,0,32,32],cells=gba?[{x:0,z:0,w:150,h:150}]:[{x:0,z:0}];return r.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{region:code,sectionId:id,section:{bounds,cells,complete_terrain:invalid!=='incomplete',markers:[]},images:{},sprites:{}}}})}}
  if(/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname)){
   const vs=views(current);if(current.area==='Castelia Gate')vs[0].markers=current.anchors;if(invalid==='cells')vs[0].cells=vs[0].cells.slice(1);
   const areas=[{name:current.area,views:vs}];
   if(current.nimbasaChain){
    // Synthetic artwork, exact reviewed native reciprocal gateways.
    const door=(key,x,y,name,zone,matrix,arrivalKey,ax,ay,footprint)=>({key,type:'warp',conditional:false,x:x/32,y:y/32,arrivalKey,...(footprint?{footprint}:{}),destination:{name,zone,...(matrix==null?{}:{matrix}),arrival:[ax/32,ay/32]}});
    const view=(zone,matrix,markers,label='Outdoor map')=>({kind:'native',zone,matrix,label,w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers});
    const L=require('../beta-map-content-links.cjs'),raw=L.records.find(x=>x.key==='326:actor:11'),actor={key:raw.key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:46.5/32,y:104.5/32,sw:16,sh:24,...L.markerAnnotation(raw.area,raw.key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})};
    vs[0]={...view(326,'0',[actor,door('326:0',45.5,9.5,'Nimbasa Gate',90,null,'90:1',4.5,14.5,[3,1])]),w:2,h:4,cells:[{x:1,y:0,size:1,id:0},{x:1,y:3,size:1,id:0}]};
    const gateEntry=door('90:1',4.5,14.5,'Route 4',326,'0','326:0',45.5,9.5,[3,1]),gateExit=door('90:0',4.5,1.5,'Nimbasa City',62,'0','62:0',45.5,63.5,[3,1]),cityEntry=door('62:0',45.5,63.5,'Nimbasa Gate',90,null,invalid==='nimbasa-reciprocal'?'wrong':'90:0',4.5,1.5,[3,1]);
    const eastExit=door('92:0',7.5,5.5,'Nimbasa City',62,'0','62:8',28.5,11.5),cityEast=door('62:8',28.5,11.5,'Nimbasa Gate',92,null,'92:0',7.5,5.5);
    if(invalid==='nimbasa-ambiguous')vs[0].markers.push({...vs[0].markers[1],key:'326:8',x:48.5/32});
    const rescue=['62:actor:8','62:actor:9','62:actor:10'].map((key,i)=>{const raw=L.records.find(x=>x.key===key),[x,y]=[[15,17],[16,18],[12,18]][i];return {key,type:raw.type,script:raw.script,nativeSprite:invalid==='rescue-stale'&&i===1?999:raw.sprite,sprite:raw.sprite+1000,x:1+(x+.5)/32,y:1+(y+.5)/32,conditional:true,sw:16,sh:24,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})}});
    // The west gate is distinct from the eastern gate; reviewed native apertures.
    const cityWest=door('62:1',.5,21.5,'Nimbasa Gate',91,null,'91:0',15.5,4.5,[1,3]),westEntry=door('91:0',15.5,4.5,'Nimbasa City',62,'0','62:1',.5,21.5,[1,3]),westExit=door('91:1',1.5,4.5,'Route 5',329,'0','329:0',57.5,21.5,[1,3]),route5Entry=door('329:0',57.5,21.5,'Nimbasa Gate',91,null,invalid==='west-reciprocal'?'wrong':'91:1',1.5,4.5,[1,3]);
    const cityGym=door('62:3',20.5,14.5,'Nimbasa City',63,null,'63:0',4.5,20.5),gymExit=door('63:0',4.5,20.5,'Nimbasa City',62,'0','62:3',20.5,14.5);
    const nativeActor=(key,x,y)=>{const raw=L.records.find(r=>r.key===key);return {key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:x/32,y:y/32,sw:16,sh:24,conditional:true,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})}};
    const elesa=nativeActor('63:actor:5',14.5,12.5),cheren=nativeActor('329:actor:10',52.5,5.5);
    const city={...view(62,'0',[cityEntry,cityEast,cityWest,cityGym,...rescue]),w:2,h:2,cells:[{x:0,y:0,size:1,id:0},{x:0,y:1,size:1,id:0},{x:1,y:0,size:1,id:0},{x:1,y:1,size:1,id:0}]};
    const west=view(91,null,[westEntry,westExit],'Section 91');
    if(invalid==='west-ambiguous')west.markers.push({...westExit,key:'91:8',x:2.5/32});
    areas.push({name:'Nimbasa Gate',views:[view(92,null,[eastExit],'Section 92'),view(90,null,[gateEntry,gateExit],'Section 90'),west]},{name:'Nimbasa City',views:[city,view(63,null,[gymExit,elesa],'Section 63')]},{name:'Route 5',views:[{...view(329,'0',[route5Entry,cheren]),w:2,cells:[{x:1,y:0,size:1,id:0}]}]});
   }
   if(current.gateDeparture){
    const door=vs[0].markers.find(m=>m.key==='51:1');
    const back={type:'warp',key:'326:1',conditional:false,x:45.5/32,y:119.5/32,footprint:[3,1],arrivalKey:invalid==='gate-departure'?'wrong':'51:1',destination:{name:'Castelia Gate',zone:51,arrival:[door.x,door.y]}};
    const L=require('../beta-map-content-links.cjs'),raw=L.records.find(x=>x.key==='326:actor:11'),actor={key:raw.key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:46.5/32,y:104.5/32,sw:16,sh:24,...L.markerAnnotation(raw.area,raw.key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})};
    areas.push({name:'Route 4',views:[{kind:'native',zone:326,matrix:'0',label:'Outdoor map',w:2,h:4,cells:[{x:1,y:3,size:1,id:0}],markers:[back,actor]}]});
   }

   if(['Driftveil City','Castelia Gate','Route 2','Route 3','Route 8','Opelucid City'].includes(current.area)){
    const L=require('../beta-map-content-links.cjs');
    const actor=key=>{const raw=L.records.find(r=>r.key===key);return {key,type:raw.type,script:raw.script,nativeSprite:invalid==='appearance'?999:raw.sprite,sprite:raw.sprite+1000,x:(raw.anchor[2]+.5)/32,y:(raw.anchor[3]+.5)/32,sw:16,sh:24,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})}};
    areas.push({name:'Nuvema Town',views:[[390,['390:actor:0']],[391,['391:actor:0','391:actor:1']],[396,['396:actor:0']]].map(([zone,keys])=>({zone,kind:'native',matrix:null,label:'Section '+zone,w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers:keys.map(actor)}))});
   }
   return r.fulfill({json:{version:'v122',release,areas,regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:current.area}],labels:[{name:current.area,x:5.5,y:5.5}],access:[]}]}});
  }
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(pixel.split(',')[1],'base64')});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  return r.continue();
 });
 const profile=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:25000});return page.evaluate(()=>JSON.stringify([V().drafts.challengeV5||null,V().drafts.storyEvidenceV5||[],V().drafts.leagueAttemptsV5||[],V().routeChecksV5||{}]));};
 async function guide(c,raw,room=true,area=c.mapArea||c.area){
  current=c;const u=new URL('/unova-local-review.html',origin);for(const [k,v] of Object.entries({region:c.region,area,guide:'1',goal:raw}))u.searchParams.set(k,v);
  await page.goto(origin+'/synthetic-mmo-room-battle-host.html',{waitUntil:'domcontentloaded'});
  await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);const f=page.frameLocator('iframe');
  if(room)await f.locator('[data-guide-room-reference]').waitFor({timeout:25000});else if(c.region==='Unova')await f.locator('#hostedMapCanvas').waitFor({state:'attached',timeout:25000});else await f.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'}).waitFor({state:'attached',timeout:25000});
  return f;
 }
 const level=t=>t.level!=null?'Lv '+t.level:t.levelRange?'Lv '+t.levelRange.min+'–'+t.levelRange.max:'Level unknown';
 async function inspect(f,c,ids){
  const button=f.locator('[data-guide-room-battle-card]');await button.waitFor({timeout:15000});
  const box=await button.boundingBox();assert.ok(box, c.room);assert.ok(box.width>80&&box.x>=0&&box.x+box.width<=width+1,c.room+' unclipped action');
  await button.click();
  const d=f.getByRole('dialog',{name:'NPC card'});
  await d.getByText('Source-listed battle context. Current availability, individual position and walking path are unverified.',{exact:true}).waitFor({timeout:15000});
  const ref=lookup(c.mapArea||c.area,c.region),rows=ids.map(id=>ref.trainers.find(t=>t.id===id));
  assert.deepEqual(await d.getByText(/^Lv |^Level unknown$/).allTextContents(),rows.flatMap(r=>[...(r.team||[]),...(r.partnerTeam||[])].map(level)),c.room);
  if(ids.length===1)assert.equal(await d.getByRole('heading',{name:rows[0].name,exact:true}).count(),1);
  else for(const [i,row] of rows.entries())assert.equal(await d.getByRole('heading',{name:'Listed reference '+(i+1)+' · '+row.name,exact:true}).count(),1,c.room);
  assert.deepEqual(api.at(-1),[c.region,c.mapArea||c.area],c.room+' correct reference fetch');
  assert.equal(await d.locator('img').count(),1);assert.equal(await d.locator('img').isVisible(),false);
  await d.getByRole('button',{name:'Close NPC card'}).click();
  assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger],#guideReferenceCorridor').count(),0);
 }
 try{
  const before=await profile();
  for(const c of cases){
   for(const t of c.trainers){const f=await guide(c,JSON.stringify([c.routeId,'trainers',t.id]));await inspect(f,c,[t.id]);console.log(width,c.region,t.id,'PASS');}
   const f=await guide(c,JSON.stringify([c.routeId,'rooms',c.room]));await inspect(f,c,c.trainers.map(t=>t.id));console.log(width,c.room,'room list PASS');
   if(c.room==='mmo-unova-196'){assert.ok(await f.locator('[data-guide-scene-appearance]').count()>0,'group appearance preserved');}
  }
  const drift=cases.find(x=>x.room==='mmo-unova-96');
  for(const key of [JSON.stringify([drift.routeId,'trainers',drift.trainers[0].id]),JSON.stringify([drift.routeId,'items','fly'])]){
   const f=await guide(drift,key);
   const preview=f.locator('[data-guide-scene-appearance][alt*="Bianca"]');await preview.waitFor({timeout:15000});assert.equal(await preview.count(),1);
   assert.match(await f.locator('[data-guide-scene-group-preview]').innerText(),key.includes('fly')?/Receive HM Fly from Bianca in the same encounter.*position unverified/:/northwest Route 6 approach.*position unverified/);
   assert.equal(await f.locator('[data-guide-temporary-story-npc],[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
  }
  invalid='appearance';let noPreview=await guide(drift,JSON.stringify([drift.routeId,'items','fly']));await noPreview.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});assert.equal(await noPreview.locator('[data-guide-scene-appearance]').count(),0);invalid=null;
  console.log(width,'Driftveil Bianca/Fly appearance-only preview and stale original source rejection passed');
  const castelia={region:'Unova',area:'Castelia Gate',routeId:'unova:castelia-city',label:'Section 51',view:{zone:51,matrix:null,w:1,h:1,cells:[{x:0,y:0,size:1}],anchors:[]},anchors:[{key:'51:0',type:'warp',conditional:false,arrivalKey:'32:0',destination:{name:'Castelia City',zone:32}},{key:'51:1',type:'warp',conditional:false,arrivalKey:'326:1',destination:{name:'Route 4',zone:326}}]};
  const casteliaKey=JSON.stringify([castelia.routeId,'trainers','npc:unova:castelia-city:rival-bianca']);
  const gate=await guide(castelia,casteliaKey);await gate.locator('[data-guide-scene-appearance][alt*="Bianca"]').waitFor({timeout:15000});
  assert.match(await gate.locator('[data-guide-scene-group-preview]').innerText(),/Look for Bianca in the gate toward Route 4.*position unverified/);
  assert.equal(await gate.locator('[data-guide-temporary-story-npc],[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
  invalid='appearance';const gone=await guide(castelia,casteliaKey);await gone.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});assert.equal(await gone.locator('[data-guide-scene-appearance]').count(),0);invalid=null;
  console.log(width,'Castelia Gate appearance and stale source rejection passed');
  // The prior completed Bianca encounter should stay in the original gate,
  // not skip to Route 4. Exact reciprocal doors are required; no walking line
  // from Bianca's unknown tile and no unlocked travel claim.
  const departure={...castelia,gateDeparture:true,anchors:[{...castelia.anchors[0],x:4.5/32,y:14.5/32,footprint:[3,1]},{...castelia.anchors[1],x:4.5/32,y:1.5/32,footprint:[3,1],destination:{name:'Route 4',zone:326,matrix:'0',arrival:[45.5/32,119.5/32]}}]};
  async function departing(){
   current=departure;const u=new URL('/unova-local-review.html',origin);
   for(const [k,v] of Object.entries({region:'Unova',area:'Castelia Gate',guide:'1',nextExit:'Route 4',advisoryGateDeparture:'1',hasPrior:'1',departureGoal:casteliaKey}))u.searchParams.set(k,v);
   await page.goto(origin+'/synthetic-mmo-room-battle-host.html',{waitUntil:'domcontentloaded'});
   await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);return page.frameLocator('iframe');
  }
  let fGate=await departing();await fGate.locator('[data-guide-advisory-gate-departure]').waitFor({timeout:15000});
  assert.equal(await fGate.locator('[data-guide-advisory-gate-departure]').count(),1);assert.match(await fGate.locator('[data-guide-advisory-gate-departure]').getAttribute('aria-label'),/access and walking route unverified/);
  assert.equal(await fGate.locator('#guideReferenceCorridor,[data-guide-temporary-story-npc]').count(),0);
  invalid='gate-departure';fGate=await departing();await fGate.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});
  assert.equal(await fGate.locator('[data-guide-advisory-gate-departure],#guideReferenceCorridor').count(),0);invalid=null;
  console.log(width,'Castelia last-scene advisory exit and stale reciprocal rejection PASS');
  async function arriving(){
   current=departure;const u=new URL('/unova-local-review.html',origin);
   const goal=JSON.stringify(['unova:route-4','trainers','npc:unova:route-4:rival-cheren']),arrival=JSON.stringify(['unova:castelia-city','exits','handoff:unova:route-4']);
   for(const [k,v] of Object.entries({region:'Unova',area:'Route 4',guide:'1',goal,arrivalFrom:'Castelia Gate',arrivalGoal:arrival,navigationArrival:'1'}))u.searchParams.set(k,v);
   await page.goto(origin+'/synthetic-mmo-room-battle-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);return page.frameLocator('iframe');
  }
  const entrance=await arriving();await entrance.locator('[data-guide-navigation-arrival]').waitFor({timeout:15000});await entrance.locator('[data-guide-objective-pin]').waitFor({timeout:15000});
  assert.match(await entrance.locator('[data-guide-navigation-arrival]').getAttribute('aria-label'),/Original-map arrival from Castelia Gate/);
  assert.equal(await entrance.locator('#guideReferenceCorridor').count(),0);
  invalid='gate-departure';const badArrival=await arriving();await badArrival.locator('[data-guide-objective-pin]').waitFor({timeout:15000});assert.equal(await badArrival.locator('[data-guide-navigation-arrival],#guideReferenceCorridor').count(),0);invalid=null;
  console.log(width,'Route 4 exact advisory entrance separate from Cheren target, stale reciprocal suppressed PASS');
  const nimbasa={region:'Unova',area:'Route 4',routeId:'unova:route-4',label:'Outdoor map',view:{zone:326,matrix:'0',w:1,h:1,cells:[{x:0,y:0,size:1}],anchors:[]},nimbasaChain:true};
  const cherenKey=JSON.stringify([nimbasa.routeId,'trainers','npc:unova:route-4:rival-cheren']);
  async function northGate(arrival=false){
   current=nimbasa;const u=new URL('/unova-local-review.html',origin);
   const args=arrival?{region:'Unova',area:'Nimbasa City',guide:'1',goal:JSON.stringify(['unova:nimbasa-city','trainers','npc:unova:nimbasa-city:team-plasma-grunt']),arrivalFrom:'Nimbasa Gate',arrivalGoal:JSON.stringify([nimbasa.routeId,'exits','handoff:unova:nimbasa-city']),navigationArrival:'1'}:{region:'Unova',area:'Route 4',guide:'1',nextExit:'Nimbasa City',advisoryGateDeparture:'nimbasa',hasPrior:'1',departureGoal:cherenKey};
   for(const [k,v] of Object.entries(args))u.searchParams.set(k,v);
   await page.goto(origin+'/synthetic-mmo-room-battle-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);return page.frameLocator('iframe');
  }
  let north=await northGate();await north.locator('[data-guide-advisory-gate-departure]').waitFor({timeout:15000});assert.match(await north.locator('[data-guide-advisory-gate-departure]').getAttribute('aria-label'),/Nimbasa Gate/);assert.equal(await north.locator('#guideReferenceCorridor').count(),0);assert.equal(await north.locator('[data-guide-advisory-gate-start]').count(),1);
  await north.locator('[data-connection-pin="326:0"]').click();await north.locator('[data-guide-advisory-gate-departure]').waitFor({timeout:15000});assert.match(await north.locator('[data-guide-advisory-gate-departure]').getAttribute('aria-label'),/Nimbasa City/);assert.equal(await north.locator('[data-guide-advisory-gate-start]').count(),1);
  assert.equal(await north.locator('#guideReferenceCorridor').count(),0);
  let city=await northGate(true);await city.locator('[data-guide-navigation-arrival]').waitFor({timeout:15000});assert.match(await city.locator('[data-guide-navigation-arrival]').getAttribute('aria-label'),/Nimbasa Gate/);
  for(const bad of ['nimbasa-reciprocal','nimbasa-ambiguous']){
   invalid=bad;north=await northGate();await north.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});assert.equal(await north.locator('[data-guide-advisory-gate-departure],#guideReferenceCorridor').count(),0);
   city=await northGate(true);await city.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});assert.equal(await city.locator('[data-guide-navigation-arrival],#guideReferenceCorridor').count(),0);
  }
  invalid=null;console.log(width,'Route 4 Cheren passage through north Nimbasa gate and scoped city arrival, stale/ambiguous chain suppressed PASS');
  city=await northGate(true);
  await city.locator('[data-guide-temporary-story-npc]').first().waitFor({timeout:15000});
  assert.equal(await city.locator('[data-guide-temporary-story-npc]').count(),3);
  assert.match(await city.locator('[data-guide-scene-group-preview]').innerText(),/one required Grunt battle/);
  assert.equal(await city.locator('[data-guide-navigation-arrival]').count(),1);assert.equal(await city.locator('#guideReferenceCorridor').count(),0);
  async function rescueGift(ordinary=false){
   current=nimbasa;const url=new URL('/unova-local-review.html',origin);
   const params=ordinary?{region:'Unova',area:'Nimbasa City',map:'1'}:{region:'Unova',area:'Nimbasa City',guide:'1',goal:JSON.stringify(['unova:nimbasa-city','items','bike'])};
   for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
   await page.goto(origin+'/synthetic-mmo-room-battle-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((f,src)=>f.src=src,url.href);return page.frameLocator('iframe');
  }
  const giftScene=await rescueGift();await giftScene.locator('[data-guide-temporary-story-npc]').waitFor({timeout:15000});assert.equal(await giftScene.locator('[data-guide-temporary-story-npc]').count(),1);assert.match(await giftScene.locator('[data-guide-temporary-story-npc]').getAttribute('aria-label'),/Day-Care Man/);assert.match(await giftScene.locator('[data-guide-scene-group-preview]').innerText(),/after the battle/);
  invalid='rescue-stale';const staleScene=await northGate(true);await staleScene.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});assert.equal(await staleScene.locator('[data-guide-temporary-story-npc]').count(),0);invalid=null;
  const ordinary=await rescueGift(true);await ordinary.locator('#hostedAreaViewport canvas').waitFor({state:'visible',timeout:15000});assert.equal(await ordinary.locator('[data-guide-temporary-story-npc]').count(),0);
  console.log(width,'Nimbasa rescue original group, sole Bicycle giver, stale suppression and ordinary Map unchanged PASS');
  async function westGate(arrival=false){
   current=nimbasa;const u=new URL('/unova-local-review.html',origin);
   const args=arrival?{region:'Unova',area:'Route 5',guide:'1',goal:JSON.stringify(['unova:route-5','trainers','npc:unova:route-5:rival-cheren']),arrivalFrom:'Nimbasa Gate',arrivalGoal:JSON.stringify(['unova:nimbasa-city','exits','handoff:unova:route-5']),navigationArrival:'1'}:{region:'Unova',area:'Nimbasa City',guide:'1',nextExit:'Route 5',advisoryGateDeparture:'nimbasa-west',hasPrior:'1',departureGoal:JSON.stringify(['unova:nimbasa-city','trainers','npc:unova:nimbasa-city:gym-leader-elesa'])};
   for(const [k,v] of Object.entries(args))u.searchParams.set(k,v);
   await page.goto(origin+'/synthetic-mmo-room-battle-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);return page.frameLocator('iframe');
  }
  let west=await westGate();await west.locator('[data-guide-doorway-approach]').waitFor({timeout:15000});await west.locator('[data-connection-pin="63:0"]').click();
  await west.locator('[data-guide-advisory-gate-departure]').waitFor({timeout:15000});assert.match(await west.locator('[data-guide-advisory-gate-departure]').getAttribute('aria-label'),/Nimbasa Gate/);
  assert.equal(await west.locator('[data-guide-advisory-gate-start]').count(),1);assert.equal(await west.locator('#guideReferenceCorridor').count(),0);
  await west.locator('[data-connection-pin="62:1"]').click();await west.locator('[data-guide-advisory-gate-departure]').waitFor({timeout:15000});assert.match(await west.locator('[data-guide-advisory-gate-departure]').getAttribute('aria-label'),/Route 5/);
  assert.equal(await west.locator('[data-guide-advisory-gate-start]').count(),1);assert.equal(await west.locator('#guideReferenceCorridor').count(),0);
  let route5=await westGate(true);await route5.locator('[data-guide-navigation-arrival]').waitFor({timeout:15000});await route5.locator('[data-guide-objective-pin]').waitFor({timeout:15000});assert.equal(await route5.locator('#guideReferenceCorridor').count(),0);
  for(const bad of ['west-reciprocal','west-ambiguous']){
   invalid=bad;west=await westGate();await west.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});assert.equal(await west.locator('[data-guide-advisory-gate-departure],[data-guide-doorway-approach],#guideReferenceCorridor').count(),0);
   assert.match(await west.locator('#mapGuideFloor').inputValue(),/^1$/,'bad route keeps last Gym room');
   route5=await westGate(true);await route5.locator('[data-guide-objective-pin]').waitFor({timeout:15000});assert.equal(await route5.locator('[data-guide-navigation-arrival],#guideReferenceCorridor').count(),0);
  }
  invalid=null;console.log(width,'Elesa gym to northwest gate to Route 5, exact scoped arrival and stale suppression PASS');
  for(const d of [
   {area:'Pokémon Mansion',routeId:'kanto:pokemon-mansion',room:'mansion-west-drop',id:'1_61',label:'Pokémon Mansion · 3F',target:'1_59',targetLabel:'Pokémon Mansion · 1F',warps:[['w3',18,18,7,19,22],['w4',19,18,8,20,22],['w6',20,18,8,20,22]],note:/western drop/},
   {area:'Victory Road',routeId:'kanto:victory-road',room:'victory-road-boulder-drop',id:'1_41',label:'Victory Road · 3F',target:'1_40',targetLabel:'Victory Road · 2F',warps:[['w4',34,18,8,34,19]],boulder:{key:'object7',type:'object',graphics:97,x:33,z:18},note:/boulder drop/}
  ]){
   const c={region:'Kanto',area:d.area,code:'BPRE',section:d.id,room:d.room,routeId:d.routeId,dropSpec:d},key=JSON.stringify([d.routeId,'rooms',d.room]);
   const f=await guide(c,key);const cue=f.locator('[data-guide-puzzle-drop]');await cue.waitFor({timeout:15000});assert.match(await cue.getAttribute('aria-label'),d.note);
   assert.equal(await f.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
   invalid='drop-marker';const stale=await guide(c,key);await stale.locator('[data-guide-room-reference]').waitFor();assert.equal(await stale.locator('[data-guide-puzzle-drop],[data-guide-reference-path]').count(),0);invalid=null;
   console.log(width,d.room,'source-matched original drop only; stale proof rejected PASS');
   const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),exitId=d.room==='mansion-west-drop'?'mansion-basement-stairs':'victory-road-return-ladder',exitKey=JSON.stringify([d.routeId,'exits',exitId]),returnGoal=Q.guideObjectiveDescriptor(R.read(d.area,'Kanto'),exitKey);
   async function afterDrop(){
    current={...c,dropSpec:{...d,returnGoal}};const u=new URL('/unova-local-review.html',origin);
    for(const [k,v] of Object.entries({region:'Kanto',area:d.area,guide:'1',goal:exitKey,fromGoal:key,hasPrior:'1'}))u.searchParams.set(k,v);
    await page.goto(origin+'/synthetic-mmo-room-battle-host.html',{waitUntil:'domcontentloaded'});await page.locator('iframe').evaluate((f,src)=>f.src=src,u.href);return page.frameLocator('iframe');
   }
   const arrival=await afterDrop();await arrival.locator('[data-guide-drop-arrival]').first().waitFor({timeout:15000});assert.equal(await arrival.locator('[data-guide-drop-arrival]').count(),d.room==='mansion-west-drop'?2:1);
   await arrival.locator('[data-guide-objective-pin]').waitFor({timeout:15000});assert.equal(await arrival.locator('[data-guide-reference-path]').count(),0);
   invalid='drop-arrival';const bad=await afterDrop();await bad.locator('[data-guide-objective-pin]').waitFor({timeout:15000});assert.equal(await bad.locator('[data-guide-drop-arrival],[data-guide-reference-path]').count(),0);invalid=null;
   console.log(width,d.room,'actual prior drop retains destination landing candidates; stale landing suppressed PASS');

  }





  const opelucid={region:'Unova',area:'Opelucid City',routeId:'unova:opelucid-city',label:'Outdoor map',view:{zone:120,matrix:'0',w:2,h:2,cells:[{x:0,y:0,size:1},{x:0,y:1,size:1},{x:1,y:0,size:1},{x:1,y:1,size:1}],anchors:[]}};
  for(const [room,kind,id,label,note] of [
   ['mmo-unova-319','trainers',null,'Bianca',/north end before Striaton City/],
   ['mmo-unova-319','items','mom-shoes','Mom',/just after the Accumula gate/],
   ['mmo-unova-321','trainers',null,'Cheren',/west of the preschool twins/],
   ['mmo-unova-345','trainers',null,'Bianca',/approach to Tubeline Bridge/],
   ['mmo-unova-345','items','restore','Bianca',/Receive the Full Restore/],
   ['mmo-unova-120','items','master','Professor Juniper',/outside the gym after the Legend Badge/]
  ]){
   const c=cases.find(x=>x.room===room)||opelucid;
   const f=await guide(c,JSON.stringify([c.routeId,kind,id||c.trainers[0].id]));
   await f.locator('[data-guide-scene-appearance][alt*="'+label+'"]').waitFor({timeout:15000});
   assert.match(await f.locator('[data-guide-scene-group-preview]').innerText(),note);
   assert.equal(await f.locator('[data-guide-temporary-story-npc],[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
   console.log(width,room,id||label,'moving story appearance PASS');
  }

  const eterna=cases.find(x=>x.room==='eterna-jupiter-entrance-reference'),distortion={region:'Sinnoh',code:'CPUE',area:'Distortion World',routeId:'sinnoh:distortion-world',section:'581',room:'distortion-cyrus'};
  for(const [c,key,label,cue] of [[eterna,JSON.stringify([eterna.routeId,'trainers',eterna.trainers[0].id]),'Commander Jupiter',/upstairs/],[distortion,JSON.stringify([distortion.routeId,'rooms',distortion.room]),'Cyrus',/lower platform/]]){
   const f=await guide(c,key);await f.locator('[data-guide-scene-appearance][alt*="'+label+'"]').waitFor({timeout:15000});
   assert.match(await f.locator('[data-guide-scene-group-preview]').innerText(),cue);
   assert.equal(await f.locator('[data-guide-temporary-story-npc],[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger]').count(),0);
   invalid='regional-appearance';const stale=await guide(c,key);await stale.locator('[data-guide-room-reference]').waitFor();assert.equal(await stale.locator('[data-guide-scene-appearance]').count(),0);invalid=null;
   console.log(width,label,'regional appearance-only reference and stale rejection PASS');
  }
  const c=cases.find(x=>x.mapArea);let f=await guide(c,JSON.stringify([c.routeId,'trainers',c.trainers[0].id]),false,c.area);assert.equal(await f.locator('[data-guide-room-battle-card]').count(),0);
  invalid='cells';const u=cases.find(x=>x.region==='Unova');f=await guide(u,JSON.stringify([u.routeId,'trainers',u.trainers[0].id]),false);
  await f.getByText(/rendered pixels/).waitFor({state:'attached',timeout:15000});assert.equal(await f.locator('[data-guide-room-battle-card]').count(),0);
  invalid=null;assert.deepEqual(await profile(),before);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const password='synthetic-mmo-room-battle-test',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{const browser=await pw.chromium.launch({headless:true});try{for(const width of process.env.GUIDE_WIDTH?[Number(process.env.GUIDE_WIDTH)]:[390,1280]){await verify(browser,origin,password,width);console.log('Chromium',width,'PASS 45 individual and 25 room contexts, group appearances, exact alias, invalid room and unchanged profile')}}finally{await browser.close()}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
