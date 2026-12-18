'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('ten more Johto cards expose their own machine options and retain level-up and import precedence',()=>{
 verifyMachines([[231,11],[232,12],[234,14],[236,10],[238,11],[239,13],[240,11],[241,14],[246,11],[247,12]],
  [[231,'Rock Smash',40,100,15],[232,'Poison Jab',80,100,20],[234,'Psychic',90,100,10],[236,'Brick Break',75,100,15],[238,'Ice Beam',90,100,10],[239,'Volt Switch',70,100,20],[240,'Flamethrower',90,100,15],[241,'Surf',90,100,15],[246,'Rock Slide',75,90,10],[247,'Aerial Ace',60,null,20]]);
});
