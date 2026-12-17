'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Kanto water, field, and battle cards retain exact machine options',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[114,11],[115,12],[116,12],[117,12],[118,11],[119,11],[120,13],[124,12]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 assert.equal(machine(114,'Surf'),undefined);
 assert.equal(machine(118,'Dragon Pulse'),undefined);
 for(const [id,name,power,acc,pp] of [[114,'Giga Drain',75,100,10],[115,'Surf',90,100,15],[116,'Dragon Pulse',85,100,10],[117,'Flash Cannon',80,100,10],[118,'Waterfall',80,100,15],[119,'Megahorn',120,85,10],[120,'Thunderbolt',90,100,15],[124,'Psychic',90,100,10]]){
   const m=machine(id,name);assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
