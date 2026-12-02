const {test}=require('node:test');
const assert=require('node:assert/strict');
const A=require('../v5-route-tools.js');
const route={id:'kanto:example',region:'Kanto',trainers:[
{id:'a',name:'Lass Janice',floor:'1F',team:[{species:null}],engagementTiles:[{verified:true,mapId:'m',x:1,y:2}]},
{id:'b',name:'Lass Janice',floor:'2F',team:[{species:'Pikachu'}]},
{id:'c',name:'Bug Catcher',team:[{species:'Caterpie'}],engagementTiles:[{verified:false,mapId:'m',x:2,y:2}]}
],items:[{kind:'gift',name:'Potion'},{kind:'hidden',name:'Pearl'}],npcs:[{name:'Guide',role:'Directions'}],exchangeReferences:[{npc:'Trader',name:'Pearl',input:'Item'}],shopReferences:[{name:'Mart',items:['Potion']}]};
const checks={ [JSON.stringify([route.id,'trainers','b'])]:true };
test('all trainers remain present regardless of roster or completion; nonbattle interactions are references',()=>{
 const q=A.areaNPCs(route,checks);assert.equal(q.trainers.length,3);assert.equal(q.remaining,2);assert.equal(q.unknown,1);assert.equal(q.other.length,4);assert.equal(q.trainers[1].done,true);assert.equal(q.trainers[0].entry,route.trainers[0]);
});
test('exact name matching does not guess from chat, duplicate names or other areas',()=>{
 assert.equal(A.matchAreaTrainer(route,{text:'Lass Janice'}).status,'ambiguous');
 assert.deepEqual(A.matchAreaTrainer(route,{text:' lass janice ',floor:'2F'}).ids,['b']);
 assert.equal(A.matchAreaTrainer(route,{text:'Player: Lass Janice'}).status,'unmatched');
 assert.equal(A.matchAreaTrainer(route,{text:'Janice'}).status,'unmatched');
});
test('position matching requires exact verified tile and floor; never infers nearest trainer',()=>{
 assert.deepEqual(A.matchAreaTrainer(route,{floor:'1F',position:{mapId:'m',x:1,y:2}}).ids,['a']);
 for(const input of [{position:{mapId:'m',x:1,y:2}},{floor:'1F',position:{mapId:'m',x:2,y:2}},{floor:'2F',position:{mapId:'m',x:1,y:2}},{floor:'1F',position:{mapId:'other',x:1,y:2}}])assert.equal(A.matchAreaTrainer(route,input).status,'unmatched');
});
test('manual next and previous preserve source order; next unfinished wraps without changing progress',()=>{
 assert.equal(A.areaTrainerStep(route,checks,'a','next'),'b');assert.equal(A.areaTrainerStep(route,checks,'b','previous'),'a');
 assert.equal(A.areaTrainerStep(route,checks,'a','next-unfinished'),'c');assert.equal(A.areaTrainerStep(route,checks,'c','next-unfinished'),'a');assert.equal(A.areaTrainerStep(route,checks,null,'next-unfinished'),'a');assert.equal(A.areaTrainerStep(route,checks,'c','next'),null);assert.equal(Object.keys(checks).length,1);
});
test('coverage never counts source interaction references as unique NPCs or claims completeness',()=>{
 const q=A.npcCoverage([route]);assert.equal(q.areas,1);assert.equal(q.trainers,3);assert.equal(q.unresolvedSlots,1);assert.equal(q.otherReferences,4);assert.equal(q.regions.Kanto.trainers,3);
});

test('area picker combines region and name, handles accents and keeps numbered routes exact',()=>{
 const rows=[{id:'a',region:'Johto',name:'Route 30'},{id:'b',region:'Unova',name:'Route 3'},
  {id:'c',region:'Kanto',name:'Pokémon Tower'},{id:'d',region:'Johto',name:'Route 31'}];
 assert.deepEqual(A.areaPickerMatches(rows,'jo route 30').map(r=>r.id),['a']);
 assert.deepEqual(A.areaPickerMatches(rows,'route 3').map(r=>r.id),['b']);
 assert.deepEqual(A.areaPickerMatches(rows,'pokemon tow').map(r=>r.id),['c']);
 assert.deepEqual(A.areaPickerMatches(rows,'sinnoh'),[]);
 assert.deepEqual(A.areaPickerMatches(rows,''),rows);
});
