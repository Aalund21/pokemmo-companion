'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('Johto and Hoenn machine moves are scoped to their source species',()=>{
 verifyMachines([[233,12],[237,11],[244,14],[245,14],[261,9],[262,11],[267,11],[269,13],[283,12],[284,13],[292,12],[296,12],[297,14],[299,13],[303,14],[307,14],[308,15],[311,9],[312,9]],
  [[233,'Trick Room',null,null,5],[237,'Rock Smash',40,100,15],[245,'Surf',90,100,15],[262,'Dark Pulse',80,100,15],[267,'Defog',null,null,15],[283,'Waterfall',80,100,15],[292,'False Swipe',40,100,40],[297,'Iron Head',80,100,15],[299,'Volt Switch',70,100,20],[303,'False Swipe',40,100,40],[308,'Psychic',90,100,10]]);
});
