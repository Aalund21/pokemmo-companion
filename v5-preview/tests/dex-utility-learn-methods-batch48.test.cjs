'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Kanto fossils and battle cards show sourced TMs and HMs for the selected species',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[125,12],[126,11],[128,12],[137,12],[138,10],[139,12],[140,12],[141,14],[142,13],[143,13]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 for(const [id,name,power,acc,pp] of [[125,'Volt Switch',70,100,20],[126,'Heat Wave',95,90,10],[128,'Earthquake',100,100,10],[137,'Trick Room',null,null,5],[138,'Dive',80,100,10],[139,'Waterfall',80,100,15],[140,'Stone Edge',100,80,5],[141,'Cut',50,95,30],[142,'Fly',90,95,15],[143,'Surf',90,100,15]]){
   const m=machine(id,name);assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
