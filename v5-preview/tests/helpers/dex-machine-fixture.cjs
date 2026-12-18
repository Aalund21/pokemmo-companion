'use strict';
const assert=require('node:assert/strict');
const dex=require('../../v5-dex-detail.js');

module.exports=function verifyMachines(counts,metadata){
 const get=(id,imported=null,includeSelectedMethods=true)=>dex.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
 for(const [id,count] of counts){
  const {rows}=get(id),machines=rows.filter(row=>row.method==='MACHINE');
  assert.equal(machines.length,count,'Machine count for #'+id);
  assert.equal(new Set(machines.map(row=>row.name)).size,count,'Unique machines for #'+id);
  assert.deepEqual(rows.filter(row=>row.method==='level'),get(id,null,false).rows,'Preserved level-up moves for #'+id);
  assert.deepEqual(get(id,[]).rows,[],'Explicit empty import overrides #'+id);
 }
 for(const [id,name,power,accuracy,pp] of metadata){
  const label='#'+id+' '+name,row=get(id).rows.find(row=>row.method==='MACHINE'&&row.name===name);
  assert.ok(row,label);
  assert.deepEqual([row.power,row.accuracy,row.pp],[power,accuracy,pp],label);
 }
 return get;
};
