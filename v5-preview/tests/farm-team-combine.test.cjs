'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),F=require('../v5-farm-team.js'),A=require('../v5-reference.js');
const names=['Thief','Rock Smash','Sweet Scent','False Swipe','Spore'],moves=names.map((name,i)=>({id:i+1,name,base_pp:10})),learn=moves.map(m=>({id:m.id,type:'TM??'}));
const idx=A.index([{id:1,name:'Utility',obtainable:true,abilities:[{id:11,name:'Frisk'},{id:12,name:'Pickup'}],moves:learn},{id:2,name:'Other',obtainable:true,abilities:[{id:12,name:'Pickup'}],moves:[learn[4]]},{id:3,name:'Unavailable',obtainable:false,abilities:[{id:13,name:'Suction Cups'}],moves:[]}],[],moves);
const owned=[{object_id:'a',species_id:1,ability_name:'Frisk',moves:[{move_id:1},{move_id:2},{move_id:3},{move_id:4}]},{object_id:'b',species_id:2,ability_name:'Pickup',moves:[{move_id:5}]}];
const run=(r,opts={})=>F.combine(idx,owned,r,opts);
test('actual combination covers held and frisk in one slot',()=>{const q=run(['held','frisk']);assert.equal(q.complete,true);assert.equal(q.team.length,1);assert.equal(q.team[0].id,'a');assert.equal(q.setup,0)});
test('alternative abilities never merged on a single new member',()=>{const q=F.combine(idx,[],['frisk','pickup'],{maxSlots:1,allowNew:true});assert.equal(q.complete,false);assert.equal(q.covered.length,1)});
test('actual ability remains fixed even with setup enabled',()=>{const q=F.combine(idx,[owned[0]],['frisk','pickup'],{allowSetup:true});assert.equal(q.covered.length,1);assert.equal(q.missing[0],'pickup')});
test('four moves maximum even when five roles could be learned',()=>{const q=F.combine(idx,[owned[0]],['held','rock','scent','catch','sleep'],{allowSetup:true,maxSlots:1});assert.equal(q.covered.length,4);assert.equal(q.team[0].moves.length,4)});
test('two owned members cover all seven available roles',()=>{const q=run(['held','rock','scent','catch','sleep','frisk','pickup']);assert.equal(q.complete,true);assert.equal(q.team.length,2)});
test('consumed parent excluded',()=>{const q=run(['held','frisk'],{excluded:['a']});assert.equal(q.team.length,0);assert.equal(q.covered.length,0)});
test('move setup only when allowed',()=>{const q=F.combine(idx,[owned[0]],['sleep']);assert.equal(q.complete,false);const r=F.combine(idx,[owned[0]],['sleep'],{allowSetup:true});assert.equal(r.complete,true);assert.equal(r.team[0].moves[0].known,false)});
test('unobtainable species not proposed as new',()=>assert.equal(F.combine(idx,[],['fish'],{allowNew:true}).team.length,0));
test('same physical individual cannot be selected twice',()=>{const q=F.combine(idx,[owned[0]],['held','rock','scent','catch','sleep'],{allowSetup:true,maxSlots:6});assert.equal(q.team.length,1);assert.equal(q.complete,false)});
test('owned member preferred over equivalent new member',()=>{const q=run(['held'],{allowNew:true});assert.equal(q.newCount,0);assert.equal(q.team[0].id,'a')});
test('empty data shows missing roles without fake recommendation',()=>{const q=F.combine(A.index([],[],[]),[],['pickup']);assert.equal(q.team.length,0);assert.equal(q.missing[0],'pickup')});

test('conflicting duplicate imported identity cannot fill two roles',()=>assert.throws(()=>F.combine(idx,[owned[0],{...owned[1],object_id:'a'}],['frisk','pickup']),/Duplicate owned Pokémon identity/));
test('identical duplicate imported identity is rejected',()=>assert.throws(()=>F.combine(idx,[owned[0],owned[0]],['held']),/Duplicate owned Pokémon identity/));
test('missing imported identity is rejected',()=>assert.throws(()=>F.combine(idx,[{...owned[0],object_id:''}],['held']),/identity missing/));
test('excluded duplicate rows cannot appear in the recommendation',()=>{const q=F.combine(idx,[owned[0],owned[0],owned[1]],['held','pickup'],{excluded:['a']});assert.equal(q.complete,false);assert.equal(q.team[0].id,'b')});

test('large imported PC indexes each eligible species identity once per operation',()=>{
 const many=Array.from({length:2400},(_,i)=>({object_id:'pc-'+i,ability_name:i%2?'Pickup':'Frisk',moves:i%2?[{move_id:5}]:[{move_id:1}]}));
 let reads=0;for(let i=0;i<many.length;i++)Object.defineProperty(many[i],'species_id',{get(){reads++;return i%2?2:1}});
 const q=F.combine(idx,many,['held','frisk','pickup','sleep']);
 assert.equal(q.complete,true);assert.deepEqual(q.team.map(x=>x.id),['pc-0','pc-1']);assert.equal(reads,many.length);
 reads=0;const result=F.candidates(idx,many,'held',{ownedOnly:true,excluded:['pc-0']});
 assert.equal(reads,many.length-1);assert.equal(result.rows.find(x=>x.id===1).matches.length,1199);
 assert.equal(result.rows.find(x=>x.id===1).matches[0].id,'pc-2');
});
