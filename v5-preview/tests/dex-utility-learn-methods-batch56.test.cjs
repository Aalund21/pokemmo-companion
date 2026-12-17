'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Sinnoh TM/HM selections preserve level-up rows and defer to imported learnsets',()=>{
 const get=(id,imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,n] of [[421,17],[426,24],[428,19],[432,18],[435,18],[441,15],[442,20],[450,21],[452,29],[454,29],[457,20]]){
  const result=get(id), rows=result.rows.filter(x=>x.method==='MACHINE');
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.name)).size,n);
  assert.deepEqual(result.rows.filter(x=>x.method==='level'),get(id,null,false).rows);
  assert.deepEqual(get(id,[]).rows,[]);
 }
 for(const [id,name,power,accuracy,pp] of [[421,"Energy Ball",90,100,10],[426,"Defog",null,null,15],[428,"Focus Blast",120,70,5],[432,"U-turn",70,100,20],[435,"Poison Jab",80,100,20],[441,"Fly",90,95,15],[442,"Will-O-Wisp",null,85,15],[450,"Stealth Rock",null,null,20],[452,"Earthquake",100,100,10],[454,"Sludge Wave",95,100,10],[457,"Scald",80,100,15],[457,"Roost",null,null,5]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  assert.ok(row,name);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],name);
 }
});
