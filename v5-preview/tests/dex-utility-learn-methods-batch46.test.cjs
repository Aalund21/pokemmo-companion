'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Kanto machine references are scoped to the exact species and keep existing level moves',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[100,10],[101,10],[102,10],[103,11],[104,11],[105,12],[110,10],[111,10]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 assert.equal(machine(102,'Earthquake'),undefined);
 assert.ok(machine(103,'Earthquake'));
 assert.equal(machine(104,'Stone Edge'),undefined);
 for(const [id,name,power,acc,pp] of [[100,'Volt Switch',70,100,20],[104,'False Swipe',40,100,40],[105,'Stone Edge',100,80,5],[110,'Sludge Wave',95,100,10],[111,'Rock Smash',40,100,15]]){
  const m=machine(id,name);
  assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
