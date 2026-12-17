'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('five Unova species have 15 sourced Lure or Special area references without fabricated rates',()=>{
 const cases=[
 [534,'Conkeldurr','lure',['Twist Mountain','Twist Mountain'],['Cold Room','Tunnel']],
 [587,'Emolga','special',['Route 5','Route 6','Lostlorn Forest','Abundant Shrine','Village Bridge']],
 [593,'Jellicent','special',['Route 17','Route 18','Driftveil City','P2 Laboratory']],
 [598,'Ferrothorn','lure',["Challenger's Cave","Challenger's Cave","Challenger's Cave"],['1F','B1F','B2F']],
 [635,'Hydreigon','special',['Route 15']]
 ];
 for(const [id,name,group,areas,sectors=[]] of cases){
  const rows=D.displayEncounterRows({id,name});
  a.deepEqual(rows.map(r=>r.location_name),areas);
  a.deepEqual(rows.flatMap(r=>r.floor_name?[r.floor_name]:[]),sectors);
  for(const row of rows){
   const rec=D.encounterConditionRecord(row);
   a.equal(row.region_name,'Unova');a.equal(D.publicEncounterSources(row).length,2);
   a.equal(D.encounterCardGroupMatches(group,rec,row),true);
   a.equal(D.encounterCardGroupMatches(group==='lure'?'special':'single',rec,row),false);
   a.deepEqual(rec.rarity,{morning:null,day:null,night:null});
   if(id===593)a.deepEqual(D.huntSetup(rec).requirements,['Surf']);
  }
  if(group==='special')a.deepEqual(D.resultEncounterAreas(rows),{single:null,multi:null,hasMulti:false});
  const imported=[{id,type:'Grass',location_name:'Practice Trail'}];
  a.equal(D.displayEncounterRows({id,name,locations:imported}),imported);
 }
});
