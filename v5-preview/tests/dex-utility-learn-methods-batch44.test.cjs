'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('eight Kanto cards list sourced field, battle and tutor moves without replacing level-up or imports',()=>{
 const catalog=new Map();
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,catalog,{includeSelectedMethods});
 for(const [id,count] of [[58,10],[79,11],[81,9],[82,9],[84,7],[85,8],[86,9],[87,9]]){
  const ref=get(id), extra=ref.rows.filter(x=>x.method!=='level');
  assert.equal(ref.selectedMethods,true);
  assert.equal(extra.length,count);
  assert.equal(new Set(extra.map(x=>x.method+':'+x.name)).size,count);
  assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,method,name,power,acc,pp] of [[58,'MACHINE','Dig',80,100,10],[79,'MACHINE','Surf',90,100,15],[81,'TUTOR','Signal Beam',75,100,15],[82,'MACHINE','Flash Cannon',80,100,10],[84,'MACHINE','Fly',90,95,15],[85,'MACHINE','Drill Run',80,95,10],[86,'MACHINE','Dive',80,100,10],[87,'MACHINE','Waterfall',80,100,15]]){
  const found=get(id).rows.find(x=>x.method===method&&x.name===name);
  assert.deepEqual([found.power,found.accuracy,found.pp],[power,acc,pp]);
 }
});
