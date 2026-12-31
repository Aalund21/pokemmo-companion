'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),f=require('./boss-room-battle-fixture.cjs');
const {goal,key,ref,id,region,trainerId,actor,boss,directory}=f;
test('Bell Tower guide room exposes its independently linked two-phase boss, not an actor or path',()=>{
 const match=Q.reviewedRoomBattleContext(goal,key,ref);
 assert.equal(match.cardArea,'Bell Tower');assert.equal(match.requiresSceneActor,true);assert.equal(match.trainers.length,1);assert.equal(match.trainers[0].id,trainerId);
 assert.deepEqual(match.trainers[0].battlePhases.map(p=>p.team.length),[2,4]);
 assert.equal(match.trainers[0].battlePhases[1].team[0].moves[0],'Sacred Fire☆');
 assert.equal(Q.guideRoomAppearance(goal,id,[actor,boss]),actor);assert.equal(Q.guideObjectiveMarker(goal,id,[actor,boss]),null);assert.equal(Q.guideRoomTrigger(goal,id,[actor,boss]),null);
 assert.equal(V.guideRoomSection(directory,goal,Q.guideRoomMatch),id);assert.equal(V.guideRoomSection({...directory,names:{...directory.names,[id]:'Wrong original room'}},goal,Q.guideRoomMatch),null);
 assert.equal(Q.reviewedRoomBattleCandidate({type:'guide-room-battle',sectionId:id,room:goal,objective:key},ref,region).trainers[0].id,trainerId);
 const ordinary=Q.regionalInteractionCandidate({...boss,type:'regional',sectionId:id},ref);assert.deepEqual(ordinary.trainer.battlePhases,match.trainers[0].battlePhases);
});
test('boss room rejects stale identity, conflicting links, malformed phases and different rooms',()=>{
 const link=ref.mapInteractionLinks['340:o5'],t=ref.trainers[0];
 for(const changed of [{...ref,requestedArea:'Bellchime Trail'},{...ref,region:'Kanto'},{...ref,source:{url:'wrong'}},{...ref,trainers:[t,t]},{...ref,trainers:[{...t,reportedUnavailable:true}]},{...ref,trainers:[{...t,battlePhases:t.battlePhases.slice(0,1)}]},{...ref,mapInteractionLinks:{'340:o5':{...link,script:2}}},{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'340:o0':link}}]){
  assert.equal(Q.reviewedRoomBattleContext(goal,key,changed),null);
 }
 assert.equal(Q.reviewedRoomBattleContext(goal,JSON.stringify([f.routeId,'trainers','other']),ref),null);
 assert.equal(Q.reviewedRoomBattleCandidate({type:'guide-room-battle',sectionId:'other',room:goal,objective:key},ref,region),null);
});
