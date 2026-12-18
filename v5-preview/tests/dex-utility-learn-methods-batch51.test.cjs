'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('thirteen Johto move cards preserve species-specific field and battle methods',()=>{
 verifyMachines([[217,13],[218,12],[219,13],[220,12],[221,12],[222,13],[223,11],[224,14],[225,11],[226,12],[227,14],[228,13],[229,10]],
  [[217,'Cut',50,95,30],[219,'Strength',80,100,15],[220,'Ice Beam',90,100,10],[222,'Surf',90,100,15],[223,'Waterfall',80,100,15],[224,'Flash Cannon',80,100,10],[225,'Fly',90,95,15],[226,'Roost',null,null,5],[227,'Defog',null,null,15],[229,'Dark Pulse',80,100,15]]);
});
