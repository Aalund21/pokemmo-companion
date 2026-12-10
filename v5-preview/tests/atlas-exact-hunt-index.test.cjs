const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../v5-atlas.js');

const location=(region_name,location_name_full,type,season,flags={})=>({region_name,location_name_full,type,season,...flags});
const ground=location('Unova','Synthetic Ruins (1F)','Grass','Summer',{is_horde_3x:true});
const upper=location('Unova','Synthetic Ruins (2F)','Grass','Winter',{is_horde_5x:true});
const water=location('Unova','Synthetic Ruins (1F)','Surf','Summer');
const otherRegion=location('Johto','Synthetic Ruins (1F)','Grass','Summer');
const catalog=[
 {id:7,name:'Écho',obtainable:true,locations:[upper,ground,water,otherRegion]},
 {id:8,name:'Echo Similar',obtainable:false,locations:[ground,otherRegion]},
 {id:7,name:'Écho',obtainable:true,locations:[{...ground}]},
 {id:9,name:'No location',locations:[{type:'Grass'}]},
];

test('exact hunt index preserves full-scan results, order, duplicates and filter intersections',()=>{
 const idx=A.encounterIndex(catalog), fallback=new Map(idx);
 for(const opts of [
  {speciesId:7,query:'ignored'},{speciesId:7,region:'Unova'},
  {speciesId:7,area:'Synthetic Ruins (1F)',method:'Grass',season:'Summer',horde:'3'},
  {speciesId:7,area:'Synthetic Ruins (1F)',method:'Grass',season:'Winter',horde:'5'},
  {speciesId:7,method:'Surf'},{speciesId:8},{speciesId:9},{speciesId:99},
  {speciesId:'7'},{query:'echo'},{query:'7'},{}
 ]) assert.deepEqual(A.huntReference(idx,opts),A.huntReference(fallback,opts));
 const rows=A.huntReference(idx,{speciesId:7,region:'Unova',area:ground.location_name_full,method:'Grass'});
 assert.equal(rows.length,1);
 assert.equal(rows[0].rows.length,2);
 assert.equal(A.huntReference(idx,{speciesId:8})[0].rows[0].obtainable,false);
});

test('exact lookup visits only relevant groups and rebuilding replaces the private index',()=>{
 const idx=A.encounterIndex(catalog);
 const unrelated=idx.get(JSON.stringify(['Unova',water.location_name_full,'Surf']));
 const rows=unrelated.rows;
 let visits=0;
 Object.defineProperty(unrelated,'rows',{enumerable:true,get(){visits++;return rows}});
 assert.equal(A.huntReference(idx,{speciesId:8}).length,2);
 assert.equal(A.huntReference(idx,{speciesId:90}).length,0);
 assert.equal(visits,0);
 assert.equal(A.huntReference(idx,{query:'echo'}).length,4);
 assert.ok(visits>0);
 const replacement=A.encounterIndex([{id:7,name:'Écho',locations:[water]}]);
 assert.equal(A.huntReference(replacement,{speciesId:7})[0].method,'Surf');
 assert.equal(A.huntReference(replacement,{speciesId:8}).length,0);
});
