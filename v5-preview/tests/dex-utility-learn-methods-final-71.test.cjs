'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('all 71 reviewed gaps either gain selected move rows or explain why extras are not shown',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 const filled=[[10,2,["https://pikammo.fr/Pokemmo/en/pokedex/caterpie","https://mmobreeder.com/pokemon/caterpie"]],[11,2,["https://pikammo.fr/Pokemmo/en/pokedex/metapod","https://mmobreeder.com/pokemon/metapod"]],[13,2,["https://pikammo.fr/Pokemmo/en/pokedex/weedle","https://mmobreeder.com/pokemon/weedle"]],[14,2,["https://pikammo.fr/Pokemmo/en/pokedex/kakuna","https://mmobreeder.com/pokemon/kakuna"]],[29,28,["https://mmobreeder.com/pokemon/nidoran-f"]],[32,30,["https://mmobreeder.com/pokemon/nidoran-m"]],[35,20,["https://pikammo.fr/Pokemmo/en/pokedex/clefairy","https://mmobreeder.com/pokemon/clefairy"]],[39,38,["https://pikammo.fr/Pokemmo/en/pokedex/jigglypuff","https://mmobreeder.com/pokemon/jigglypuff"]],[40,29,["https://pikammo.fr/Pokemmo/en/pokedex/wigglytuff","https://mmobreeder.com/pokemon/wigglytuff"]],[129,2,["https://pikammo.fr/Pokemmo/en/pokedex/magikarp","https://mmobreeder.com/pokemon/magikarp"]],[243,32,["https://mmobreeder.com/pokemon/raikou"]],[265,2,["https://pikammo.fr/Pokemmo/en/pokedex/wurmple","https://mmobreeder.com/pokemon/wurmple"]],[266,2,["https://pikammo.fr/Pokemmo/en/pokedex/silcoon","https://mmobreeder.com/pokemon/silcoon"]],[268,2,["https://pikammo.fr/Pokemmo/en/pokedex/cascoon","https://mmobreeder.com/pokemon/cascoon"]],[290,21,["https://pikammo.fr/Pokemmo/en/pokedex/nincada","https://mmobreeder.com/pokemon/nincada"]],[298,18,["https://pikammo.fr/Pokemmo/en/pokedex/azurill","https://mmobreeder.com/pokemon/azurill"]],[385,36,["https://pikammo.fr/Pokemmo/en/pokedex/jirachi","https://mmobreeder.com/pokemon/jirachi"]],[401,2,["https://pikammo.fr/Pokemmo/en/pokedex/kricketot","https://mmobreeder.com/pokemon/kricketot"]],[412,2,["https://pikammo.fr/Pokemmo/en/pokedex/burmy","https://mmobreeder.com/pokemon/burmy"]],[413,7,["https://pikammo.fr/Pokemmo/en/pokedex/wormadam","https://mmobreeder.com/pokemon/wormadam"]],[415,2,["https://pikammo.fr/Pokemmo/en/pokedex/combee","https://mmobreeder.com/pokemon/combee"]],[420,25,["https://pikammo.fr/Pokemmo/en/pokedex/cherubi","https://mmobreeder.com/pokemon/cherubi"]],[476,20,["https://pikammo.fr/Pokemmo/en/pokedex/probopass","https://mmobreeder.com/pokemon/probopass"]],[485,31,["https://pikammo.fr/Pokemmo/en/pokedex/heatran","https://mmobreeder.com/pokemon/heatran"]],[488,30,["https://pikammo.fr/Pokemmo/en/pokedex/cresselia","https://mmobreeder.com/pokemon/cresselia"]],[491,42,["https://pikammo.fr/Pokemmo/en/pokedex/darkrai","https://mmobreeder.com/pokemon/darkrai"]],[492,7,["https://mmobreeder.com/pokemon/shaymin"]],[550,3,["https://pikammo.fr/Pokemmo/en/pokedex/basculin","https://mmobreeder.com/pokemon/basculin"]],[585,27,["https://pikammo.fr/Pokemmo/en/pokedex/deerling","https://mmobreeder.com/pokemon/deerling"]],[586,30,["https://pikammo.fr/Pokemmo/en/pokedex/sawsbuck","https://mmobreeder.com/pokemon/sawsbuck"]],[600,20,["https://mmobreeder.com/pokemon/klang"]],[602,1,["https://pikammo.fr/Pokemmo/en/pokedex/tynamo","https://mmobreeder.com/pokemon/tynamo"]],[648,7,["https://pikammo.fr/Pokemmo/en/pokedex/meloetta","https://mmobreeder.com/pokemon/meloetta"]]];
 const reviewed=[[132,"transform"],[150,"temporary"],[151,"access-unverified"],[201,"level-only-confirmed"],[202,"method-unverified"],[235,"sketch"],[249,"temporary"],[250,"access-unverified"],[251,"access-unverified"],[360,"method-unverified"],[377,"access-unverified"],[378,"access-unverified"],[379,"access-unverified"],[380,"access-unverified"],[381,"access-unverified"],[382,"access-unverified"],[383,"access-unverified"],[384,"temporary"],[386,"access-unverified"],[480,"access-unverified"],[481,"access-unverified"],[482,"access-unverified"],[483,"access-unverified"],[484,"access-unverified"],[486,"access-unverified"],[487,"access-unverified"],[489,"access-unverified"],[490,"access-unverified"],[493,"temporary"],[494,"access-unverified"],[641,"access-unverified"],[642,"access-unverified"],[643,"access-unverified"],[644,"story-only"],[645,"access-unverified"],[646,"access-unverified"],[647,"retired"],[649,"access-unverified"]];
 a.equal(new Set([...filled,...reviewed].map(([id])=>id)).size,71);
 for(const [id,n,sources] of filled){
  const ref=get(id);
  const extra=ref.rows.filter(row=>row.method!=='level');
  a.equal(extra.length,n,id);
  a.equal(new Set(extra.map(row=>row.method+':'+row.name)).size,n,id);
  a.ok(extra.every(row=>row.level===null&&['MACHINE','TUTOR','EGG'].includes(row.method)),id);
  for(const source of sources)a.ok(ref.sourceURLs.includes(source),source);
  a.deepEqual(ref.rows.filter(row=>row.method==='level'),get(id,null,false).rows);
 }
 for(const [id,status] of reviewed){
  const ref=get(id);
  a.equal(ref.nonLevelReview.status,status,id);
  a.ok(ref.nonLevelReview.note,id);
  a.deepEqual(ref.rows,get(id,null,false).rows);
 }
 for(const [id] of [...filled,...reviewed])a.deepEqual(get(id,[]),{kind:'imported',sourceURLs:[],rows:[]},id);
 const move=(id,name,method)=>get(id).rows.find(row=>row.name===name&&row.method===method);
 a.ok(move(129,'Bounce','TUTOR'));
 a.ok(move(602,'Magnet Rise','TUTOR'));
 a.ok(move(32,'Head Smash','EGG'));
 a.ok(move(550,'Surf','MACHINE'));
 a.equal(move(665,'Surf','MACHINE'),undefined);
 a.equal(move(655,'Energy Ball','MACHINE'),undefined);
 a.equal(move(667,'Psychic','MACHINE'),undefined);
});
