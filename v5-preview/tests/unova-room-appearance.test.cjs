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

test('Driftveil Bianca battle and separate Fly gift only reuse a reviewed original appearance, never a location',()=>{
 const Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),M=require('./mmo-room-battle-fixtures.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
 const c=M.cases.find(x=>x.room==='mmo-unova-96'),area={name:c.area,views:M.views(c)},view=area.views[0],ref=R.read(c.area,'Unova');
 const raw=L.records.find(r=>r.key==='391:actor:1'),m={key:raw.key,type:raw.type,script:raw.script,sprite:raw.sprite,x:9.5/32,y:2.5/32,...L.markerAnnotation(raw.area,raw.key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})};
 const bedroom={zone:391,matrix:null,kind:'native',w:1,h:1,cells:[{x:0,y:0,size:1}],markers:[m]},home={name:'Nuvema Town',views:[bedroom]},catalog={version:'v122',areas:[area,home]};
 for(const id of ['mmo-unova-96','mmo-unova-gift-96-fly']){
  const d=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.routeId,'rooms',id]));assert(d);
  const appearance=Q.driftveilBiancaAppearance(d,area,view,catalog);assert.deepEqual(appearance,{sprite:134,label:'Bianca',source:raw.source});assert(!('x' in appearance||'y' in appearance));
  for(const bad of [{script:9},{sprite:135},{label:'Other trainer'},{referenceSource:'unreviewed'},{x:10.5/32}]){bedroom.markers=[{...m,...bad}];assert.equal(Q.driftveilBiancaAppearance(d,area,view,catalog),null);}
  bedroom.markers=[m,m];assert.equal(Q.driftveilBiancaAppearance(d,area,view,catalog),null);bedroom.markers=[m];
  assert.equal(Q.driftveilBiancaAppearance(d,area,view,{...catalog,areas:[area,home,home]}),null);
  assert.equal(Q.driftveilBiancaAppearance(d,area,view,{...catalog,version:'wrong'}),null);
  assert.equal(Q.driftveilBiancaAppearance(d,area,{...view},catalog),null);
 }
});
