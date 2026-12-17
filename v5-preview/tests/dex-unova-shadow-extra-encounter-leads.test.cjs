'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('tower, desert and bridge-area shadow species are distinct linked special rows',()=>{
 let count=0;
 for(const [id,area,lo,hi] of [
  [198,"Celestial Tower",32,33],
  [425,"Celestial Tower",32,33],
  [426,"Celestial Tower",32,33],
  [430,"Celestial Tower",32,33],
  [561,"Desert Resort",22,24],
  [627,"Desert Resort",22,24],
  [629,"Desert Resort",22,24],
  [334,"Abundant Shrine",60,65],
  [430,"Abundant Shrine",60,65],
  [334,"Village Bridge",60,65],
  [279,"Cold Storage",28,29],
  [333,"Chargestone Cave",29,30]
 ]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name===area&&r.type==='Shadow phenomenon');
  a.equal(rows.length,1);count++;
  const [r]=rows;a.deepEqual([r.min_level,r.max_level],[lo,hi]);a.equal(r.condition_subarea,undefined);
  a.match(r.condition_phenomenon,/requires an active shadow/);a.ok(!Object.keys(r).some(k=>k.startsWith('rarity_')));
  const refs=D.publicEncounterSources(r);a.equal(refs.length,2);a.match(refs[0],/\/locations\//);a.match(refs[1],/\/locations\/unova-/);
 }
 a.equal(count,12);
});
