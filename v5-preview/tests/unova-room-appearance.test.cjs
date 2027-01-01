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
 const raw=L.records.find(r=>r.key==='391:actor:1'),m={key:raw.key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:9.5/32,y:2.5/32,...L.markerAnnotation(raw.area,raw.key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})};
 const bedroom={zone:391,matrix:null,kind:'native',w:1,h:1,cells:[{x:0,y:0,size:1}],markers:[m]},home={name:'Nuvema Town',views:[bedroom]},catalog={version:'v122',areas:[area,home]};
 for(const id of ['mmo-unova-96','mmo-unova-gift-96-fly']){
  const d=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.routeId,'rooms',id]));assert(d);
  const appearance=Q.movingStoryAppearance(d,area,view,catalog);assert.deepEqual(appearance,{sprite:1134,label:'Bianca',source:raw.source,note:id==='mmo-unova-96'?'Look for Bianca near the northwest Route 6 approach · exact position unverified':'Receive HM Fly from Bianca in the same encounter · exact position unverified'});assert(!('x' in appearance||'y' in appearance));
  for(const bad of [{script:9},{nativeSprite:135},{label:'Other trainer'},{referenceSource:'unreviewed'},{x:10.5/32}]){bedroom.markers=[{...m,...bad}];assert.equal(Q.movingStoryAppearance(d,area,view,catalog),null);}
  bedroom.markers=[m,m];assert.equal(Q.movingStoryAppearance(d,area,view,catalog),null);bedroom.markers=[m];
  assert.equal(Q.movingStoryAppearance(d,area,view,{...catalog,areas:[area,home,home]}),null);
  assert.equal(Q.movingStoryAppearance(d,area,view,{...catalog,version:'wrong'}),null);
  assert.equal(Q.movingStoryAppearance(d,area,{...view},catalog),null);
 }
});

test('Castelia moving Bianca is appearance-only on the exact gate and not a general city marker',()=>{
 const L=require('../beta-map-content-links.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
 const raw=L.records.find(r=>r.key==='391:actor:1'),m={key:raw.key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:9.5/32,y:2.5/32,...L.markerAnnotation(raw.area,raw.key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})};
 const bedroom={zone:391,matrix:null,kind:'native',w:1,h:1,cells:[{x:0,y:0,size:1}],markers:[m]},home={name:'Nuvema Town',views:[bedroom]};
 const anchors=[{key:'51:0',type:'warp',conditional:false,arrivalKey:'32:0',destination:{name:'Castelia City',zone:32}},{key:'51:1',type:'warp',conditional:false,arrivalKey:'326:1',destination:{name:'Route 4',zone:326}}];
 const gate={zone:51,matrix:null,kind:'native',label:'Section 51',w:1,h:1,cells:[{x:0,y:0,size:1}],markers:anchors},area={name:'Castelia Gate',views:[gate]},catalog={version:'v122',areas:[area,home]};
 const goal=Q.guideObjectiveDescriptor(R.read('Castelia Gate','Unova'),JSON.stringify(['unova:castelia-city','trainers','npc:unova:castelia-city:rival-bianca']));
 assert(goal);assert.deepEqual(Q.movingStoryAppearance(goal,area,gate,catalog),{sprite:1134,label:'Bianca',source:raw.source,note:'Look for Bianca in the gate toward Route 4 · exact position unverified'});
 assert.equal(Q.guideObjectiveMarker(goal,goal.section,gate.markers),null);
 for(const change of [{markers:[anchors[0]]},{markers:[...anchors,anchors[0]]},{zone:52},{label:'Wrong'}]){const v={...gate,...change},a={...area,views:[v]};assert.equal(Q.movingStoryAppearance(goal,a,v,{...catalog,areas:[a,home]}),null);}
 assert.equal(Q.movingStoryAppearance({...goal,id:'wrong'},area,gate,catalog),null);
 const city={...area,name:'Castelia City'};assert.equal(Q.movingStoryAppearance(goal,city,gate,{...catalog,areas:[city,home]}),null);
 bedroom.markers=[{...m,nativeSprite:135}];assert.equal(Q.movingStoryAppearance(goal,area,gate,catalog),null);
});

test('six additional mobile story encounters each reuse only their own original identity and current room',()=>{
 const L=require('../beta-map-content-links.cjs'),M=require('./mmo-room-battle-fixtures.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
 const make=(key)=>{const raw=L.records.find(r=>r.key===key);return {key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:(raw.anchor[2]+.5)/32,y:(raw.anchor[3]+.5)/32,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})};};
 const home={name:'Nuvema Town',views:[[390,['390:actor:0']],[391,['391:actor:0','391:actor:1']],[396,['396:actor:0']]].map(([zone,keys])=>({zone,matrix:null,kind:'native',w:1,h:1,cells:[{x:0,y:0,size:1}],markers:keys.map(make)}))};
 for(const [room,objective,key,label] of [
  ['mmo-unova-319',null,'391:actor:1','Bianca'],
  ['mmo-unova-319','mmo-unova-gift-319-mom-shoes','390:actor:0','Mom'],
  ['mmo-unova-321',null,'391:actor:0','Cheren'],
  ['mmo-unova-345',null,'391:actor:1','Bianca'],
  ['mmo-unova-345','mmo-unova-gift-345-restore','391:actor:1','Bianca'],
  ['mmo-unova-120','mmo-unova-gift-120-master','396:actor:0','Professor Juniper']
 ]){
  const c=M.cases.find(x=>x.room===room)||{area:'Opelucid City',routeId:'unova:opelucid-city',label:'Outdoor map',view:{zone:120,matrix:'0',w:2,h:2,cells:[{x:0,y:0,size:1},{x:0,y:1,size:1},{x:1,y:0,size:1},{x:1,y:1,size:1}],anchors:[]}};
  const area={name:c.area,views:M.views(c)},view=area.views[0],ref=R.read(c.area,'Unova'),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.routeId,'rooms',objective||c.room]));assert(d,room);
  const current=home.views.find(v=>v.markers.some(m=>m.key===key)),marker=current.markers.find(m=>m.key===key),catalog={version:'v122',areas:[area,home]};
  const appearance=Q.movingStoryAppearance(d,area,view,catalog);assert(appearance,room);assert.equal(appearance.label,label);assert.equal(appearance.sprite,marker.sprite);assert(!('x' in appearance||'y' in appearance));
  const original=current.markers;current.markers=original.filter(m=>m!==marker);assert.equal(Q.movingStoryAppearance(d,area,view,catalog),null);current.markers=original;
  assert.equal(Q.movingStoryAppearance(d,area,{...view},catalog),null);
 }
});
