'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('late Unova cards retain selected TM/HM metadata and import priority',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[599,15],[601,17],[603,20],[604,32],[605,22],[606,25],[613,21],[614,25],[615,19],[616,11],[617,16],[618,24],[621,26],[622,27],[623,18],[624,27],[626,25]]){
  const current=get(id), rows=current.rows.filter(x=>x.method==='MACHINE');
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.name)).size,n);
  assert.deepEqual(current.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,name,power,accuracy,pp] of [[599,"Flash Cannon",80,100,10],[601,"Volt Switch",70,100,20],[603,"Thunderbolt",90,100,15],[604,"Flamethrower",90,100,15],[606,"Calm Mind",null,null,20],[613,"Ice Beam",90,100,10],[614,"Surf",90,100,15],[615,"Defog",null,null,15],[616,"Giga Drain",75,100,10],[617,"Focus Blast",120,70,5],[618,"Scald",80,100,15],[621,"Dragon Claw",80,100,15],[622,"Shadow Ball",80,100,15],[623,"Fly",90,95,15],[624,"Iron Head",80,100,15],[626,"Wild Charge",90,100,15]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  assert.ok(row,name);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],name);
 }
 assert.ok(!get(622).rows.some(x=>x.name==='Fly'&&x.method==='MACHINE'));
});
