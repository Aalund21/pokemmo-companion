/* Synthetic original reference catalog assembled from already approved textual actor metadata.
   No game client, private ROM, extracted asset or production map access. */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs');
const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
const groups=[
 ['Wellspring Cave','plasma-wellspring-room',324,'wellspring-cave:plasma-rescue',1,1],
 ['Pinwheel Forest','plasma-pinwheel-room',155,'pinwheel-forest:plasma-chase',4,3],
 ['Dragonspiral Tower','plasma-4f-room',210,'dragonspiral-tower:plasma-4f-story',1,1],
 ['Dragonspiral Tower','plasma-6f-room',212,'dragonspiral-tower:plasma-6f-story',1,1],
 ['Relic Castle','plasma-b1f-room',161,'relic-castle:plasma-b1f-story',1,1],
 ['Relic Castle','plasma-b2f-room',162,'relic-castle:plasma-b2f-story',1,1],
 ['Relic Castle','plasma-b3f-room',163,'relic-castle:plasma-b3f-story',1,1],
 ['Relic Castle','plasma-b4f-room',164,'relic-castle:plasma-b4f-story',1,1],
 ['Cold Storage','plasma-container-room',193,'cold-storage:plasma-container-clear',1,1],
 ['Chargestone Cave','mmo-unova-196',196,'chargestone-cave:plasma-b1f-story',2,1,1],
 ['Chargestone Cave','mmo-unova-gift-196-nugget',196,'chargestone-cave:nugget-brothers',2,1,1],
 ['Marvelous Bridge','shadow-triad-orbs',263,'marvelous-bridge:shadow-triad',6,2]
];
function fixture(row){
 const [area,room,zone,slug,w,h,originY=0]=row,ref=read(area,'Unova'),key=JSON.stringify([ref.routeId,'rooms',room]),goal=Q.guideObjectiveDescriptor(ref,key),proof=Q.unovaRoomAppearanceRefs(ref,goal);
 const records=L.records.filter(r=>r.area===area&&r.id==='interaction:unova:'+slug);
 assert(goal&&proof);assert.equal(records.length,proof.actors.length);assert.equal(proof.groupId,'interaction:unova:'+slug);
 // Existing actor annotations are produced only from exact original metadata.
 const toMarker=r=>({key:r.key,type:r.type,script:r.script,x:r.anchor[0]+(r.anchor[2]+.5)/32,y:r.anchor[1]-originY+(r.anchor[3]+.5)/32,sprite:r.sprite,sw:16,sh:24,conditional:r.id.includes('nugget-brothers')?false:true,...L.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})});
 // Chargestone partial artwork has a reviewed anchor from the other group
 // and the two brothers. Include both, then show only the selected group.
 const all=zone===196?L.records.filter(r=>r.area===area&&['interaction:unova:chargestone-cave:plasma-b1f-story','interaction:unova:chargestone-cave:nugget-brothers'].includes(r.id)):records;
 const markers=all.map(toMarker).filter(m=>m.x>=0&&m.x<w&&m.y>=0&&m.y<h);
 const cells=Array.from({length:w*h},(_,i)=>({x:i%w,y:Math.floor(i/w),size:1,id:0}));
 const view={kind:'native',zone,label:'Section '+zone,w,h,cells,markers};
 const other={kind:'native',zone:1,label:'Other floor',w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers:[]};
 assert.equal(Q.unovaGuideRoomIndex(goal,[other,view],'v122'),1,room);
 const expected=markers.filter(m=>proof.actors.some(a=>a.key===m.key));
 return {area,room,zone,ref,key,goal,proof,records,view,other,markers,expected};
}
module.exports={groups,fixture};
