'use strict';
// Independent numeric facts from pinned public original event metadata, not
// generated from the implementation; no current PokeMMO activation asserted.
const cases=[
 {area:'Jubilife City',route:'sinnoh:jubilife-city',room:'jubilife-galactic-scene',section:'3',label:'Jubilife City',
  coords:['c1',4,16503,3,173,743,3,1],actors:[['o17',0,124,174,739,17,412],['o18',0,124,174,740]],
  keys:[['trainers','npc:sinnoh:jubilife:grunt-1'],['trainers','npc:sinnoh:jubilife:grunt-2']]},
 {area:'Spear Pillar',route:'sinnoh:spear-pillar',room:'spear-grunts-scene',section:'220',label:'Spear Pillar · section 220',
  coords:['c0',3,16536,0,31,48,1,1],actors:[['o0',6,125,30,48],['o3',6,124,32,48]],
  keys:[['trainers','npc:sinnoh:spear-pillar:galactic-grunt-1'],['trainers','npc:sinnoh:spear-pillar:galactic-grunt-2']]},
 {area:'Spear Pillar',route:'sinnoh:spear-pillar',room:'spear-commanders-scene',section:'220',label:'Spear Pillar · section 220',
  coords:['c1',5,16536,1,30,32,3,1],actors:[['o2',8,121,33,32],['o4',7,123,29,32]],
  keys:[['guide-action','sinnoh-commander-pair']]}
];
function fixture(c){
 const [key,script,variable,value,x,z,width,length]=c.coords;
 const trigger={key,type:'coordinate',script,variable,value,x,z,width,length};
 const actors=c.actors.map(([key,script,graphics,x,z,movement,flag])=>({key,type:'object',script,graphics,x,z,...(movement===undefined?{}:{movement,flag})}));
 return {actors,trigger};
}
module.exports={cases,fixture};
