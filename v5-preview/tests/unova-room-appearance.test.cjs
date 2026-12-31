'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),{groups,fixture}=require('./unova-room-appearance-fixtures.cjs');
for(const row of groups)test('group-only appearance: '+row[1],()=>{
 const f=fixture(row),{goal,proof,view,other,markers,ref,key,expected}=f;
 assert(expected.length>0);assert.deepEqual(Q.unovaRoomAppearanceActors(goal,proof,[other,view],view,'v122'),expected);
 assert.equal(Q.guideObjectiveMarker(goal,String(view.zone),markers),null,'no individual actor pin for a group');
 assert.equal(Q.guideRoomAppearance(goal,String(view.zone),markers),null,'no individual battle appearance association');
 assert.equal(Q.unovaRoomAppearanceRefs({...ref,routeId:'unova:wrong'},goal),null);
 assert.equal(Q.unovaRoomAppearanceRefs({...ref,requestedArea:'Wrong area'},goal),null);
 const changed={...ref.mapInteractionLinks};delete changed[proof.actors[0].key];
 assert.equal(Q.unovaRoomAppearanceRefs({...ref,mapInteractionLinks:changed},goal),null);
 const roles=ref.npcs.filter(n=>n.id!==proof.groupId);
 assert.equal(Q.unovaRoomAppearanceRefs({...ref,npcs:roles},goal),null);
 const wrongProof={...proof,actors:[...proof.actors.slice(1),{key:'fake:actor:0',script:1}]};
 assert.deepEqual(Q.unovaRoomAppearanceActors(goal,wrongProof,[view],view,'v122'),[]);
 for(const alt of [{...view,label:'Wrong'}, {...view,kind:'diagnostic'}, {...view,zone:1},{...view,cells:[]}]){
  assert.deepEqual(Q.unovaRoomAppearanceActors(goal,proof,[alt],alt,'v122'),[]);
 }
 assert.deepEqual(Q.unovaRoomAppearanceActors(goal,proof,[view,view],view,'v122'),[]);
 assert.deepEqual(Q.unovaRoomAppearanceActors(goal,proof,[view],view,'v121'),[]);
 assert.deepEqual(Q.unovaRoomAppearanceActors(goal,proof,[other,view],other,'v122'),[]);
 for(const replacement of [{script:-1},{label:'Lookalike'},{referenceSource:'wrong'},{referenceCandidate:false},{referenceMapOnly:false},{referenceKind:'item'},{type:'interactable'},{x:999}]){
  const alt={...view,markers:markers.map(m=>m===expected[0]?{...m,...replacement}:m)};
  assert.deepEqual(Q.unovaRoomAppearanceActors(goal,proof,[alt],alt,'v122'),[]);
 }
 const dup={...view,markers:[...markers,expected[0]]};assert.deepEqual(Q.unovaRoomAppearanceActors(goal,proof,[dup],dup,'v122'),[]);
});
test('all 43 source-linked actors are scoped to twelve reviewed group-only rooms; no current battle count',()=>{
 let total=0,visible=0;for(const row of groups){const f=fixture(row);total+=f.proof.actors.length;visible+=f.expected.length;}
 assert.equal(total,43);assert.equal(visible,37); // partial Chargestone artwork omits six known records
 const {ref,goal}=fixture(groups[0]);assert.equal(Q.unovaRoomAppearanceRefs(ref,{...goal,id:'unreviewed'}),null);
});
