'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),{cases,fixture}=require('./anonymous-room-battle-fixtures.cjs');
test('32 distinct preexisting source-listed trainer IDs across eleven rooms',()=>{assert.equal(cases.length,11);assert.equal(new Set(cases.flatMap(c=>c.ids)).size,32)});
for(const c of cases)test(c.routeId+' '+c.room+' uses canonical independent trainer and group role proof',()=>{
 const f=fixture(c),{ref,goal,key}=f,ctx=Q.reviewedRoomBattleContext(goal,key,ref);
 assert.ok(ctx);assert.deepEqual(ctx.trainers.map(t=>t.id),c.ids);assert.equal(ctx.cardArea,f.r.name);assert.equal(ctx.requiresGroupActors,true);
 for(const id of c.ids){
  const raw=JSON.stringify([c.routeId,'trainers',id]),g=Q.guideObjectiveDescriptor(ref,raw),hit=Q.reviewedRoomBattleContext(g,raw,ref);
  assert.deepEqual(hit.trainers,[ref.trainers.find(t=>t.id===id)]);
  assert.deepEqual(Q.reviewedRoomBattleCandidate({type:'guide-room-battle',sectionId:f.id,room:g,objective:raw},ref,f.region),hit);
  assert.equal(Q.guideObjectiveMarker(g,f.id,f.markers),null);
  if(f.isUnova){
   assert.equal(Q.unovaGuideRoomIndex(g,[f.other,f.view],'v122'),1);
   assert.ok(Q.unovaRoomAppearanceActors(g,f.proof,[f.other,f.view],f.view,'v122').length);
   assert.deepEqual(Q.unovaRoomAppearanceActors(g,f.proof,[f.view,{...f.view}],f.view,'v122'),[]);
  }else{
   assert.deepEqual(V.reviewedRoomBattleScope(f.directory,f.region,f.id,g,raw,ref,Q.reviewedRoomBattleContext,Q.guideRoomMatch),hit);
   assert.equal(V.reviewedRoomBattleScope({...f.directory,names:{...f.directory.names,[f.id]:'wrong'}},f.region,f.id,g,raw,ref,Q.reviewedRoomBattleContext,Q.guideRoomMatch),null);
  }
 }
 const t=ctx.trainers[0],role=f.proof.actors[0],linkKey=f.isUnova?role.key:f.id+':'+role.key,link=ref.mapInteractionLinks[linkKey],roleId=f.isUnova?f.proof.groupId:role.npcId;
 assert.ok(link);
 const alterTrainer=x=>({...ref,trainers:ref.trainers.map(r=>r.id===t.id?{...r,...x}:r)});
 const alterLink=x=>({...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[linkKey]:{...link,...x}}});
 for(const bad of [{...ref,requestedArea:'wrong'},{...ref,source:{url:'wrong'}},{...ref,mapInteractionLinks:[]},{...ref,trainers:ref.trainers.filter(r=>r.id!==t.id)},{...ref,trainers:[...ref.trainers,t]},alterTrainer({availabilityDisputed:true}),alterTrainer({reportedUnavailable:true}),alterTrainer({identityUnknown:true}),alterTrainer({stageUnresolved:true}),alterTrainer({additionalSources:'invalid'}),alterLink({script:'wrong'}),alterLink({source:'wrong'}),alterLink({trainerId:t.id}),{...ref,npcs:ref.npcs.filter(r=>r.id!==roleId)},{...ref,npcs:[...ref.npcs,ref.npcs.find(r=>r.id===roleId)]},{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'other:actor':{trainerId:t.id}}}])assert.equal(Q.reviewedRoomBattleContext(goal,key,bad),null);
 if(f.isUnova){assert.equal(Q.reviewedRoomBattleContext(goal,key,alterTrainer({source:'wrong',additionalSources:[]})),null);assert.equal(Q.reviewedRoomBattleContext(goal,key,alterTrainer({floor:'wrong'})),null);}
 assert.equal(Q.reviewedRoomBattleContext({...goal,label:'wrong'},key,ref),null);
 assert.equal(Q.reviewedRoomBattleContext(goal,JSON.stringify([c.routeId,'trainers','wrong']),ref),null);
 for(const rematchListed of [true,false,undefined])assert.equal(Q.reviewedRoomBattleContext(goal,key,alterTrainer({rematchListed}))?.trainers.find(r=>r.id===t.id).rematchListed,rematchListed);
});
