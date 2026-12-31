'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),{fixture}=require('./regional-room-appearance-fixtures.cjs'),cases=require('./floor-room-battle-fixtures.json');
test('74 separate reviewed trainers across 27 rooms in the preexisting canonical census',()=>{assert.equal(cases.length,27);assert.equal(new Set(cases.flatMap(c=>c.ids)).size,74)});
for(const c of cases)test(c.routeId+' '+c.room+' preserves canonical battle cards and independent actor evidence',()=>{
 const f=fixture([c.routeId,c.room]),{ref,goal,key}=f,ctx=Q.reviewedRoomBattleContext(goal,key,ref);
 assert.ok(ctx);assert.deepEqual(ctx.trainers.map(t=>t.id),c.ids);assert.equal(ctx.cardArea,f.r.name);
 for(const id of c.ids){
  const raw=JSON.stringify([c.routeId,'trainers',id]),g=Q.guideObjectiveDescriptor(ref,raw),hit=Q.reviewedRoomBattleContext(g,raw,ref);
  assert.deepEqual(hit.trainers,[ref.trainers.find(t=>t.id===id)]);
  assert.deepEqual(Q.reviewedRoomBattleCandidate({type:'guide-room-battle',sectionId:f.id,room:g,objective:raw},ref,f.region),hit);
  assert.deepEqual(V.reviewedRoomBattleScope(f.directory,f.region,f.id,g,raw,ref,Q.reviewedRoomBattleContext,Q.guideRoomMatch),hit);
  assert.equal(V.reviewedRoomBattleScope({...f.directory,names:{...f.directory.names,[f.id]:'wrong'}},f.region,f.id,g,raw,ref,Q.reviewedRoomBattleContext,Q.guideRoomMatch),null);
  assert.equal(Q.guideObjectiveMarker(g,f.id,f.markers),null);
 }
 const t=ctx.trainers[0],role=f.proof.actors[0],linkKey=f.id+':'+role.key,link=ref.mapInteractionLinks[linkKey];
 assert.ok(link);
 const alterTrainer=x=>({...ref,trainers:ref.trainers.map(r=>r.id===t.id?{...r,...x}:r)});
 const alterLink=x=>({...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[linkKey]:{...link,...x}}});
 for(const bad of [{...ref,requestedArea:'wrong'},{...ref,source:{url:'wrong'}},{...ref,mapInteractionLinks:[]},{...ref,trainers:ref.trainers.filter(r=>r.id!==t.id)},{...ref,trainers:[...ref.trainers,t]},alterTrainer({floor:'wrong'}),alterTrainer({source:'wrong'}),alterTrainer({availabilityDisputed:true}),alterTrainer({identityUnknown:true}),alterLink({script:'wrong'}),alterLink({source:'wrong'}),alterLink({trainerId:t.id}),alterLink({giftIds:['wrong']}),{...ref,npcs:ref.npcs.filter(r=>r.id!==role.npcId)},{...ref,npcs:[...ref.npcs,ref.npcs.find(r=>r.id===role.npcId)]},{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'other:actor':{trainerId:t.id}}}])assert.equal(Q.reviewedRoomBattleContext(goal,key,bad),null);
 assert.equal(Q.reviewedRoomBattleContext({...goal,label:'wrong'},key,ref),null);
 assert.equal(Q.reviewedRoomBattleContext(goal,JSON.stringify([c.routeId,'trainers','wrong']),ref),null);
 // The floor reference specifies no rematch value and must not invent one.
 for(const rematchListed of [true,false,undefined]){
  const changed=alterTrainer({rematchListed}),hit=Q.reviewedRoomBattleContext(goal,key,changed);
  assert.equal(hit?.trainers.find(r=>r.id===t.id).rematchListed,rematchListed);
 }
});
