'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const ref=R.read('Relic Castle','Unova'),goal=(kind,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify(['unova:relic-castle',kind,id])),ids=['ghetsis-story-clue','alder-castle-scene','cheren-castle-scene'];
const sceneGoals=ids.map(id=>goal('npcs','interaction:unova:relic-castle:'+id));
function fixture(){const markers=[0,1,2].map(id=>{const key='165:actor:'+id,raw=L.records.find(x=>x.key===key);return {key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:(raw.anchor[2]+.5)/32,y:(raw.anchor[3]+.5)/32,conditional:true,sw:16,sh:24,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})}});const v={kind:'native',zone:165,label:'Section 165',matrix:null,w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers};return {area:{name:'Relic Castle',views:[v]},v,markers};}
test('Relic Castle dialogue shows the three original story figures only when this exact scene is active',()=>{
 const {area,v,markers}=fixture();
 for(const d of sceneGoals){const s=Q.relicCastleSceneActors(d,area,v,'v122');assert.deepEqual(s.active,markers);assert.match(s.note,/no battle here/);assert.equal(Q.temporaryStoryActorPlacements(s.active,v,'Unova').length,3);}
 for(const d of [{...sceneGoals[0],key:'wrong'},{region:'Unova',area:'Relic Castle',kind:'npcs',id:'interaction:unova:relic-castle:ryoku'},{region:'Unova',area:'Relic Castle',kind:'trainers',id:'npc:unova:n-s-castle:team-plasma-leader-ghetsis'}])assert.deepEqual(Q.relicCastleSceneActors(d,area,v,'v122').active,[]);
});
test('Relic Castle staging cannot survive a stale identity, incomplete map or ambiguous original actor',()=>{
 const {area,v,markers}=fixture(),get=()=>Q.relicCastleSceneActors(sceneGoals[0],area,v,'v122');
 assert.equal(Q.relicCastleSceneActors(sceneGoals[0],area,v,'v121'),null);
 for(const patch of [{nativeSprite:999},{script:0},{label:'wrong'},{x:0},{referenceSource:'wrong'},{referenceMapOnly:false}]){
  v.markers=markers.map((m,i)=>i===1?{...m,...patch}:m);assert.equal(get(),null);}
 v.markers=markers.slice(1);assert.equal(get(),null);v.markers=[...markers,markers[2]];assert.equal(get(),null);v.markers=markers;
 v.cells=[];assert.equal(get(),null);
});
