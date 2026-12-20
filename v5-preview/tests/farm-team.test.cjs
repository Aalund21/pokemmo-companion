'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),F=require('../v5-farm-team.js'),A=require('../v5-reference.js'),R=require('../v5-hunt-resources.js');
const idx=A.index([{id:1,name:'Candidate A',obtainable:true,abilities:[{id:11,name:'Frisk'}],moves:[{id:10,type:'TM??'}]},{id:2,name:'Candidate B',obtainable:true,abilities:[{id:12,name:'Pickup'}],moves:[{id:10,type:'level',level:20}]},{id:3,name:'Candidate C',obtainable:false,moves:[{id:20,type:'level'}]}],[],[{id:10,name:'Thief',base_pp:10},{id:20,name:'Sweet Scent',base_pp:20}]);
const owned=[{object_id:'a',species_id:1,ability_name:'Frisk',moves:[{move_id:10}],held_item_name:'Berry',level:30},{object_id:'b',species_id:2,ability_name:'Other',moves:[],level:5}];
const bad=fn=>{let threw=false;try{fn()}catch{threw=true}assert.ok(threw)};
test('actual owned move match ranks first',()=>{const q=F.candidates(idx,owned,'held');assert.equal(q.rows[0].id,1);assert.equal(q.rows[0].readySnapshot,true);assert.equal(q.rows[1].readySnapshot,false)});
test('held item slot is explicitly reviewed',()=>assert.ok(F.candidates(idx,owned,'held').rows[0].matches[0].slotReview.includes('Occupied')));
test('actual ability differs from possible species ability',()=>{const q=F.candidates(idx,owned,'pickup');assert.equal(q.rows[0].possibleAbilities[0],'Pickup');assert.equal(q.rows[0].readySnapshot,false)});
test('consumed breeding parents excluded from owned matches',()=>{const q=F.candidates(idx,owned,'held',{excluded:['a'],ownedOnly:true});assert.equal(q.rows.length,1);assert.equal(q.rows[0].id,2)});
test('learnset preserves method, level and base PP',()=>{const m=F.candidates(idx,owned,'held').rows[1].learn[0];assert.equal(m.level,20);assert.equal(m.basePP,10);assert.equal(m.method,'level')});
test('unobtainable species remains visible but flagged',()=>assert.equal(F.candidates(idx,owned,'scent').rows[0].obtainable,false));
test('invalid role rejected',()=>bad(()=>F.candidates(idx,owned,'unknown')));
test('name filter exact substring',()=>assert.equal(F.candidates(idx,owned,'held',{query:'candidate b'}).rows.length,1));
const input={attempts:15,usesPerAttempt:2,maxPP:10,initialPP:10,restorePP:10,stock:1,price:100,heals:1,healSeconds:60,restoreSeconds:3};
test('budget includes multiple uses, heals and item recovery',()=>{const q=F.budget(input,R);assert.equal(q.goal,30);assert.equal(q.usedHeals,1);assert.equal(q.usedItems,1);assert.equal(q.cost,0);assert.equal(q.recoverySeconds,63)});
test('restoration purchases count only shortage',()=>{const q=F.budget({...input,stock:0},R);assert.equal(q.cost,100)});
test('missing assumption rejected',()=>bad(()=>F.budget({...input,initialPP:''},R)));

test('single role candidate list rejects duplicate eligible identities',()=>assert.throws(()=>F.candidates(idx,[owned[0],owned[0]],'held'),/Duplicate owned Pokémon identity/));

test('candidate filters skip inspecting excluded species without skipping owned identity validation',()=>{
 let reads=0;
 const excluded={id:99,name:'Other species',get moves(){reads++;return [];}};
 const fixture={sp:new Map([...idx.sp,[99,excluded]]),mv:idx.mv};
 assert.equal(F.candidates(fixture,owned,'held',{query:'candidate a'}).rows[0].id,1);
 assert.equal(F.candidates(fixture,owned,'held',{ownedOnly:true}).rows.length,2);
 assert.equal(reads,0);
 assert.throws(()=>F.candidates(fixture,[owned[0],owned[0]],'held',{query:'not present',ownedOnly:true}),/Duplicate owned Pokémon identity/);
});

test('combined roles load each eligible species learnset once and retain the first tied individual',()=>{
 let reads=0;
 const species={id:42,name:'Role fixture',get moves(){reads++;return [{id:10}];}};
 const fixture={sp:new Map([[42,species]]),mv:idx.mv};
 const rows=['first','second'].map(object_id=>({object_id,species_id:42,ability_name:'Frisk',moves:[{move_id:10}]}));
 const plan=F.combine(fixture,rows,['frisk','held']);
 assert.equal(reads,1);
 assert.ok(plan.complete);
 assert.deepEqual(plan.team.map(x=>x.id),['first']);
 assert.deepEqual(plan.team[0].moves,[{id:10,name:'Thief',known:true}]);
});
