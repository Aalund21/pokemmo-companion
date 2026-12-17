'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Kanto birds and early Johto cards retain sourced machine details independently',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[144,13],[145,15],[146,14],[147,10],[161,9],[165,10],[166,14],[167,9],[168,10],[172,9],[173,10],[174,10],[179,9]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 for(const [id,name,power,acc,pp] of [[144,'Fly',90,95,15],[145,'Thunderbolt',90,100,15],[146,'Flamethrower',90,100,15],[147,'Waterfall',80,100,15],[161,'Surf',90,100,15],[166,'Defog',null,null,15],[167,'Poison Jab',80,100,20],[172,'Volt Switch',70,100,20],[173,'Psychic',90,100,10],[179,'Thunder Wave',null,90,20]]){
   const m=machine(id,name);assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
