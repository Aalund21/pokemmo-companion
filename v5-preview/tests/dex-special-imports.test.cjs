'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
const row=(type,rarity_morning,rarity_day,rarity_night,extra={})=>Object.freeze({region_name:'Kanto',location_name:'Fixture area',type,rarity_morning,rarity_day,rarity_night,...extra});
const record=r=>D.encounterConditionRecord(r),special=r=>record(r).conditions.find(c=>c.key==='condition_special');
const groups=r=>['','single','horde','3','5','special'].filter(g=>D.encounterCardGroupMatches(g,record(r),r));
test('qualitative Special across every populated time stays out of ordinary card groups even with raw horde flags',()=>{
 for(const [type,hordes] of [['Grass',{}],['Shadow',{is_horde_3x:true}],['Water',{is_horde_5x:true}],['Fishing',{is_horde:true}],['Dust Cloud',{}],['Super Rod',{}]]){
  const r=row(type,' Special ','--','special',hordes);
  a.match(special(r).value,/Special reference/);
  a.equal(special(r).value.includes('phenomenon'),false);
  a.deepEqual(record(r).rarity,{morning:' Special ',day:'--',night:'special'});
  a.equal(record(r).method,type);
  a.deepEqual(groups(r),['','special']);
  a.deepEqual(D.resultEncounterAreas([r]),{single:null,multi:null,hasMulti:false});
  a.equal(D.rankEncounterAreas([r])[0].rows[0].row,r);
  const imported=[r];a.equal(D.displayEncounterRows({id:1,locations:imported}),imported);
 }
});
test('mixed, blank and lure rarity values are not invented as Special',()=>{
 for(const r of [row('Grass','Special','20%',null),row('Grass','Special',0,null),row('Grass','Special','Rare',null),row('Grass',null,'--',''),row('Grass','Specialized',null,null),row('Grass','Lure','Lure','Lure')]){
  a.equal(special(r),undefined);a.deepEqual(groups(r),['','single']);
 }
 const ordinary=row('Grass','20%',null,null,{is_horde_3x:true});
 a.deepEqual(groups(ordinary),['','horde','3']);
 a.equal(D.resultEncounterAreas([ordinary]).multi.rate.percent,20);
 const explicit=row('Grass','Special','--',null,{condition_special:'Source condition',is_horde_5x:true});
 a.deepEqual(record(explicit).conditions.filter(c=>c.key==='condition_special'),[{key:'condition_special',value:'Source condition'}]);
 a.deepEqual(groups(explicit),['','special']);
 a.deepEqual(D.resultEncounterAreas([explicit]),{single:null,multi:null,hasMulti:false});
});
test('exact lure ratings support an overlapping filter without inventing a rate or lure item',()=>{
 const hint=row('Grass',' Lure ','--','lure'), rec=record(hint);
 a.equal(D.isLureEncounter(rec),true);
 a.deepEqual(rec.conditions.filter(c=>c.key==='condition_lure'),[{key:'condition_lure',value:true}]);
 a.deepEqual(rec.rarity,{morning:' Lure ',day:'--',night:'lure'});
 a.equal(D.encounterCardGroupMatches('lure',rec,hint),true);
 a.equal(D.encounterCardGroupMatches('single',rec,hint),true);
 a.equal(D.resultEncounterAreas([hint]).single.rate,null);
 const horde=row('Grass','Lure',null,null,{is_horde_5x:true});
 a.equal(D.encounterCardGroupMatches('lure',record(horde),horde),true);
 a.equal(D.encounterCardGroupMatches('5',record(horde),horde),true);
 const explicit=row('Grass','15%',null,null,{condition_lure:'Source condition'});
 a.equal(D.encounterCardGroupMatches('lure',record(explicit),explicit),true);
 a.equal(D.resultEncounterAreas([explicit]).single.rate.percent,15);
 for(const r of [row('Water','Lure','15%',null),row('Water','Lure','Rare',null),row('Water','--',null,null),row('Water','Lure',null,null,{condition_lure:false}),row('Grass','Special',null,null,{condition_lure:true})]){
  a.equal(D.encounterCardGroupMatches('lure',record(r),r),false);
 }
});
