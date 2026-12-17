'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('three final Unova starters have source-linked grass lure locations with exact levels but no fabricated rates',()=>{
 for(const [id,area,lvl] of [[497,'Abundant Shrine',58],[500,'Route 15',56],[503,'Village Bridge',56]]){
  const [row]=D.displayEncounterRows({id,locations:[]});
  a.deepEqual([row.region_name,row.location_name,row.type,row.min_level,row.max_level],['Unova',area,'Tall Grass lure',lvl,lvl]);
  a.match(row.condition_lure,/Active lure required/);a.equal(D.publicEncounterSources(row).length,2);
  a.ok(!Object.keys(row).some(k=>k.startsWith('rarity_')));
  const imported=[{id:27,location_name:'Imported'}];
  a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
});
test('grass phenomenon rows keep their own area, sector, level band and active-spot guard',()=>{
 let count=0;
 for(const [ids,area,sector,lo,hi] of [
  [[12,512,514,516,547,549],'Pinwheel Forest','Inside',17,19],
  [[512,514,516,547,549],'Lostlorn Forest',undefined,24,26],
  [[547,549],'Abundant Shrine',undefined,60,65]
 ])for(const id of ids){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name===area&&r.type==='Grass phenomenon');
  a.equal(rows.length,1);
  const [r]=rows;count++;
  a.deepEqual([r.condition_subarea,r.min_level,r.max_level],[sector,lo,hi]);
  a.match(r.condition_phenomenon,/requires an active spot/);a.equal(r.season,undefined);
  a.ok(!Object.keys(r).some(k=>k.startsWith('rarity_')));
  a.equal(D.publicEncounterSources(r).length,2);
 }
 a.equal(count,13);
});
