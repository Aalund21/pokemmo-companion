'use strict';
// Independent source evidence, not implementation-derived descriptors.
// Two scene fixtures are shared with existing trigger regressions; Veilstone
// original events o7/o20 have distinct scripts, no battle approach trigger.
const {cases:triggerCases,fixture}=require('./sinnoh-shared-scene-trigger-fixtures.cjs');
const cases=[
 {...triggerCases[0],levels:[[11],[11]],rewards:[440,440]},
 {...triggerCases[1],levels:[[39,43],[41,41]],rewards:[1720,1640]},
 {area:'Veilstone City',route:'sinnoh:veilstone-city',room:'veilstone-dex-grunts-scene',section:'132',label:'Veilstone City',
  actors:[['o7',11,124,697,595],['o20',12,124,697,597]],
  keys:[['trainers','npc:sinnoh:veilstone-city:galactic-grunt-1'],['trainers','npc:sinnoh:veilstone-city:galactic-grunt-2']],levels:[[25,25],[25,25]],rewards:[1000,1000]}
];
function markers(c){
 return c.coords?[...fixture(c).actors,fixture(c).trigger]:c.actors.map(([key,script,graphics,x,z])=>({key,type:'object',script,graphics,x,z}));
}
const directory={unit:32,names:Object.fromEntries(cases.map(c=>[c.section,c.label])),groups:Object.fromEntries(cases.map(c=>[c.area,[c.section]]))};
module.exports={cases,markers,directory};
