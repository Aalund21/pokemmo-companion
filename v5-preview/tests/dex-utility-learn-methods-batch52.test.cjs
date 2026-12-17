'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('ten more Johto cards expose their own machine options and retain level-up and import precedence',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[231,11],[232,12],[234,14],[236,10],[238,11],[239,13],[240,11],[241,14],[246,11],[247,12]]){
  const ref=get(id), ms=ref.rows.filter(x=>x.method==='MACHINE');
  assert.equal(ms.length,n);
  assert.equal(new Set(ms.map(x=>x.name)).size,n);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const machine=(id,name)=>get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
 for(const [id,name,power,acc,pp] of [[231,'Rock Smash',40,100,15],[232,'Poison Jab',80,100,20],[234,'Psychic',90,100,10],[236,'Brick Break',75,100,15],[238,'Ice Beam',90,100,10],[239,'Volt Switch',70,100,20],[240,'Flamethrower',90,100,15],[241,'Surf',90,100,15],[246,'Rock Slide',75,90,10],[247,'Aerial Ace',60,null,20]]){
   const m=machine(id,name);assert.deepEqual([m.power,m.accuracy,m.pp],[power,acc,pp]);
 }
});
