'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const D=require('../v5-starter-dex.js');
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

test('Great Marsh rotation references do not inherit sentinel levels, fixed areas or rates',()=>{
 for(const id of [451,453,455]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.location_name==='Great Marsh'&&r.condition_rotation);
  assert.equal(rows.length,1);
  const [row]=rows;
  assert.equal(D.isSafariEncounter(row),true);
  assert.match(row.condition_rotation,/today’s pool/);
  assert.equal(row.min_level,undefined);
  assert.equal(row.condition_subarea,undefined);
  assert.equal(row.season,undefined);
  assert.equal(Object.keys(row).some(k=>k.startsWith('rarity_')),false);
  assert.equal(D.publicEncounterSources(row).length,3);
 }
});
test('Unova starter wild alternatives use exact documented place, level and lure requirement',()=>{
 for(const [id,area,subarea,level] of [[495,'Pinwheel Forest','Inside',20],[498,'Route 3',undefined,14],[501,'Route 6',undefined,29],[496,'Lostlorn Forest',undefined,27],[499,'Route 7',undefined,32],[502,'Route 18',undefined,37]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.location_name===area&&r.type==='Tall Grass lure');
  assert.equal(rows.length,1);
  const [row]=rows;
  assert.equal(row.min_level,level);assert.equal(row.max_level,level);
  assert.equal(row.condition_subarea,subarea);
  assert.match(row.condition_lure,/Active lure required/);
  assert.equal(row.season,undefined);
  assert.equal(Object.keys(row).some(k=>k.startsWith('rarity_')),false);
  assert.equal(D.publicEncounterSources(row).length,3);
 }
});
