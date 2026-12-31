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
