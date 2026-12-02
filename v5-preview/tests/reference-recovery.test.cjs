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

test('recovery file preview distinguishes modified, added, removed and absent records',()=>{
 const target=A.checkpoint({species:{data:[{...species[0],additionalField:'changed'},{...species[0],id:2}],importedAt:at},moves:null,items:current.items},later);
 const q=A.previewRestore(current,target);assert.equal(q.unchanged,false);assert.equal(q.rows[0].modified,1);assert.equal(q.rows[0].added,1);assert.equal(q.rows[1].action,'remove table');assert.equal(q.rows[1].removed,1);assert.equal(q.rows[2].action,'same records');
 assert.equal(A.sameReferences(current,{...current,moves:{...current.moves,data:[{...moves[0],base_power:50}]}}),false);
 assert.equal(A.sameReferences(current,JSON.parse(JSON.stringify(current))),true);
 assert.equal(A.previewRestore(current,A.checkpoint(current,at)).unchanged,true);
 const plan=A.restorePlan(current,JSON.parse(JSON.stringify(target)),later);assert.equal(plan.next.moves,null);assert.equal(plan.previous.records.moves.data[0].base_power,40);
 assert.throws(()=>A.checked({schema:1,capturedAt:at,records:{species:current.species,items:current.items}}));
 assert.throws(()=>A.checked({schema:1,capturedAt:at,records:{...target.records,owned:{data:[]}}}));
});
