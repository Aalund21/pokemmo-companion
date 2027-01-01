'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const ref=R.read('Cold Storage','Unova'),goal=(kind,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify(['unova:cold-storage',kind,id]));
const cheren=goal('npcs','interaction:unova:cold-storage:cheren-container'),clay=goal('npcs','interaction:unova:cold-storage:clay-container'),battle=goal('trainers','npc:unova:cold-storage:grunt-1'),after=goal('items','never');
const keys=[3,14,0,1,5,6,7,8,9,10].map(n=>'193:actor:'+n);
function fixture(){const markers=keys.map(key=>{const raw=L.records.find(x=>x.key===key);return {key,type:raw.type,script:raw.script,nativeSprite:raw.sprite,sprite:raw.sprite+1000,x:(raw.anchor[2]+.5)/32,y:(raw.anchor[3]+.5)/32,conditional:true,sw:16,sh:24,...L.markerAnnotation(raw.area,key,raw.type,{kind:raw.type,script:raw.script,sprite:raw.sprite,anchor:raw.anchor})}});const v={kind:'native',zone:193,label:'Section 193',matrix:null,w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers};return {area:{name:'Cold Storage',views:[v]},v,markers};}
test('Cold Storage shows Cheren and original Plasma group for rescue, then only Clay in his separate dialogue',()=>{
 const {area,v,markers}=fixture();
 for(const d of [cheren,battle]){const s=Q.coldStorageSceneActors(d,area,v,'v122');assert.deepEqual(s.active,[markers[0],...markers.slice(2)]);assert.match(s.note,/four required Grunt battles; Clay arrives afterward/);assert.equal(Q.temporaryStoryActorPlacements(s.active,v,'Unova').length,9);}
 const custody=Q.coldStorageSceneActors(clay,area,v,'v122');assert.deepEqual(custody.active,[markers[1]]);assert.match(custody.note,/after the battles/);
 const item=Q.coldStorageSceneActors(after,area,v,'v122');assert.deepEqual(item.active,[]);assert.deepEqual(item.all,markers);
});
test('Cold Storage exact scene proof suppresses missing, stale, duplicate or overlapping source records',()=>{
 const {area,v,markers}=fixture();const get=()=>Q.coldStorageSceneActors(cheren,area,v,'v122');
 assert.equal(Q.coldStorageSceneActors(cheren,area,v,'v121'),null);
 assert.equal(Q.coldStorageSceneActors(cheren,area,{...v},'v122'),null);
 for(const patch of [{script:1},{nativeSprite:2},{x:0},{label:'wrong'},{referenceSource:'wrong'},{referenceMapOnly:false}]){
  v.markers=markers.map((m,i)=>i===3?{...m,...patch}:m);assert.equal(get(),null);}
 v.markers=markers.slice(1);assert.equal(get(),null);
 v.markers=[...markers,markers[3]];assert.equal(get(),null);
 v.markers=[...markers,{type:'actor',x:markers[3].x,y:markers[3].y}];assert.equal(get(),null);
 v.markers=markers;v.cells=[];assert.equal(get(),null);
});


test('Cold Storage preserves original scene identity when approved Cheren image is missing or shares the original exit',()=>{
 const {area,v,markers}=fixture(),cher=markers[0],copy={...cher};delete copy.sprite;delete copy.sw;delete copy.sh;
 v.markers=[copy,...markers.slice(1),{key:'193:0',type:'warp',x:cher.x,y:cher.y}];
 const group=Q.coldStorageSceneActors(battle,area,v,'v122');assert.equal(group.active.length,9);assert.equal(Q.temporaryStoryActorPlacements(group.active,v,'Unova').length,8);
 const custody=Q.coldStorageSceneActors(clay,area,v,'v122');assert.equal(Q.temporaryStoryActorPlacements(custody.active,v,'Unova').length,1);
});
