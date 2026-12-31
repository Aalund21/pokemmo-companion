'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),{cases,directory,views}=require('./mmo-room-battle-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
test('45 distinct canonical goals across 25 independently reviewed rooms',()=>{assert.equal(cases.length,25);assert.equal(new Set(cases.flatMap(c=>c.trainers.map(t=>t.id))).size,45)});
for(const c of cases)test(c.room+' source-listed room context reuses exact separate records',()=>{
 const name=c.mapArea||c.area,ref=lookup(name,c.region),roomKey=JSON.stringify([c.routeId,'rooms',c.room]),room=Q.guideObjectiveDescriptor(ref,roomKey),hit=Q.reviewedRoomBattleContext(room,roomKey,ref);
 const ids=c.trainers.map(t=>t.id);assert.ok(hit);assert.deepEqual(hit.trainers.map(t=>t.id),ids);assert.equal(hit.cardArea,name);
 for(const t of c.trainers){
  const raw=JSON.stringify([c.routeId,'trainers',t.id]),g=Q.guideObjectiveDescriptor(ref,raw),ctx=Q.reviewedRoomBattleContext(g,raw,ref);
  assert.deepEqual(ctx.trainers,[ref.trainers.find(r=>r.id===t.id)]);assert.equal(ctx.cardArea,name);
  const mark={type:'guide-room-battle',sectionId:c.section,room:g,objective:raw};assert.deepEqual(Q.reviewedRoomBattleCandidate(mark,ref,c.region),ctx);
  assert.equal(Q.reviewedRoomBattleCandidate({...mark,sectionId:'wrong'},ref,c.region),null);
  assert.equal(Q.guideObjectiveMarker(g,c.section,[]),null);
  if(c.region!=='Unova'){
   const d=directory(c),scope=d=>V.reviewedRoomBattleScope(d,c.region,c.section,g,raw,ref,Q.reviewedRoomBattleContext,Q.guideRoomMatch);
   assert.deepEqual(scope(d),ctx);assert.equal(scope({...d,names:{...d.names,[c.section]:'wrong'}}),null);
  }else {const vs=views(c);assert.equal(Q.unovaGuideRoomIndex(g,vs,'v122'),0);assert.equal(Q.unovaGuideRoomIndex(g,[...vs,vs[0]],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(g,[{...vs[0],cells:vs[0].cells.slice(1)}],'v122'),null);}
 }
 const badRows=[{...ref,requestedArea:'wrong'},{...ref,source:{url:'wrong'}},{...ref,mapInteractionLinks:[]},{...ref,trainers:ref.trainers.filter(t=>t.id!==ids[0])},{...ref,trainers:[...ref.trainers,hit.trainers[0]]},{...ref,trainers:ref.trainers.map(t=>t.id===ids[0]?{...t,rematchListed:t.rematchListed!==true}:t)},{...ref,trainers:ref.trainers.map(t=>t.id===ids[0]?{...t,reportedUnavailable:true}:t)},{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'wrong:key':{trainerId:ids[0]}}}];
 if(c.mapArea)badRows.push({...ref,requestedArea:c.area});
 for(const bad of badRows)assert.equal(Q.reviewedRoomBattleContext(room,roomKey,bad),null,c.room);
 assert.equal(Q.reviewedRoomBattleContext(room,JSON.stringify([c.routeId,'trainers','wrong']),ref),null);
});
