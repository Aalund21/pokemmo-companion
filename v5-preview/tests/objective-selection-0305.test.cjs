const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js');
const list=Array.from({length:160},(_,i)=>({id:JSON.stringify(['map',i]),label:'Objective '+i,fingerprint:'review-'+i,region:i%2?'Unova':'Kanto',point:{mapId:'map',col:i,row:0}}));
test('objective basket spans pages and regions without losing selected stops',()=>{
 let saved=[];for(const i of [0,26,101,159])saved=A.toggleObjective(list,saved,list[i].id);
 assert.deepEqual(A.selectedObjectives(list,saved).map(x=>x.id),[0,26,101,159].map(i=>list[i].id));
 assert.equal(A.atlasPage(list,6,25).rows.length,10);
 assert.deepEqual(A.toggleObjective(list,saved,list[26].id).map(x=>x.id),[0,101,159].map(i=>list[i].id));
});
test('changed identity at same marker index and disappeared objectives cannot be routed',()=>{
 const saved=A.toggleObjective(list,[],list[5].id),changed=list.map((x,i)=>i===5?{...x,fingerprint:'replacement'}:x);
 assert.equal(A.objectiveSelection(changed,saved)[0].status,'Changed — review again');assert.throws(()=>A.selectedObjectives(changed,saved));
 assert.equal(A.objectiveSelection(list.filter((_,i)=>i!==5),saved)[0].status,'No longer eligible');assert.throws(()=>A.selectedObjectives([],saved));
 const reviewed=A.toggleObjective(changed,A.toggleObjective(changed,saved,list[5].id),list[5].id);assert.equal(A.selectedObjectives(changed,reviewed)[0].fingerprint,'replacement');
});
test('limit applies across all pages, duplicate IDs rejected and explicit removal remains possible',()=>{
 let saved=[];for(let i=0;i<12;i++)saved=A.toggleObjective(list,saved,list[i].id);
 assert.throws(()=>A.toggleObjective(list,saved,list[150].id));assert.throws(()=>A.objectiveSelection(list,[saved[0],saved[0]]));assert.throws(()=>A.toggleObjective(list,saved,'missing'));
 assert.equal(A.toggleObjective([],saved,saved[0].id).length,11);
});