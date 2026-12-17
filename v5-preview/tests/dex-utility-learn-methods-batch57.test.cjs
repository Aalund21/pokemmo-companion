'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('early Unova Pokédex cards keep compatible TM/HM moves separate from level-up moves',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[506,20],[507,21],[508,18],[509,14],[510,23],[511,24],[512,26],[513,24],[514,26],[515,21],[516,28],[517,21],[518,23],[519,15],[520,15],[521,17],[527,27],[528,25]]){
  const current=get(id), rows=current.rows.filter(x=>x.method==='MACHINE');
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.name)).size,n);
  assert.deepEqual(current.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,name,power,accuracy,pp] of [[506,"Dig",80,100,10],[507,"Strength",80,100,15],[508,"Surf",90,100,15],[509,"U-turn",70,100,20],[510,"Dark Pulse",80,100,15],[511,"Energy Ball",90,100,10],[513,"Flamethrower",90,100,15],[515,"Ice Beam",90,100,10],[516,"Waterfall",80,100,15],[517,"Reflect",null,null,20],[518,"Shadow Ball",80,100,15],[519,"Fly",90,95,15],[520,"Roost",null,null,5],[521,"Defog",null,null,15],[527,"Giga Drain",75,100,10],[528,"Calm Mind",null,null,20]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  assert.ok(row,name);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],name);
 }
 assert.ok(!get(506).rows.some(x=>x.name==='Surf'&&x.method==='MACHINE'));
 assert.ok(!get(511).rows.some(x=>x.name==='Flamethrower'&&x.method==='MACHINE'));
});
