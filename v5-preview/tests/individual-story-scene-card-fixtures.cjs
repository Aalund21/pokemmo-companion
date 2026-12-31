'use strict';
// Independent exact original source metadata and already-published source
// catalogue identities. No coordinates generated from the implementation.
const rows=[
 ['Kanto','Cerulean City','kanto:cerulean-city','route24-rival-scene','3_3','Cerulean City',['object7','unresolved',72,22,0,8,60],'Route 24','npc:kanto:route-24:rival-gary','Rival Gary',[15,16,17,18],['Squirtle','Bulbasaur','Charmander'],['Ivysaur','Charmeleon','Wartortle']],
 ['Kanto','Pokémon Tower','kanto:pokemon-tower','tower-gary-scene','1_89','Pokémon Tower · 2F',['object0','unresolved',72,16,5],'Pokémon Tower','npc:kanto:pokemon-tower:rival-gary-area','Rival Gary',[27,27,27,29,31],['Squirtle','Bulbasaur','Charmander'],['Ivysaur','Charmeleon','Wartortle']],
 ['Sinnoh','Pokémon League','sinnoh:pokemon-league','league-barry-scene','175','Pokémon League · North Pokémon Center 1F',['o5',0,148,11,11],'Pokémon League','npc:sinnoh:pokemon-league:rival-barry','Rival Barry',[49,48,47,47,49,50],['Piplup','Turtwig','Chimchar'],['Torterra','Infernape','Empoleon']],
 ['Sinnoh','Floaroma Meadow','sinnoh:floaroma-meadow','meadow-grunt-first','256','Floaroma Meadow · section 256',['o0',3,124,12,47],'Floaroma Meadow','npc:sinnoh:floaroma-meadow:galactic-grunt-a','Galactic Grunt A',[13]],
 ['Sinnoh','Floaroma Meadow','sinnoh:floaroma-meadow','meadow-grunt-second','256','Floaroma Meadow · section 256',['o1',4,124,13,47],'Floaroma Meadow','npc:sinnoh:floaroma-meadow:galactic-grunt-b','Galactic Grunt B',[11,11]],
 ['Johto','Ecruteak City','johto:ecruteak-city','ecruteak-rocket-scene','86','Ecruteak City · section 86',['o9',4,222,7,6],'Ecruteak City','npc:johto:ecruteak-city:rocket-grunt','Rocket Grunt',[18]],
 ['Hoenn','Slateport City','hoenn:slateport-city','slateport-aqua-first','9_8','Slateport City · Oceanic Museum 2F',['object3','unresolved',117,6,1],'Slateport City','npc:hoenn:slateport-city:grunt-1','Team Aqua Grunt · first museum battle',[15]],
 ['Hoenn','Slateport City','hoenn:slateport-city','slateport-aqua-second','9_8','Slateport City · Oceanic Museum 2F',['object2','unresolved',117,6,1],'Slateport City','npc:hoenn:slateport-city:grunt-2','Team Aqua Grunt · second museum battle',[14,14]],
 ['Hoenn','Seafloor Cavern','hoenn:seafloor-cavern','seafloor-archie-scene','24_36','Seafloor Cavern · Room 9',['object1','unresolved',195,9,42],'Seafloor Cavern','npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room','Aqua Admin Archie',[43,43,41,41,41]]
];
const cases=rows.map(([region,area,route,room,section,label,actor,cardArea,id,cardName,levels,starters,finalSpecies])=>({region,area,route,room,section,label,actor,cardArea,id,cardName,levels,starters,finalSpecies,code:{Kanto:'BPRE',Hoenn:'BPEE',Johto:'IPKE',Sinnoh:'CPUE'}[region],unit:['Kanto','Hoenn'].includes(region)?1:32}));
function rawActor(c){
 const [key,script,graphics,x,z,movement,flag]=c.actor;
 return {key,type:'object',role:'Native object — role unverified',script,graphics,x,z,...(movement===undefined?{}:{movement,flag})};
}
function directory(c){
 const relevant=cases.filter(x=>x.region===c.region);
 return {unit:c.unit,names:Object.fromEntries(relevant.map(x=>[x.section,x.label])),groups:Object.fromEntries(relevant.map(x=>[x.area,[x.section]]))};
}
module.exports={cases,rawActor,directory};
