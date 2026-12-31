'use strict';
const cases=[
 {area:'unova:chargestone-cave',id:'nugget',name:'Nugget',quantity:2,done:true,expected:['Listed quantity: 2']},
 {area:'hoenn:shoal-cave',id:'shoal-shell',name:'Shoal Shell',quantity:4,done:true,expected:['Listed quantity: 4','High Tide','Requirements unverified']},
 {area:'johto:lake-of-rage',id:'razor-claw',name:'Razor Claw',access:['Surf'],expected:['Listed field access: Surf']},
 {area:'johto:mt-mortar',id:'lower-cave-south-magmarizer-5',name:'Magmarizer',access:['Strength','Rock Climb'],expected:['Listed field access: Strength + Rock Climb']},
 {area:'johto:mt-mortar',id:'basement-south-pp-up-1',name:'PP Up',access:['Surf'],expected:['Listed field access: Surf']},
 {area:'johto:whirl-islands',id:'king-s-rock-west',name:'King’s Rock',done:true,expected:['Listed field access: Surf + Whirlpool','Additional requirements unverified']},
 {area:'kanto:viridian-city',id:'dream-eater',name:'TM - Dream Eater',access:['Cut','Surf'],expected:['Listed field access: Cut OR Surf']}
];
module.exports={cases};
