'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Johto and Hoenn machine moves are scoped to their source species',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[233,12],[237,11],[244,14],[245,14],[261,9],[262,11],[267,11],[269,13],[283,12],[284,13],[292,12],[296,12],[297,14],[299,13],[303,14],[307,14],[308,15],[311,9],[312,9]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 for(const [id,name,power,acc,pp] of [[233,'Trick Room',null,null,5],[237,'Rock Smash',40,100,15],[245,'Surf',90,100,15],[262,'Dark Pulse',80,100,15],[267,'Defog',null,null,15],[283,'Waterfall',80,100,15],[292,'False Swipe',40,100,40],[297,'Iron Head',80,100,15],[299,'Volt Switch',70,100,20],[303,'False Swipe',40,100,40],[308,'Psychic',90,100,10]]){
   const m=machine(id,name);assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
