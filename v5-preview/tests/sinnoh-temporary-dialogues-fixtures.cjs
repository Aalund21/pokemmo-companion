'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const cases=[
 {area:'Canalave City',route:'sinnoh:canalave-city',section:'40',group:'Canalave Library',label:'Canalave Library · 3F',keys:['o2','o3','o4'],id:'interaction:sinnoh:canalave-city:rowan',actorLabels:['Professor Rowan','Dawn','Barry']},
 {area:'Team Galactic HQ',route:'sinnoh:team-galactic-hq',section:'494',group:'Galactic HQ',label:'Galactic HQ · Control room',keys:['o1','o2','o3','b0','b1','b2','b3'],id:'interaction:sinnoh:team-galactic-hq:release-switch',actorLabels:['Azelf','Mesprit','Uxie']},
 {region:'Hoenn',unit:1,code:'BPEE',area:'Sootopolis City',route:'hoenn:sootopolis-city',section:'0_7',group:'Sootopolis City',label:'Sootopolis City',keys:['object6','object15','object16'],id:'interaction:hoenn:sootopolis-city:steven-origin',actorLabels:['Steven'],activeKeys:['object6'],note:'before entering the Cave of Origin',spriteCount:0,staleIndex:0},
 {region:'Hoenn',unit:1,code:'BPEE',area:'Sootopolis City',route:'hoenn:sootopolis-city',section:'0_7',group:'Sootopolis City',label:'Sootopolis City',keys:['object6','object15','object16'],id:'interaction:hoenn:sootopolis-city:maxie-resolution',actorLabels:['Maxie','Archie'],activeKeys:['object15','object16'],note:'Wallace’s Waterfall gift is a separate step',spriteCount:1,staleIndex:1},
 {region:'Hoenn',unit:1,code:'BPEE',area:'Mossdeep City',route:'hoenn:mossdeep-city',section:'14_10',group:'Mossdeep City',label:'Mossdeep City · Space Center 2F',keys:['object3','object7','object8'],id:'interaction:hoenn:mossdeep-city:steven-space-center',actorLabels:['Steven','Tabitha','Maxie'],note:'Steven joins the battle',spriteCount:2}
];
const release='a'.repeat(64);
function fixture(c){
 const region=c.region||'Sinnoh',code=c.code||'CPUE',unit=c.unit||32,ref=R.read(c.area,region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.route,'npcs',c.id]));
 const directory={unit,names:{[c.section]:c.label},groups:{[c.group]:[c.section]}};
 const markers=c.keys.map(key=>{const r=L.regionalActorRecords.find(x=>x.code===code&&x.section===c.section&&x.key===key);return L.regionalMarkerAnnotation(code,c.section,r);});
 const span=unit===32?1:64,section={bounds:[0,0,span,span],cells:[{x:0,z:0,w:span,h:span}],complete_terrain:true,markers};
 const sprite='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
 const sprites={[code]:Object.fromEntries(markers.filter(m=>m.type==='object').map(m=>[m.graphics,{src:sprite,w:16,h:24}]))};
 return {ref,goal,directory,section,sprites,markers,release,matcher:Q.guideObjectiveMarker,placements:Q.temporaryStoryActorPlacements};
}
module.exports={cases,fixture,release};
