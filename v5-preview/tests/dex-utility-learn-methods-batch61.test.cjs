'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');
test('late Unova and permanent raid cards keep verified machine moves distinct',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[627,22],[628,25],[629,18],[630,25],[631,23],[632,22],[633,16],[634,16],[636,20],[638,30],[639,28],[640,30]]){
  const current=get(id), rows=current.rows.filter(x=>x.method==='MACHINE');
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.name)).size,n);
  assert.deepEqual(current.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,name,power,accuracy,pp] of [[627,"Fly",90,95,15],[628,"Defog",null,null,15],[630,"Roost",null,null,5],[631,"Flamethrower",90,100,15],[632,"Iron Head",80,100,15],[633,"Dragon Pulse",85,100,10],[636,"U-turn",70,100,20],[638,"Volt Switch",70,100,20],[639,"Stone Edge",100,80,5],[640,"Energy Ball",90,100,10]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  assert.ok(row,name);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],name);
 }
});
