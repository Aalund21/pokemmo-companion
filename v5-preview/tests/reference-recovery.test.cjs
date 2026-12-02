const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference-recovery.js');
const at='2026-12-02T12:00:00Z',later='2026-12-02T13:00:00Z';
const species=[{id:1,name:'A',stats:{hp:80},yields:{},moves:[],egg_groups:[],locations:[],additionalField:'retain this'}],moves=[{id:1,name:'Hit',skill_damage_type:'Physical',base_power:40}],items=[{id:1,name:'Berry',desc:'Item'}];
const current={species:{data:species,importedAt:at},moves:{data:moves,importedAt:at},items:{data:items,importedAt:at}};
test('reference import preserves full previous tables including unselected fields and original timestamps',()=>{
 const p=A.prepare(current,{moves:[{...moves[0],base_power:60}]},later);
 assert.equal(p.previous.records.species.data[0].additionalField,'retain this');assert.equal(p.previous.records.moves.data[0].base_power,40);assert.equal(p.next.moves.data[0].base_power,60);assert.equal(p.next.species.importedAt,at);assert.equal(current.moves.data[0].base_power,40);
 const restored=A.restorePlan(p.next,p.previous,later);assert.equal(restored.next.moves.data[0].base_power,40);assert.equal(restored.previous.records.moves.data[0].base_power,60);
});
test('reference recovery preserves absent tables and rejects invalid or personal data',()=>{
 const p=A.prepare({species:current.species},{moves},later);assert.equal(p.previous.records.moves,null);assert.equal(A.restorePlan(p.next,p.previous,later).next.moves,null);
 assert.equal(A.checkpoint({},at),null);assert.throws(()=>A.checkpoint({owned:{data:[],importedAt:at}},at));assert.throws(()=>A.prepare(current,{moves:[moves[0],moves[0]]},later));assert.throws(()=>A.prepare(current,{items:[]},later));assert.throws(()=>A.restorePlan(current,null,later));assert.throws(()=>A.checked({schema:2,records:current,capturedAt:at}));
});
