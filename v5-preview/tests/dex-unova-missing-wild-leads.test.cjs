'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('five Unova species have 17 sourced Lure or Special area references without fabricated rates',()=>{
 const cases=[
 [534,'Conkeldurr','lure',['Twist Mountain','Twist Mountain'],['Cold Room','Tunnel']],
 [587,'Emolga','special',['Route 5','Route 6','Lostlorn Forest','Abundant Shrine','Village Bridge']],
 [593,'Jellicent','special',['Route 17','Route 18','Driftveil City','P2 Laboratory','Route 4','Route 13']],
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

test('water lure and phenomenon on Route 8 are distinct; Vibrava remains conditional',()=>{
 const surf=D.displayEncounterRows({id:537,name:'Seismitoad'});
 a.equal(surf.length,4);
 const matching=(group,rows)=>rows.filter(row=>D.encounterCardGroupMatches(group,D.encounterConditionRecord(row),row));
 a.deepEqual(matching('lure',surf).map(r=>[r.location_name,r.min_level]),[['Route 8',37]]);
 a.deepEqual(matching('special',surf).map(r=>[r.location_name,r.min_level]),[['Icirrus City',36],['Route 8',39],['Moor of Icirrus',39]]);
 for(const row of surf){
  const rec=D.encounterConditionRecord(row);
  a.deepEqual(D.huntSetup(rec).requirements,['Surf']);
  a.deepEqual(rec.rarity,{morning:null,day:null,night:null});
 }
 const vib=D.displayEncounterRows({id:329,name:'Vibrava'});
 a.deepEqual(matching('special',vib).map(r=>r.floor_name),['Entryway','Outside']);
 a.equal(D.resultEncounterAreas(vib).single,null);
});
test('Larvesta lists substantiated named floors with distinct seasonal rates, never a room-average',()=>{
 const rows=D.displayEncounterRows({id:636,name:'Larvesta'});
 a.equal(rows.length,6);
 for(const floor of ['B4F','B5F','B6F']){
  const pools=rows.filter(r=>r.floor_name===floor);
  a.deepEqual(pools.map(r=>[r.season,r.rarity_day]),[['Spring, Autumn, Winter','2.5%'],['Summer','5%']]);
  for(const row of pools){
   const rec=D.encounterConditionRecord(row);
   a.equal(D.encounterCardGroupMatches('single',rec,row),true);
   a.equal(D.publicEncounterSources(row).length,2);
   a.equal(row.rarity_morning,row.rarity_day);
   a.equal(row.rarity_night,row.rarity_day);
  }
 }
 a.equal(D.resultEncounterAreas(rows).single.rate.percent,5);
});

test('seven more species gain 11 PokeMMO listings without confusing Dark Grass, Surf lure, or rustle',()=>{
 const cases=[
 [545,'Scolipede',[['Lostlorn Forest','Dark Grass',39,'lure']]],
 [576,'Gothitelle',[['Route 9','Dark Grass',43,'lure']]],
 [579,'Reuniclus',[['Route 14','Dark Grass',59,'lure'],['Route 9','Tall Grass',41,'lure']]],
 [589,'Escavalier',[['Route 11','Dark Grass',58,'lure'],['Route 11','Grass',60,'special'],['Route 6','Grass',29,'special']]],
 [603,'Eelektrik',[['Undella Town','Surf',58,'lure']]],
 [604,'Eelektross',[['Undella Bay','Surf',59,'lure'],['Route 13','Surf',58,'lure']]],
 [617,'Accelgor',[['Route 6','Dark Grass',32,'lure']]]
 ];
 for(const [id,name,expected] of cases){
  const rows=D.displayEncounterRows({id,name});
  a.equal(rows.length,expected.length,name);
  rows.forEach((row,i)=>{
   const [area,type,level,group]=expected[i],rec=D.encounterConditionRecord(row);
   a.deepEqual([row.location_name,row.type,row.min_level],[area,type,level]);
   a.deepEqual(rec.rarity,{morning:null,day:null,night:null});
   a.equal(D.encounterCardGroupMatches(group,rec,row),true);
   a.equal(D.encounterCardGroupMatches(group==='special'?'lure':'special',rec,row),false);
   a.equal(D.publicEncounterSources(row).length,2);
   if(type==='Surf')a.deepEqual(D.huntSetup(rec).requirements,['Surf']);
  });
  a.equal(D.resultEncounterAreas(rows).single?.rate??null,null,'unrated references never gain a probability');
 }
});

test('six additional encounter cards keep floor, phenomenon, and lure join keys separate',()=>{
 const cases=[
  [508,'Stoutland',[['Route 1',null,'Dark Grass','lure'],['Route 10',null,'Grass','special'],['Route 10','Gate','Grass','special']]],
  [518,'Musharna',[['Dreamyard',null,'Tall Grass','lure'],['Dreamyard',null,'Grass','special']]],
  [521,'Unfezant',[['Lostlorn Forest',null,'Shadow','special'],['Route 12',null,'Shadow','special'],['Route 12',null,'Dark Grass','lure'],['Route 7',null,'Dark Grass','lure'],['Route 7',null,'Grass','special']]],
  [528,'Swoobat',[['Wellspring Cave','1F','Cave','lure'],['Wellspring Cave','B1F','Cave','lure'],['Wellspring Cave','1F','Dust Cloud','special']]],
  [542,'Leavanny',[['Lostlorn Forest',null,'Grass','special'],['Route 6',null,'Grass','special']]],
  [573,'Cinccino',[['Route 5',null,'Dark Grass','lure'],['Cold Storage',null,'Grass','special'],['Route 16',null,'Grass','special'],['Route 5',null,'Grass','special'],['Route 9',null,'Grass','special']]]
 ];
 for(const [id,name,expected] of cases){
  const rows=D.displayEncounterRows({id,name});
  a.equal(rows.length,expected.length,name);
  for(const [i,row] of rows.entries()){
   const [area,floor,method,group]=expected[i],rec=D.encounterConditionRecord(row);
   a.deepEqual([row.location_name,row.floor_name??null,row.type],[area,floor,method]);
   a.equal(D.encounterCardGroupMatches(group,rec,row),true);
   a.equal(D.encounterCardGroupMatches(group==='special'?'lure':'special',rec,row),false);
   a.deepEqual(rec.rarity,{morning:null,day:null,night:null});
   a.equal(D.publicEncounterSources(row).length,2);
  }
 }
});
