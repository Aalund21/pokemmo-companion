'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');
test('Sinnoh machine moves preserve level-up and explicit imported learnsets',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[425,25],[427,18],[431,14],[433,21],[434,24],[436,27],[439,24],[447,24],[449,18],[455,20],[456,21],[458,19],[459,19],[460,21],[462,23],[463,32],[464,30],[465,29],[466,24],[467,26]]){
  const current=get(id), rows=current.rows.filter(x=>x.method==='MACHINE');
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.name)).size,n);
  assert.deepEqual(current.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,name,power,accuracy,pp] of [[425,"Fly",90,95,15],[427,"Ice Beam",90,100,10],[434,"Poison Jab",80,100,20],[436,"Earthquake",100,100,10],[447,"Brick Break",75,100,15],[449,"Stealth Rock",null,null,20],[456,"Surf",90,100,15],[459,"Ice Beam",90,100,10],[462,"Volt Switch",70,100,20],[463,"Surf",90,100,15],[464,"Earthquake",100,100,10],[465,"Giga Drain",75,100,10],[466,"Thunderbolt",90,100,15],[467,"Flamethrower",90,100,15]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  assert.ok(row,name);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],name);
 }
});
