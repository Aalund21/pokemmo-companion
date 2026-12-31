'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),{cases,fixture}=require('./regional-room-appearance-fixtures.cjs');
for(const row of cases)test('regional group-only appearance: '+row.join(' / '),()=>{
 const f=fixture(row),{goal,proof,id,s,unit,ref,markers}=f;
 assert.deepEqual(Q.roomAppearanceRefs(ref,goal),proof);assert.deepEqual(Q.regionalRoomAppearanceActors(goal,proof,id,s,unit),markers);
 assert.equal(Q.guideObjectiveMarker(goal,id,markers),null);
 assert.equal(Q.regionalRoomAppearanceRefs({...ref,requestedArea:'Wrong area'},goal),null);
 const a=proof.actors[0],links={...ref.mapInteractionLinks};delete links[id+':'+a.key];
 assert.equal(Q.regionalRoomAppearanceRefs({...ref,mapInteractionLinks:links},goal),null);
 assert.equal(Q.regionalRoomAppearanceRefs({...ref,npcs:ref.npcs.filter(n=>n.id!==a.npcId)},goal),null);
 assert.deepEqual(Q.regionalRoomAppearanceActors(goal,{...proof,actors:[...proof.actors.slice(1),{...a,key:'unknown'}]},id,s,unit),[]);
 assert.deepEqual(Q.regionalRoomAppearanceActors(goal,proof,'wrong',s,unit),[]);
 assert.deepEqual(Q.regionalRoomAppearanceActors(goal,proof,id,{...s,complete_terrain:false},unit),[]);
 for(const change of [{type:'background'},{script:'wrong'},{referenceCandidate:false},{referenceNpc:false},{referenceTrainer:true},{referenceGift:true},{referenceArea:'Wrong'},{referenceLabel:'Lookalike'},{referenceSource:'wrong'},{x:-999},{graphics:null},{nativeTrainerClass:''}]){
  const alt={...s,markers:[{...markers[0],...change},...markers.slice(1)]};
  assert.deepEqual(Q.regionalRoomAppearanceActors(goal,proof,id,alt,unit),[]);
 }
 assert.deepEqual(Q.regionalRoomAppearanceActors(goal,proof,id,{...s,markers:[...markers,markers[0]]},unit),[]);
 assert.deepEqual(Q.regionalRoomAppearanceActors(goal,proof,id,{...s,markers:markers.slice(1)},unit),markers.slice(1),'absent actors remain unknown, not replaced');
});
test('all 73 generic source actors are scoped to 30 reviewed rooms across four regions',()=>{
 let n=0,legacy=0;for(const row of cases){const f=fixture(row);n+=f.markers.length;legacy+=f.markers.filter(m=>!m.referenceMapOnly).length;assert.equal(f.goal.roomOnly,true);}
 assert.equal(n,73);assert.equal(legacy,28); // legacy generic roles still have no individual trainer/gift association
});
