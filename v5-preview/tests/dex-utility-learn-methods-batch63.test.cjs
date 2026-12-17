'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');
test('Kanto, Johto and Sinnoh TM/HM selections preserve existing level and import data',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[23,20],[37,18],[38,16],[72,2],[90,14],[106,13],[107,15],[108,26],[109,22],[112,26],[122,21],[214,26],[451,24],[473,22],[474,21]]){
  const current=get(id), rows=current.rows.filter(x=>x.method==='MACHINE');
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.name)).size,n);
  assert.deepEqual(current.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,name,power,accuracy,pp] of [[23,"Poison Jab",80,100,20],[37,"Will-O-Wisp",null,85,15],[38,"Energy Ball",90,100,10],[90,"Surf",90,100,15],[106,"Brick Break",75,100,15],[107,"Bulk Up",null,null,20],[108,"Surf",90,100,15],[109,"Sludge Bomb",90,100,10],[112,"Earthquake",100,100,10],[122,"Psychic",90,100,10],[214,"Rock Slide",75,90,10],[451,"Poison Jab",80,100,20],[473,"Ice Beam",90,100,10],[474,"Volt Switch",70,100,20]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  assert.ok(row,name);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],name);
 }
});
