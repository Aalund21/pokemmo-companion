'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('six Kanto cards retain separate level, tutor, and machine methods',()=>{
 const catalog=new Map();
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,catalog,{includeSelectedMethods});
 for(const [id,n] of [[88,10],[89,11],[96,11],[97,11],[98,11],[99,11]]){
  const selected=get(id), extra=selected.rows.filter(x=>x.method!=='level');
  assert.equal(selected.selectedMethods,true);
  assert.equal(extra.length,n);
  assert.equal(new Set(extra.map(x=>x.method+':'+x.name)).size,n);
  assert.deepEqual(selected.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 const moves=(id,m)=>get(id).rows.filter(x=>x.name===m);
 assert.equal(moves(88,'Rock Smash').some(x=>x.method==='MACHINE'),false);
 assert.equal(moves(89,'Rock Smash').some(x=>x.method==='MACHINE'),true);
 for(const id of [96,97]){
  assert.ok(moves(id,'Hypnosis').some(x=>x.method==='level'&&x.level===21));
  assert.ok(moves(id,'Hypnosis').some(x=>x.method==='TUTOR'&&x.accuracy===60&&x.pp===20));
 }
 for(const id of [98,99]) assert.ok(moves(id,'Dive').some(x=>x.method==='MACHINE'&&x.power===80&&x.accuracy===100&&x.pp===10));
});
