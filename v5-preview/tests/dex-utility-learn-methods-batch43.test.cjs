'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../v5-dex-detail.js');

test('Diglett and Ponyta families preserve TM and level-up methods independently',()=>{
  for(const [id,name,level,power,acc,pp] of [[50,'Earthquake',29,100,100,10],[51,'Earthquake',35,100,100,10],[77,'Fire Blast',38,110,85,5],[78,'Fire Blast',38,110,85,5]]){
    const get=(imported=null,includeSelectedMethods=true)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods});
    const ref=get(), machine=ref.rows.filter(x=>x.method==='MACHINE');
    assert.equal(machine.length,7);
    assert.equal(new Set(machine.map(x=>x.name)).size,7);
    const byMachine=machine.find(x=>x.name===name);
    assert.deepEqual([byMachine.power,byMachine.accuracy,byMachine.pp],[power,acc,pp]);
    assert.ok(ref.rows.some(x=>x.name===name&&x.method==='level'&&x.level===level));
    assert.deepEqual(ref.rows.filter(x=>x.method==='level'),get(null,false).rows);
    assert.deepEqual(get([]).rows,[]);
  }
});
