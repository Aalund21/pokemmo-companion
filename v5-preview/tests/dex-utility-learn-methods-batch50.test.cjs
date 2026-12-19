'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('selected TM/HM references on thirteen Johto cards preserve exact species and existing learnsets',()=>{
 verifyMachines([[183,11],[184,12],[188,11],[191,10],[192,10],[203,12],[204,12],[205,15],[206,13],[209,12],[210,15],[211,12],[213,12]],
  [[183,'Surf',90,100,15],[184,'Waterfall',80,100,15],[188,'U-turn',70,100,20],[191,'Cut',50,95,30],[203,'Psyshock',80,100,10],[205,'Volt Switch',70,100,20],[206,'Roost',null,null,5],[210,'Stone Edge',100,80,5],[211,'Sludge Wave',95,100,10],[213,'Rock Smash',40,100,15]]);
});
