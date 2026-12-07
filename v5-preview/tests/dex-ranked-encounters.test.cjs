const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
const row=(region,area,days)=>({region_name:region,location_name:area,...days});
test('rank each region and area by its best explicit window; keep its distinct methods and floors',()=>{
 const rows=[
  row('Kanto','Route 4',{location_name_full:'Route 4 (water)',rarity_night:'15%',type:'Surf',season:'Winter'}),
  row('Johto','Route 4',{rarity_morning:'25%',type:'Grass'}),
  row('Kanto','Route 4',{location_name_full:'Route 4 (north)',rarity_day:'30.5%',type:'Grass',season:'Summer'}),
  row('Hoenn','Route 104',{rarity_morning:'0%'}),
  row('Unova','Route 1',{rarity_morning:99,rarity_day:'80',rarity_night:'Common'}),
  row('Sinnoh','Route 201',{rarity_day:'130%'}),
  {region_name:'Johto',location_name_full:'Cave B1F',rarity_morning:'20%'}
 ];
 const all=D.rankEncounterAreas(rows);
 a.deepEqual(all.map(x=>[x.region,x.area,x.best?.percent??null]),[['Kanto','Route 4',30.5],['Johto','Route 4',25],['Johto','Cave B1F',20],['Hoenn','Route 104',0],['Unova','Route 1',null],['Sinnoh','Route 201',null]]);
 a.deepEqual(all[0].best,{percent:30.5,time:'day',method:'Grass',season:'Summer'});
 a.deepEqual(all[0].rows.map(x=>x.row.location_name_full),['Route 4 (north)','Route 4 (water)']);
 a.deepEqual(D.rankEncounterAreas(rows,'johto').map(x=>x.best.percent),[25,20]);
 a.deepEqual(D.rankEncounterAreas(rows,'unknown'),[]);
 a.equal(rows[0].type,'Surf');
});
