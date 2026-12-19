'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('Hoenn field, fossil and support cards retain species-specific machine references',()=>{
 verifyMachines([[319,13],[321,12],[325,13],[327,15],[333,10],[334,14],[336,15],[337,16],[338,18],[341,12],[342,16],[345,9],[346,16],[347,10],[348,15],[349,10],[350,13],[351,17],[352,11],[353,13],[354,13]],
  [[319,'Dive',80,100,10],[325,'Psychic',90,100,10],[333,'Fly',90,95,15],[341,'False Swipe',40,100,40],[345,'Giga Drain',75,100,10],[348,'Earthquake',100,100,10],[350,'Surf',90,100,15],[351,'Defog',null,null,15],[354,'Shadow Ball',80,100,15]]);
});
