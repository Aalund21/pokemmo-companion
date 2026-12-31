'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),{cases,directory,villa}=require('./reviewed-room-battle-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
for(const c of cases)test(c.area+' exact room context exposes separate canonical objectives without positions',()=>{
 const ref=lookup(c.area,c.region),raws=c.ids.map(id=>JSON.stringify([c.route,'trainers',id])),roomRaw=JSON.stringify([c.route,'rooms',c.room]),g=Q.guideObjectiveDescriptor(ref,roomRaw);
 const hit=Q.reviewedRoomBattleContext(g,roomRaw,ref);assert.deepEqual(hit.trainers.map(t=>t.id),c.ids);
 for(const [i,raw] of raws.entries()){
  const goal=Q.guideObjectiveDescriptor(ref,raw),ctx=Q.reviewedRoomBattleContext(goal,raw,ref);
  assert.equal(ctx.trainers.length,1);assert.equal(ctx.trainers[0],ref.trainers.find(t=>t.id===c.ids[i]));
  const row=ctx.trainers[0],stage=c.region==='Sinnoh'?row.rematchStages[0]:row;assert.deepEqual(stage.team.map(p=>p.level),c.levels[i]);assert.equal(stage.listedReward,c.rewards[i]);
  if(c.region==='Kanto')assert.ok(stage.team.every(p=>p.species===null));
  assert.equal(Q.guideObjectiveMarker(goal,c.section,[]),null);
  const marker={type:'guide-room-battle',sectionId:c.section,room:goal,objective:raw};assert.deepEqual(Q.reviewedRoomBattleCandidate(marker,ref,c.region),ctx);
  assert.equal(Q.reviewedRoomBattleCandidate({...marker,sectionId:'wrong'},ref,c.region),null);
  assert.equal(Q.reviewedRoomBattleCandidate(marker,ref,'wrong'),null);
  if(c.region!=='Unova'){
   const scope=(d)=>V.reviewedRoomBattleScope(d,c.region,c.section,goal,raw,ref,Q.reviewedRoomBattleContext,Q.guideRoomMatch),dir=directory(c);
   assert.deepEqual(scope(dir),ctx);
   assert.equal(scope({...dir,names:{...dir.names,[c.section]:'wrong'}}),null);
   assert.equal(scope({...dir,names:{...dir.names,other:c.label}}),null);
   assert.equal(scope({...dir,unit:999}),null);
  }
 }
 assert.equal(Q.reviewedRoomBattleContext(g,JSON.stringify([c.route,'trainers','wrong']),ref),null);
 assert.equal(Q.reviewedRoomBattleContext({...g,section:'wrong'},roomRaw,ref),null);
 for(const variant of [
  {...ref,requestedArea:'wrong'}, {...ref,source:{url:'wrong'}}, {...ref,mapInteractionLinks:null},{...ref,mapInteractionLinks:[]},
  {...ref,trainers:ref.trainers.filter(t=>t.id!==c.ids[0])},
  {...ref,trainers:[...ref.trainers,hit.trainers[0]]},
  {...ref,trainers:ref.trainers.map(t=>t.id===c.ids[0]?{...t,reportedUnavailable:true}:t)},
  {...ref,trainers:ref.trainers.map(t=>t.id===c.ids[0]?{...t,floor:'wrong'}:t)},
  {...ref,trainers:ref.trainers.map(t=>t.id===c.ids[0]?{...t,source:'wrong'}:t)},
  {...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'wrong:key':{trainerId:c.ids[0]}}}
 ])assert.equal(Q.reviewedRoomBattleContext(g,roomRaw,variant),null);
 if(c.region==='Unova'){
  const views=villa();assert.equal(Q.unovaGuideRoomIndex(g,views,'v122'),1);
  assert.equal(Q.unovaGuideRoomIndex(g,[...views,views[1]],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(g,[views[0],{...views[1],markers:views[1].markers.slice(1)}],'v122'),null);
  assert.equal(hit.trainers.some(t=>/Draco/.test(t.name)),false);
 }
});
