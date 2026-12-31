'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
const {cases,markers,directory}=require('./sinnoh-shared-scene-card-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
for(const c of cases)test(c.area+' exact shared encounter card from either original actor',()=>{
 const ms=markers(c).map(m=>R.regionalMarkerAnnotation('CPUE',c.section,m)),ref=lookup(c.area,'Sinnoh');
 const scope=V.sharedSinnohSceneScope(directory,'Sinnoh',c.section,ms,Q.sharedSinnohScene,Q.guideRoomMatch);
 assert.ok(scope);assert.equal(scope.room.id,c.room);
 assert.deepEqual(scope.actors.map(a=>a.key),c.actors.map(a=>a[0]));
 for(const a of scope.actors){
  const card={...a,type:'regional',nativeMarkerType:'object',sectionId:c.section,sharedSceneScope:true,sharedSceneRoom:c.room,sharedSceneActors:scope.actors};
  const r=Q.sharedSinnohSceneCandidate(card,ref);
  assert.deepEqual(r.trainers.map(t=>t.id),c.keys.map(k=>k[1]));
  assert.deepEqual(r.trainers.map(t=>t.team.map(p=>p.level)),c.levels);
  assert.deepEqual(r.trainers.map(t=>t.listedReward),c.rewards);
  assert.ok(r.trainers.every(t=>t.team.every(p=>p.species===null)), 'do not invent species');
  assert.equal(Q.regionalInteractionCandidate(card,ref),null);
  for(const bad of [{sharedSceneScope:false},{sectionId:'999'},{sharedSceneRoom:'wrong'},{nativeMarkerType:'warp'},{x:0},{script:99},{sharedSceneActors:[scope.actors[0]]},{sharedSceneActors:[...scope.actors,scope.actors[0]]},{sharedSceneActors:scope.actors.map(m=>({...m,referenceTrainer:true}))}])assert.equal(Q.sharedSinnohSceneCandidate({...card,...bad},ref),null);
  const id=c.keys[0][1],row=ref.trainers.find(t=>t.id===id);
  for(const bad of [{region:'Hoenn'},{routeId:'sinnoh:wrong'},{requestedArea:'Other'},{source:{url:'https://example.test'}},{trainers:ref.trainers.filter(t=>t.id!==id)},{trainers:[...ref.trainers,row]},{trainers:ref.trainers.map(t=>t.id===id?{...t,stageUnresolved:true}:t)},{trainers:ref.trainers.map(t=>t.id===id?{...t,rematchListed:true}:t)},{mapInteractionLinks:{...ref.mapInteractionLinks,x:{trainerId:id}}}])assert.equal(Q.sharedSinnohSceneCandidate(card,{...ref,...bad}),null);
 }
 for(const bad of [ms.filter(m=>m.key!==c.actors[1][0]),[...ms,ms[0]],ms.map(m=>m===ms[0]?{...m,graphics:999}:m),ms.map(m=>m===ms[1]?{...m,script:999}:m)])assert.equal(Q.sharedSinnohScene('Sinnoh',c.section,bad),null);
 assert.equal(Q.sharedSinnohScene('Johto',c.section,ms),null);
 for(const bad of [{...directory,unit:1},{...directory,names:{...directory.names,[c.section]:'Wrong'}},{...directory,groups:{...directory.groups,Wrong:[c.section]}},{...directory,groups:{...directory.groups,[c.area]:[c.section,c.section]}}])assert.equal(V.sharedSinnohSceneScope(bad,'Sinnoh',c.section,ms,Q.sharedSinnohScene,Q.guideRoomMatch),null);
});
test('Spear Pillar commanders remain separate from entrance guards and Hoenn is excluded',()=>{
 const {cases,fixture}=require('./sinnoh-shared-scene-trigger-fixtures.cjs'),f=fixture(cases[2]);
 assert.equal(Q.sharedSinnohScene('Sinnoh','220',f.actors),null);
 assert.equal(Q.sharedSinnohScene('Hoenn','24_12',[]),null);
});
