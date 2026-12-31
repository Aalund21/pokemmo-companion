'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),U=require('./unova-room-appearance-fixtures.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
test('all five regions can render temporary scene figures only on exact original source cells',()=>{
 let unova=0;for(const row of U.groups){const f=U.fixture(row),actors=Q.unovaRoomAppearanceActors(f.goal,f.proof,[f.other,f.view],f.view,'v122'),placements=Q.temporaryStoryActorPlacements(actors,f.view,'Unova');
 for(const p of placements){assert(actors.includes(p.actor));assert.equal(p.x,p.actor.x*32);assert.equal(p.y,p.actor.y*32)}unova+=placements.length;}
 assert(unova>0);
 const regions=new Set();let regional=0;
 for(const row of R.cases){const f=R.fixture(row),actors=Q.regionalRoomAppearanceActors(f.goal,f.proof,f.id,f.s,f.unit),placements=Q.temporaryStoryActorPlacements(actors,f.s,f.region,f.unit);
 for(const p of placements){assert(actors.includes(p.actor));assert.equal(p.x,p.actor.x-f.s.bounds[0]*f.unit+.5);assert.equal(p.y,p.actor.z-f.s.bounds[1]*f.unit+.5)}
 if(placements.length)regions.add(f.region);regional+=placements.length;
 }
 assert.deepEqual([...regions].sort(),['Hoenn','Johto','Kanto','Sinnoh']);console.log('Exact original-scene sprite staging references (not PokeMMO verified positions)',unova,regional);
});
test('ambiguous, absent, out-of-bounds or invalid sprite staging stays appearance-only',()=>{
 const f=U.fixture(U.groups[0]),actors=Q.unovaRoomAppearanceActors(f.goal,f.proof,[f.other,f.view],f.view,'v122'),m=actors[0];assert(m);assert(Q.temporaryStoryActorPlacements([m],f.view,'Unova').length);
 assert.equal(Q.temporaryStoryActorPlacements([m],f.other,'Unova').length,0);
 for(const bad of [{...m,sprite:-1},{...m,sw:0},{...m,x:-1},{...m,x:.1234}]){
  const v={...f.view,markers:f.view.markers.map(n=>n===m?bad:n)};
  assert.equal(Q.temporaryStoryActorPlacements([bad],v,'Unova').length,0);
 }
 assert.equal(Q.temporaryStoryActorPlacements([m],{...f.view,markers:[...f.view.markers,{...m,key:'competing',type:'actor'}]},'Unova').length,0);
 assert.equal(Q.temporaryStoryActorPlacements([m],{...f.view,markers:[...f.view.markers,m]},'Unova').length,0);
 const regional=R.fixture(R.cases[0]),r=Q.regionalRoomAppearanceActors(regional.goal,regional.proof,regional.id,regional.s,regional.unit)[0];assert(r);
 assert.equal(Q.temporaryStoryActorPlacements([r],{...regional.s,complete_terrain:false},regional.region,regional.unit).length,0);
 assert.equal(Q.temporaryStoryActorPlacements([r],{...regional.s,cells:[]},regional.region,regional.unit).length,0);
});
test('the 35 reviewed joint trainer encounters have two distinct covered original sprite positions',()=>{
 const P=require('./paired-trainer-scene-fixtures.cjs');
 let n=0;
 for(const c of P.cases){
  const unit=P.directory(c).unit,markers=P.markers(c),selected=c.actors.map(a=>markers.find(m=>m.key===a.raw.key)),section=R.sectionFor(markers,unit);
  const placements=Q.temporaryStoryActorPlacements(selected,section,c.region,unit);
  assert.equal(placements.length,2,c.id);
  assert.notDeepEqual([placements[0].x,placements[0].y],[placements[1].x,placements[1].y],c.id);
  n+=placements.length;
 }
 assert.equal(n,70);
});
test('inactive story staging uses exact reviewed named actors, never permanent or ambiguous records',()=>{
 const route='sinnoh:jubilife-city',ref=R.read('Jubilife City','Sinnoh');
 const scene=Q.guideObjectiveDescriptor(ref,JSON.stringify([route,'rooms','jubilife-galactic-scene']));
 const coupon=Q.guideObjectiveDescriptor(ref,JSON.stringify([route,'rooms','jubilife-coupon-1']));
 const actor=d=>({type:'object',key:d.appearanceKey,script:d.appearanceScript,graphics:d.appearanceGraphics,x:d.appearanceX,z:d.appearanceZ,movement:d.appearanceMovement,flag:d.appearanceFlag});
 const a=actor(scene),b={type:'object',key:scene.alternateKey,script:scene.alternateScript,graphics:scene.alternateGraphics,x:scene.alternateX,z:scene.alternateZ},p=actor(coupon),markers=[a,b,p];
 assert.deepEqual(Q.guideStoryStagingActors('Sinnoh',scene.section,markers),[a,b]);
 assert.deepEqual(Q.guideStoryStagingActors('Johto',scene.section,markers),[]);
 assert.deepEqual(Q.guideStoryStagingActors('Sinnoh','wrong',markers),[]);
 assert.deepEqual(Q.guideStoryStagingActors('Sinnoh',scene.section,[a,{...a},b,p]),[b]);
 assert.deepEqual(Q.guideStoryStagingActors('Sinnoh',scene.section,[{...a,x:a.x+1},b,p]),[b]);
 const bill=Q.guideObjectiveDescriptor(R.read('Route 25','Kanto'),JSON.stringify(['kanto:route-25','rooms','bill-ticket'])),transformed=actor(bill),restored={type:'object',key:bill.alternateKey,script:bill.alternateScript,graphics:bill.alternateGraphics,x:bill.alternateX,z:bill.alternateZ};
 assert.deepEqual(Q.guideStoryStagingActors('Kanto',bill.section,[transformed,restored]),[transformed]);
});
test('Psyduck group and subsequent Cynthia scene expose only exact source-backed actors',()=>{
 const ref=R.read('Route 210','Sinnoh'),L=require('../beta-map-content-links.cjs'),id='interaction:sinnoh:route-210:psyduck-roadblock',goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id]));
 const actors=L.regionalActorRecords.filter(r=>r.npcId===id).map(r=>L.regionalMarkerAnnotation(r.code,r.section,r));
 const raw=L.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section==='362'&&r.key==='o20'),cynthia=L.regionalMarkerAnnotation(raw.code,raw.section,raw),all=[...actors,cynthia];
 assert.equal(Q.guidePsyduckGroupMarkers(goal,'362',all).length,4);
 assert.equal(Q.guideObjectiveMarker(goal,'362',all).key,'o19');
 assert.equal(Q.guidePsyduckCynthiaMarker('Sinnoh','362',all),cynthia);
 assert.equal(Q.temporaryStoryActorPlacements(Q.guidePsyduckGroupMarkers(goal,'362',all),R.sectionFor(all,32),'Sinnoh',32).length,4);
 for(const invalid of [actors.slice(1),[...actors,actors[0]],[{...actors[0],x:actors[0].x+1},...actors.slice(1)],[{...actors[0],referenceMapOnly:false},...actors.slice(1)]])assert.deepEqual(Q.guidePsyduckGroupMarkers(goal,'362',invalid),[]);
 assert.deepEqual(Q.guidePsyduckGroupMarkers(goal,'363',all),[]);
 for(const invalid of [{...cynthia,graphics:0},{...cynthia,x:562},{...cynthia,referenceGift:false},{...cynthia,referenceSource:'different'},null])assert.equal(Q.guidePsyduckCynthiaMarker('Sinnoh','362',invalid?[...actors,invalid]:actors),null);
 assert.equal(Q.guidePsyduckCynthiaMarker('Sinnoh','362',[...all,cynthia]),null);
});
test('all four other reviewed same-scene regional groups keep their distinct original participants together',()=>{
 const L=require('../beta-map-content-links.cjs'),cases=[['johto:burned-tower','beasts-scene',3],['johto:team-rocket-hq','electrode-signal',3],['johto:team-rocket-hq','password-grunts',2],['hoenn:mt-pyre','aqua-summit-approach',4]];
 let count=0;
 for(const [route,suffix,n] of cases){
  const r=R.routes.get(route),ref=R.read(r.name,r.region),id='interaction:'+route+':'+suffix,goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([route,'npcs',id]));
  const rows=L.regionalActorRecords.filter(m=>m.npcId===id),markers=rows.map(m=>L.regionalMarkerAnnotation(m.code,m.section,m)),unit=r.region==='Hoenn'?1:32;
  assert.equal(rows.length,n,suffix);assert.equal(Q.guideRegionalSceneGroupMarkers(goal,goal.section,markers).length,n,suffix);
  assert.equal(Q.temporaryStoryActorPlacements(Q.guideRegionalSceneGroupMarkers(goal,goal.section,markers),R.sectionFor(markers,unit),r.region,unit).length,n,suffix);
  for(const invalid of [markers.slice(1),[...markers,markers[0]],[{...markers[0],referenceMapOnly:false},...markers.slice(1)],[{...markers[0],x:markers[0].x+1},...markers.slice(1)]])assert.deepEqual(Q.guideRegionalSceneGroupMarkers(goal,goal.section,invalid),[],suffix);
  assert.deepEqual(Q.guideRegionalSceneGroupMarkers(goal,'wrong',markers),[],suffix);
  count+=n;
 }
 assert.equal(count,12);
});

test('Radio Card lobby Whitney matches exact source actor and phase flag, never the gym identity or wrong room',()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js');
 const directory={unit:32,names:{112:'Radio Tower · 1F'},groups:{'Radio Tower':[112]}};
 const whitney={key:'o7',type:'object',script:11,graphics:354,x:15,z:12,movement:0,flag:0x318};
 assert.equal(V.goldenrodLobbyWhitney(directory,'Johto','112',[whitney]),whitney);
 for(const bad of [{key:'o0'},{script:1},{flag:0},{movement:1},{graphics:355},{x:16},{z:13},{referenceCandidate:true,referenceLabel:'Other actor'}])assert.equal(V.goldenrodLobbyWhitney(directory,'Johto','112',[{...whitney,...bad}]),null);
 assert.equal(V.goldenrodLobbyWhitney(directory,'Johto','137',[whitney]),null);
 assert.equal(V.goldenrodLobbyWhitney(directory,'Sinnoh','112',[whitney]),null);
 assert.equal(V.goldenrodLobbyWhitney({...directory,unit:1},'Johto','112',[whitney]),null);
 assert.equal(V.goldenrodLobbyWhitney({...directory,groups:{...directory.groups,'Other':[112]}},'Johto','112',[whitney]),null);
 assert.equal(V.goldenrodLobbyWhitney(directory,'Johto','112',[whitney,{...whitney}]),null);
 const section={complete_terrain:true,bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1}],markers:[whitney]};
 assert.equal(Q.temporaryStoryActorPlacements([whitney],section,'Johto',32).length,1);
 assert.equal(Q.temporaryStoryActorPlacements([whitney],{...section,markers:[whitney,{...whitney,key:'other'}]},'Johto',32).length,0);
});

test('Radio Tower takeover guard appears only at the reviewed first stair, with no movement/collision mutation and no staged rival pin',()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs');
 const directory={unit:32,names:{112:'Radio Tower · 1F',186:'Radio Tower · 2F'},groups:{'Radio Tower':[112,186]}};
 const ref=R.read('Goldenrod Radio Tower','Johto'),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','johto-radio-first-up-1']));
 const guard={key:'o6',type:'object',script:6,graphics:222,x:23,z:5,movement:16,flag:0x1bc},silver={key:'o5',type:'object',script:0,graphics:148,x:26,z:25,movement:0,flag:0x1bd},warp={...d.goal,footprint:[1,1]};
 const view={complete_terrain:true,bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1}],markers:[guard,silver,warp]};
 assert.equal(V.goldenrodLobbyActor(directory,'Johto','112',view.markers,'silver'),silver);
 const scene=V.goldenrodGuardAppearance(directory,'Johto','112',view,d,Q.guideWarpMarker);
 assert.equal(scene.actor,guard);assert.equal(Q.temporaryStoryActorPlacements([guard],scene.view,'Johto',32).length,1);
 assert(view.markers.includes(warp),'original routing and collision remain unchanged');
 assert.equal(Q.temporaryStoryActorPlacements([guard],view,'Johto',32).length,0,'ordinary overlap is still prohibited');
 assert.equal(V.goldenrodGuardAppearance(directory,'Johto','112',view,{...d,id:'johto-radio-return-up-1'},Q.guideWarpMarker),null);
 assert.equal(V.goldenrodGuardAppearance(directory,'Johto','112',{...view,markers:[{...guard,flag:0},silver,warp]},d,Q.guideWarpMarker),null);
 assert.equal(V.goldenrodGuardAppearance(directory,'Johto','112',{...view,markers:[guard,silver,{...warp,conditional:true}]},d,Q.guideWarpMarker),null);
 assert.equal(V.goldenrodGuardAppearance(directory,'Johto','112',{...view,markers:[guard,silver,warp,{...warp,key:'other',x:22,footprint:[3,1]}]},d,Q.guideWarpMarker),null);
 const occupied=V.goldenrodGuardAppearance(directory,'Johto','112',{...view,markers:[guard,silver,warp,{...guard,key:'another'}]},d,Q.guideWarpMarker);
 assert.equal(Q.temporaryStoryActorPlacements([guard],occupied.view,'Johto',32).length,0,'competing actor on stair cannot receive a temporary overlay');
});
