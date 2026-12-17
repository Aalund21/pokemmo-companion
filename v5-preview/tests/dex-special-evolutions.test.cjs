'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('special evolution methods are source-listed only for the exact base species edge',()=>{
 for(const [from,to,message,source] of [[290,291,"Level 20","https://forums.pokemmo.com/index.php?/topic/154105-the-optimal-shedinja-guide-with-all-the-information-related-to-making-a-shedinja/"],[290,292,"When Nincada evolves into Ninjask at level 20 or later, keep one party slot open and a spare Poké Ball in your Bag. Shedinja appears in that slot.","https://forums.pokemmo.com/index.php?/topic/154105-the-optimal-shedinja-guide-with-all-the-information-related-to-making-a-shedinja/"],[349,350,"Level up with at least 170 Beauty. Raise Beauty with Blue Pokéblocks.","https://mmobreeder.com/pokemon/feebas"],[82,462,"Level up in a special magnetic field, such as Chargestone Cave.","https://crescentschaos.github.io/pokemmo-resources/tools/specialareas/"],[299,476,"Level up in a special magnetic field, such as Chargestone Cave.","https://crescentschaos.github.io/pokemmo-resources/tools/specialareas/"],[458,226,"Level up with Remoraid in your party.","https://www.youtube.com/watch?v=0fwm6rdPcn8"],[588,589,"Trade Karrablast for Shelmet.","https://www.youtube.com/watch?v=0fwm6rdPcn8"],[616,617,"Trade Shelmet for Karrablast.","https://www.youtube.com/watch?v=0fwm6rdPcn8"]]){
  const base={id:from},end={id:to,name:'Target'};
  a.deepEqual(D.evolutionRequirements(base,end,new Map(),()=>99,()=>''),{methods:[message],kind:'pokemmo-reference',source});
  a.deepEqual(D.evolutionRequirements({...base,imported:{evolutions:[]}},end,new Map(),()=>99,()=>''),{methods:[],kind:'unknown'});
  a.deepEqual(D.evolutionRequirements({...base,imported:{evolutions:[{id:to,type:'LEVEL',val:80}]}},end,new Map([[to,end]]),()=>99,()=> 'Imported method'),{methods:['Imported method'],kind:'imported',source:undefined});
 }
 a.deepEqual(D.evolutionRequirements({id:291},{id:292},new Map(),()=>null,()=>''),{methods:[],kind:'unknown'});
 a.deepEqual(D.evolutionRequirements({id:82},{id:476},new Map(),()=>null,()=>''),{methods:[],kind:'unknown'});
});
