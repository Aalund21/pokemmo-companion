'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('Hoenn and Sinnoh machine moves keep species-specific stats and level-up lists',()=>{
 verifyMachines([[357,16],[358,15],[363,10],[364,11],[365,13],[366,11],[367,10],[368,12],[369,11],[370,11],[374,1],[375,19],[408,15],[409,20],[410,13],[411,14],[414,15],[416,14],[417,14]],
  [[357,'Fly',90,95,15],[358,'Defog',null,null,15],[363,'Surf',90,100,15],[365,'Waterfall',80,100,15],[368,'Psychic',90,100,10],[374,'Iron Head',80,100,15],[375,'Flash Cannon',80,100,10],[409,'Rock Slide',75,90,10],[416,'Roost',null,null,5],[417,'Volt Switch',70,100,20]]);
});
