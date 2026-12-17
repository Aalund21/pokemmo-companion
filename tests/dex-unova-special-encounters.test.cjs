'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const D=require('../v5-preview/v5-starter-dex.js');
for(const [id,name,area,method,min,max] of [
 [529,'Drilbur','Wellspring Cave','Dust Cloud phenomenon',12,15],
 [531,'Audino','P2 Laboratory','Rustling Grass phenomenon',36,38],
 [594,'Alomomola','P2 Laboratory','Rippling Water phenomenon (Surf)',10,20],
 [570,'Zorua','Lostlorn Forest','Tall Grass horde']
]){
 test(name+' has one source-listed special encounter without fabricated rates',()=>{
  const rows=D.displayEncounterRows({id,name,locations:[]}).filter(r=>r.location_name===area&&r.type===method);
  assert.equal(rows.length,1);
  const row=rows[0];
  assert.equal(row.region_name,'Unova');
  assert.equal(D.publicEncounterSources(row).length,2);
  assert.equal(Object.keys(row).some(k=>k.startsWith('rarity_')),false);
  assert.equal(row.min_level,min);
  assert.equal(row.max_level,max);
  assert.equal(row.season,undefined);
  if(min!==undefined)assert.match(row.condition_phenomenon,/requires an active spot/);
  else { assert.equal(row.is_horde_3x,true);assert.match(row.condition_reference,/rate and level range not established/); }
  const imported=[{location_name:'Imported encounter'}];
  assert.equal(D.displayEncounterRows({id,name,locations:imported}),imported);
 });
}
