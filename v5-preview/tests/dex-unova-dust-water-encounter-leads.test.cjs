'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('dust clouds keep distinct uncommon species and agreed area-level bands',()=>{
 let count=0;
 for(const [id,area,lo,hi] of [
  [529,"Chargestone Cave",30,31],
  [530,"Chargestone Cave",31,31],
  [529,"Mistralton Cave",35,40],
  [530,"Mistralton Cave",35,40],
  [246,"Twist Mountain",33,34],
  [529,"Twist Mountain",33,34],
  [530,"Twist Mountain",33,34],
  [447,"Guidance Chamber",36,41],
  [448,"Guidance Chamber",36,41],
  [529,"Guidance Chamber",36,41],
  [530,"Guidance Chamber",36,41],
  [530,"Trial Chamber",39,42],
  [448,"Challenger's Cave",60,65],
  [530,"Challenger's Cave",60,65],
  [461,"Giant Chasm",60,65],
  [473,"Giant Chasm",60,65],
  [530,"Giant Chasm",60,65]
 ]){ count+=check(id,area,'Dust Cloud phenomenon',lo,hi); }
 a.equal(count,17);
 a.equal(D.displayEncounterRows({id:529,locations:[]}).filter(r=>r.location_name==='Wellspring Cave'&&r.type==='Dust Cloud phenomenon').length,1);
});
test('Alomomola gains eight rippling-water locations without replacing P2 or imported encounters',()=>{
 for(const [area,lo,hi] of [
  ["Route 1",30,40],
  ["Route 4",30,40],
  ["Driftveil City",20,30],
  ["Route 13",60,65],
  ["Route 17",30,40],
  ["Route 18",30,40],
  ["Undella Town",60,65],
  ["Undella Bay",60,65]
 ])check(594,area,'Rippling Water phenomenon (Surf)',lo,hi);
 const all=D.displayEncounterRows({id:594,locations:[]});
 a.equal(all.filter(r=>r.type==='Rippling Water phenomenon (Surf)').length,9);
 a.ok(all.some(r=>r.location_name==='P2 Laboratory'));
 const imported=[{location_name:'Validated import'}];
 a.equal(D.displayEncounterRows({id:594,locations:imported}),imported);
});
function check(id,area,type,lo,hi){
 const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name===area&&r.type===type);
 a.equal(rows.length,1);
 const [r]=rows;
 a.deepEqual([r.min_level,r.max_level],[lo,hi]);
 a.match(r.condition_phenomenon,/requires an active spot/);
 a.ok(!Object.keys(r).some(k=>k.startsWith('rarity_')));
 a.equal(r.condition_subarea,undefined);
 const sources=D.publicEncounterSources(r);
 a.equal(sources.length,2);
 a.match(sources[0],/^https:\/\/pikammo\.fr\/Pokemmo\/en\/locations\//);
 a.match(sources[1],/^https:\/\/mmobreeder\.com\/locations\/unova-/);
 return 1;
}
