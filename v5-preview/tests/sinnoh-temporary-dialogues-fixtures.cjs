'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const cases=[
 {area:'Canalave City',route:'sinnoh:canalave-city',section:'40',group:'Canalave Library',label:'Canalave Library · 3F',keys:['o2','o3','o4'],id:'interaction:sinnoh:canalave-city:rowan',actorLabels:['Professor Rowan','Dawn','Barry']},
 {area:'Team Galactic HQ',route:'sinnoh:team-galactic-hq',section:'494',group:'Galactic HQ',label:'Galactic HQ · Control room',keys:['o1','o2','o3','b0','b1','b2','b3'],id:'interaction:sinnoh:team-galactic-hq:release-switch',actorLabels:['Azelf','Mesprit','Uxie']}
];
const release='a'.repeat(64);
function fixture(c){
 const ref=R.read(c.area,'Sinnoh'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.route,'npcs',c.id]));
 const directory={unit:32,names:{[c.section]:c.label},groups:{[c.group]:[c.section]}};
 const markers=c.keys.map(key=>{const r=L.regionalActorRecords.find(x=>x.code==='CPUE'&&x.section===c.section&&x.key===key);return L.regionalMarkerAnnotation('CPUE',c.section,r);});
 const section={bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1}],complete_terrain:true,markers};
 const sprite='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
 const sprites={CPUE:Object.fromEntries(markers.filter(m=>m.type==='object').map(m=>[m.graphics,{src:sprite,w:16,h:24}]))};
 return {ref,goal,directory,section,sprites,markers,release,matcher:Q.guideObjectiveMarker,placements:Q.temporaryStoryActorPlacements};
}
module.exports={cases,fixture,release};
