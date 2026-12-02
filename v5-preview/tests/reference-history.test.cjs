const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-patch-review.js'),A=require('../v5-reference-history.js');
const snapshot=(version,power=40)=>P.snapshot(version,{species:[{id:1,name:'A',stats:{hp:80}}],moves:[{id:1,name:'Hit',base_power:power}],items:[{id:1,name:'Berry'}]});
const at='2026-12-02T12:00:00Z';
test('reference history retains distinct revisions and exposes old and new values',()=>{
 const old=snapshot('build 1'),next=snapshot('build 2',60),first=A.add([],old,at),second=A.add(first.history,next,at);
 assert.equal(first.history.length,1);assert.equal(second.history.length,2);assert.equal(A.add(second.history,old,at).added,false);
 assert.throws(()=>A.add(second.history,snapshot('build 1',50),at));
 const q=A.compare(second.history,'build 1','build 2');assert.equal(q.changes.length,1);assert.deepEqual(q.changes[0].fields,['base_power']);
 const detail=A.recordDetail(second.history,'build 1','build 2','moves',1);assert.equal(detail.before.base_power,40);assert.equal(detail.after.base_power,60);
 assert.equal(A.remove(second.history,'build 1').length,1);assert.equal(second.history.length,2);
 assert.throws(()=>A.compare(second.history,'build 1','build 1'));assert.throws(()=>A.compare(second.history,'missing','build 2'));assert.throws(()=>A.remove(second.history,'missing'));
});
test('archive rejects malformed tables, strips unselected fields and does not silently evict old versions',()=>{
 const raw=snapshot('build 1');raw.records.moves[0].fields.privateNote='not part of selected reference';assert.equal(A.normalize(raw).records.moves[0].fields.privateNote,undefined);
 assert.throws(()=>A.normalize({...raw,schema:2}));assert.throws(()=>A.normalize({...raw,records:{}}));assert.throws(()=>A.normalize({...raw,records:{...raw.records,moves:[raw.records.moves[0],raw.records.moves[0]]}}));
 let rows=[];for(let i=0;i<5;i++)rows=A.add(rows,snapshot('build '+i),at).history;
 assert.throws(()=>A.add(rows,snapshot('build 6'),at));assert.equal(rows.length,5);assert.throws(()=>A.add([],snapshot('invalid time'),'bad'));
});
