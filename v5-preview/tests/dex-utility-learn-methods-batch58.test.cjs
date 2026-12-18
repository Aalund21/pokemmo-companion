'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('Unova field and battle utility moves keep species-specific TM/HM eligibility',()=>{
 const get=verifyMachines([[535,12],[536,13],[537,25],[538,25],[539,26],[540,19],[541,19],[542,26],[543,15],[544,15],[545,24],[546,16],[548,15],[549,18],[556,16],[561,28]],
  [[535,"Scald",80,100,15],[536,"Stealth Rock",null,null,20],[537,"Earthquake",100,100,10],[538,"Bulk Up",null,null,20],[539,"Brick Break",75,100,15],[540,"Cut",50,95,30],[542,"Shadow Claw",70,100,15],[543,"Poison Jab",80,100,20],[545,"U-turn",70,100,20],[546,"Defog",null,null,15],[549,"Energy Ball",90,100,10],[556,"Poison Jab",80,100,20],[561,"Fly",90,95,15]]);
 assert.ok(!get(543).rows.some(x=>x.name==='Earthquake'&&x.method==='MACHINE'));
 assert.ok(!get(538).rows.some(x=>x.name==='Swords Dance'&&x.method==='MACHINE'));
});
