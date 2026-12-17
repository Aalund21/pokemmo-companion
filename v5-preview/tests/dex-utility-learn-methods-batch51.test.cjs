'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('thirteen Johto move cards preserve species-specific field and battle methods',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[217,13],[218,12],[219,13],[220,12],[221,12],[222,13],[223,11],[224,14],[225,11],[226,12],[227,14],[228,13],[229,10]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 for(const [id,name,power,acc,pp] of [[217,'Cut',50,95,30],[219,'Strength',80,100,15],[220,'Ice Beam',90,100,10],[222,'Surf',90,100,15],[223,'Waterfall',80,100,15],[224,'Flash Cannon',80,100,10],[225,'Fly',90,95,15],[226,'Roost',null,null,5],[227,'Defog',null,null,15],[229,'Dark Pulse',80,100,15]]){
   const m=machine(id,name);assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
