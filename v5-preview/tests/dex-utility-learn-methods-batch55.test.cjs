'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Hoenn and Sinnoh machine moves keep species-specific stats and level-up lists',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[357,16],[358,15],[363,10],[364,11],[365,13],[366,11],[367,10],[368,12],[369,11],[370,11],[374,1],[375,19],[408,15],[409,20],[410,13],[411,14],[414,15],[416,14],[417,14]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 for(const [id,name,power,acc,pp] of [[357,'Fly',90,95,15],[358,'Defog',null,null,15],[363,'Surf',90,100,15],[365,'Waterfall',80,100,15],[368,'Psychic',90,100,10],[374,'Iron Head',80,100,15],[375,'Flash Cannon',80,100,10],[409,'Rock Slide',75,90,10],[416,'Roost',null,null,5],[417,'Volt Switch',70,100,20]]){
   const m=machine(id,name);assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
