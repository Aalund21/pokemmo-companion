const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-reference.js');
test('hunt locations retain exact region and area identities, every row and incomplete records',()=>{
 const rows=[{region_name:'Kanto',location_name:'Route 1',type:'Grass',rarity_day:'Rare',is_horde_3x:true,requires:'Surf'},{region_name:'Unova',location_name:'Route 1',type:'Grass',rarity_day:'Common'},{region_name:'Kanto',location_name:'Route 1',type:'Fishing',season:'Winter',min_level:5,max_level:8},{region_name:'Kanto',location_name:'Route 1',location_name_full:'Route 1 — Pond',type:'Surf'},{location_name:'Route 1'},{}];
 const q=R.huntLocations({locations:rows});a.equal(q.groups.length,3);a.deepEqual(q.groups[0].records,[rows[0],rows[2]]);a.deepEqual(q.groups[1].records,[rows[3]]);a.deepEqual(q.groups[2].records,[rows[1]]);a.deepEqual(q.unlocated,rows.slice(4));
 a.match(R.huntEncounterText(rows[0]),/Morning \/ day \/ night: Unknown \/ Rare \/ Unknown/);a.match(R.huntEncounterText(rows[0]),/3× horde listed/);a.match(R.huntEncounterText(rows[0]),/requires: Surf/);a.doesNotMatch(R.huntEncounterText(rows[0]),/%/);a.match(R.huntEncounterText({encounter_rate:'2%',condition:'Night'}),/encounter_rate: 2%/);a.deepEqual(R.huntLocations({}),{groups:[],unlocated:[]});
});

test('hunt filters intersect on the same record and rank only explicit time-specific percentages',()=>{
 const species={locations:[
  {region_name:'Kanto',location_name:'Alpha',type:'Grass',season:'Spring',is_horde_3x:true,rarity_day:'10%'},
  {region_name:'Kanto',location_name:'Alpha',type:'Surf',season:'Winter',is_horde_5x:true,rarity_day:'90%'},
  {region_name:'Kanto',location_name:'Beta',type:'Grass',season:'Spring',is_horde_3x:true,rarity_day:'30%'},
  {region_name:'Kanto',location_name:'Gamma',type:'Grass',season:'Spring',is_horde_3x:true,rarity_day:'Common'},
  {region_name:'Unova',location_name:'Alpha',type:'Grass',season:'Spring',is_horde_3x:true,rarity_day:99}
 ]};
 const q=R.huntLocationFilters(species,{region:'Kanto',method:'Grass',season:'Spring',horde:'3',time:'day',sort:'percent'});a.equal(q.totalGroups,4);a.deepEqual(q.groups.map(g=>[g.area,g.highestListedPercent]),[['Beta',30],['Alpha',10],['Gamma',null]]);a.equal(q.numericGroups,2);a.equal(q.groups[1].records.length,1);a.equal(R.huntLocationFilters(species,{region:'Kanto',method:'Grass',horde:'5'}).groups.length,0);
 for(const v of ['Common','100.1%','-5%','0.1',1,null,'Infinity%'])a.equal(R.huntListedPercent({rarity_day:v},'day'),null);
 a.equal(R.huntListedPercent({rarity_day:'0%'},'day'),0);a.equal(R.huntListedPercent({rarity_night:' 2.5 % '},'night'),2.5);a.equal(R.huntListedPercent({rarity_day:'50%'},''),null);
 a.equal(R.huntLocationFilters(species,{time:'day',sort:'percent'}).groups.find(g=>g.region==='Unova').highestListedPercent,null);
});
