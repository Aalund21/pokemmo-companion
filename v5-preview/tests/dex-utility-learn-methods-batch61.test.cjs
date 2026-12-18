'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('late Unova and permanent raid cards keep verified machine moves distinct',()=>{
 verifyMachines([[627,22],[628,25],[629,18],[630,25],[631,23],[632,22],[633,16],[634,16],[636,20],[638,30],[639,28],[640,30]],
  [[627,"Fly",90,95,15],[628,"Defog",null,null,15],[630,"Roost",null,null,5],[631,"Flamethrower",90,100,15],[632,"Iron Head",80,100,15],[633,"Dragon Pulse",85,100,10],[636,"U-turn",70,100,20],[638,"Volt Switch",70,100,20],[639,"Stone Edge",100,80,5],[640,"Energy Ball",90,100,10]]);
});
