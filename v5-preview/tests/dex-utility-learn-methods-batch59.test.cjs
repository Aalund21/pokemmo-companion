'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Unova fossil and utility cards keep TM/HM moves distinct from level and imports',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[564,23],[565,27],[566,26],[567,30],[568,15],[569,21],[570,23],[571,26],[574,25],[575,25],[576,29],[577,23],[578,23],[579,23],[582,13],[583,13],[584,15],[587,25],[588,14],[589,20]]){
  const current=get(id), rows=current.rows.filter(x=>x.method==='MACHINE');
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.name)).size,n);
  assert.deepEqual(current.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,name,power,accuracy,pp] of [[564,"Surf",90,100,15],[565,"Waterfall",80,100,15],[566,"Defog",null,null,15],[567,"Fly",90,95,15],[568,"Sludge Bomb",90,100,10],[569,"Thunderbolt",90,100,15],[570,"U-turn",70,100,20],[571,"Flamethrower",90,100,15],[574,"Reflect",null,null,20],[576,"Psychic",90,100,10],[577,"Flash Cannon",80,100,10],[579,"Focus Blast",120,70,5],[582,"Ice Beam",90,100,10],[584,"Blizzard",110,70,5],[587,"Volt Switch",70,100,20],[588,"Swords Dance",null,null,20],[589,"Iron Head",80,100,15]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  assert.ok(row,name);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],name);
 }
 assert.ok(!get(566).rows.some(x=>x.name==='Fly'&&x.method==='MACHINE'));
});
