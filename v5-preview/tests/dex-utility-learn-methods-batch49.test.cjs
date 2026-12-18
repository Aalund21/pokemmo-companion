'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('Kanto birds and early Johto cards retain sourced machine details independently',()=>{
 verifyMachines([[144,13],[145,15],[146,14],[147,10],[161,9],[165,10],[166,14],[167,9],[168,10],[172,9],[173,10],[174,10],[179,9]],
  [[144,'Fly',90,95,15],[145,'Thunderbolt',90,100,15],[146,'Flamethrower',90,100,15],[147,'Waterfall',80,100,15],[161,'Surf',90,100,15],[166,'Defog',null,null,15],[167,'Poison Jab',80,100,20],[172,'Volt Switch',70,100,20],[173,'Psychic',90,100,10],[179,'Thunder Wave',null,90,20]]);
});
