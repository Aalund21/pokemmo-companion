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

test('public examples appear only without imported rows and do not trust imported source URLs',()=>{
 const publicRows=D.displayEncounterRows({id:16,locations:[]});
 const choice=D.resultEncounterAreas(publicRows);
 a.equal(choice.single.rate.percent,50);
 a.equal(choice.multi.rate.season,'Autumn');
 a.equal(choice.multi.rate.percent,100);
 a.ok(D.publicEncounterSources(publicRows[0]).every(s=>s.startsWith('https://')));
 const imported=[{...publicRows[0],referenceSources:['javascript:invalid']}];
 a.equal(D.displayEncounterRows({id:16,locations:imported}),imported);
 a.deepEqual(D.publicEncounterSources(imported[0]),[]);
});

test('compact evolution links prefer exact imported targets and show final forms going back',()=>{
 const ref=id=>({1:{previous:null,next:[2]},2:{previous:1,next:[]},3:{previous:null,next:[]}}[id]);
 const known=(id,name,imported=null)=>({id,name,imported});
 const snapshot=(first)=>new Map([[1,first],[2,known(2,'Middle')],[3,known(3,'Other')],[4,known(4,'Unknown')],[5,known(5,'End')]]);
 let out=D.resultEvolutionLookup(snapshot(known(1,'Base')),new Map(),ref);
 a.deepEqual(out.get(2).forms,[{id:1,name:'Base'}]);
 a.equal(out.get(2).label,'Evolved from');a.equal(out.get(2).fallback,true);
 out=D.resultEvolutionLookup(snapshot(known(1,'Base',{evolutions:[{id:1500,name:'Middle'}]})),new Map([[1500,{name:'End'}]]),ref);
 a.deepEqual(out.get(1).forms,[{id:5,name:'End'}]);
 a.deepEqual(out.get(2).forms,[],'known discordant imported evidence does not manufacture a reverse link');
 a.deepEqual(out.get(5).forms,[{id:1,name:'Base'}]);
 a.equal(out.get(5).fallback,false);
});
