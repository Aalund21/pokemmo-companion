'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('Ducklett and Swanna add eleven distinct shadow rows and preserve both prior bridge entries',()=>{
 for(const [id,area,sub,lo,hi] of [
 [580,"Pinwheel Forest","Outside",13,15],
 [580,"Chargestone Cave",null,29,30],
 [580,"Cold Storage",null,28,29],
 [580,"Twist Mountain","Outside",33,34],
 [580,"Route 3",null,12,14],
 [580,"Route 6",null,29,30],
 [581,"Abundant Shrine",null,60,65],
 [581,"Village Bridge",null,60,65],
 [581,"Route 11",null,60,65],
 [581,"Route 14",null,60,65],
 [581,"Moor of Icirrus",null,39,40]
 ]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name===area&&r.type==='Shadow phenomenon');
  a.equal(rows.length,1);
  const [r]=rows;
  a.deepEqual([r.condition_subarea??null,r.min_level,r.max_level],[sub,lo,hi]);
  a.match(r.condition_phenomenon,/requires an active shadow/);
  a.ok(!Object.keys(r).some(k=>k.startsWith('rarity_')));
  a.equal(D.publicEncounterSources(r).length,2);
 }
 const count=(id,type)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.type===type).length;
 a.equal(count(580,'Shadow phenomenon'),7);a.equal(count(581,'Shadow phenomenon'),6);
 a.equal(count(581,'Grass phenomenon (source label)'),1);
 const imported=[{location_name:'Known import'}];a.equal(D.displayEncounterRows({id:581,locations:imported}),imported);
});
