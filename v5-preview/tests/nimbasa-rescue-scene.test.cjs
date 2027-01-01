'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const ref=R.read('Nimbasa City','Unova'),battle=Q.guideObjectiveDescriptor(ref,JSON.stringify(['unova:nimbasa-city','trainers','npc:unova:nimbasa-city:team-plasma-grunt'])),gift=Q.guideObjectiveDescriptor(ref,JSON.stringify(['unova:nimbasa-city','items','bike']));
const coords=[[15,17],[16,18],[12,18]];
function fixture(){const markers=['62:actor:8','62:actor:9','62:actor:10'].map((key,i)=>{const raw=L.records.find(x=>x.key===key);return {key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:1+(coords[i][0]+.5)/32,y:1+(coords[i][1]+.5)/32,conditional:true,sw:16,sh:24,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})}});const v={kind:'native',zone:62,matrix:'0',w:2,h:2,cells:[{x:0,y:0,size:1},{x:0,y:1,size:1},{x:1,y:0,size:1},{x:1,y:1,size:1}],markers};return {area:{name:'Nimbasa City',views:[v]},v,markers};}
test('Nimbasa source-linked temporary rescue shows one original group, then only the Bicycle giver',()=>{
 const {area,v,markers}=fixture();assert(battle&&gift);
 const scene=Q.nimbasaRescueSceneActors(battle,area,v,'v122');assert.deepEqual(scene.active,markers);assert.match(scene.note,/one required Grunt battle/);
 assert.equal(Q.temporaryStoryActorPlacements(scene.active,v,'Unova').length,3);
 const after=Q.nimbasaRescueSceneActors(gift,area,v,'v122');assert.deepEqual(after.active,[markers[2]]);assert.match(after.note,/after the battle/);
 const later=Q.nimbasaRescueSceneActors({area:'Nimbasa City',region:'Unova',kind:'trainers',id:'npc:unova:nimbasa-city:n'},area,v,'v122');assert.deepEqual(later.active,[]);assert.deepEqual(later.all,markers);
 assert.equal(Q.nimbasaRescueSceneActors(battle,area,v,'v121'),null);
 assert.equal(Q.nimbasaRescueSceneActors(battle,area,{...v},'v122'),null);
 for(const change of [{script:1},{nativeSprite:2},{x:0},{label:'wrong'},{referenceSource:'wrong'},{conditional:false},{referenceMapOnly:false}]){
  v.markers=[markers[0],{...markers[1],...change},markers[2]];assert.equal(Q.nimbasaRescueSceneActors(battle,area,v,'v122'),null);
 }
 v.markers=[...markers,markers[0]];assert.equal(Q.nimbasaRescueSceneActors(battle,area,v,'v122'),null);v.markers=markers;
 const overlap={type:'actor',x:markers[0].x,y:markers[0].y};v.markers.push(overlap);assert.equal(Q.temporaryStoryActorPlacements(markers.slice(0,3),v,'Unova').length,2);
});
