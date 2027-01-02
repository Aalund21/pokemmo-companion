/* Real embedded native map viewer, synthetic geometry only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs');
const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),ref=read('Nuvema Town','Unova'),release='a'.repeat(64),base='http://127.0.0.1:9875';
const key=(kind,id)=>JSON.stringify([ref.routeId,kind,id]),prior=key('items','xtransceiver'),goal=key('npcs','interaction:unova:nuvema-town:bianca-house-dialogue');
const mark=id=>{
 const n=L.records.find(r=>r.area==='Nuvema Town'&&r.key===id),m={key:n.key,type:n.type,script:n.script,x:(n.anchor[2]+.5)/32,y:(n.anchor[3]+.5)/32,...L.markerAnnotation(n.area,n.key,n.type,{kind:n.type,script:n.script,sprite:n.sprite,anchor:n.anchor})};
 return m;
};
const mom=mark('390:actor:0'),bianca=mark('392:actor:2'),juniper=mark('396:actor:0');
const routeRef=read('Route 1','Unova'),routeRec=L.records.find(r=>r.area==='Route 1'&&r.key==='317:actor:4'),routeBianca={key:routeRec.key,type:routeRec.type,script:routeRec.script,x:(routeRec.anchor[2]+.5)/32,y:(routeRec.anchor[3]+.5)/32,...L.markerAnnotation(routeRec.area,routeRec.key,routeRec.type,{kind:routeRec.type,script:routeRec.script,sprite:routeRec.sprite,anchor:routeRec.anchor})};
const routeGoal=JSON.stringify([routeRef.routeId,'npcs',routeRec.id]),arrivalKey=JSON.stringify([ref.routeId,'exits','handoff:'+routeRef.routeId]);
const giantRef=read('Giant Chasm','Unova'),giantKey=JSON.stringify([giantRef.routeId,'items','cave-tinymushroom-4']),giantRec=L.records.find(r=>r.area==='Giant Chasm'&&r.id==='cave-tinymushroom-4');
const giantMarker={type:giantRec.type,key:giantRec.key,script:giantRec.script,x:4.5/32,y:2.5/32,conditional:true,...L.markerAnnotation(giantRec.area,giantRec.key,giantRec.type,{kind:giantRec.type,script:giantRec.script,anchor:giantRec.anchor})};
function giantArea(){
 const giantDoor={type:'warp',key:'230:0',x:4.5/32,y:2.5/32,arrivalKey:'231:0',destination:{name:'Giant Chasm',zone:231,arrival:[.5/32,1.5/32]}};
 const giantBack={type:'warp',key:'231:0',x:.5/32,y:1.5/32,arrivalKey:'230:0',destination:{name:'Giant Chasm',zone:230,arrival:[4.5/32,2.5/32]}};
 const v=(zone,label,markers)=>({zone,label,kind:'native',w:1,h:1,cells:[{id:0,x:0,y:0,size:1}],markers});
 const cave=v(231,'Cave',[giantBack,giantMarker]),mesh={interiorNavigation:{zones:{231:{cells:{'0_0':1}}},models:{1:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
 cave.referenceWalks=require('../beta-map-catalog.cjs').referenceWalks(mesh,{...cave,origin:[0,0]},new Set(['231:0']));
 assert.equal(cave.referenceWalks.length,1);return {name:'Giant Chasm',views:[v(230,'Outdoor map',[giantDoor]),cave]};
}
// Theatre prior room and its exact original door identity; this fixture
// has synthetic coordinates and no live game/collision claim.
const theaterRef=read('Musical Theater','Unova'),nimbasaRef=read('Nimbasa City','Unova'),theaterPrior=JSON.stringify([nimbasaRef.routeId,'items','prop']);
function theaterDeparture(bad=false,overlap=false){
 const toTown={key:'77:0',type:'warp',conditional:bad,footprint:[3,1],arrivalKey:'62:6',x:5.5/32,y:10.5/32,destination:{name:'Nimbasa City',zone:62,matrix:'0',arrival:[10.5/32,10.5/32]}};
 const toRoom={key:'62:6',type:'warp',conditional:false,footprint:[1,1],arrivalKey:'77:0',x:10.5/32,y:10.5/32,destination:{name:'Musical Theater',zone:77,arrival:[5.5/32,10.5/32]}};
 const exit={key:'nimbasa-route5',type:'adjacent',walkable:true,conditional:false,x:20.5/32,y:5.5/32,arrivalKey:'route5-nimbasa',destination:{name:'Route 5',zone:320,matrix:'0',arrival:[1.5/32,5.5/32]}};
 const back={key:'route5-nimbasa',type:'adjacent',walkable:true,conditional:false,x:1.5/32,y:5.5/32,arrivalKey:'nimbasa-route5',destination:{name:'Nimbasa City',zone:62,matrix:'0',arrival:[20.5/32,5.5/32]}};
 const view=(zone,label,matrix,markers)=>({zone,label,matrix,kind:'native',w:1,h:1,cells:[{id:0,x:0,y:0,size:1}],markers});
 return {version:'v122',release,areas:[{name:'Nimbasa City',views:[view(62,'Outdoor map','0',[toRoom,exit])]},{name:'Musical Theater',views:[view(77,'Section 77',null,[toTown,...(overlap?[{...toTown,key:'other-overlapping-door',x:4.5/32,footprint:[2,1]}]:[])])]},{name:'Route 5',views:[view(320,'Outdoor map','0',[back])]}],regional:[]};
}
const billRef=read('Route 25','Kanto'),billKey=JSON.stringify([billRef.routeId,'rooms','bill-ticket']),bill=Q.guideObjectiveDescriptor(billRef,billKey),billOutside='9_9',middle='9_10';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const bDoor=(key,x,z,target,arrival)=>({key,x,z,target,arrival,type:'warp',status:'linked',footprint:[1,1]});
const bRoom=markers=>({bounds:[0,0,20,20],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(400,3).toString('base64'),cells:[{x:0,z:0,w:20,h:20,image:'terrain'}],markers});
const billDir={unit:1,names:{[billOutside]:'Route 25',[middle]:'Route 25 · Entry corridor',[bill.section]:bill.label},groups:{'Route 25':[billOutside,middle,bill.section]}};
const billSections={
 [billOutside]:bRoom([bDoor('w0',8,5,middle,[2,9])]),
 [middle]:bRoom([bDoor('w0',2,9,billOutside,[8,5]),bDoor('w1',8,4,bill.section,[4,10])]),
 [bill.section]:bRoom([bDoor('w0',4,10,middle,[8,4]),{key:bill.appearanceKey,type:'object',script:bill.appearanceScript,graphics:bill.appearanceGraphics,x:bill.appearanceX,z:bill.appearanceZ}])
};
const labRef=read('Sandgem Town','Sinnoh'),labKey=JSON.stringify([labRef.routeId,'items','rowan-dex']),labGoal=Q.guideObjectiveDescriptor(labRef,labKey);
const labRecord=L.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section==='422'&&r.key===labGoal.key),labActor=L.regionalMarkerAnnotation('CPUE','422',{...labRecord,movement:3,nativeRecordedFacing:'south'});
const labDir={unit:32,names:{418:'Sandgem Town',422:'Sandgem Town · Pokémon Research Lab'},groups:{'Sandgem Town':[418,422]}};
const labRoom=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h,image:'terrain'}],markers}};
const labSections={'418':labRoom([5,26,6,27],[bDoor('w2',168,842,422,[7,15])]),'422':labRoom([0,0,1,1],[bDoor('w0',7,15,418,[168,842]),labActor])};
// Same canonical town, physically separate original building groups. Door
// geometry here is synthetic; canonical prior and Bicycle actor are real
// source identities, not a claim about exact current game walking tiles.
const eternaRef=read('Eterna City','Sinnoh'),eternaAlias=read('T.G. Eterna Building','Sinnoh'),eternaPrior=JSON.stringify([eternaRef.routeId,'trainers','npc:sinnoh:eterna-city:commander-jupiter']),eternaGoal=JSON.stringify([eternaRef.routeId,'items','bike']);
const bike=L.regionalMarkerAnnotation('CPUE','71',L.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section==='71'&&r.key==='o0'));
const eternaDir={unit:32,names:{72:'T.G. Eterna Building · 1F',65:'Eterna City',71:'Cycle Shop · section 71'},groups:{'T.G. Eterna Building':['72'],'Eterna City':['65'],'Cycle Shop':['71']}};
const eternaSections=badAlias=>({'72':labRoom([0,0,1,1],[bDoor('w0',7,15,65,[305,530])]),'65':labRoom([9,16,10,17],[bDoor('w0',305,530,72,[7,15]),{...bDoor('w1',310,539,71,[5,9]),conditional:badAlias}]),'71':labRoom([0,0,1,1],[bDoor('w0',5,9,65,[310,539]),bike])});
// Goldenrod exact source-linked gift/leader roles; synthetic walk grids and
// non-Radio door geometry test rendering, not actual gameplay positions.
const goldRef=read('Goldenrod City','Johto'),goldRoute34=read('Route 34','Johto'),goldTowerRef=read('Goldenrod Radio Tower','Johto'),goldKey=(kind,id)=>JSON.stringify([goldRef.routeId,kind,id]);
const goldDir={unit:32,names:{42:'Route 34',76:'Goldenrod City',182:'Bike Shop',112:'Radio Tower · 1F',137:'Goldenrod City · Gym',184:'Flower Shop',186:'Radio Tower · 2F',208:'Goldenrod City · section 208'},groups:{'Route 34':[42],'Goldenrod City':[76,182,137,184,208],'Radio Tower':[112,186]}};
const goldLocations=[['182','o0',8,12,338,345,'bike'],['112','o2',2,14,342,349,'w7'],['137','o0',13,13,350,350,'gym'],['184','o0',3,12,346,354,'flowers']];
function goldSections(bad,arrivalBad=false,whitneyBad=false,whitneyOverlap=false,guardOverlap=false){
 const sections={'76':labRoom([10,10,12,12],[...goldLocations.map(([id,k,x,z,tx,tz,key])=>bDoor(key,tx,tz,id,[x,z])),bDoor('arrive',321,322,'42',[4,5])]),'42':labRoom([0,0,1,1],[{...bDoor('w0',4,5,'76',[321,322]),conditional:arrivalBad}])};
 for(const [id,key,x,z,tx,tz] of goldLocations){
  const raw=L.regionalActorRecords.find(r=>r.code==='IPKE'&&r.section===id&&r.key===key);
  sections[id]=labRoom([0,0,1,1],[{...bDoor('w0',x,z,'76',[tx,tz]),conditional:bad&&id==='112'},L.regionalMarkerAnnotation('IPKE',id,{...raw,movement:0,nativeRecordedFacing:'south'})]);
 }
 sections['112'].markers.push({key:'o7',type:'object',script:11,graphics:354,x:15,z:12,movement:0,flag:whitneyBad?0:0x318});
 if(whitneyOverlap)sections['112'].markers.push({key:'overlap',type:'object',script:0,graphics:1,x:15,z:12});
 sections['112'].markers.push({...bDoor('w1',23,5,'186',[23,5]),target_warp:0},{key:'o6',type:'object',script:6,graphics:222,x:23,z:5,movement:16,flag:0x1bc},{key:'o5',type:'object',script:0,graphics:148,x:26,z:25,movement:0,flag:0x1bd});
 sections['186']=labRoom([0,0,1,1],[{...bDoor('w0',23,5,'112',[23,5]),target_warp:1}]);
 if(guardOverlap)sections['112'].markers.push({key:'guard-overlap',type:'object',script:0,graphics:1,x:23,z:5});

 return sections;
}
const johtoFrom=read('New Bark Town','Johto'),johtoRef=read('Route 29','Johto'),johtoGoal=JSON.stringify([johtoRef.routeId,'items','east-potion']),johtoArrival=JSON.stringify([johtoFrom.routeId,'exits','handoff:'+johtoRef.routeId]);
const johtoRaw=L.regionalRecords.find(r=>r.code==='IPKE'&&r.section==='33'&&r.id==='east-potion'),johtoItem=L.regionalMarkerAnnotation('IPKE','33',{...johtoRaw,nativeItemName:johtoRaw.name});
const johtoDir={unit:32,names:{900:'New Bark Town',33:'Route 29'},groups:{'New Bark Town':[900],'Route 29':[33]}};
const johtoSections=bad=>({'900':labRoom([0,0,1,1],[bDoor('w0',5,8,33,[650,386])]),'33':labRoom([20,12,21,13],[{...bDoor('w1',650,386,900,[5,8]),...(bad?{conditional:true}:{})},johtoItem])});
assert.equal(Q.guideObjectiveMarker(Q.guideObjectiveDescriptor(ref,prior),390,[mom]),mom);
assert.equal(Q.guideObjectiveMarker(Q.guideObjectiveDescriptor(ref,goal),392,[bianca]),bianca);
function fixture(bad=false,staleRoute=false){
 const door=(key,x,y,zone,matrix,back,bx,by,box)=>({key,type:'warp',x:x/32,y:y/32,label:'Door',arrivalKey:back,destination:{name:'Nuvema Town',zone,matrix,arrival:[bx/32,by/32]},...(box?{hitbox:box.map(v=>v/32)}:{})});
 const home=door('390:0',4.5,10.5,389,'0','389:0',14.5,12.5);
 const outsideHome=door('389:0',14.5,12.5,390,null,'390:0',4.5,10.5,[11,9,18,14]);
 const outsideBianca=door('389:1',8.5,21.5,392,null,'392:0',4.5,11.5,[6,18,13,23]);
 const insideBianca=door('392:0',4.5,11.5,389,'0','389:1',8.5,21.5);
 const dexExit=door('396:0',4.5,10.5,389,'0','389:3',9.5,4.5);
 const outsideLab=door('389:3',9.5,4.5,396,null,'396:0',4.5,10.5,[5,0,14,5]);
 const north={key:'verified:nuvema-north',type:'adjacent',walkable:true,x:20.5/32,y:.5/32,label:'Path to Route 1',arrivalKey:'317:arrival-south',destination:{name:'Route 1',zone:317,matrix:'0',arrival:[20.5/32,31.5/32]}};
 const south={key:'317:arrival-south',type:'adjacent',walkable:true,x:20.5/32,y:31.5/32,label:'Nuvema Town',arrivalKey:'verified:nuvema-north',destination:{name:'Nuvema Town',zone:389,matrix:'0',arrival:[20.5/32,.5/32]}};
 const arrivalWalk={from:south.key,to:routeBianca.key,points:Array.from({length:26},(_,i)=>[20.5,30.5-i]).concat([[21.5,5.5],[22.5,5.5]])};
 if(bad){outsideHome.conditional=true;south.conditional=true;}

 const view=(zone,label,matrix,markers,referenceWalks=[])=>({zone,label,kind:'native',matrix,w:1,h:1,cells:[{id:0,x:0,y:0,size:1}],markers,referenceWalks});
 return {version:'v122',release,areas:[{name:'Nuvema Town',views:[view(389,'Outdoor map','0',[outsideHome,outsideBianca,outsideLab,north]),view(390,'Section 390',null,[home,mom],[{from:mom.key,to:home.key,points:[[5.5,5.5],[5.5,6.5],[5.5,7.5],[5.5,8.5],[5.5,9.5],[5.5,10.5]]}]),view(392,'Bianca’s home',null,[insideBianca,bianca],[{from:insideBianca.key,to:bianca.key,points:[[4.5,10.5],[4.5,9.5],[4.5,8.5],[4.5,7.5],[4.5,6.5]]}]),view(396,'Juniper’s lab',null,[dexExit,juniper],[{from:juniper.key,to:dexExit.key,points:[[4.5,6.5],[4.5,7.5],[4.5,8.5],[4.5,9.5]]}])]},{name:'Route 1',views:[view(317,'Outdoor map','0',[south,routeBianca,...(staleRoute?[{key:'fixture-stale-route-actor',type:'actor',x:20.5/32,y:20.5/32}]:[])],[arrivalWalk])]},giantArea()],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Nuvema Town'}],labels:[{name:'Nuvema Town',x:5.5,y:5.5}],access:[]}]};
}
(async()=>{
 const browser=await chromium.launch();
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];let bad=false,staleRoute=false,eternaMode=false,theaterMode=false,aliasUnavailable=false,theaterOverlap=false,goldMode=false,goldArrivalBad=false,goldWhitneyBad=false,goldWhitneyOverlap=false,goldGuardOverlap=false;page.on('pageerror',e=>errors.push(e.message));
  await page.route(base+'/**',r=>{const u=new URL(r.request().url());
   if(u.pathname==='/host')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><iframe style="width:100%;height:700px;border:0"></iframe>'});
   if(u.pathname==='/api/unova-map/v122/npc-references'&&theaterMode){if(u.searchParams.get('area')==='Musical Theater'&&aliasUnavailable)return r.fulfill({status:404,body:'not found'});return r.fulfill({json:u.searchParams.get('area')==='Musical Theater'?theaterRef:nimbasaRef});}
   if(u.pathname==='/api/unova-map/v122/npc-references')return r.fulfill({json:u.searchParams.get('area')==='Route 1'?routeRef:u.searchParams.get('area')==='Giant Chasm'?giantRef:ref});
   if(u.pathname==='/api/map-npc-references'&&goldMode)return r.fulfill({json:u.searchParams.get('area')==='Route 34'?goldRoute34:u.searchParams.get('area')==='Goldenrod Radio Tower'?goldTowerRef:goldRef});
   if(u.pathname==='/api/map-npc-references'&&eternaMode){if(u.searchParams.get('area')==='T.G. Eterna Building'&&aliasUnavailable)return r.fulfill({status:404,body:'not found'});return r.fulfill({json:u.searchParams.get('area')==='T.G. Eterna Building'?eternaAlias:eternaRef});}
   if(u.pathname==='/api/map-npc-references')return r.fulfill({json:u.searchParams.get('area')==='New Bark Town'?johtoFrom:u.searchParams.get('area')==='Route 29'?johtoRef:u.searchParams.get('area')==='Sandgem Town'?labRef:billRef});
   if(u.pathname==='/api/incremental-map/v1/current/BPRE')return r.fulfill({json:{schema:1,region:'BPRE',release,payload:billDir}});
   if(u.pathname==='/api/incremental-map/v1/current/CPUE')return r.fulfill({json:{schema:1,region:'CPUE',release,payload:eternaMode?eternaDir:labDir}});
   if(u.pathname==='/api/incremental-map/v1/current/IPKE')return r.fulfill({json:{schema:1,region:'IPKE',release,payload:goldMode?goldDir:johtoDir}});
   if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['BPRE','CPUE','IPKE']}});
   const jSection=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/([0-9]+)$/);
   if(jSection&&(goldMode?goldSections(bad,goldArrivalBad,goldWhitneyBad,goldWhitneyOverlap,goldGuardOverlap):johtoSections(bad))[jSection[1]])return r.fulfill({json:{schema:1,region:'IPKE',release,sectionId:jSection[1],payload:{region:'IPKE',sectionId:jSection[1],section:(goldMode?goldSections(bad,goldArrivalBad,goldWhitneyBad,goldWhitneyOverlap,goldGuardOverlap):johtoSections(bad))[jSection[1]],images:{terrain:png},sprites:goldMode?{IPKE:{354:{src:png,w:16,h:24},222:{src:png,w:16,h:24}}}:{}}}});
   const labSection=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/([0-9]+)$/);
   if(labSection&&(eternaMode?eternaSections(bad):labSections)[labSection[1]])return r.fulfill({json:{schema:1,region:'CPUE',release,sectionId:labSection[1],payload:{region:'CPUE',sectionId:labSection[1],section:(eternaMode?eternaSections(bad):labSections)[labSection[1]],images:{terrain:png},sprites:{}}}});
   const section=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([A-Za-z0-9_]+)$/);
   if(section&&billSections[section[1]])return r.fulfill({json:{schema:1,region:'BPRE',release,sectionId:section[1],payload:{region:'BPRE',sectionId:section[1],section:billSections[section[1]],images:{terrain:png},sprites:{BPRE:{[bill.appearanceGraphics]:{src:png,w:16,h:24}}}}}});
   if(/\/api\/unova-map\/(current|v122)\/catalog$/.test(u.pathname))return r.fulfill({json:theaterMode?theaterDeparture(bad,theaterOverlap):fixture(bad,staleRoute)});
   if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
   if(/\/api\/unova-map\/(current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="green"/></svg>'});
   if(/^\/(?:unova-local-review\.html|[\w.-]+\.js)$/.test(u.pathname)){const f=path.join(__dirname,'..',u.pathname.slice(1));if(fs.existsSync(f))return r.fulfill({contentType:u.pathname.endsWith('.js')?'text/javascript':'text/html',body:fs.readFileSync(f)});}
   return r.fulfill({status:404,body:'not found'});
  });
  await page.goto(base+'/host');
  const open=async()=>{await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Unova',area:'Nuvema Town',guide:'1',goal,fromGoal:prior,hasPrior:'1',approach:'bianca-house'}));const f=page.frameLocator('iframe');await f.locator('#hostedMapCanvas').waitFor();return f};
  let f=await open();const select=f.getByLabel('Map section');
  await f.locator('[data-guide-doorway-approach]').waitFor();
  assert.equal(await select.inputValue(),'1','start beside the previous completed objective, not outside or inside destination');
  await f.locator('#guideReferenceCorridor').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Outdoor map/);
  await f.locator('[data-connection-pin="390:0"]').click();await f.locator('[data-guide-doorway-approach]').waitFor();assert.equal(await select.inputValue(),'0');await f.locator('#guideReferenceCorridor').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Bianca/);
  await f.locator('[data-connection-pin="389:1"]').click();await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await select.inputValue(),'2');await f.locator('#guideReferenceCorridor').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);
  // A stale/conditional reciprocal door must not produce a fabricated chain.
  bad=true;await page.goto(base+'/host');f=await open();await f.getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-doorway-approach],#guideReferenceCorridor').count(),0);
  console.log(width,'Nuvema previous floor → outdoor doorway → Bianca room; conditional door rejected');
  bad=false;await page.goto(base+'/host');
  await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Unova',area:'Nuvema Town',guide:'1',nextExit:'Route 1',departureGoal:key('items','dex'),hasPrior:'1'}));
  f=page.frameLocator('iframe');await f.locator('[data-guide-doorway-approach]').waitFor();assert.equal(await f.getByLabel('Map section').inputValue(),'3');await f.locator('#guideReferenceCorridor').waitFor();
  await f.locator('[data-connection-pin="396:0"]').click();await f.locator('#guideNextMapPin').waitFor();assert.equal(await f.getByLabel('Map section').inputValue(),'0');assert.match(await f.locator('#guideNextMapPin').getAttribute('aria-label'),/Route 1/);await f.locator('#guideReferenceCorridor').waitFor();
  console.log(width,'Nuvema last completed Pokédex gift → lab exit → north route exit');
  await page.goto(base+'/host');
  const arrive=async()=>{await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Unova',area:'Route 1',guide:'1',goal:routeGoal,arrivalFrom:'Nuvema Town',arrivalGoal:arrivalKey,navigationArrival:'1'}));return page.frameLocator('iframe')};
  f=await arrive();await f.locator('[data-guide-objective-pin]').waitFor();await f.locator('#guideReferenceCorridor').waitFor();assert.match(await f.locator('#guideReferenceCorridor').getAttribute('aria-label'),/not verified/);
  bad=true;await page.goto(base+'/host');f=await arrive();await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await f.locator('#guideReferenceCorridor').count(),0);
  bad=false;console.log(width,'Route 1 reciprocal arrival → original Bianca reference; conditional arrival rejected');
  // Keep the cached original route but add an occupied tile in a changed
  // catalog. The objective and source arrival stay accessible, not the line.
  staleRoute=true;await page.goto(base+'/host');f=await arrive();
  await f.locator('[data-guide-objective-pin]').waitFor();await f.locator('[data-guide-navigation-arrival]').waitFor();
  assert.equal(await f.locator('#guideReferenceCorridor').count(),0,'ordinary source walk must not cross a subsequently occupied tile');
  staleRoute=false;console.log(width,'Route 1 stale source path suppressed; exact arrival and target retained');
  await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Unova',area:'Giant Chasm',guide:'1',goal:giantKey}));
  f=page.frameLocator('iframe');await f.locator('[data-guide-doorway-approach]').waitFor();assert.equal(await f.getByLabel('Map section').inputValue(),'0');assert.equal(await f.locator('#guideReferenceCorridor').count(),0);
  await f.locator('[data-connection-pin="230:0"]').click();await f.locator('#guideReferenceCorridor[aria-label*="documented room entrance"]').waitFor();assert.equal(await f.getByLabel('Map section').inputValue(),'1');
  console.log(width,'Giant Chasm exterior then cave pickup; source mesh approach preserved');
  await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Kanto',area:'Route 25',guide:'1',goal:billKey}));
  f=page.frameLocator('iframe');await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Entry corridor/);assert.equal(await f.locator('[data-guide-reference-path]').count(),0);
  await f.locator('[data-native-exit]').click();await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/section 30_0/);await f.locator('[data-guide-reference-path]').waitFor();
  await f.locator('[data-native-exit]').last().click();await f.locator('[data-guide-room-reference]').waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);
  console.log(width,'Kanto outdoor approach → intermediate doorway corridor → Bill room');
  // Synthetic three-tile aperture: exact reciprocal anchors still agree.
  const wideDoor=billSections[billOutside].markers[0];wideDoor.footprint=[3,1];
  const openWideBill=async()=>{await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Kanto',area:'Route 25',guide:'1',goal:billKey}));return page.frameLocator('iframe')};
  f=await openWideBill();await f.locator('[data-guide-doorway-approach]').waitFor();
  const wide=f.locator('[data-native-exit]');assert.equal(await wide.getAttribute('width'),'3');
  const wideBox=await wide.boundingBox();assert(wideBox.width>3);await wide.click({position:{x:wideBox.width-1,y:wideBox.height/2}});
  await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/section 30_0/);
  billSections[billOutside].markers.push({...wideDoor,key:'overlap',x:wideDoor.x-1,footprint:[2,1]});
  f=await openWideBill();await f.locator('[data-guide-room-reference]').waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-doorway-approach],[data-guide-reference-path]').count(),0);
  billSections[billOutside].markers.pop();delete wideDoor.footprint;
  console.log(width,'exact three-tile Kanto doorway reference clickable across the aperture; overlapping same-target door rejected');
  // Reproduce the old stale-facing regression from CI: show a useful
  // exterior doorway, but never produce a line to the moving lab actor.
  await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Sinnoh',area:'Sandgem Town',guide:'1',goal:labKey}));
  f=page.frameLocator('iframe');await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Pokémon Research Lab/);assert.equal(await f.locator('[data-guide-reference-path]').count(),0);
  await f.locator('[data-native-exit]').click();await f.locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor();assert.equal(await f.locator('[data-guide-reference-path],[data-guide-doorway-approach]').count(),0);
  console.log(width,'Sinnoh exterior doorway retained; moving lab actor has no false walking line');
  eternaMode=true;
  const openEterna=async(explicitAlias=false)=>{await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Sinnoh',area:'Eterna City',guide:'1',goal:eternaGoal,fromGoal:eternaPrior,hasPrior:'1',...(explicitAlias?{originArea:'T.G. Eterna Building'}:{})}));return page.frameLocator('iframe')};
  f=await openEterna();await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/section 65|Eterna City/);assert.equal(await f.locator('[data-guide-reference-path]').count(),0);
  await f.locator('[data-native-exit]').click();await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Cycle Shop/);await f.locator('[data-guide-reference-path]').waitFor();
  await f.locator('[data-native-exit]').last().click();await f.locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor();
  f=await openEterna(true);await f.locator('[data-guide-doorway-approach]').waitFor();await f.locator('[data-native-exit]').click();await f.locator('[data-guide-doorway-approach]').waitFor();await f.locator('[data-guide-reference-path]').waitFor();
  aliasUnavailable=true;for(const explicit of [false,true]){f=await openEterna(explicit);await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach],[data-guide-reference-path]').count(),0);}aliasUnavailable=false;
  bad=true;f=await openEterna();await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach],[data-guide-reference-path]').count(),0);bad=false;eternaMode=false;
  console.log(width,'Eterna completed Jupiter alias entrance → town → Cycle Shop, no guessed upper floor; stale alias/gated door fail closed');
  goldMode=true;
  const openGold=async(prior,goal)=>{await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Johto',area:'Goldenrod City',guide:'1',goal,fromGoal:prior,hasPrior:'1'}));return page.frameLocator('iframe')};
  const goldWalk=async f=>{const line=f.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});assert.ok(await line.evaluate(e=>e.getTotalLength()>0&&Number(getComputedStyle(e).strokeWidth.replace('px',''))>0));};
  const openFirstRadio=async(arrival=false)=>{await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Johto',area:'Goldenrod City',guide:'1',goal:goldKey('items','radio'),...(arrival?{arrivalFrom:'Route 34',arrivalGoal:JSON.stringify([goldRoute34.routeId,'exits','handoff:'+goldRef.routeId]),navigationArrival:'1'}:{})}));return page.frameLocator('iframe')};
  f=await openFirstRadio();await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Radio Tower/);assert.equal(await f.locator('[data-guide-reference-path]').count(),0);
  await f.locator('[data-native-exit]').nth(1).click();await f.locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor();await goldWalk(f);
  const whitney=f.locator('[data-guide-temporary-story-npc][aria-label*="Whitney"]');
  await whitney.waitFor({state:'attached'});assert.equal(await whitney.locator('image').count(),1);assert.equal(await whitney.count(),1);assert.equal(await f.getByRole('button',{name:'Inspect o6',exact:true}).count(),0);assert.equal(await f.getByRole('button',{name:'Inspect o5',exact:true}).count(),0);
  for(const flag of ['stale','overlap']){
   goldWhitneyBad=flag==='stale';goldWhitneyOverlap=flag==='overlap';f=await openFirstRadio();
   await f.locator('[data-guide-doorway-approach]').waitFor();await f.locator('[data-native-exit]').nth(1).click();await f.locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor();
   assert.equal(await f.locator('[data-guide-temporary-story-npc][aria-label*="Whitney"]').count(),0);
  }
  goldWhitneyBad=false;goldWhitneyOverlap=false;

  f=await openFirstRadio(true);await f.locator('[data-guide-doorway-approach]').waitFor();await goldWalk(f);
  goldArrivalBad=true;f=await openFirstRadio(true);await f.locator('[data-guide-doorway-approach]').waitFor();assert.equal(await f.locator('[data-guide-reference-path]').count(),0);goldArrivalBad=false;
  console.log(width,'First Radio Card: exterior doorway from missing/conditional arrival, actual reference walk only for reciprocal arrival');
  const goldPair=[
   [goldKey('items','bike'),goldKey('items','radio'),'w7','Radio Tower'],
   [goldKey('items','radio'),goldKey('trainers','npc:johto:goldenrod-city:gym-leader-whitney'),'gym','Gym'],
   [goldKey('trainers','npc:johto:goldenrod-city:gym-leader-whitney'),goldKey('items','squirt'),'flowers','Flower Shop']
  ];
  for(const [prior,goal,door,label] of goldPair){
   f=await openGold(prior,goal);await f.locator('[data-guide-doorway-approach]').waitFor();assert.equal(await f.locator('[data-guide-temporary-story-npc][aria-label*="Whitney"]').count(),0);assert.equal(await f.getByRole('button',{name:'Inspect o7',exact:true}).count(),0);assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Goldenrod City/);
   await goldWalk(f);
   await f.locator('[data-native-exit]').first().click();await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),new RegExp(label));await goldWalk(f);
   // The actual clickable terrain doorway is the same target as the pin.
   // Prefer its visible native hitbox; the fixture order matches goldLocations.
   await f.locator('[data-native-exit]').nth(goldLocations.findIndex(x=>x[6]===door)).click();
   await f.locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor();await goldWalk(f);
  }
  bad=true;f=await openGold(goldPair[0][0],goldPair[0][1]);await f.locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach],[data-guide-reference-path]').count(),0);bad=false;
  // Browsing the ordinary Map does not imply an active story state and
  // must retain the native actor instead of a temporary guide figure.
  await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Johto',area:'Radio Tower · 1F'}));f=page.frameLocator('iframe');
  await f.getByRole('button',{name:'Inspect o7',exact:true}).waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-temporary-story-npc][aria-label*="Whitney"]').count(),0);
  await f.getByRole('button',{name:'Inspect o6',exact:true}).waitFor({state:'attached'});await f.getByRole('button',{name:'Inspect o5',exact:true}).waitFor({state:'attached'});
  const openTakeover=async(id)=>{await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Johto',area:'Goldenrod Radio Tower',guide:'1',goal:JSON.stringify([goldTowerRef.routeId,'exits',id])}));return page.frameLocator('iframe')};
  f=await openTakeover('johto-radio-first-up-1');await f.locator('[data-guide-objective-pin]').waitFor();const report1=f.locator('[data-guide-area-ready="112"]');await report1.waitFor();assert.equal(await report1.getAttribute('data-guide-report-region'),'Johto');assert.equal(await report1.getAttribute('data-guide-report-area'),'Radio Tower');assert.equal(await report1.getAttribute('data-guide-report-section'),'Radio Tower · 1F [section 112]');
  const guard=f.locator('[data-guide-temporary-story-npc][aria-label*="Rocket guard"]');await guard.waitFor({state:'attached'});assert.equal(await guard.locator('image').count(),1);
  assert.equal(await f.locator('[data-guide-temporary-story-npc][aria-label*="Whitney"]').count(),0);assert.equal(await f.getByRole('button',{name:'Inspect o5',exact:true}).count(),0);
  assert.equal(await f.locator('[data-guide-reference-path]').count(),0,'visual guard must not create a walking path through story gate');
  await f.locator('[data-native-exit]').nth(1).click();await f.locator('[data-guide-area-ready="186"]').waitFor();const report2=f.locator('[data-guide-area-ready="186"]');assert.equal(await report2.getAttribute('data-guide-report-area'),'Radio Tower');assert.equal(await report2.getAttribute('data-guide-report-section'),'Radio Tower · 2F [section 186]');assert.equal(await f.locator('[data-guide-report-section*="1F"]').count(),0);assert.equal(await f.locator('h2').filter({hasText:/^Radio Tower · 2F · 186$/}).count(),1);assert.equal(await f.getByRole('heading',{name:'Radio Tower · 2F · 186'}).count(),0);
  f=await openTakeover('johto-radio-return-up-1');await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await f.locator('[data-guide-temporary-story-npc][aria-label*="Rocket guard"]').count(),0);
  goldGuardOverlap=true;f=await openTakeover('johto-radio-first-up-1');await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await f.locator('[data-guide-temporary-story-npc][aria-label*="Rocket guard"]').count(),0);goldGuardOverlap=false;
  console.log(width,'Radio Tower temporary guard appears only at first takeover stair; native stair click remains available; raw Map unchanged');

  goldMode=false;
  console.log(width,'Goldenrod recorded Bicycle → Radio Card → Whitney → SquirtBottle: every street handoff rendered; invalid radio doorway rejected');
  theaterMode=true;
  const openTheaterExit=async()=>{await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Unova',area:'Nimbasa City',guide:'1',nextExit:'Route 5',departureGoal:theaterPrior,departureArea:'Musical Theater',hasPrior:'1'}));return page.frameLocator('iframe')};
  f=await openTheaterExit();await f.locator('[data-guide-doorway-approach]').waitFor();assert.equal(await f.locator('#guideReferenceCorridor').count(),0);assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Nimbasa City/);
  await f.locator('[data-connection-pin="77:0"]').click();await f.locator('[data-connection-pin="nimbasa-route5"]').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);
  aliasUnavailable=true;f=await openTheaterExit();await f.locator('[data-connection-pin="nimbasa-route5"]').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);aliasUnavailable=false;
  bad=true;f=await openTheaterExit();await f.locator('[data-connection-pin="nimbasa-route5"]').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);bad=false;theaterOverlap=true;f=await openTheaterExit();await f.locator('[data-connection-pin="nimbasa-route5"]').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);theaterOverlap=false;theaterMode=false;
  console.log(width,'Musical Theater completed prior → reviewed wide reciprocal entrance → Nimbasa exit; failed alias and conditional door rejected');
  await page.goto(base+'/host');
  const arriveJohto=async()=>{await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Johto',area:'Route 29',guide:'1',goal:johtoGoal,arrivalFrom:'New Bark Town',arrivalGoal:johtoArrival,navigationArrival:'1'}));return page.frameLocator('iframe')};
  f=await arriveJohto();await f.locator('[data-guide-objective-pin]').waitFor();await f.locator('[data-guide-navigation-arrival]').waitFor();const walk=f.locator('[data-guide-reference-path]'),line=walk.locator('polyline').last();await line.waitFor({state:'attached'});assert.match(await walk.getAttribute('aria-label'),/documented arrival from New Bark Town/);assert.ok(await line.evaluate(e=>e.getTotalLength()>0&&Number(getComputedStyle(e).strokeWidth.replace('px',''))>0));
  bad=true;await page.goto(base+'/host');f=await arriveJohto();await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await f.locator('[data-guide-navigation-arrival],[data-guide-reference-path]').count(),0);
  assert.deepEqual(errors,[]);await page.close();console.log(width,'Johto reciprocal arrival → source-linked potion; conditional arrival rejected');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
